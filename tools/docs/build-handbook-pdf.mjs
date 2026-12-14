#!/usr/bin/env node
/**
 * Erzeugt docs/BCM-Starter-Kit_Benutzerhandbuch.pdf aus docs/handbook/*.md (v2.5.0, AP6).
 *   Voraussetzungen (nur für Maintainer, nicht Teil der Anwendung):
 *   pandoc (Markdown -> HTML) und Playwright/Chromium aus test/ (npm ci).
 *   node tools/docs/build-handbook-pdf.mjs
 * Verlinkungen zwischen Kapiteln werden zu PDF-internen Sprungmarken,
 * Kapitelüberschriften bilden die Lesezeichen-Gliederung des PDF.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HB = path.join(ROOT, 'docs', 'handbook');
const OUT = path.join(ROOT, 'docs', 'BCM-Starter-Kit_Benutzerhandbuch.pdf');
const html = fs.readFileSync(path.join(ROOT, 'bcm-starter-kit.html'), 'utf8');
const VERSION = (html.match(/const APP_VERSION = '([^']+)'/) || [])[1];
// Reproduzierbares Datum: HANDBOOK_DATE (TT.MM.JJJJ) oder SOURCE_DATE_EPOCH (Sekunden), sonst heute.
const DATE = process.env.HANDBOOK_DATE ||
  (process.env.SOURCE_DATE_EPOCH ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000) : new Date()).toISOString().slice(0, 10).split('-').reverse().join('.');

const chapters = fs.readdirSync(HB).filter(f => /^\d\d-.*\.md$/.test(f)).sort();
let md = '';
for (const f of chapters) {
  const nr = f.slice(0, 2);
  let t = fs.readFileSync(path.join(HB, f), 'utf8');
  t = t.replace(/\]\((\d\d)-[a-z0-9-]+\.md(#[^)]*)?\)/g, '](#kap-$1)');            // Kapitelverweise -> Sprungmarken
  t = t.replace(/\]\(\.\.\/BCM-Starter-Kit_Benutzerhandbuch\.pdf\)/g, '](#kap-01)');
  t = t.replace(/\]\((\.\.\/[^)]+)\)/g, (m, p) => '](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/docs/' + p.replace(/^\.\.\//, '') + ')');
  t = t.replace(/^# (.+)$/m, `# $1 {#kap-${nr}}`);
  md += t + '\n\n';
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bcm-hb-'));
fs.writeFileSync(path.join(tmp, 'handbuch.md'), md);
const css = `
@page { size: A4; margin: 18mm 16mm 20mm 16mm; }
body { font-family: "DejaVu Sans", "Segoe UI", Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1d2430; }
h1 { font-size: 20pt; color: #1f3d5a; page-break-before: always; border-bottom: 2px solid #2b5c8a; padding-bottom: 4px; margin-top: 0; }
h2 { font-size: 14pt; color: #1f3d5a; margin-top: 18pt; } h3 { font-size: 12pt; }
table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 9.5pt; } th, td { border: 1px solid #c9d3de; padding: 4px 6px; vertical-align: top; } th { background: #eef3f8; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 9pt; background: #f2f4f7; padding: 0 2px; }
pre { background: #f2f4f7; padding: 6px 8px; white-space: pre-wrap; font-size: 9pt; }
img { max-width: 100%; border: 1px solid #d5dde6; margin: 6pt 0; }
blockquote { border-left: 3px solid #c9a227; margin: 8pt 0; padding: 4pt 10pt; background: #fff9ee; }
a { color: #2b5c8a; text-decoration: none; }
#titel { page-break-after: always; text-align: left; padding-top: 70mm; }
#titel h1 { page-break-before: avoid; border: none; font-size: 28pt; }
nav#TOC ul { list-style: none; padding-left: 0; } nav#TOC li { margin: 2pt 0; } nav#TOC > ul > li > ul { display: none; }
nav#TOC { page-break-after: always; }`;
fs.writeFileSync(path.join(tmp, 'style.css'), css);
const title = `<div id="titel"><h1 class="unnumbered">BCM Starter Kit — Benutzerhandbuch</h1><p>Version ${VERSION} · Stand ${DATE}</p><p>Security &amp; Privacy Hardened Release</p><p style="font-size:9pt;color:#555;margin-top:40mm">Apache License 2.0. Dieses Handbuch beschreibt die Anwendung bcm-starter-kit.html in Version ${VERSION}.</p></div>`;
fs.writeFileSync(path.join(tmp, 'titel.html'), title);
const pd = spawnSync('pandoc', ['handbuch.md', '-f', 'markdown', '-t', 'html5', '--standalone', '--toc', '--toc-depth=1', '--metadata', `title=BCM Starter Kit — Benutzerhandbuch ${VERSION}`, '--metadata', 'lang=de',
  '--css', 'style.css', '--embed-resources', '--resource-path', HB, '-B', 'titel.html', '-V', 'toc-title=Inhalt', '-o', 'handbuch.html'], { cwd: tmp, encoding: 'utf8' });
if (pd.error) { console.error('pandoc wurde nicht gefunden oder konnte nicht gestartet werden (' + pd.error.code + '). Bitte pandoc installieren.'); process.exit(1); }
if (pd.status !== 0) { console.error(pd.stderr); process.exit(1); }
// pandoc-Titelblock entfernen (eigener Titel)
let h = fs.readFileSync(path.join(tmp, 'handbuch.html'), 'utf8').replace(/<header id="title-block-header">[\s\S]*?<\/header>/, '');
fs.writeFileSync(path.join(tmp, 'handbuch.html'), h);
const require = createRequire(path.join(ROOT, 'test', 'package.json'));
const { chromium } = require('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto(pathToFileURL(path.join(tmp, 'handbuch.html')).href, { waitUntil: 'load' });
await p.pdf({ path: OUT, format: 'A4', printBackground: true, outline: true, tagged: true, displayHeaderFooter: true,
  headerTemplate: '<div></div>', footerTemplate: `<div style="font-size:7.5pt;width:100%;text-align:center;color:#777;">BCM Starter Kit ${VERSION} — Benutzerhandbuch · Seite <span class="pageNumber"></span> von <span class="totalPages"></span></div>`,
  margin: { top: '16mm', bottom: '18mm', left: '14mm', right: '14mm' } });
await b.close();
// Aktualitätsnachweis (Review P3-9): Prüfsumme über alle Quellen; die statische Prüfung S-10 vergleicht sie.
const { handbookSourcesHash } = await import('./handbook-sources.mjs');
fs.writeFileSync(OUT.replace(/\.pdf$/, '.sources.sha256'), handbookSourcesHash(ROOT) + '  handbook-sources\n');
console.log('PDF erzeugt:', OUT, fs.statSync(OUT).size, 'Bytes,', chapters.length, 'Kapitel');
