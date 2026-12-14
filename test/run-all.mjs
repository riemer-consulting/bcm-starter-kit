#!/usr/bin/env node
/**
 * Führt ALLE Prüfschritte der CI lokal aus (identische Befehle):
 *   1. statische Prüfungen            node test/static/checks.mjs
 *   2. Start-Regression (Chromium)    node test/regression-chrome-startup.mjs
 *   3. E2E-Suite Chromium             node test/e2e/suite.mjs --browser chromium [--legacy …]
 *   4. E2E-Suite WebKitGTK            xvfb-run node test/e2e/suite.mjs --browser webkitgtk
 *   5. Release-Artefakte bauen+prüfen node tools/release/build-release.mjs --verify
 * Ein Schritt, der nicht ausgeführt werden kann (z. B. WebKitGTK fehlt), wird als
 * NICHT AUSGEFÜHRT gemeldet und führt zu Exit-Code 1 — ein unvollständiger Lauf
 * gilt nie als bestanden. Ausnahme nur mit --allow-missing <schritt,…>.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const args = process.argv.slice(2);
const allowMissing = (args[args.indexOf('--allow-missing') + 1] || '').split(',');
const legacy = args.includes('--legacy') ? args[args.indexOf('--legacy') + 1] : (process.env.BCM_LEGACY_HTML || '');
const has = cmd => spawnSync('sh', ['-c', 'command -v ' + cmd], { encoding: 'utf8' }).status === 0;
const steps = [
  { id: 'static', cmd: [process.execPath, 'test/static/checks.mjs'] },
  { id: 'startup', cmd: [process.execPath, 'test/regression-chrome-startup.mjs'] },
  { id: 'e2e-chromium', cmd: [process.execPath, 'test/e2e/suite.mjs', '--browser', 'chromium', '--strict'].concat(legacy ? ['--legacy', legacy] : []), needs: () => legacy && fs.existsSync(legacy) ? null : 'Altversion v2.4.2 fehlt (--legacy <pfad> bzw. BCM_LEGACY_HTML) — T-25 wäre übersprungen' },
  { id: 'e2e-webkitgtk', cmd: ['xvfb-run', '-a', process.execPath, 'test/e2e/suite.mjs', '--browser', 'webkitgtk', '--strict'], needs: () => (has('WebKitWebDriver') && has('xvfb-run')) ? null : 'WebKitWebDriver/xvfb-run nicht installiert (apt-get install webkit2gtk-driver xvfb)' },
  { id: 'release', cmd: [process.execPath, 'tools/release/build-release.mjs', '--verify'] }
];
let failed = 0;
const summary = [];
for (const s of steps) {
  const missing = s.needs ? s.needs() : null;
  if (missing) { const ok = allowMissing.includes(s.id); summary.push(`${ok ? 'AUSGELASSEN (erlaubt)' : 'NICHT AUSGEFÜHRT'}  ${s.id}: ${missing}`); if (!ok) failed++; continue; }
  console.log(`\n===== ${s.id}: ${s.cmd.join(' ')}`);
  const r = spawnSync(s.cmd[0], s.cmd.slice(1), { cwd: ROOT, stdio: 'inherit' });
  summary.push(`${r.status === 0 ? 'BESTANDEN' : 'FEHLGESCHLAGEN'}  ${s.id}`);
  if (r.status !== 0) failed++;
}
console.log('\n===== Zusammenfassung');
summary.forEach(l => console.log(l));
console.log(failed ? `\n${failed} Schritt(e) nicht bestanden bzw. nicht ausgeführt — KEINE gültige Release-Validierung.` : '\nAlle Schritte bestanden.');
process.exit(failed ? 1 : 0);
