// Nutzung: node audit/evidence/fuzz-inline-handlers.cjs   (Playwright lokal erforderlich, siehe test/regression-security.mjs)
// Fuzz: jedes String-Blatt des Demo-Workbooks erhält ein XSS-Payload (synthetisch, harmloser Marker).
// Danach alle Ansichten rendern; alle on*-Attribute werden in einer Sandbox (with+Proxy, App/go/... gestubbt)
// ausgewertet. Erhöht sich window.__xss, ist ein Ausbruch aus dem JS-String-Kontext nachgewiesen.
const { chromium } = require('playwright');
const fs = require('fs');
const REPO = process.env.REPO || require('path').resolve(__dirname, '..', '..');
const URL = 'file://' + REPO + '/bcm-starter-kit.html';
const M = 'window.__xss=(window.__xss||0)+1';
const P = [
  "A&#39;);" + M + ";//", "B&apos;);" + M + ";//", "C&#x27;);" + M + ";//", "D&#92;&#39;);" + M + ";//",
  "E<img src=x onerror=\"" + M + "\">", "F\"><svg onload=" + M + ">", "G');" + M + ";//", "H&quot;);" + M + ";//",
  "I</textarea><img src=x onerror=" + M + ">", "javascript:" + M,
];
let i = 0; const seen = {};
function poison(o, path) {
  if (Array.isArray(o)) return o.forEach((v, k) => { if (typeof v === 'string') { o[k] = P[i++ % P.length]; } else poison(v, path + '[' + k + ']'); });
  if (o && typeof o === 'object') for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') {
      if (/^(id|schemaVersion|datum|date|createdAt|updatedAt|termin|faellig|logoData|accent)$/i.test(k)) continue; // Formatfelder separat
      o[k] = P[i++ % P.length];
    } else poison(v, path + '.' + k);
  }
}
(async () => {
  const wb = JSON.parse(fs.readFileSync(REPO + '/examples/demo-workbook.json', 'utf8'));
  poison(wb, '');
  wb.resources.forEach(r => { r.singlePointOfFailure = true; r.alternative = 'nein'; });
  const f = require('os').tmpdir() + '/bcm-fuzz-workbook.json'; fs.writeFileSync(f, JSON.stringify(wb));
  const b = await chromium.launch(); const ctx = await b.newContext({ bypassCSP: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  const ext = []; p.on('request', r => { const u = r.url(); if (!/^(file|data|blob):/.test(u)) ext.push(u); });
  await p.addInitScript(() => { try { localStorage.setItem('bcm_terms_ack_v2.0', '1'); } catch (e) {} });
  await p.goto(URL); await p.waitForTimeout(600);
  await p.evaluate(() => App.openImport()); await p.setInputFiles('#import-file', f);
  await p.click('.modal button.btn-primary'); await p.waitForTimeout(1500);
  await p.evaluate(() => { try { closeModal(); } catch (e) {} });
  console.log('Prozesse:', await p.evaluate(() => STATE.processes.length), 'Ressourcen:', await p.evaluate(() => STATE.resources.length));
  const sandboxEval = async (label) => p.evaluate((label) => {
    const hits = []; const stub = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : stub, apply: () => stub, construct: () => stub });
    const scope = new Proxy({}, { has: (t, k) => k !== 'window', get: (t, k) => k === Symbol.unscopables ? undefined : stub, set: () => true });
    const els = document.querySelectorAll('*'); let n = 0;
    for (const el of els) for (const a of el.attributes) {
      if (!/^on/i.test(a.name)) continue; n++;
      const before = window.__xss || 0;
      try { (new Function('__s', 'with(__s){' + a.value + '\n}')).call(stub, scope); } catch (e) { if (/__xss/.test(a.value)) hits.push({ label, attr: a.name, err: 'SyntaxErr/Throw:' + e.message.slice(0, 60), code: a.value.slice(0, 160) }); }
      if ((window.__xss || 0) > before) hits.push({ label, attr: a.name, code: a.value.slice(0, 200) });
    }
    // Zusätzlich: echte, nicht aus Templates stammende Event-Attribute (Markup-Injection)
    const inj = [...document.querySelectorAll('img[onerror],svg[onload],[onload],[onerror]')].map(e => e.outerHTML.slice(0, 120));
    return { n, hits, inj };
  }, label);
  const routes = ['dashboard', 'massnahmen', 'reviews', 'quality', 'parkplatz', 'timeline', 'cluster', 'versions', 'summary', 'settings'];
  const tabs = ['steckbrief', 'sixty', 'bia', 'minfaehigkeit', 'ressourcen', 'notbetrieb', 'resilienz', 'massnahmen'];
  const all = []; let handlers = 0;
  for (const r of routes) { await p.evaluate(r => go(r), r); await p.waitForTimeout(150); const res = await sandboxEval(r); handlers += res.n; all.push(...res.hits); if (res.inj.length) all.push({ label: r, markup: res.inj }); }
  const pids = await p.evaluate(() => STATE.processes.map(x => x.id));
  for (const pid of pids.slice(0, 3)) for (const t of tabs) { await p.evaluate(([a, b]) => go('process', a, b), [pid, t]); await p.waitForTimeout(100); const res = await sandboxEval('process/' + t); handlers += res.n; all.push(...res.hits); if (res.inj.length) all.push({ label: 'process/' + t, markup: res.inj }); }
  // Modals, die Datentexte enthalten: Qualitätsbefund->Maßnahme, Review->Maßnahme
  await p.evaluate(() => go('quality'));
  const qb = await p.$$eval('button', bs => bs.filter(b => /qualityFindingToMassnahme/.test(b.getAttribute('onclick') || '')).length);
  for (let k = 0; k < Math.min(qb, 12); k++) {
    await p.evaluate(k => { const bs = [...document.querySelectorAll('button')].filter(b => /qualityFindingToMassnahme/.test(b.getAttribute('onclick') || '')); const oc = bs[k].getAttribute('onclick'); try { (new Function(oc.replace(/^App\./, 'return App.'))).call(bs[k]); } catch (e) { } }, k).catch(() => {});
    const res = await sandboxEval('modal-q2m#' + k); all.push(...res.hits.filter(h => h.label)); await p.evaluate(() => { try { closeModal(); } catch (e) {} });
  }
  await p.waitForTimeout(500);
  const real = await p.evaluate(() => window.__xss || 0);
  const out = { handlers, findings: all, realMarkerWithoutSandbox: real, pageErrors: errs.slice(0, 10), externalRequests: ext };
  fs.writeFileSync(require('os').tmpdir() + '/bcm-fuzz-result.json', JSON.stringify(out, null, 1));
  console.log('Handler geprüft:', handlers, '| Treffer:', all.length, '| realer Marker:', real, '| externe Requests:', ext.length, '| pageErrors:', errs.length);
  const uniq = {}; all.forEach(h => { const key = (h.code || JSON.stringify(h.markup)).replace(/[A-J](&|<|"|'|java)/, '').slice(0, 70); uniq[key] = uniq[key] || h; });
  Object.values(uniq).slice(0, 30).forEach(h => console.log('-', h.label, h.attr || '', h.err || '', (h.code || JSON.stringify(h.markup)).slice(0, 170)));
  await b.close();
})();
