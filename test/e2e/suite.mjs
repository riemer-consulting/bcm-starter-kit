#!/usr/bin/env node
/**
 * E2E-/Sicherheits-/Regressionssuite BCM Starter Kit v2.5.0.
 * Testmatrix mit IDs: audit/16_TEST_COVERAGE_MATRIX.md (Abschnitt v2.5.0).
 *
 * Nutzung:
 *   node test/e2e/suite.mjs [--browser chromium|webkitgtk|all] [--only T-01,T-02]
 *                           [--legacy <pfad zu bcm-starter-kit.html v2.4.2>] [--report <datei.md>]
 * Exit-Code 0 nur, wenn KEIN Test fehlschlägt. Übersprungene Tests werden
 * ausgewiesen; mit --strict führt auch ein Überspringen zu Exit-Code 1.
 *
 * Alle Daten sind synthetisch (Demo-Workbook, Marker "SYNTH-…", Testpasswörter).
 * Externe Anfragen werden im Chromium-Treiber lokal beantwortet und gezählt.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { playwrightChromium, webkitGtk, tmpFile } from './drivers.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..', '..');
const APP = pathToFileURL(path.join(ROOT, 'bcm-starter-kit.html')).href;
const FOREIGN = pathToFileURL(path.join(ROOT, 'test', 'fixtures', 'fremde-datei.html')).href;
const DEMO = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples', 'demo-workbook.json'), 'utf8'));
const PW = 'Synthetisches-Test-Passwort-2026';
const PW2 = 'Neues-Synthetisches-Passwort-2027';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : d; };
const BROWSERS = (opt('--browser', 'chromium') === 'all' ? ['chromium', 'webkitgtk'] : [opt('--browser', 'chromium')]);
if (BROWSERS.some(b => !['chromium', 'webkitgtk'].includes(b))) { console.error('Unbekannter Browser: ' + BROWSERS.join(',') + ' (erlaubt: chromium, webkitgtk, all)'); process.exit(2); }
const ONLY = opt('--only', '') ? opt('--only', '').split(',') : null;
const LEGACY = opt('--legacy', process.env.BCM_LEGACY_HTML || '');
const REPORT = opt('--report', '');
const STRICT = args.includes('--strict');

const sleep = ms => new Promise(r => setTimeout(r, ms));
function assert(cond, msg, detail) { if (!cond) { const e = new Error(msg + (detail !== undefined ? ' [' + JSON.stringify(detail).slice(0, 300) + ']' : '')); throw e; } }
async function waitFor(d, fn, timeout = 20000, label = 'Bedingung') {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { try { if (await d.eval(fn)) return true; } catch (e) { } await sleep(150); }
  throw new Error('Zeitüberschreitung: ' + label);
}
// ---------- Seitenhelfer (laufen im Browser) ----------
const pg = {
  noDialogs: () => { window.confirm = () => true; window.alert = () => {}; window.prompt = () => 'LÖSCHEN'; window.print = () => {}; return true; },
  acceptTerms: () => { const g = document.getElementById('terms-gate-root'); if (g) App.acceptTerms(); return true; },
  title: () => { const t = document.getElementById('vault-title'); return t ? t.textContent : null; },
  setPw: (a, b) => { document.getElementById('vault-pw').value = a; document.getElementById('vault-pw2').value = b; return true; },
  // entsperrt UND fertig geladen (Migration/Schlüsselrotation abgeschlossen, Sperrbildschirm entfernt)
  unlocked: () => SecureStore.isUnlocked() && !VAULT_UI.busy && !document.getElementById('vault-gate'),
  dump: () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; },
  importObj: async (obj) => { const v = validateImportData(obj); if (!v.valid) throw new Error(v.errors.join(' ')); PENDING_IMPORT = v.normalizedData; await App.applyReplaceImport(); closeModal(); return STATE.processes.length; },
  flush: async () => { await flushAutosaveNow(); await SecureStore.flush(); return true; },
  onAttrs: () => Array.from(document.querySelectorAll('*')).filter(e => Array.from(e.attributes).some(a => /^on/i.test(a.name))).length
};
async function fresh(d) { await d.goto(APP); await sleep(500); await d.eval(pg.noDialogs); await d.eval(pg.acceptTerms); }
async function setup(d, pw = PW) {
  await d.eval(pg.setPw, pw, pw);
  await d.eval(() => { App.vaultSetup(); return true; });
  await waitFor(d, pg.unlocked, 20000, 'Entsperrt nach Einrichtung');
}
async function unlock(d, pw = PW) {
  await d.eval(pw => { document.getElementById('vault-unlock-pw').value = pw; App.vaultUnlock(); return true; }, pw);
  await waitFor(d, pg.unlocked, 20000, 'Entsperrt');
  await sleep(300);
}
async function reload(d) { await d.reload(); await sleep(600); await d.eval(pg.noDialogs); }
async function withDemo(d, marker) {
  const wb = JSON.parse(JSON.stringify(DEMO)); wb.processes[0].steckbrief.name = marker;
  await d.eval(pg.importObj, wb); await d.eval(pg.flush);
}
const PLAIN_MARKERS = ['SYNTH-', 'Wareneingang', 'Einkauf', 'Kommissionierung', '"processes"', 'steckbrief'];
function plaintextHits(dump) { const hits = []; for (const [k, v] of Object.entries(dump)) for (const m of PLAIN_MARKERS) if (String(v).includes(m)) hits.push(k + ':' + m); return hits; }

// ---------- Szenarien ----------
const S = [];
const T = (id, title, browsers, run) => S.push({ id, title, browsers, run });
const BOTH = ['chromium', 'webkitgtk'], CHR = ['chromium'];

T('T-01', 'Neuinstallation ohne Daten: Einrichtungsbildschirm, keine Daten gespeichert', BOTH, async d => {
  await fresh(d);
  assert(await d.eval(pg.title) === 'Datenschutz einrichten', 'Einrichtungsbildschirm erwartet', await d.eval(pg.title));
  assert(await d.eval(() => !document.getElementById('boot-fail')), 'Startfehler-Hinweis sichtbar (Skript blockiert?)');
  const keys = Object.keys(await d.eval(pg.dump)).filter(k => k.startsWith('bcm_') && !k.startsWith('bcm_terms_ack'));
  assert(keys.length === 0, 'Vor der Einrichtung dürfen keine Daten gespeichert sein', keys);
});
T('T-02', 'Ersteinrichtung: Passwortregeln, Einrichtung, Persistenz über Neuladen', BOTH, async d => {
  await fresh(d);
  await d.eval(pg.setPw, 'kurz', 'kurz'); await d.eval(() => { App.vaultSetup(); return true; }); await sleep(300);
  assert(!(await d.eval(pg.unlocked)), 'Zu kurzes Passwort darf nicht akzeptiert werden');
  await d.eval(pg.setPw, PW, PW + 'x'); await d.eval(() => { App.vaultSetup(); return true; }); await sleep(300);
  assert(!(await d.eval(pg.unlocked)), 'Abweichende Wiederholung darf nicht akzeptiert werden');
  await setup(d);
  await withDemo(d, 'SYNTH-MARKER-T02');
  await reload(d);
  assert(await d.eval(pg.title) === 'Gesperrt', 'Nach Neuladen muss gesperrt sein');
  assert(!(await d.eval(() => document.body.innerText.includes('SYNTH-MARKER'))), 'Daten im gesperrten DOM sichtbar');
  await unlock(d);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-MARKER-T02', 'Daten nach Entsperren nicht vollständig');
});
T('T-03', 'Kein Klartext im dauerhaften Speicher (Arbeitsstand, Sicherungen, Versionen, Recovery, Einstellungen)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T03');
  await d.eval(async () => { await createVersion('Test', 'SYNTH-Version', 'manual'); createAutoBackup('test'); stashRecoverySnapshot('SYNTH-RECOVERY-ROH', 'parse-error'); App.setAutoLockMinutes(30); closeModal(); await flushAutosaveNow(); await SecureStore.flush(); return true; });
  const dump = await d.eval(pg.dump);
  assert(plaintextHits(dump).length === 0, 'Klartext im Speicher gefunden', plaintextHits(dump));
  const allowed = k => /^bcm_(vault_v1|terms_ack_v[\d.]+|enc_[A-Za-z0-9_]+|workbook_v1)$/.test(k);
  assert(Object.keys(dump).filter(k => k.startsWith('bcm_')).every(allowed), 'Unerwartete Speicherschlüssel', Object.keys(dump));
  assert(!dump.bcm_workbook_v1 || /bcmEncryptedStore/.test(dump.bcm_workbook_v1), 'bcm_workbook_v1 darf nur der Platzhalter sein');
  const v = JSON.parse(dump.bcm_vault_v1);
  assert(v.wrap && v.kdf && !('dek' in v) && !('key' in v) && !('password' in v), 'Tresor-Datensatz enthält mehr als den umhüllten Schlüssel', Object.keys(v));
});
T('T-04', 'Fremde lokale HTML-Datei kann aus dem gemeinsamen Speicher keine BCM-Daten lesen', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T04');
  // Chromium übernimmt Schreibvorgänge asynchron in den prozessübergreifenden Speicher;
  // bis zu drei Versuche, damit der Testaufbau nicht vom Timing abhängt.
  let r = null;
  for (let i = 0; i < 3; i++) { await sleep(400 * (i + 1)); await d.goto(FOREIGN); await sleep(300); r = await d.eval(() => window.__fremd); if (r && r.keys.includes('bcm_vault_v1')) break; }
  assert(r && r.keys.includes('bcm_vault_v1'), 'Testaufbau: fremde Datei sieht den gemeinsamen Speicher nicht (Ursprung getrennt?)', r && r.keys);
  assert(r.plaintextHits.length === 0 && r.parsedWorkbooks === 0, 'Fremde Datei konnte BCM-Daten lesen', r);
});
T('T-05', 'Falsches Passwort: keine Freigabe, Verzögerung ab dem 3. Fehlversuch', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T05'); await reload(d);
  for (let i = 0; i < 3; i++) { await d.eval(() => { document.getElementById('vault-unlock-pw').value = 'falsches-passwort-xyz'; App.vaultUnlock(); return true; }); await waitFor(d, () => !VAULT_UI.busy, 20000); }
  assert(!(await d.eval(pg.unlocked)), 'Falsches Passwort hat entsperrt');
  assert(await d.eval(() => VAULT_UI.retryAt > Date.now()), 'Keine Verzögerung nach 3 Fehlversuchen');
  assert(await d.eval(() => STATE.processes.length === 0 && !document.body.innerText.includes('SYNTH')), 'Daten trotz falschem Passwort sichtbar');
});
T('T-06', 'Passwortwechsel: altes Passwort ungültig, neues gültig, Daten unverändert', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T06');
  await d.eval((o, n) => { App.openChangePassword(); document.getElementById('vault-old-pw').value = o; document.getElementById('vault-pw').value = n; document.getElementById('vault-pw2').value = n; App.confirmChangePassword(); return true; }, PW, PW2);
  await waitFor(d, () => !document.querySelector('.modal'), 20000, 'Dialog schließt nach Passwortwechsel');
  await d.eval(async () => { await App.lockNow(); return true; });
  await d.eval(pw => { document.getElementById('vault-unlock-pw').value = pw; App.vaultUnlock(); return true; }, PW); await waitFor(d, () => !VAULT_UI.busy, 20000);
  assert(!(await d.eval(pg.unlocked)), 'Altes Passwort entsperrt noch');
  await unlock(d, PW2);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-MARKER-T06', 'Daten nach Passwortwechsel verändert');
});
T('T-07', 'Manipulierter Speicherstand wird erkannt, nicht geladen, in Quarantäne erhalten', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T07');
  const tampered = await d.eval(() => { const env = JSON.parse(localStorage.getItem('bcm_enc_workbook')); const c = env.ct; env.ct = (c[10] === 'A' ? 'B' : 'A') + c.slice(1, 10) + c.slice(10); env.ct = c.slice(0, 20) + (c[20] === 'Q' ? 'R' : 'Q') + c.slice(21); const s = JSON.stringify(env); localStorage.setItem('bcm_enc_workbook', s); return s; });
  await reload(d); await unlock(d);
  assert(await d.eval(() => STATE.processes.length === 0), 'Manipulierter Arbeitsstand wurde geladen');
  assert(await d.eval(() => !!document.querySelector('.modal') && document.querySelector('.modal').innerText.includes('verändert oder sind beschädigt')), 'Kein Integritätshinweis');
  const q = await d.eval(() => listQuarantine().map(k => localStorage.getItem(k)));
  assert(q.length === 1 && q[0] === tampered, 'Manipulierter Chiffretext nicht unverändert in Quarantäne');
  // Tresor-Datensatz manipuliert -> kein Entsperren, kein Absturz
  await d.eval(() => { const v = JSON.parse(localStorage.getItem('bcm_vault_v1')); v.wrap.data = v.wrap.data.slice(0, -4) + 'AAAA'; localStorage.setItem('bcm_vault_v1', JSON.stringify(v)); return true; });
  await reload(d);
  await d.eval(pw => { document.getElementById('vault-unlock-pw').value = pw; App.vaultUnlock(); return true; }, PW); await waitFor(d, () => !VAULT_UI.busy, 20000);
  assert(!(await d.eval(pg.unlocked)), 'Veränderter Schlüsseldatensatz entsperrt');
  await d.eval(() => { localStorage.setItem('bcm_vault_v1', '{kaputt'); return true; }); await reload(d);
  assert(await d.eval(pg.title) === 'Schlüsseldaten nicht lesbar', 'Beschädigter Schlüsseldatensatz nicht erkannt', await d.eval(pg.title));
});
function legacyPayload(marker) {
  const wb = JSON.parse(JSON.stringify(DEMO)); wb.processes[0].steckbrief.name = marker;
  const backup = { createdAt: new Date().toISOString(), reason: 'interval', appVersion: '2.4.2', schemaVersion: wb.schemaVersion, snapshot: wb };
  return { bcm_workbook_v1: JSON.stringify(wb), bcm_autobackup_1: JSON.stringify(backup), ['bcm_workbook_recovery_' + 1700000000000]: '{"kaputt": SYNTH-ROH' };
}
T('T-08', 'Migration v2.4.2 → v2.5.0 (Arbeitsstand, Sicherung, Recovery): verschlüsseln, prüfen, Klartext entfernen', BOTH, async d => {
  await fresh(d);
  await d.eval(p => { Object.entries(p).forEach(([k, v]) => localStorage.setItem(k, v)); return true; }, legacyPayload('SYNTH-ALT-T08'));
  await reload(d);
  assert(await d.eval(pg.title) === 'Ihre Daten werden jetzt verschlüsselt', 'Migrationsbildschirm erwartet', await d.eval(pg.title));
  await d.eval(pg.setPw, PW, PW); await d.eval(() => { App.vaultMigrate(); return true; });
  await waitFor(d, pg.unlocked, 30000, 'Migration');
  await sleep(500);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-ALT-T08', 'Arbeitsstand nach Migration falsch');
  assert(await d.eval(() => listAutoBackups().length >= 1 && listRecoverySnapshots().length >= 1), 'Sicherung/Recovery nicht übernommen');
  const dump = await d.eval(pg.dump);
  assert(plaintextHits(dump).length === 0, 'Klartext nach Migration vorhanden', plaintextHits(dump));
  assert(JSON.parse(dump.bcm_vault_v1).migration === 'done' && /bcmEncryptedStore/.test(dump.bcm_workbook_v1), 'Migrationsstatus/Platzhalter falsch');
});
T('T-09', 'Abbruch der Migration: kein Datenverlust, Fortsetzung nach Neustart, nie als erfolgreich gemeldet', BOTH, async d => {
  await fresh(d);
  await d.eval(p => { Object.entries(p).forEach(([k, v]) => localStorage.setItem(k, v)); return true; }, legacyPayload('SYNTH-ABBRUCH-T09'));
  await reload(d);
  await d.eval(pg.setPw, PW, PW); await d.eval(() => { App.vaultMigrate({ abortAfterEncrypt: true }); return true; });
  await waitFor(d, () => !VAULT_UI.busy && !!VAULT_UI.message, 30000, 'Abbruchmeldung');
  assert(!(await d.eval(pg.unlocked)), 'Nach Abbruch darf die App nicht als entsperrt/erfolgreich gelten');
  assert(await d.eval(() => VAULT_UI.message.includes('NICHT abgeschlossen')), 'Keine eindeutige Fehlermeldung');
  assert((await d.eval(pg.dump)).bcm_workbook_v1.includes('SYNTH-ABBRUCH-T09'), 'Daten nach Abbruch verloren');
  await reload(d);
  assert(await d.eval(() => VAULT_UI.migrationPending), 'Fortsetzung nicht erkannt');
  await unlock(d);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-ABBRUCH-T09', 'Fortgesetzte Migration unvollständig');
  assert(plaintextHits(await d.eval(pg.dump)).length === 0, 'Klartext nach Fortsetzung vorhanden');
});
T('T-10', 'Automatische Sperre nach Inaktivität', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T10');
  // Review-Befund: wirklich UNGESPEICHERTE Änderung (Autosave noch ausstehend) vor der Sperre.
  await d.eval(() => { STATE.processes[0].steckbrief.name = 'SYNTH-UNGESPEICHERT-T10'; autosave(); LAST_ACTIVITY_AT = Date.now() - (AUTOLOCK_MINUTES * 60000 + 2000); return true; });
  await waitFor(d, () => !SecureStore.isUnlocked(), 5000, 'Automatische Sperre');
  assert(await d.eval(() => STATE.processes.length === 0 && !document.body.innerText.includes('SYNTH-')), 'Daten nach Sperre noch sichtbar');
  await unlock(d);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-UNGESPEICHERT-T10', 'Ungespeicherte Änderungen vor Sperre verloren');
});
T('T-11', 'Abbruch einer Speicherung (Speicher voll): Fehler sichtbar, kein Klartext, spätere Speicherung klappt', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T11');
  await d.eval(() => { window.__origSet = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('bcm_enc_')) { const e = new Error('QuotaExceededError (simuliert)'); e.name = 'QuotaExceededError'; throw e; } return window.__origSet.call(this, k, v); }; STATE.processes[0].steckbrief.name = 'SYNTH-NEU-T11'; autosave(); return true; });
  await sleep(1500);
  assert(await d.eval(() => SAVE_STATUS.browser === 'error'), 'Speicherfehler nicht gemeldet');
  assert(plaintextHits(await d.eval(pg.dump)).length === 0, 'Bei Speicherfehler Klartext geschrieben');
  await d.eval(async () => { Storage.prototype.setItem = window.__origSet; autosave(); await flushAutosaveNow(); await SecureStore.flush(); return true; });
  await reload(d); await unlock(d);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-NEU-T11', 'Spätere Speicherung nicht wirksam');
});
T('T-12', 'Bereinigung (PRIV-01): danach keinerlei Daten und keine Schlüsseldaten', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T12');
  await d.eval(() => { createAutoBackup('test'); return true; }); await d.eval(pg.flush);
  await d.eval(() => { App.handoffCleanOnly(true); return true; }); await sleep(600);
  const keys = Object.keys(await d.eval(pg.dump)).filter(k => k.startsWith('bcm_'));
  assert(keys.length === 0, 'Nach Bereinigung verbleiben Schlüssel', keys);
  assert(await d.eval(pg.title) === 'Datenschutz einrichten', 'Nach Bereinigung muss die Einrichtung erscheinen');
});
T('T-13', 'Versionswiederherstellung; manipulierter Snapshot mit externer Logo-URL (PRIV-02)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T13');
  await d.eval(async () => { await createVersion('Test', 'v-a', 'manual'); STATE.processes[0].steckbrief.name = 'SYNTH-GEAENDERT'; autosave(); await flushAutosaveNow(); return true; });
  await d.eval(async () => { await restoreVersion(STATE.versions[STATE.versions.length - 1].nr); return true; });
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-MARKER-T13', 'Version nicht wiederhergestellt');
  // manipulierter Snapshot
  await d.eval(async () => { const v = STATE.versions[0]; const snap = JSON.parse(v.snapshot); snap.meta.logoData = ''; snap.meta.logoUrl = 'https://tracker.example.com/t13.png'; v.snapshot = JSON.stringify(snap); await restoreVersion(v.nr); return true; });
  assert(await d.eval(() => STATE.meta.logoUrl) === '', 'Externe Logo-URL aus Snapshot übernommen');
  if (d.external) assert(!d.external.some(u => u.includes('tracker.example.com')), 'Externer Abruf erfolgt', d.external);
});
T('T-14', 'Präparierte Workbook-Datei (SEC-XSS-01, Fuzz): keine Ausführung, keine on*-Attribute, Werte bleiben Daten', BOTH, async d => {
  await fresh(d); await setup(d);
  const M = 'window.__xss=(window.__xss||0)+1';
  const P = ["A&#39;);" + M + ";//", "B&apos;);" + M + ";//", "C\"><img src=x onerror=\"" + M + "\">", "D</textarea><svg onload=" + M + ">", "E');" + M + ";//", "javascript:" + M, "F\" data-on-click='[[\"go\",\"x\"]]'"];
  const wb = JSON.parse(JSON.stringify(DEMO)); let i = 0;
  const poison = o => { if (Array.isArray(o)) o.forEach((v, k) => { if (typeof v === 'string') o[k] = P[i++ % P.length]; else poison(v); }); else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (typeof o[k] === 'string' && !/^(id|schemaVersion|datum|date|createdAt|updatedAt|termin|logoData|accent|prozessId)$/i.test(k)) o[k] = P[i++ % P.length]; else poison(o[k]); } };
  poison(wb); wb.resources.forEach(r => { r.singlePointOfFailure = true; r.alternative = 'nein'; });
  await d.eval(pg.importObj, wb);
  const r = await d.eval(async () => {
    const routes = ['dashboard', 'massnahmen', 'reviews', 'quality', 'parkplatz', 'timeline', 'cluster', 'versions', 'summary', 'settings'];
    let onAttrs = 0, actions = 0, badJson = 0;
    const scan = () => document.querySelectorAll('*').forEach(e => { for (const a of e.attributes) { if (/^on/i.test(a.name)) onAttrs++; if (a.name.startsWith('data-on-')) { actions++; try { JSON.parse(a.value); } catch (x) { badJson++; } } } });
    for (const rt of routes) { go(rt); scan(); }
    for (const t of ['steckbrief', 'sixty', 'bia', 'minfaehigkeit', 'ressourcen', 'notbetrieb', 'resilienz', 'massnahmen']) { go('process', STATE.processes[0].id, t); scan(); }
    go('quality'); document.querySelectorAll('[data-on-click]').forEach(b => { if (/qualityFindingToMassnahme/.test(b.getAttribute('data-on-click'))) { b.click(); const c = document.querySelector('.modal [data-on-click*="confirmQualityFindingToMassnahme"]'); if (c) c.click(); } });
    await new Promise(r => setTimeout(r, 300));
    return { onAttrs, actions, badJson, xss: window.__xss || 0 };
  });
  assert(r.onAttrs === 0 && r.badJson === 0 && r.xss === 0 && r.actions > 500, 'Injektion oder fehlerhafte Aktionsdaten', r);
});
T('T-15', 'CSP wirksam: Inline-Handler, injizierte Skripte, javascript:, fetch, http-Bilder blockiert; eval in Seitenskript blockiert', BOTH, async d => {
  await fresh(d); await setup(d);
  const r = await d.eval(async () => {
    window.__v = []; document.addEventListener('securitypolicyviolation', e => window.__v.push(e.violatedDirective));
    const box = document.createElement('div');
    box.innerHTML = '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" on' + 'load="window.__h1=1"><button id="t15b" on' + 'click="window.__h2=1">x</button>'; document.body.appendChild(box);
    document.getElementById('t15b').click();
    const s = document.createElement('script'); s.textContent = 'window.__h3=1'; document.body.appendChild(s);
    const a = document.createElement('a'); a.href = 'javascript:window.__h4=1'; document.body.appendChild(a); a.click();
    const f = await fetch('https://example.com/t15').then(() => 'erlaubt', () => 'blockiert');
    const im = new Image(); im.src = 'http://example.com/t15.png';
    await new Promise(r => setTimeout(r, 500));
    const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
    return { h: [window.__h1, window.__h2, window.__h3, window.__h4].filter(Boolean).length, fetch: f, v: window.__v, meta };
  });
  assert(r.h === 0, 'Injizierter Code wurde ausgeführt', r);
  assert(Array.isArray(r.v) ? r.v.length >= 3 : true, 'CSP-Verletzungen wurden nicht gemeldet', r.v);
  // Die absichtlich provozierten Verletzungen erscheinen als Konsolenmeldung — erwartet, kein Seitenfehler.
  for (let i = d.errors.length - 1; i >= 0; i--) if (/Content Security Policy/i.test(d.errors[i])) d.errors.splice(i, 1);
  assert(r.fetch === 'blockiert', 'fetch nach extern nicht blockiert', r);
  assert(!/unsafe-inline[^;]*;/.test(r.meta.split('script-src')[1].split(';')[0] + ';') && !/unsafe-eval/.test(r.meta), 'script-src enthält unsafe-inline/unsafe-eval', r.meta);
  // eval-Probe: eigene Seite mit IDENTISCHER Richtlinie (eigener Skript-Hash), eval aus Seitenskript
  const { createHash } = await import('node:crypto');
  const probe = "window.__probe = (function(){ var r = {}; try { eval('1'); r.eval = 'ausgeführt'; } catch (e) { r.eval = 'blockiert'; } try { new Function('return 1')(); r.fn = 'ausgeführt'; } catch (e) { r.fn = 'blockiert'; } try { setTimeout('window.__st=1', 0); } catch (e) {} return r; })(); document.title = JSON.stringify(window.__probe);";
  const hash = 'sha256-' + createHash('sha256').update(probe).digest('base64');
  const policy = r.meta.replace(/script-src '[^']+'/, "script-src '" + hash + "'");
  const f = tmpFile('csp-probe.html', '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '"></head><body><script>' + probe + '</script></body></html>');
  await d.goto(pathToFileURL(f).href); await sleep(400);
  const pr = await d.eval(() => ({ probe: window.__probe, st: window.__st || 0 }));
  assert(pr.probe && pr.probe.eval === 'blockiert' && pr.probe.fn === 'blockiert' && pr.st === 0, 'eval/new Function/setTimeout(string) nicht blockiert', pr);
  for (let i = d.errors.length - 1; i >= 0; i--) if (/Content Security Policy|unsafe-eval/i.test(d.errors[i])) d.errors.splice(i, 1);
});
T('T-16', 'Funktionaler Durchlauf: alle Bedienelemente aller Ansichten anklickbar, keine Fehler, keine on*-Attribute', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T16');
  const r = await d.eval(async () => {
    const errs = []; window.addEventListener('error', e => errs.push(e.message));
    const origErr = console.error; console.error = (...a) => { errs.push(a.join(' ')); origErr.apply(console, a); };
    const ctxs = ['dashboard', 'massnahmen', 'reviews', 'quality', 'parkplatz', 'timeline', 'cluster', 'versions', 'summary', 'settings'].map(r => [r]).concat(['steckbrief', 'sixty', 'bia', 'minfaehigkeit', 'ressourcen', 'notbetrieb', 'resilienz', 'massnahmen'].map(t => ['process', t]));
    const SKIP = /delete|remove|Delete|handoff|clearLogo|disconnect|confirmRestore|restoreAutoBackup|loadSampleData|deleteAutoBackup|mergeResources|lockNow|openFromFile|saveAsNewFile|saveToFile|vaultReset/;
    const nav = c => { try { closeModal(); } catch (e) { } document.querySelectorAll('.overlay,#gf-overlay,#workshop-overlay,#prio-overlay,.cp-backdrop').forEach(e => e.remove()); if (c[0] === 'process') go('process', STATE.processes[0].id, c[1]); else go(c[0]); };
    let clicks = 0, onAttrs = 0;
    for (const c of ctxs) {
      nav(c); const n = document.querySelectorAll('#app [data-on-click]').length;
      onAttrs += Array.from(document.querySelectorAll('*')).filter(e => Array.from(e.attributes).some(a => /^on/i.test(a.name))).length;
      for (let i = 0; i < n; i++) { nav(c); const el = document.querySelectorAll('#app [data-on-click]')[i]; if (!el || SKIP.test(el.getAttribute('data-on-click'))) continue; el.click(); clicks++; await new Promise(r => setTimeout(r, 5)); }
      nav(c); document.querySelectorAll('#app [data-on-change],#app [data-on-input]').forEach(el => { if (el.type !== 'file') ['input', 'change'].forEach(ev => { if (el.hasAttribute('data-on-' + ev)) el.dispatchEvent(new Event(ev, { bubbles: true })); }); });
    }
    console.error = origErr;
    return { clicks, onAttrs, errs: errs.slice(0, 5), errCount: errs.length };
  });
  assert(r.clicks > 700 && r.onAttrs === 0 && r.errCount === 0, 'Funktionale Regression', r);
});
T('T-17', 'Integrierte Selbstprüfung vollständig bestanden', BOTH, async d => {
  await fresh(d);
  const r = await d.eval(async () => { const x = await runSelfTests(); return { p: x.passed, t: x.total, f: x.results.filter(y => !y.passed).map(y => y.name + ': ' + y.message) }; });
  assert(r.p === r.t && r.t >= 140, 'Selbsttest nicht vollständig bestanden', r);
});
T('T-18', 'Import einer älteren Workbook-Datei (Schema 1) über den Dateidialog', CHR, async d => {
  await fresh(d); await setup(d);
  const old = JSON.parse(JSON.stringify(DEMO)); old.schemaVersion = 1; old.processes[0].steckbrief.name = 'SYNTH-SCHEMA1';
  const f = tmpFile('alt-schema1.json', JSON.stringify(old));
  await d.eval(() => { App.openImport(); return true; });
  const [fc] = await Promise.all([d.page.waitForEvent('filechooser'), d.page.click('#import-file')]);
  await fc.setFiles(f);
  await d.page.click('.modal button.btn-primary'); await sleep(1500);
  assert(await d.eval(() => STATE.processes.some(p => p.steckbrief.name === 'SYNTH-SCHEMA1') && STATE.schemaVersion === CURRENT_SCHEMA_VERSION), 'Ältere Datei nicht korrekt importiert/migriert');
});
T('T-19', 'Mehrere Tabs: Konfliktanzeige, Sperren sperrt alle Tabs, Bereinigung kann nicht durch zweiten Tab rückgängig gemacht werden', CHR, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-MARKER-T19');
  const b = await d.newTab(); await b.goto(APP); await sleep(500); await b.eval(pg.noDialogs); await unlock(b);
  await b.eval(async () => { STATE.processes[0].steckbrief.name = 'SYNTH-TAB-B'; autosave(); await flushAutosaveNow(); return true; }); await sleep(800);
  assert(await d.eval(() => !!TAB_CONFLICT), 'Tab A erkennt den Schreibvorgang von Tab B nicht');
  await d.eval(async () => { await App.adoptForeignTabState(); return true; });
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-TAB-B', 'Fremder Stand nicht übernommen');
  await d.eval(async () => { await App.lockNow(); return true; }); await sleep(800);
  assert(!(await b.eval(pg.unlocked)), 'Sperren in Tab A hat Tab B nicht gesperrt');
  await unlock(d); await unlock(b);
  await d.eval(() => { App.handoffCleanOnly(true); return true; }); await sleep(1500);
  await b.eval(() => { try { autosave(); createAutoBackup('test'); } catch (e) { } return true; }).catch(() => {}); await sleep(800);
  assert(plaintextHits(await d.eval(pg.dump)).length === 0 && Object.keys(await d.eval(pg.dump)).filter(k => k.startsWith('bcm_enc_')).length === 0, 'Zweiter Tab hat Daten zurückgeschrieben');
});
T('T-20', 'Browser-Neustart (persistentes Profil): gesperrt, Entsperren liefert Daten', CHR, async (d, ctx) => {
  await d.close();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bcm-profil-'));
  let x = await playwrightChromium({ userDataDir: dir });
  await fresh(x); await setup(x); await withDemo(x, 'SYNTH-NEUSTART'); await x.close();
  x = await playwrightChromium({ userDataDir: dir });
  try {
    await x.goto(APP); await sleep(600); await x.eval(pg.noDialogs);
    assert(await x.eval(pg.title) === 'Gesperrt', 'Nach Browser-Neustart nicht gesperrt');
    await unlock(x);
    assert(await x.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-NEUSTART', 'Daten nach Neustart nicht verfügbar');
  } finally { await x.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  ctx.closed = true;
});
T('T-21', 'Offline: vollständiger Arbeitsablauf ohne einen einzigen Netzwerkzugriff', CHR, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-OFFLINE');
  await d.eval(async () => { for (const r of ['dashboard', 'quality', 'summary', 'settings', 'versions']) go(r); buildPrintRoot('vollstaendig', STATE.processes[0].id); await App.lockNow(); return true; });
  await reload(d); await unlock(d);
  assert(d.external.length === 0, 'Netzwerkzugriffe festgestellt', d.external);
});
T('T-22', 'Export/Import: unverschlüsselter Export gekennzeichnet, verschlüsselter Export → Import Roundtrip, CSV neutralisiert', CHR, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-EXPORT');
  await d.eval(() => { STATE.massnahmen[0].titel = '=HYPERLINK("https://example.com","x")'; return true; });
  const [dl1] = await Promise.all([d.page.waitForEvent('download'), d.eval(() => { App.exportJson(); return true; })]);
  assert(/UNVERSCHLUESSELT\.json$/.test(dl1.suggestedFilename()), 'Unverschlüsselter Export nicht gekennzeichnet', dl1.suggestedFilename());
  const [dl2] = await Promise.all([d.page.waitForEvent('download'), d.eval(() => { App.exportMassnahmenCsv(); return true; })]);
  assert(fs.readFileSync(await dl2.path(), 'utf8').includes(`"'=HYPERLINK(`), 'CSV nicht neutralisiert');
  const [dl3] = await Promise.all([d.page.waitForEvent('download'), d.eval(pw => { App.openExportEncrypted(); document.getElementById('enc-export-pw').value = pw; document.getElementById('enc-export-pw2').value = pw; App.confirmExportEncrypted(); return true; }, PW2)]);
  const encFile = await dl3.path(); const encText = fs.readFileSync(encFile, 'utf8');
  assert(!encText.includes('SYNTH-EXPORT'), 'Verschlüsselter Export enthält Klartext');
  await d.eval(() => { STATE.processes[0].steckbrief.name = 'SYNTH-VERAENDERT'; return true; });
  const f = tmpFile('verschluesselt.json', encText);
  await d.eval(() => { App.openImportEncrypted(); return true; });
  await d.page.setInputFiles('#enc-import-file', f); await d.page.fill('#enc-import-pw', PW2);
  await d.eval(() => { App.confirmImportEncrypted(); return true; }); await sleep(2500);
  await d.eval(async () => { const b = document.querySelector('.modal [data-on-click*="ersetzen"]'); if (b) b.click(); await new Promise(r => setTimeout(r, 800)); return true; });
  assert(await d.eval(() => STATE.processes.some(p => p.steckbrief.name === 'SYNTH-EXPORT')), 'Verschlüsselter Import liefert nicht den exportierten Stand');
  // Export bei gesperrter Anwendung: kein Download
  await d.eval(async () => { await App.lockNow(); return true; });
  let downloaded = false; d.page.once('download', () => { downloaded = true; });
  await d.eval(() => { App.exportJson(); App.exportMassnahmenCsv(); return true; }); await sleep(800);
  assert(!downloaded, 'Export im gesperrten Zustand möglich');
});
T('T-23', 'Fehlerhafter Download bei „Erst sichern, dann bereinigen“: deutliche Warnung, Abbruch löscht nichts', CHR, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-DOWNLOAD');
  let promptText = '';
  await d.eval(() => { window.prompt = m => { window.__promptText = m; return null; }; return true; });
  d.page.once('download', dl => dl.cancel().catch(() => {}));
  await d.eval(() => { App.handoffExportThenClean(); return true; }); await sleep(1500);
  promptText = await d.eval(() => window.__promptText || '');
  assert(/vollständig heruntergeladen/.test(promptText), 'Keine Warnung zur Prüfung des Downloads', promptText);
  assert(await d.eval(() => SecureStore.isUnlocked() && STATE.processes.length > 0) && Object.keys(await d.eval(pg.dump)).includes('bcm_enc_workbook'), 'Abbruch hat Daten gelöscht');
});
T('T-24', 'Logo: keine Netzabrufe (auch nicht für https-Adressen), Hinweis bei Altwert, hochgeladenes Logo (data:) angezeigt', CHR, async d => {
  await fresh(d); await setup(d);
  await d.eval(() => { STATE.meta.logoData = ''; STATE.meta.logoUrl = 'https://logo.example.com/l.png'; render(); go('settings'); return true; }); await sleep(600);
  assert(!d.external.some(u => u.includes('logo.example.com')), 'Logo-Adresse wurde aus dem Netz angefordert', d.external);
  assert(await d.eval(() => document.body.innerText.includes('wird nicht mehr geladen')), 'Kein Hinweis zur früheren Logo-Adresse');
  await d.eval(() => { STATE.meta.logoData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='; render(); return true; }); await sleep(400);
  assert(await d.eval(() => Array.from(document.querySelectorAll('img')).some(i => i.src.startsWith('data:image/png') && i.naturalWidth > 0)), 'Hochgeladenes Logo nicht angezeigt');
});
T('T-25', 'Ältere Version (echte v2.4.2-Datei): Migration, Koexistenz, paralleles Klartext-Schreiben wird übernommen', CHR, async d => {
  if (!LEGACY || !fs.existsSync(LEGACY)) return 'SKIP: --legacy <v2.4.2-Datei> nicht angegeben';
  const OLD = pathToFileURL(LEGACY).href;
  await d.goto(OLD); await sleep(600); await d.eval(() => { window.confirm = () => true; try { App.acceptTerms(); } catch (e) { } return true; });
  await d.eval(o => { const v = validateImportData(o); PENDING_IMPORT = v.normalizedData; App.applyReplaceImport(); STATE.processes[0].steckbrief.name = 'SYNTH-ECHT-ALT'; autosave(); createAutoBackup('test'); return true; }, DEMO);
  await sleep(1200);
  await d.goto(APP); await sleep(500); await d.eval(pg.noDialogs);
  await d.eval(pg.setPw, PW, PW); await d.eval(() => { App.vaultMigrate(); return true; }); await waitFor(d, pg.unlocked, 30000, 'Migration');
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-ECHT-ALT', 'Echte Altdaten nicht migriert');
  const o2 = await d.newTab(); await o2.goto(OLD); await sleep(800);
  assert(await o2.eval(() => !!document.querySelector('.modal') && document.querySelector('.modal').innerText.includes('neueren Version')), 'Alte Version öffnet nach Migration nicht den Hinweis');
  await o2.eval(() => { closeModal(); STATE.processes.push(newProcess('SYNTH-ALTTAB')); autosave(); return true; }); await sleep(2000);
  assert(plaintextHits(await d.eval(pg.dump)).length === 0, 'Klartext der alten Version bleibt liegen', plaintextHits(await d.eval(pg.dump)));
});

// ---------- Runner ----------
// ---------- Review-Nachtests (audit/26_INDEPENDENT_REVIEW_V250.md) ----------
const lockAndWait = async d => { await d.eval(() => { lockVault('manual'); return true; }); await waitFor(d, () => !SecureStore.isUnlocked(), 10000, 'gesperrt'); };
T('T-26', 'Fremde Datei: gefälschtes Migrations-Flag + Klartext ersetzt weder Arbeitsstand noch Sicherungen (RT-P0/CR-P1-1)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-ORIGINAL-T26');
  await lockAndWait(d);
  await d.eval(p => { const v = JSON.parse(localStorage.getItem('bcm_vault_v1')); v.migration = 'pending'; localStorage.setItem('bcm_vault_v1', JSON.stringify(v)); Object.entries(p).forEach(([k, val]) => localStorage.setItem(k, val)); return true; }, legacyPayload('SYNTH-ANGREIFER-T26'));
  await reload(d); await unlock(d); await sleep(500);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-ORIGINAL-T26', 'Arbeitsstand wurde durch fremde Daten ersetzt', await d.eval(() => STATE.processes[0].steckbrief.name));
  assert(await d.eval(() => listAutoBackups().every(b => !JSON.stringify(b).includes('SYNTH-ANGREIFER'))), 'Sicherungen durch fremde Daten überschrieben');
  assert(await d.eval(() => listRecoverySnapshots().some(r => String(SecureStore.get(r.key)).includes('SYNTH-ANGREIFER'))), 'Fremde Daten nicht als getrennte Wiederherstellungsdaten abgelegt');
  assert(await d.eval(() => !!document.querySelector('[data-notice="legacy-writer"]')), 'Kein Hinweis auf fremde unverschlüsselte Daten', await d.eval(() => { const m = document.querySelector('.modal'); return m ? m.innerText.slice(0, 160) : 'kein Dialog'; }));
  assert(plaintextHits(await d.eval(pg.dump)).length === 0, 'Klartext bleibt liegen');
});
T('T-27', 'Präparierte Daten auf allen Wegen nach STATE (Laden, Recovery, Sicherung, Version) werden wie ein Import geprüft — kein Markup (RT-P1)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-BASIS-T27');
  const r = await d.eval(async () => {
    const evil = '<b id="SYNTHB">x</b><img src="data:," id="SYNTHXSS">';
    const mk = () => { const b = JSON.parse(JSON.stringify(persistableSnapshot())); b.versions = [];
      b.processes[0].steckbrief.kritikalitaet = evil; b.resources[0].kritikalitaet = evil; b.resources[0].kategorie = evil; b.resources[0].alternative = evil;
      b.massnahmen[0].status = evil; b.massnahmen[0].prioritaet = evil;
      const bk = Object.keys(b.processes[0].bia)[0]; b.processes[0].bia[bk].bewertung = evil;
      if (b.processes[0].resilienz && b.processes[0].resilienz[0]) b.processes[0].resilienz[0].status = evil; return b; };
    const out = {};
    const check = label => {
      const routes = ['dashboard', 'massnahmen', 'cluster', 'quality', 'summary', 'timeline'];
      let hits = 0; routes.forEach(rt => { try { go(rt); } catch (e) {} hits += document.querySelectorAll('#SYNTHB, #SYNTHXSS').length; });
      ['steckbrief', 'bia', 'ressourcen', 'resilienz', 'massnahmen'].forEach(tab => { try { go('process', STATE.processes[0].id, tab); } catch (e) {} hits += document.querySelectorAll('#SYNTHB, #SYNTHXSS').length; });
      out[label] = { hits, krit: STATE.processes[0].steckbrief.kritikalitaet === evil, mstatus: STATE.massnahmen[0] && STATE.massnahmen[0].status === evil };
    };
    STATE = loadStateFromRaw(JSON.stringify(mk())); check('laden');
    await SecureStore.set('recovery_1700000000001', JSON.stringify(mk())); await App.attemptRecoveryAction('recovery_1700000000001'); check('recovery');
    const b = createAutoBackup('test', mk()); await b.written; await App.restoreAutoBackup(b.slot); check('sicherung');
    STATE.versions.push({ nr: 9999, createdAt: new Date().toISOString(), bearbeiter: 'SYNTH', kommentar: 'SYNTH', snapshot: JSON.stringify(mk()), checksum: null }); await restoreVersion(9999); check('version');
    return out;
  });
  for (const [k, v] of Object.entries(r)) assert(v.hits === 0 && !v.krit && !v.mstatus, 'Präparierte Werte gelangten ungeprüft in STATE/DOM: ' + k, v);
  assert(await d.eval(pg.onAttrs) === 0, 'on*-Attribute im DOM');
});
T('T-28', 'Passwortwechsel erneuert den Datenschlüssel: alter Schlüsseldatensatz + altes Passwort öffnen neue Daten nicht (CR-P2-1)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-VOR-T28');
  const oldRec = await d.eval(() => localStorage.getItem('bcm_vault_v1'));
  await d.eval((a, b) => { App.openChangePassword(); document.getElementById('vault-old-pw').value = a; document.getElementById('vault-pw').value = b; document.getElementById('vault-pw2').value = b; App.confirmChangePassword(); return true; }, PW, PW2);
  await waitFor(d, () => !document.getElementById('vault-change-submit'), 30000, 'Passwortwechsel');
  await d.eval(async () => { STATE.processes[0].steckbrief.name = 'SYNTH-NACH-T28'; autosave(); await flushAutosaveNow(); await SecureStore.flush(); return true; });
  const r = await d.eval(async (rec, pw) => { const old = JSON.parse(rec); const cur = JSON.parse(localStorage.getItem('bcm_vault_v1')); const dek = await importDek(await unwrapDekRaw(old, pw));
    let readable = false; try { await openEnvelope(dek, old.id, 'workbook', localStorage.getItem('bcm_enc_workbook')); readable = true; } catch (e) {} return { readable, sameId: old.id === cur.id }; }, oldRec, PW);
  assert(!r.readable && !r.sameId, 'Alter Schlüssel öffnet nach dem Passwortwechsel gespeicherte Daten', r);
  await reload(d); await unlock(d, PW2);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-NACH-T28', 'Daten nach Schlüsselwechsel nicht lesbar');
  assert(await d.eval(() => listAutoBackups().length >= 1), 'Sicherungen nach Schlüsselwechsel verloren');
});
T('T-29', 'Gelöschter Arbeitsstand wird gemeldet; gelöschte Schlüsseldaten führen nicht zur Neueinrichtung (CR-P2-3)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-T29');
  await lockAndWait(d);
  await d.eval(() => { localStorage.removeItem('bcm_enc_workbook'); return true; });
  await reload(d); await unlock(d); await sleep(300);
  assert(await d.eval(() => !!document.querySelector('.modal') && document.querySelector('.modal').innerText.includes('Arbeitsstand fehlt')), 'Fehlender Arbeitsstand nicht gemeldet');
  await d.eval(() => { closeModal(); return true; }); await lockAndWait(d);
  await d.eval(() => { localStorage.removeItem('bcm_vault_v1'); return true; });
  await reload(d);
  assert(await d.eval(pg.title) === 'Schlüsseldaten fehlen', 'Fehlende Schlüsseldaten nicht erkannt', await d.eval(pg.title));
});
T('T-30', 'Ältere Version schreibt während der Migration: neuerer Stand geht nicht verloren (CR-P2-2)', BOTH, async d => {
  await fresh(d);
  await d.eval(p => { Object.entries(p).forEach(([k, v]) => localStorage.setItem(k, v)); return true; }, legacyPayload('SYNTH-V1-T30'));
  await reload(d);
  await d.eval(pg.setPw, PW, PW);
  await d.eval(v2 => { App.vaultMigrate({ beforeRemove: () => localStorage.setItem('bcm_workbook_v1', v2) }); return true; }, legacyPayload('SYNTH-V2-T30').bcm_workbook_v1);
  await waitFor(d, pg.unlocked, 30000, 'Migration'); await sleep(500);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-V1-T30', 'Arbeitsstand falsch');
  assert(await d.eval(() => listRecoverySnapshots().some(r => String(SecureStore.get(r.key)).includes('SYNTH-V2-T30'))), 'Während der Migration geschriebener Stand ging verloren');
  assert(plaintextHits(await d.eval(pg.dump)).length === 0, 'Klartext bleibt liegen', plaintextHits(await d.eval(pg.dump)));
});
T('T-31', 'Sperren bei fehlgeschlagener Speicherung: nicht gesperrt, Warnung, nach Behebung gespeichert (ENG-P2-4/CR-P3-2)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-T31');
  await d.eval(() => { window.__origSet = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k) === 'bcm_enc_workbook') { const e = new Error('QuotaExceededError (simuliert)'); e.name = 'QuotaExceededError'; throw e; } return window.__origSet.call(this, k, v); }; STATE.processes[0].steckbrief.name = 'SYNTH-UNGESPEICHERT-T31'; autosave(); lockVault('manual'); return true; });
  await sleep(2000);
  assert(await d.eval(pg.unlocked), 'App wurde trotz nicht gespeicherter Änderungen gesperrt');
  assert(await d.eval(() => !!document.querySelector('[data-notice="lock-blocked"]')), 'Keine Warnung beim verweigerten Sperren', await d.eval(() => { const m = document.querySelector('.modal'); return (m ? m.innerText.slice(0, 160) : 'kein Dialog') + ' | ' + SAVE_STATUS.browser; }));
  await d.eval(() => { Storage.prototype.setItem = window.__origSet; App.retrySaveAndLock(); return true; });
  await waitFor(d, () => !SecureStore.isUnlocked(), 10000, 'Sperre nach Behebung');
  await unlock(d);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-UNGESPEICHERT-T31', 'Änderung nach Behebung nicht gespeichert');
});
T('T-32', 'Sperren schließt Workshop-Modus und Befehlspalette; nichts bleibt sichtbar (ENG-P1-2/RT-P2)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-T32');
  await d.eval(() => { App.openWorkshopMode(STATE.processes[0].id); openCommandPalette(); return true; }); await sleep(300);
  assert(await d.eval(() => !!document.getElementById('overlay-root') && !!document.getElementById('cmd-palette')), 'Testaufbau: Overlay/Palette nicht geöffnet');
  await lockAndWait(d);
  assert(await d.eval(() => !document.getElementById('overlay-root') && !document.getElementById('cmd-palette') && !document.body.innerText.includes('SYNTH-T32') && OVERLAY_KEY_HANDLER === null), 'Inhalte nach Sperre sichtbar');
});
T('T-33', 'Doppelklick/parallele Aufrufe beim Import ergeben keinen leeren Stand (ENG-P2-7)', BOTH, async d => {
  await fresh(d); await setup(d);
  const n = await d.eval(async o => { const v = validateImportData(o); PENDING_IMPORT = v.normalizedData; await Promise.all([App.applyReplaceImport(), App.applyReplaceImport()]); closeModal(); await flushAutosaveNow(); await SecureStore.flush(); return JSON.parse(SecureStore.get('workbook')).processes.length; }, DEMO);
  assert(n === DEMO.processes.length, 'Import nach Doppelklick unvollständig', n);
});
T('T-34', 'Gefälschte Sperr- und Bereinigungssignale einer fremden Datei werden ignoriert (CR-P4/RT-P3)', CHR, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-T34');
  const o = await d.newTab(); await o.goto(FOREIGN); await sleep(300);
  await o.eval(() => { localStorage.setItem('bcm_lock_signal', String(Date.now())); localStorage.removeItem('bcm_lock_signal'); localStorage.setItem('bcm_purge_signal', String(Date.now())); localStorage.removeItem('bcm_purge_signal'); return true; });
  await sleep(1500);
  assert(await d.eval(pg.unlocked) && await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-T34', 'Gefälschtes Signal wirkte');
});
T('T-35', '„Passwort vergessen → alles löschen“ entfernt auch die gespeicherte Dateiverknüpfung (CR-P2-4/ENG-P1-3)', BOTH, async d => {
  await fresh(d); await setup(d);
  const r = await d.eval(async () => { await idbSetHandle({ synthetisch: true }); const before = !!(await idbGetHandle()); App.vaultResetAll(); await new Promise(res => setTimeout(res, 600)); return { before, after: await idbGetHandle(), keys: Object.keys(localStorage).filter(k => k.startsWith('bcm_') && !k.startsWith('bcm_terms')) }; });
  assert(r.before && r.after === null, 'Dateiverknüpfung blieb erhalten', r);
  assert(r.keys.length === 0, 'Daten blieben erhalten', r.keys);
});
T('T-36', 'Fortlaufend schreibende ältere Version: inhaltsgleiche Fassungen einmal, insgesamt begrenzt (CR-P3-1/ENG-P2-6)', CHR, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-T36');
  const o = await d.newTab(); await o.goto(FOREIGN); await sleep(300);
  const wb = legacyPayload('SYNTH-ALT-T36').bcm_workbook_v1;
  const altCount = () => SecureStore.keys('recovery_').filter(k => /altversion/.test(k)).length;
  await o.eval(w => { localStorage.setItem('bcm_workbook_v1', w); return true; }, wb);
  await waitFor(d, () => SecureStore.keys('recovery_').some(k => /altversion/.test(k)) && !localStorage.getItem('bcm_workbook_v1').includes('SYNTH-ALT-T36'), 10000, 'erste Übernahme');
  for (let i = 0; i < 3; i++) { await o.eval(w => { localStorage.setItem('bcm_workbook_v1', w); return true; }, wb); await waitFor(d, () => !localStorage.getItem('bcm_workbook_v1').includes('SYNTH-ALT-T36'), 10000, 'Übernahme ' + i); }
  const n1 = await d.eval(altCount);
  assert(n1 === 1, 'Inhaltsgleiche Fassungen mehrfach abgelegt', n1);
  for (let i = 0; i < 14; i++) { await o.eval(w => { localStorage.setItem('bcm_workbook_v1', w); return true; }, wb.replace('SYNTH-ALT-T36', 'SYNTH-ALT-T36-' + i)); await waitFor(d, () => !localStorage.getItem('bcm_workbook_v1').includes('SYNTH-ALT-T36'), 10000, 'Übernahme ' + i); }
  const n2 = await d.eval(altCount);
  assert(n2 <= 10, 'Übernahmen nicht begrenzt', n2);
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-T36', 'Arbeitsstand verändert');
});

T('T-37', 'CSP: injiziertes <style>-Element wird nicht angewendet, eigenes Stylesheet und style-Attribute schon (RT-P2)', BOTH, async d => {
  await fresh(d); await setup(d);
  const r = await d.eval(() => {
    const host = document.createElement('div'); host.id = 'synth-csp-probe'; host.innerHTML = '<style>#synth-csp-probe span{color: rgb(1, 2, 3) !important}</style><span>SYNTH</span><i style="color: rgb(4, 5, 6)">SYNTH</i>';
    document.body.appendChild(host);
    const span = getComputedStyle(host.querySelector('span')).color, i = getComputedStyle(host.querySelector('i')).color;
    const own = getComputedStyle(document.body).fontFamily;
    host.remove(); return { span, i, own };
  });
  if (d.errors) for (let i = d.errors.length - 1; i >= 0; i--) if (/Content Security Policy/i.test(d.errors[i])) d.errors.splice(i, 1); // erwartete Meldung des Blockierens
  assert(r.span !== 'rgb(1, 2, 3)', 'Injiziertes <style> wurde angewendet', r);
  assert(r.i === 'rgb(4, 5, 6)', 'style-Attribute werden blockiert (Darstellung beschädigt)', r);
  assert(r.own && r.own.length > 0, 'Eigenes Stylesheet nicht wirksam', r);
});
T('T-38', 'Begonnene Umstellung: Klartext wird nie automatisch Arbeitsstand (Angebot), zurückgespielter Umstellungszustand wirkungslos (Nachtest N1)', BOTH, async d => {
  await fresh(d);
  await d.eval(p => { Object.entries(p).forEach(([k, v]) => localStorage.setItem(k, v)); return true; }, legacyPayload('SYNTH-EIGEN-T38'));
  await reload(d);
  await d.eval(pg.setPw, PW, PW); await d.eval(() => { App.vaultMigrate({ abortAfterEncrypt: true }); return true; });
  await waitFor(d, () => !VAULT_UI.busy && !!VAULT_UI.message, 30000, 'Abbruchmeldung');
  const pendingCt = await d.eval(() => localStorage.getItem('bcm_enc_vaultstate'));
  assert(pendingCt, 'Testaufbau: kein verschlüsselter Umstellungszustand');
  // Arbeitsstand noch nicht verschlüsselt (Abbruch früher): Angebot statt automatischer Übernahme
  await d.eval(() => { localStorage.removeItem('bcm_enc_workbook'); return true; });
  await reload(d); await unlock(d); await sleep(800);
  assert(await d.eval(() => !!document.querySelector('[data-notice="adopt-legacy"]')), 'Kein Übernahme-Angebot');
  assert(await d.eval(() => STATE.processes.length) === 0, 'Klartext wurde automatisch zum Arbeitsstand');
  await d.eval(() => { const b = Array.from(document.querySelectorAll('.modal button')).find(x => /übernehmen/.test(x.textContent) && !/Nicht/.test(x.textContent)); b.click(); return true; });
  await waitFor(d, () => STATE.processes.length > 0, 10000, 'Übernahme');
  assert(await d.eval(() => STATE.processes[0].steckbrief.name) === 'SYNTH-EIGEN-T38', 'Übernahme falsch');
  await d.eval(pg.flush); await lockAndWait(d);
  // Angreifer spielt den alten „pending“-Zustand zurück, löscht den Arbeitsstand und legt Klartext ab
  await d.eval((ct, p) => { localStorage.setItem('bcm_enc_vaultstate', ct); localStorage.removeItem('bcm_enc_workbook'); Object.entries(p).forEach(([k, v]) => localStorage.setItem(k, v)); return true; }, pendingCt, legacyPayload('SYNTH-ANGREIFER-T38'));
  await reload(d); await unlock(d); await sleep(800);
  assert(await d.eval(() => STATE.processes.every(p => !/ANGREIFER/.test(p.steckbrief.name))), 'Fremder Klartext wurde Arbeitsstand');
  assert(await d.eval(() => !document.querySelector('[data-notice="adopt-legacy"]')), 'Zurückgespielter Zustand löste das Übernahme-Angebot aus');
  assert(await d.eval(() => !!document.querySelector('.modal') && /fehlt/.test(document.querySelector('.modal').innerText)), 'Fehlender Arbeitsstand nicht gemeldet');
});
T('T-39', 'Gelöschter Zustandseintrag zusammen mit dem Arbeitsstand wird gemeldet und neu angelegt (Nachtest N2)', BOTH, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-T39');
  await lockAndWait(d);
  await d.eval(() => { localStorage.removeItem('bcm_enc_vaultstate'); localStorage.removeItem('bcm_enc_workbook'); return true; });
  await reload(d); await unlock(d); await sleep(400);
  assert(await d.eval(() => !!document.querySelector('.modal') && /Arbeitsstand fehlt/.test(document.querySelector('.modal').innerText)), 'Löschung nicht gemeldet');
  await d.eval(pg.flush);
  assert(await d.eval(() => !!localStorage.getItem('bcm_enc_vaultstate') && !!localStorage.getItem('bcm_enc_workbook')), 'Zustandseintrag/Arbeitsstand nicht neu angelegt');
});
T('T-40', 'Entsperren in Tab B während Passwortwechsel in Tab A: keine Quarantäne, kein Datenverlust (Nachtest N3)', CHR, async d => {
  await fresh(d); await setup(d); await withDemo(d, 'SYNTH-T40');
  const b = await d.newTab(); await b.goto(APP); await sleep(600); await b.eval(pg.noDialogs);
  await b.eval(pw => { window.__oldId = JSON.parse(localStorage.getItem('bcm_vault_v1')).id;
    VAULT_UI.testHookAfterRead = () => new Promise(res => { const t0 = Date.now(); const t = setInterval(() => { let id = null; try { id = JSON.parse(localStorage.getItem('bcm_vault_v1')).id; } catch (e) {} if (id !== window.__oldId || Date.now() - t0 > 6000) { clearInterval(t); res(); } }, 50); });
    document.getElementById('vault-unlock-pw').value = pw; App.vaultUnlock(); return true; }, PW);
  await sleep(200);
  await d.eval((a, c) => { App.openChangePassword(); document.getElementById('vault-old-pw').value = a; document.getElementById('vault-pw').value = c; document.getElementById('vault-pw2').value = c; App.confirmChangePassword(); return true; }, PW, PW2);
  await waitFor(d, () => !document.getElementById('vault-change-submit'), 40000, 'Passwortwechsel');
  await sleep(2500);
  const q = await d.eval(() => Object.keys(localStorage).filter(k => k.startsWith('bcm_quarantine_')));
  assert(q.length === 0, 'Einträge wurden in die Quarantäne verschoben', q);
  await reload(d); await unlock(d, PW2);
  assert(await d.eval(() => STATE.processes[0] && STATE.processes[0].steckbrief.name) === 'SYNTH-T40', 'Daten nach parallelem Entsperren verloren');
});
if (ONLY) { const unknown = ONLY.filter(id => !S.some(s => s.id === id)); if (unknown.length) { console.error('Unbekannte Test-IDs: ' + unknown.join(',')); process.exit(2); } }
const results = [];
for (const browser of BROWSERS) {
  for (const sc of S) {
    if (ONLY && !ONLY.includes(sc.id)) continue;
    if (!sc.browsers.includes(browser)) { results.push({ id: sc.id, title: sc.title, browser, status: 'N/A', detail: 'nur ' + sc.browsers.join('/') }); continue; }
    const t0 = Date.now(); let d = null; const ctx = {};
    try {
      d = browser === 'chromium' ? await playwrightChromium() : await webkitGtk();
      const out = await sc.run(d, ctx);
      if (typeof out === 'string' && out.startsWith('SKIP')) results.push({ id: sc.id, title: sc.title, browser, status: 'SKIP', detail: out });
      else if (d.errors.length) results.push({ id: sc.id, title: sc.title, browser, status: 'FAIL', detail: 'Seitenfehler: ' + d.errors.slice(0, 3).join(' | ') });
      else results.push({ id: sc.id, title: sc.title, browser, status: 'PASS', detail: '' });
    } catch (e) {
      results.push({ id: sc.id, title: sc.title, browser, status: 'FAIL', detail: String(e.message || e).slice(0, 400) });
    } finally { if (d && !ctx.closed) await d.close().catch(() => {}); }
    const r = results[results.length - 1];
    console.log(`${r.status.padEnd(4)} ${r.id} [${browser}] ${r.title}${r.detail ? '\n      ' + r.detail : ''}  (${Date.now() - t0} ms)`);
  }
}
const sum = s => results.filter(r => r.status === s).length;
console.log(`\nErgebnis: ${sum('PASS')} PASS, ${sum('FAIL')} FAIL, ${sum('SKIP')} SKIP, ${sum('N/A')} nicht anwendbar`);
if (REPORT) {
  const md = ['| ID | Browser | Ergebnis | Prüfung | Detail |', '|---|---|---|---|---|'].concat(results.map(r => `| ${r.id} | ${r.browser} | ${r.status} | ${r.title} | ${(r.detail || '').replace(/\|/g, '/').replace(/\n/g, ' ')} |`)).join('\n');
  fs.writeFileSync(REPORT, md + '\n');
}
// Ein Lauf ohne ausgeführten Test ist nie ein Erfolg (Review P3-4).
if (sum('PASS') + sum('FAIL') === 0) console.error('Kein Test ausgeführt — Lauf gilt als fehlgeschlagen.');
process.exit(sum('FAIL') > 0 || sum('PASS') + sum('FAIL') === 0 || (STRICT && sum('SKIP') > 0) ? 1 : 0);
