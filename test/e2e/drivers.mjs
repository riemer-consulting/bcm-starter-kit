/**
 * Treiber-Abstraktion für die E2E-Suite (v2.5.0).
 *   chromium  – Playwright (gepinnt in test/package.json) mit Chromium
 *   webkitgtk – W3C WebDriver gegen WebKitWebDriver + MiniBrowser (WebKitGTK).
 *               Echte WebKit-Engine, aber NICHT Apple Safari.
 * Beide Treiber bieten: goto, reload, eval(fn, ...args) (Promise-fähig), close.
 * eval() übergibt den Funktionsquelltext; die Funktion läuft im Seitenkontext.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export async function playwrightChromium(opts = {}) {
  const { chromium } = await import('playwright');
  const launchOpts = {};
  if (process.env.BCM_CHROMIUM_PATH) launchOpts.executablePath = process.env.BCM_CHROMIUM_PATH;
  let browser = null, context;
  if (opts.userDataDir) context = await chromium.launchPersistentContext(opts.userDataDir, Object.assign({ acceptDownloads: true }, launchOpts));
  else { browser = await chromium.launch(launchOpts); context = await browser.newContext({ acceptDownloads: true }); }
  const external = [];
  context.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) external.push(u); });
  // Nichts verlässt den Rechner: alle http(s)-Anfragen werden lokal beantwortet (und gezählt).
  await context.route(/^https?:/, r => r.fulfill({ status: 204, body: '' }));
  const errors = [];
  const wrap = page => {
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
    page.on('dialog', d => d.dismiss().catch(() => {}));
    return {
      kind: 'chromium', page, context, errors, external,
      goto: url => page.goto(url),
      reload: () => page.reload(),
      eval: (fn, ...args) => page.evaluate(`(${fn.toString()})(...${JSON.stringify(args)})`),
      newTab: async () => wrap(await context.newPage()),
      close: async () => { await context.close(); if (browser) await browser.close(); }
    };
  };
  const first = context.pages()[0] || await context.newPage();
  return wrap(first);
}

export async function webkitGtk() {
  const { startWebKit } = await import('../lib/webdriver-mini.mjs');
  const wk = await startWebKit();
  await wk.timeouts({ script: 120000, pageLoad: 60000 });
  const errors = [];
  return {
    kind: 'webkitgtk', errors, external: null,
    version: wk.capabilities.browserVersion,
    goto: async url => { await wk.goto(url); },
    reload: async () => { await wk.exec('function(){ location.reload(); }'); await wk.sleep(1200); },
    eval: async (fn, ...args) => {
      const r = await wk.execAsync(fn.toString(), ...args);
      if (!r || !r.ok) throw new Error('Seitenfehler: ' + (r && r.e));
      return r.v;
    },
    newTab: null,
    close: () => wk.quit()
  };
}

export function tmpFile(name, content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bcm-e2e-'));
  const f = path.join(dir, name);
  fs.writeFileSync(f, content);
  return f;
}
