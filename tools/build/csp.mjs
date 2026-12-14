#!/usr/bin/env node
/**
 * CSP-Werkzeug für bcm-starter-kit.html (v2.5.0, AP1).
 *
 * Die Anwendung ist eine einzelne HTML-Datei mit genau EINEM Inline-Skript.
 * Die Content-Security-Policy erlaubt Skripte ausschließlich über den
 * SHA-256-Hash genau dieses Skriptinhalts (kein 'unsafe-inline', kein
 * 'unsafe-eval'). Jede Änderung am Skript erfordert daher einen neuen Hash.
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

export function policyFor(hash) {
  return [
    "default-src 'none'",
    `script-src '${hash}'`,
    "style-src 'unsafe-inline'",
    "img-src data: https:",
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

export function analyse(html) {
  const re = /<script\b[^>]*>/gi;
  const opens = [];
  // Nur echte Skript-Elemente zählen: nach dem ersten </script> beginnt wieder Markup.
  let idx = 0, scripts = [];
  while (true) {
    re.lastIndex = idx;
    const m = re.exec(html);
    if (!m) break;
    const start = m.index + m[0].length;
    const end = html.indexOf('</script>', start);
    if (end < 0) throw new Error('Nicht geschlossenes <script>-Element');
    scripts.push({ tag: m[0], content: html.slice(start, end) });
    idx = end + '</script>'.length;
  }
  if (scripts.length !== 1) throw new Error(`Erwartet genau 1 Skript-Element, gefunden: ${scripts.length}`);
  if (scripts[0].tag !== '<script>') throw new Error('Das Skript-Element darf keine Attribute tragen (src/nonce o. ä.): ' + scripts[0].tag);
  const hash = 'sha256-' + createHash('sha256').update(scripts[0].content, 'utf8').digest('base64');
  const metaRe = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/;
  const meta = metaRe.exec(html);
  if (!meta) throw new Error('Meta-CSP nicht gefunden');
  if (html.indexOf(meta[0]) > html.indexOf('<script>')) throw new Error('Meta-CSP muss vor dem Skript stehen');
  return { hash, current: meta[1], expected: policyFor(hash), metaRe, crlf: /\r\n/.test(scripts[0].content) };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const html = fs.readFileSync(file, 'utf8');
  const a = analyse(html);
  if (a.crlf) console.warn('WARNUNG: Skript enthält CRLF-Zeilenenden. Der Hash gilt nur für exakt diese Bytes (siehe .gitattributes).');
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
