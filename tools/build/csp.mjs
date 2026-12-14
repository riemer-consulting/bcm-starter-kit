#!/usr/bin/env node
/**
 * CSP-Werkzeug für bcm-starter-kit.html (v2.5.0, AP1).
 *
 * Die Anwendung ist eine einzelne HTML-Datei mit genau EINEM Inline-Skript.
 * Die Content-Security-Policy erlaubt Skripte ausschließlich über den
 * SHA-256-Hash genau dieses Skriptinhalts (kein 'unsafe-inline', kein
 * 'unsafe-eval'). Jede Änderung am Skript erfordert daher einen neuen Hash.
 * Seit dem Review des Release Candidates gilt dasselbe für das eine
 * <style>-Element (style-src-elem per Hash); Inline-style-Attribute bleiben
 * erlaubt (style-src-attr), Bilder nur als data:-URL (kein Netzabruf).
 *
 *   node tools/build/csp.mjs --write [datei]   Hash berechnen und Meta-CSP schreiben
 *   node tools/build/csp.mjs --check [datei]   prüfen (Exit 1 bei Abweichung) – CI
 *   node tools/build/csp.mjs --print [datei]   Richtlinie ausgeben
 *
 * Diese Datei ist die einzige Quelle der Richtlinie (POLICY unten).
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2] || '--check';
const file = path.resolve(process.argv[3] || path.join(here, '..', '..', 'bcm-starter-kit.html'));

export function policyFor(hash, styleHash) {
  return [
    "default-src 'none'",
    `script-src '${hash}'`,
    // Fallback für Browser ohne CSP-3-Direktiven: style-src 'unsafe-inline'.
    // Browser mit CSP 3 werten style-src-elem/-attr aus und erlauben damit nur
    // das eigene Stylesheet (Hash) — injiziertes <style> wird blockiert.
    "style-src 'unsafe-inline'",
    `style-src-elem '${styleHash}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src data:",
    "connect-src 'none'",
    "font-src 'none'",
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "child-src 'none'",
    "worker-src 'none'",
    "manifest-src 'none'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join('; ');
}

/** Zerlegt das Dokument in Markup außerhalb von Kommentaren und Skript-Elemente (Review P3-3). */
function scan(html) {
  const scripts = []; const styles = []; let markup = ''; let i = 0;
  while (i < html.length) {
    if (html.startsWith('<!--', i)) { const e = html.indexOf('-->', i + 4); if (e < 0) throw new Error('Nicht geschlossener HTML-Kommentar'); i = e + 3; continue; }
    const st = /^<style\b[^>]*>/i.exec(html.slice(i, i + 200));
    if (st) {
      const start = i + st[0].length;
      const end = html.slice(start).search(/<\/style\s*>/i);
      if (end < 0) throw new Error('Nicht geschlossenes <style>-Element');
      styles.push({ tag: st[0], content: html.slice(start, start + end) });
      markup += '<style>';
      i = start + end; i += /^<\/style\s*>/i.exec(html.slice(i))[0].length; continue;
    }
    const m = /^<script\b[^>]*>/i.exec(html.slice(i, i + 200));
    if (m) {
      const start = i + m[0].length;
      const end = html.slice(start).search(/<\/script\s*>/i);
      if (end < 0) throw new Error('Nicht geschlossenes <script>-Element');
      scripts.push({ tag: m[0], content: html.slice(start, start + end), offset: start });
      markup += '<script>';
      i = start + end; i += /^<\/script\s*>/i.exec(html.slice(i))[0].length; continue;
    }
    markup += html[i]; i++;
  }
  return { scripts, styles, markup };
}
export function analyse(html) {
  const { scripts, styles, markup } = scan(html);
  if (styles.length !== 1) throw new Error(`Erwartet genau 1 <style>-Element, gefunden: ${styles.length}`);
  if (styles[0].tag !== '<style>') throw new Error('Das <style>-Element darf keine Attribute tragen: ' + styles[0].tag);
  const styleHash = 'sha256-' + createHash('sha256').update(styles[0].content.replace(/\r\n?/g, '\n'), 'utf8').digest('base64');
  if (scripts.length !== 1) throw new Error(`Erwartet genau 1 Skript-Element, gefunden: ${scripts.length}`);
  if (scripts[0].tag !== '<script>') throw new Error('Das Skript-Element darf keine Attribute tragen (src/nonce o. ä.): ' + scripts[0].tag);
  // Browser normalisieren Zeilenenden (CRLF/CR -> LF) vor der Hash-Prüfung — der Hash
  // muss deshalb über den normalisierten Text gebildet werden (Review P3-2).
  const normalized = scripts[0].content.replace(/\r\n?/g, '\n');
  const hash = 'sha256-' + createHash('sha256').update(normalized, 'utf8').digest('base64');
  const metaAll = [...markup.matchAll(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi)];
  if (metaAll.length !== 1) throw new Error(`Erwartet genau 1 CSP-Meta-Tag außerhalb von Kommentaren, gefunden: ${metaAll.length}`);
  if (markup.indexOf(metaAll[0][0]) > markup.indexOf('<script>')) throw new Error('Meta-CSP muss vor dem Skript stehen');
  const cm = /content\s*=\s*"([^"]*)"/i.exec(metaAll[0][0]);
  if (!cm) throw new Error('CSP-Meta-Tag ohne content="…"');
  const metaRe = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/;
  if (!metaRe.test(html)) throw new Error('CSP-Meta-Tag nicht in der kanonischen Form <meta http-equiv="Content-Security-Policy" content="…">');
  return { hash, styleHash, current: cm[1], expected: policyFor(hash, styleHash), metaRe, crlf: /\r/.test(scripts[0].content) };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const html = fs.readFileSync(file, 'utf8');
  let a;
  try { a = analyse(html); } catch (e) { console.error('FEHLER: ' + e.message); process.exit(1); }
  if (a.crlf) console.warn('HINWEIS: Skript enthält CR/CRLF-Zeilenenden; der Hash wurde wie im Browser über normalisierte LF-Zeilenenden gebildet.');
  if (mode === '--print') { console.log(a.expected); process.exit(0); }
  if (mode === '--write') {
    const out = html.replace(a.metaRe, `<meta http-equiv="Content-Security-Policy" content="${a.expected}">`);
    fs.writeFileSync(file, out);
    console.log('CSP geschrieben:', a.hash);
    process.exit(0);
  }
  if (a.current !== a.expected) {
    console.error('FEHLER: Meta-CSP passt nicht zum Skriptinhalt bzw. zur Richtlinie.');
    console.error('  erwartet:', a.expected);
    console.error('  gefunden:', a.current);
    console.error('  Behebung: node tools/build/csp.mjs --write');
    process.exit(1);
  }
  console.log('CSP OK:', a.hash);
}
