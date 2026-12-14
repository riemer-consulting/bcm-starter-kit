#!/usr/bin/env node
/**
 * Sicherheits-Regressionstest (v2.4.2, Security-Audit Dezember 2026):
 * prüft die im Audit bestätigten und behobenen Befunde im echten Chromium
 * über file:// in einem frischen, isolierten Browserprofil. Alle Daten sind
 * synthetisch; "Angriffe" setzen nur einen harmlosen Marker (window.__xss).
 *
 *   SEC-XSS-01  Zeichenreferenz im Ressourcennamen bricht beim Klick auf
 *               "+ Maßnahme" (Qualitätsprüfung) nicht aus dem JS-String aus;
 *               Sonderzeichen kommen unverändert in der Maßnahme an.
 *   SEC-CSP-01  Content-Security-Policy blockiert fetch() nach extern; keine
 *               CSP-Verletzung im normalen Betrieb (alle Ansichten).
 *   SEC-CSV-01  CSV-Export neutralisiert Formel-Präfixe.
 *   PRIV-01     "Für Weitergabe bereinigen" hinterlässt keine Daten
 *               (auch nicht in automatischen Sicherungen).
 *   PRIV-02     Externe Logo-URL aus einer Importdatei oder einer
 *               wiederhergestellten Version löst keinen Abruf aus.
 *   PRIV-01b    Ein zweiter offener Tab schreibt bereinigte Daten nicht zurück.
 *   Selbsttest  Integrierte Selbstprüfung (Strg+Alt+T) ohne Fehler.
 *
 * Nutzung:   node test/regression-security.mjs [Pfad-zur-html]
 * Voraussetzung wie test/regression-chrome-startup.mjs (Playwright lokal,
 * nicht Teil des Repos).
 */
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const here = path.dirname(fileURLToPath(import.meta.url));
const target = path.resolve(process.argv[2] || path.join(here, '..', 'bcm-starter-kit.html'));
if(!fs.existsSync(target)){ console.error('Datei nicht gefunden:', target); process.exit(2); }
const fileUrl = pathToFileURL(target).href;
const termsMatch = fs.readFileSync(target, 'utf8').match(/const TERMS_VERSION = '([^']+)';/);
const TERMS_ACK_KEY = 'bcm_terms_ack_v' + (termsMatch ? termsMatch[1] : '2.0');
const demo = () => JSON.parse(fs.readFileSync(path.join(here, '..', 'examples', 'demo-workbook.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bcm-sec-'));

let failed = 0;
function check(name, ok, detail){
  console.log((ok ? 'PASS' : 'FAIL') + ' — ' + name + (detail!==undefined ? '  ['+detail+']' : ''));
  if(!ok) failed++;
}

async function freshPage(browser, opts = {}){
  const ctx = await browser.newContext({ acceptDownloads: true });
  const page = await ctx.newPage();
  const external = [];
  ctx.on('request', r => { if(!/^(file|data|blob):/.test(r.url())) external.push(r.url()); });
  await ctx.route(/^https?:/, r => r.fulfill({ status: 204, body: '' })); // nichts verlässt den Rechner
  page.on('dialog', d => d.type()==='prompt' ? d.accept(opts.prompt || '') : d.accept());
  await page.addInitScript(([k]) => {
    try{ if(!sessionStorage.getItem('__init')){ localStorage.setItem(k, '1'); sessionStorage.setItem('__init', '1'); } }catch(e){}
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective+' '+e.blockedURI));
    window.print = () => {};
  }, [TERMS_ACK_KEY]);
  await page.goto(fileUrl);
  await page.waitForFunction(() => typeof App==='object' && typeof STATE==='object');
  return { ctx, page, external };
}
async function importWorkbook(page, wb, name){
  const f = path.join(tmp, name); fs.writeFileSync(f, JSON.stringify(wb));
  await page.evaluate(() => App.openImport());
  await page.setInputFiles('#import-file', f);
  await page.click('.modal button.btn-primary');
  await page.waitForTimeout(1200);
  await page.evaluate(() => { try{ closeModal(); }catch(e){} });
}

const browser = await chromium.launch();
try{
  /* SEC-XSS-01 */
  {
    const { ctx, page } = await freshPage(browser);
    const wb = demo();
    const NAME_XSS = "X&#39;);window.__xss=(window.__xss||0)+1;//";
    const NAME_SPECIAL = `Müller & Söhne "ERP" O'Neil <Test> \\ Pfad`;
    wb.resources[0].singlePointOfFailure = true; wb.resources[0].alternative = 'nein'; wb.resources[0].name = NAME_XSS;
    wb.resources[1].singlePointOfFailure = true; wb.resources[1].alternative = 'nein'; wb.resources[1].name = NAME_SPECIAL;
    await importWorkbook(page, wb, 'xss.json');
    for(const needle of ['__xss', 'Söhne']){
      await page.evaluate(() => go('quality'));
      const buttons = await page.$$('button:has-text("+ Maßnahme")');
      for(const b of buttons){
        const row = await b.evaluate(e => e.closest('tr').textContent);
        if(row.includes(needle) && row.includes('C7')){
          await b.click(); await page.waitForTimeout(150);
          await page.click('.modal button.btn-primary'); await page.waitForTimeout(150);
          break;
        }
      }
    }
    check('SEC-XSS-01: kein Code aus importiertem Ressourcennamen ausgeführt', (await page.evaluate(() => window.__xss||0))===0);
    const titles = await page.evaluate(() => STATE.massnahmen.map(m=>m.titel));
    check('SEC-XSS-01: Sonderzeichen kommen unverändert in der Maßnahme an', titles.some(t => t.includes(NAME_SPECIAL)) && titles.some(t => t.includes(NAME_XSS)));

    /* SEC-CSP-01 */
    for(const r of ['dashboard','massnahmen','reviews','quality','parkplatz','timeline','cluster','versions','summary','settings']){
      await page.evaluate(r => go(r), r);
    }
    await page.evaluate(() => { for(const s of ['kurz','vollstaendig','massnahmen','einzelprozess']) buildPrintRoot(s, STATE.processes[0].id); });
    check('SEC-CSP-01: keine CSP-Verletzung im normalen Betrieb', (await page.evaluate(() => window.__csp.length))===0, await page.evaluate(() => window.__csp.join(', ')));
    const fetchResult = await page.evaluate(() => fetch('https://example.com/x').then(()=>'erlaubt', ()=>'blockiert'));
    check('SEC-CSP-01: fetch() nach extern wird blockiert', fetchResult==='blockiert');

    /* SEC-CSV-01 */
    await page.evaluate(() => { STATE.massnahmen[0].titel = '=HYPERLINK("https://example.com","x")'; STATE.massnahmen[1].titel = '@SUM(1+1)'; });
    const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => App.exportMassnahmenCsv())]);
    const csv = fs.readFileSync(await dl.path(), 'utf8');
    check('SEC-CSV-01: CSV-Zellen mit Formel-Präfix werden neutralisiert', csv.includes(`"'=HYPERLINK(`) && csv.includes(`"'@SUM(`) && !/(^|;)"[=@]/m.test(csv));

    /* Selbsttest */
    const st = await page.evaluate(async () => { const r = await runSelfTests(); return { passed: r.passed, total: r.total, failed: r.results.filter(x=>!x.passed).map(x=>x.name) }; });
    check('Integrierte Selbstprüfung ohne Fehler', st.passed===st.total, st.passed+'/'+st.total+(st.failed.length?' '+st.failed.join('; '):''));
    await ctx.close();
  }

  /* PRIV-01 */
  {
    const { ctx, page } = await freshPage(browser, { prompt: 'LÖSCHEN' });
    await importWorkbook(page, demo(), 'demo.json');
    const MARK = 'SYNTH-VERTRAULICH-4711';
    await page.evaluate(m => { STATE.processes[0].steckbrief.name = m; autosave(); createAutoBackup('test'); }, MARK);
    await page.waitForTimeout(300);
    await page.evaluate(() => App.handoffCleanOnly(true));
    await page.waitForTimeout(500);
    const left = await page.evaluate(m => Object.keys(localStorage).filter(k => (localStorage.getItem(k)||'').includes(m)), MARK);
    const backups = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('bcm_autobackup_') || k.startsWith('bcm_workbook_recovery_')));
    check('PRIV-01: nach "Nur bereinigen" keine Workbook-Daten mehr im Browser', left.length===0 && backups.length===0, 'Treffer: '+left.join(',')+' | Sicherungen: '+backups.join(','));
    await ctx.close();
  }

  /* PRIV-02 */
  {
    const { ctx, page, external } = await freshPage(browser);
    const wb = demo(); wb.meta = wb.meta || {}; wb.meta.logoData = ''; wb.meta.logoUrl = 'https://tracker.example.com/pixel.png?id=test';
    await importWorkbook(page, wb, 'logo.json');
    await page.reload(); await page.waitForTimeout(600);
    check('PRIV-02: externe Logo-URL aus Importdatei löst keinen Abruf aus', external.length===0 && (await page.evaluate(() => STATE.meta.logoUrl))==='', external.join(', '));
    await ctx.close();
  }

  /* PRIV-02 (Phase-8-Review): Umweg über einen Versionssnapshot */
  {
    const { ctx, page, external } = await freshPage(browser);
    const wb = demo(); wb.meta = wb.meta || {}; wb.meta.logoData = '';
    const snap = JSON.parse(JSON.stringify(wb)); delete snap.versions; snap.meta.logoUrl = 'https://tracker.example.com/version.png';
    wb.versions = [{ nr: 1, datum: '2026-01-01T00:00:00.000Z', bearbeiter: 'Test', notiz: 'synthetisch', snapshot: JSON.stringify(snap) }];
    await importWorkbook(page, wb, 'logo-version.json');
    await page.evaluate(async () => { await restoreVersion(STATE.versions[0].nr); });
    await page.waitForTimeout(600);
    check('PRIV-02: externe Logo-URL aus wiederhergestellter Version löst keinen Abruf aus', external.length===0 && (await page.evaluate(() => STATE.meta.logoUrl))==='', external.join(', '));
    await ctx.close();
  }

  /* PRIV-01 (Phase-8-Review): zweiter offener Tab darf gelöschte Daten nicht zurückschreiben */
  {
    const { ctx, page: tabA } = await freshPage(browser, { prompt: 'LÖSCHEN' });
    await importWorkbook(tabA, demo(), 'zweittab.json');
    const MARK = 'SYNTH-ZWEITTAB-4711';
    await tabA.evaluate(m => { STATE.processes[0].steckbrief.name = m; autosave(); }, MARK);
    await tabA.waitForTimeout(600);
    const tabB = await ctx.newPage();
    tabB.on('dialog', d => d.accept());
    await tabB.goto(fileUrl);
    await tabB.waitForFunction(() => typeof App==='object' && typeof STATE==='object');
    await tabA.evaluate(() => App.handoffCleanOnly(true));
    await tabA.waitForTimeout(1500);
    await tabB.evaluate(() => { try{ autosave(); createAutoBackup('test'); }catch(e){} }).catch(()=>{});
    await tabB.waitForTimeout(800);
    const left = await tabA.evaluate(m => Object.keys(localStorage).filter(k => (localStorage.getItem(k)||'').includes(m)), MARK);
    check('PRIV-01: zweiter Tab schreibt bereinigte Daten nicht zurück', left.length===0, left.join(','));
    await ctx.close();
  }
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(failed===0 ? '\nAlle Sicherheits-Regressionen PASS.' : '\n'+failed+' Prüfung(en) FEHLGESCHLAGEN.');
process.exit(failed===0 ? 0 : 1);
