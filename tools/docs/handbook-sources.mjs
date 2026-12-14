/**
 * Prüfsumme über alle Quellen des Handbuch-PDFs (Kapitel, Bilder, Erzeuger,
 * APP_VERSION). Wird vom PDF-Erzeuger geschrieben und von der statischen
 * Prüfung S-10 nachgerechnet: ändert sich eine Quelle, ohne dass das PDF neu
 * erzeugt wurde, schlägt S-10 fehl. Zeilenenden werden normalisiert.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export function handbookSourcesHash(root) {
  const hb = path.join(root, 'docs', 'handbook');
  const files = fs.readdirSync(hb).filter(f => /^\d\d-.*\.md$/.test(f)).sort().map(f => path.join(hb, f));
  const img = path.join(hb, 'images');
  if (fs.existsSync(img)) files.push(...fs.readdirSync(img).sort().map(f => path.join(img, f)));
  files.push(path.join(root, 'tools', 'docs', 'build-handbook-pdf.mjs'));
  const h = createHash('sha256');
  for (const f of files) {
    let buf = fs.readFileSync(f);
    if (/\.(md|mjs)$/.test(f)) buf = Buffer.from(buf.toString('utf8').replace(/\r\n?/g, '\n'), 'utf8');
    h.update(path.relative(root, f).split(path.sep).join('/') + '\0' + buf.length + '\0'); h.update(buf);
  }
  const app = fs.readFileSync(path.join(root, 'bcm-starter-kit.html'), 'utf8');
  h.update('APP_VERSION\0' + ((app.match(/const APP_VERSION = '([^']+)'/) || [])[1] || ''));
  return h.digest('hex');
}
