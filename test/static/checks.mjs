#!/usr/bin/env node
/**
 * Statische Sicherheits- und Konsistenzprüfungen (v2.5.0) — ohne Browser.
 *   S-01  CSP: Hash passt zum Skript, genau EIN Skript-Element ohne Attribute
 *   S-02  CSP: script-src ohne 'unsafe-inline'/'unsafe-eval', default-src/connect-src 'none', img-src nur data:, style-src-elem per Hash
 *   S-03  Keine Inline-Event-Handler (on…=) im gesamten Dokument
 *   S-04  Keine dynamische Code-Erzeugung: eval, new Function, setTimeout/setInterval mit String, javascript:-URLs
 *   S-05  Speicher-Schreibzugriffe nur über die freigegebenen Pfade (verschlüsselt, Tresor, Signale, Lizenz-Flag)
 *   S-06  Syntaxprüfung des App-Skripts (node --check)
 *   S-07  Versionskonsistenz: APP_VERSION = CHANGELOG = README-Badge = Handbuch
 *   S-08  .gitattributes erzwingt LF für bcm-starter-kit.html (Hash-Stabilität)
 *   S-09  Keine externen Ressourcen im statischen Markup (src/href auf http(s) nur bei Links <a>)
 *   S-10  Handbuch-PDF ist aktuell (Quellen-Prüfsumme stimmt mit der beim Erzeugen geschriebenen überein)
 * Exit-Code 1 bei mindestens einem Fehler.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyse } from '../../tools/build/csp.mjs';
import { handbookSourcesHash } from '../../tools/docs/handbook-sources.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const htmlPath = path.join(ROOT, 'bcm-starter-kit.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const sStart = html.indexOf('<script>'), sEnd = html.indexOf('</script>', sStart);
const script = html.slice(sStart + 8, sEnd);
const results = [];
const check = (id, title, fn) => { try { const d = fn(); results.push({ id, title, ok: true, d: d || '' }); } catch (e) { results.push({ id, title, ok: false, d: e.message }); } };
const fail = m => { throw new Error(m); };

check('S-01', 'CSP-Hash und Skriptstruktur', () => { const a = analyse(html); if (a.current !== a.expected) fail('Meta-CSP passt nicht zum Skript (node tools/build/csp.mjs --write)'); return a.hash; });
check('S-02', 'CSP-Richtlinie restriktiv', () => {
  const a = analyse(html); const p = Object.fromEntries(a.current.split(';').map(x => x.trim()).filter(Boolean).map(x => { const [k, ...v] = x.split(/\s+/); return [k, v.join(' ')]; }));
  if (!p['script-src'] || /unsafe-inline|unsafe-eval|unsafe-hashes|\*|https?:|data:|blob:/.test(p['script-src'])) fail('script-src zu offen: ' + p['script-src']);
  for (const k of ['default-src', 'connect-src', 'object-src', 'base-uri', 'form-action', 'frame-src', 'worker-src']) if (p[k] !== "'none'") fail(k + ' muss \'none\' sein: ' + p[k]);
  if (p['img-src'] !== 'data:') fail('img-src muss ausschließlich data: sein: ' + p['img-src']);
  if (!/^'sha256-[A-Za-z0-9+/=]+'$/.test(p['style-src-elem'] || '')) fail('style-src-elem muss genau einen Hash enthalten: ' + p['style-src-elem']);
  return a.current;
});
check('S-03', 'Keine Inline-Event-Handler', () => {
  // Markup außerhalb des Skripts: jede Form (auch ohne Anführungszeichen, Review-Befund).
  const markup = html.slice(0, sStart) + html.slice(sEnd);
  const m1 = markup.match(/<[a-z][^>]*\son[a-z]{3,}\s*=/gi) || [];
  // Im Skript erzeugtes Markup (Strings): Tag mit on…=-Attribut, mit oder ohne Anführungszeichen.
  const m2 = script.match(/<[a-zA-Z][^<>'"`]*\son[a-z]{3,}\s*=/g) || [];
  const m3 = script.match(/\son[a-z]{3,}\s*=\s*\\?["']/g) || [];
  const all = m1.concat(m2, m3);
  if (all.length) fail(all.length + ' Fundstellen: ' + all.slice(0, 5).join(' '));
  return '0 Fundstellen';
});
check('S-04', 'Keine dynamische Code-Erzeugung', () => {
  const pats = [/\beval\s*\(/, /new\s+Function\s*\(/, /set(Timeout|Interval)\s*\(\s*['"`]/, /(href|src|location)\s*[=:]\s*['"`]javascript:/i, /\.innerHTML\s*=\s*[^;]*\bon[a-z]+=/i, /insertAdjacentHTML|document\.write\s*\(/];
  const hits = [];
  script.split('\n').forEach((l, i) => { if (/^\s*(\/\/|\*|\/\*)/.test(l)) return; pats.forEach(p => { if (p.test(l)) hits.push((i + 1) + ': ' + l.trim().slice(0, 90)); }); });
  if (hits.length) fail(hits.slice(0, 5).join(' | '));
  return 'keine';
});
check('S-05', 'Speicher-Schreibzugriffe nur über freigegebene Pfade', () => {
  const allowed = ['ENC_PREFIX+k', 'VAULT_KEY', 'q', 'STORAGE_KEY', 'PURGE_SIGNAL_KEY', 'TERMS_ACK_KEY', 'LOCK_SIGNAL_KEY'];
  const found = [...script.matchAll(/localStorage\.setItem\(\s*([^,]+),/g)].map(m => m[1].trim());
  const bad = found.filter(f => !allowed.includes(f));
  if (bad.length) fail('Nicht freigegebene Schreibzugriffe: ' + bad.join(', '));
  const sentinelOnly = [...script.matchAll(/localStorage\.setItem\(\s*STORAGE_KEY\s*,\s*([^)]+\))\)/g)].map(m => m[1]);
  if (sentinelOnly.some(v => !/legacySentinelText\(\)/.test(v))) fail('bcm_workbook_v1 darf nur den Platzhalter erhalten');
  if (/sessionStorage|document\.cookie|caches\.open/.test(script)) fail('Unerwarteter Speicherort (sessionStorage/Cookie/Cache API)');
  return found.length + ' Schreibstellen, alle freigegeben';
});
check('S-06', 'Syntax des App-Skripts', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bcm-static-')); const f = path.join(dir, 'app.js'); fs.writeFileSync(f, script);
  try { const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); if (r.status !== 0) fail(r.stderr.split('\n').slice(0, 4).join(' ')); return 'OK'; }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
check('S-07', 'Versionskonsistenz', () => {
  const v = (script.match(/const APP_VERSION = '([^']+)'/) || [])[1];
  const cl = (fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').match(/^## \[([^\]]+)\]/m) || [])[1];
  const badge = (fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').match(/version-([0-9][^-]*?)-/) || [])[1];
  const hb = (fs.readFileSync(path.join(ROOT, 'docs', 'handbook', 'README.md'), 'utf8').match(/\(Version ([^)]+)\)/) || [])[1];
  const set = new Set([v, cl, badge, hb].map(x => String(x).replace(/-rc.*$/i, '')));
  if (set.size !== 1) fail(`APP_VERSION=${v}, CHANGELOG=${cl}, README=${badge}, Handbuch=${hb}`);
  return v;
});
check('S-08', 'LF-Zeilenenden erzwungen', () => { const g = fs.readFileSync(path.join(ROOT, '.gitattributes'), 'utf8'); if (!/^bcm-starter-kit\.html\s+text\s+eol=lf/m.test(g)) fail('.gitattributes ohne eol=lf für bcm-starter-kit.html'); if (/\r\n/.test(html)) fail('Datei enthält CRLF'); return 'OK'; });
check('S-09', 'Keine externen Ressourcen im Markup', () => {
  const m = [...html.matchAll(/<(img|script|link|iframe|source|video|audio|embed|object)\b[^>]*\b(src|href)\s*=\s*["']https?:/gi)].map(x => x[0].slice(0, 80));
  if (m.length) fail(m.join(' | ')); return 'keine';
});

check('S-10', 'Handbuch-PDF aktuell', () => {
  const side = path.join(ROOT, 'docs', 'BCM-Starter-Kit_Benutzerhandbuch.sources.sha256');
  if (!fs.existsSync(side)) fail('Prüfsummendatei fehlt (node tools/docs/build-handbook-pdf.mjs)');
  const want = fs.readFileSync(side, 'utf8').split(/\s+/)[0], have = handbookSourcesHash(ROOT);
  if (want !== have) fail('Handbuch-Quellen geändert, PDF nicht neu erzeugt (node tools/docs/build-handbook-pdf.mjs)');
  return have.slice(0, 16);
});

for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.id} ${r.title}${r.d ? ' — ' + r.d.slice(0, 160) : ''}`);
const failed = results.filter(r => !r.ok).length;
console.log(`\nStatische Prüfungen: ${results.length - failed}/${results.length} bestanden`);
process.exit(failed ? 1 : 0);
