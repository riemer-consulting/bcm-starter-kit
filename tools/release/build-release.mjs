#!/usr/bin/env node
/**
 * Reproduzierbarer Release-Build für das BCM Starter Kit (v2.5.0, AP4).
 *
 *   node tools/release/build-release.mjs [--label rc1] [--out <leerer ordner>] [--sign <ssh-privatschlüssel>] [--allow-dirty]
 *   node tools/release/build-release.mjs --verify        (CI: zweimal bauen, vergleichen, prüfen; nichts veröffentlichen)
 *
 * Review-Nachbesserung (DevSecOps P1-1/P2-1/P2-2): Inhalte werden AUSSCHLIESSLICH
 * aus dem Commit gelesen (git ls-files + git show HEAD:<pfad>), nie aus dem
 * Dateisystem. Damit landen weder unversionierte noch ignorierte Dateien im
 * Paket, und die Zeilenenden entsprechen dem Repository (Windows-autocrlf
 * ändert den Build nicht). Ohne Git/Commit wird abgebrochen.
 *
 * Ergebnis in dist/bcm-starter-kit-v<version>[-<label>]/:
 *   bcm-starter-kit-v<…>.zip      Auslieferungspaket (nur Dateien der Positivliste, feste Zeitstempel, unkomprimiert → bitgenau reproduzierbar)
 *   bcm-starter-kit.html          die Anwendung einzeln (identisch mit der Datei im ZIP)
 *   release-manifest.json         Version, Commit, Dateiliste mit SHA-256, CSP-Hash, Werkzeugversionen
 *   sbom.cdx.json                 CycloneDX-1.5-SBOM (Laufzeitabhängigkeiten: keine)
 *   SHA256SUMS                    Prüfsummen aller obigen Dateien (sha256sum -c kompatibel)
 *   SHA256SUMS.sig                nur mit --sign: SSH-Signatur (ssh-keygen -Y sign, Namensraum "file")
 *
 * Es wird NICHTS veröffentlicht, gepusht oder hochgeladen.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyse } from '../build/csp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : d; };
const sha256 = b => createHash('sha256').update(b).digest('hex');
const git = (...a) => { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }); return r.status === 0 ? r.stdout.trim() : null; };
const gitBlob = p => { const r = spawnSync('git', ['show', 'HEAD:' + p], { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 }); if (r.status !== 0) throw new Error('Datei nicht im Commit: ' + p); return r.stdout; };

/** Positivliste: nur diese Dateien/Ordner werden ausgeliefert. */
const INCLUDE = [
  'bcm-starter-kit.html', 'README.md', 'LICENSE', 'NOTICE', 'SECURITY.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md',
  'examples/demo-workbook.json',
  'docs/BCM-Starter-Kit_Benutzerhandbuch.pdf', 'docs/handbook', 'docs/data-storage-and-privacy.md', 'docs/quickstart.md',
  'docs/user-guide.md', 'docs/faq.md', 'docs/architecture.md', 'docs/technical', 'docs/release-process.md', 'docs/migration-v2.5.md', 'SUPPORT.md',
  'assets/logo-main.png', 'assets/app-icon.png', 'assets/screenshots'
];
/** Dürfen nie im Paket landen. */
const FORBIDDEN_PATH = /(^|\/)(audit|test|tools|\.github|node_modules|tabletop-regie|roadmap|dist|\.git)(\/|$)|\.(env|pem|key|p12|pfx|log|sqlite|db|bak|swp|tmp|orig)$|(^|\/)\.[^/]+$|~$|(^|\/)(Thumbs\.db|desktop\.ini)$/i;
const FORBIDDEN_CONTENT = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'privater Schlüssel'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub-Token'], [/\bAKIA[0-9A-Z]{16}\b/, 'AWS-Schlüssel'], [/\bsk-[A-Za-z0-9]{32,}/, 'API-Schlüssel'],
  [/xox[abposr]-[A-Za-z0-9-]{10,}/, 'Slack-Token'], [/SYNTH-[A-Z0-9-]+/, 'Testdaten-Marker'], [/bcm_enc_[a-z0-9_]+"\s*:\s*"\{/, 'verschlüsselter Browserspeicher'],
  [/[A-Za-z0-9._%+-]+@(?!(?:[a-z0-9-]+\.)*(?:example\.(?:com|org|net)|firma\.de|deine-domain\.de|kunde\.de)\b)(?:[a-z0-9-]+\.)+[a-z]{2,}\b/i, 'E-Mail-Adresse außerhalb der Platzhalter-Domänen']
];

function listFiles() {
  const out = spawnSync('git', ['ls-files', '-z', '--'].concat(INCLUDE), { cwd: ROOT, encoding: 'utf8' });
  if (out.status !== 0) throw new Error('git ls-files fehlgeschlagen — Release-Build nur aus einem Git-Checkout möglich');
  const files = out.stdout.split('\0').filter(Boolean).sort();
  // Symlinks im Commit ablehnen (Modus 120000)
  const modes = spawnSync('git', ['ls-files', '-s', '-z', '--'].concat(files), { cwd: ROOT, encoding: 'utf8' }).stdout.split('\0').filter(Boolean);
  const links = modes.filter(l => l.startsWith('120000')).map(l => l.split('\t')[1]);
  if (links.length) throw new Error('Symbolische Links im Paket nicht zulässig: ' + links.join(', '));
  return files;
}
// ---- minimaler, deterministischer ZIP-Schreiber (Methode STORE) ----
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(entries, prefix) {
  // Fester DOS-Zeitstempel 2026-01-01 00:00 → reproduzierbar unabhängig vom Build-Zeitpunkt.
  const DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const locals = [], centrals = []; let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(prefix + e.name, 'utf8'); const data = e.data; const crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(0, 8);
    lh.writeUInt16LE(DOS_TIME, 10); lh.writeUInt16LE(DOS_DATE, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    locals.push(lh, name, data);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(0x031E, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(0, 10);
    ch.writeUInt16LE(DOS_TIME, 12); ch.writeUInt16LE(DOS_DATE, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28);
    ch.writeUInt32LE((0o100644 << 16) >>> 0, 38); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, name);
    offset += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
function readZipNames(buf) {
  const names = []; let p = 0;
  while (buf.readUInt32LE(p) === 0x04034b50) { const n = buf.readUInt16LE(p + 26), x = buf.readUInt16LE(p + 28), sz = buf.readUInt32LE(p + 18); names.push({ name: buf.slice(p + 30, p + 30 + n).toString('utf8'), data: buf.slice(p + 30 + n + x, p + 30 + n + x + sz) }); p += 30 + n + x + sz; }
  return names;
}
function scanContent(entries) {
  const problems = [];
  for (const e of entries) {
    if (FORBIDDEN_PATH.test(e.name)) problems.push('verbotener Pfad: ' + e.name);
    if (/\.(png|jpe?g|gif|pdf|ico|webp)$/i.test(e.name)) continue;
    const text = e.data.toString('utf8');
    for (const [re, label] of FORBIDDEN_CONTENT) { const m = text.match(re); if (m) problems.push(`${label} in ${e.name}: ${m[0].slice(0, 40)}`); }
  }
  return problems;
}
const MARKER = '.bcm-release-output';
function prepareOut(dir) {
  const forbidden = [ROOT, path.dirname(ROOT), os.homedir(), path.parse(dir).root].map(p => path.resolve(p));
  if (forbidden.includes(path.resolve(dir))) throw new Error('Ausgabeordner nicht zulässig: ' + dir);
  if (fs.existsSync(dir)) {
    const entries = fs.readdirSync(dir);
    if (entries.length && !entries.includes(MARKER)) throw new Error('Ausgabeordner ist nicht leer und stammt nicht von diesem Werkzeug: ' + dir);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, MARKER), 'Erzeugt von tools/release/build-release.mjs\n');
}
export function build({ label = '', outDir, allowDirty = false } = {}) {
  if (label && !/^[0-9A-Za-z.-]{1,20}$/.test(label)) throw new Error('Ungültiges Label (erlaubt: Buchstaben, Ziffern, Punkt, Bindestrich): ' + label);
  const commit = git('rev-parse', 'HEAD');
  if (!commit) throw new Error('Kein Git-Commit gefunden — Release-Build nur aus einem Git-Checkout möglich');
  const dirtyFiles = (git('status', '--porcelain', '--untracked-files=no') || '').split('\n').filter(Boolean);
  if (dirtyFiles.length && !allowDirty) throw new Error('Arbeitsbaum hat uncommittete Änderungen (Inhalte kämen trotzdem aus dem Commit; zur Klarheit abgebrochen). Erst committen oder --allow-dirty.');
  const html = gitBlob('bcm-starter-kit.html').toString('utf8');
  const version = (html.match(/const APP_VERSION = '([^']+)'/) || [])[1];
  if (!version) throw new Error('APP_VERSION nicht gefunden');
  const csp = analyse(html);
  if (csp.current !== csp.expected) throw new Error('CSP passt nicht zum Skript — node tools/build/csp.mjs --write');
  const tag = 'v' + version + (label ? '-' + label : '');
  const base = 'bcm-starter-kit-' + tag;
  const dir = outDir || path.join(ROOT, 'dist', base);
  prepareOut(dir);
  const files = listFiles();
  const entries = files.map(f => ({ name: f, data: gitBlob(f) }));
  const problems = scanContent(entries);
  if (problems.length) throw new Error('Inhaltsprüfung fehlgeschlagen:\n  ' + problems.join('\n  '));
  const zipBuf = zip(entries, base + '/');
  fs.writeFileSync(path.join(dir, base + '.zip'), zipBuf);
  fs.writeFileSync(path.join(dir, 'bcm-starter-kit.html'), html);
  const dirty = dirtyFiles.length > 0;
  const manifest = {
    product: 'BCM Starter Kit', version, label: label || null, tag,
    source: { repository: 'riemer-consulting/bcm-starter-kit', commit, contentFrom: 'git HEAD (git ls-files + git show)', trackedChangesInWorkingTree: dirty },
    builtWith: { node: process.version, git: git('--version'), tool: 'tools/release/build-release.mjs', zipMethod: 'store', zipTimestamp: '2026-01-01T00:00:00' },
    csp: { scriptHash: csp.hash, policy: csp.current },
    runtimeDependencies: [],
    files: entries.map(e => ({ path: e.name, size: e.data.length, sha256: sha256(e.data) }))
  };
  fs.writeFileSync(path.join(dir, 'release-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  const sbom = {
    bomFormat: 'CycloneDX', specVersion: '1.5', version: 1,
    serialNumber: 'urn:uuid:' + (() => { const h = sha256('bcm-starter-kit-' + tag + '-' + (commit || '')); return [h.slice(0, 8), h.slice(8, 12), '5' + h.slice(13, 16), '8' + h.slice(17, 20), h.slice(20, 32)].join('-'); })(),
    metadata: { component: { 'bom-ref': `pkg:github/riemer-consulting/bcm-starter-kit@${tag}`, type: 'application', name: 'bcm-starter-kit', version, licenses: [{ license: { id: 'Apache-2.0' } }],
      hashes: [{ alg: 'SHA-256', content: sha256(Buffer.from(html, 'utf8')) }], purl: `pkg:github/riemer-consulting/bcm-starter-kit@${tag}` },
      properties: [{ name: 'runtime-dependencies', value: 'keine (eine HTML-Datei, keine externen Skripte, Schriften oder Bibliotheken)' }] },
    components: [], dependencies: [{ ref: `pkg:github/riemer-consulting/bcm-starter-kit@${tag}`, dependsOn: [] }]
  };
  fs.writeFileSync(path.join(dir, 'sbom.cdx.json'), JSON.stringify(sbom, null, 2) + '\n');
  const sumFiles = [base + '.zip', 'bcm-starter-kit.html', 'release-manifest.json', 'sbom.cdx.json'];
  const sums = sumFiles.map(f => sha256(fs.readFileSync(path.join(dir, f))) + '  ' + f).join('\n') + '\n';
  fs.writeFileSync(path.join(dir, 'SHA256SUMS'), sums);
  return { dir, base, tag, commit, zipSha: sha256(zipBuf), files: files.length, dirty, problems };
}
export function verifyDir(dir) {
  const errs = [];
  const lines = fs.readFileSync(path.join(dir, 'SHA256SUMS'), 'utf8').trim().split('\n');
  for (const l of lines) { const [h, f] = l.split(/\s+/); if (sha256(fs.readFileSync(path.join(dir, f))) !== h) errs.push('Prüfsumme falsch: ' + f); }
  const zipName = fs.readdirSync(dir).find(f => f.endsWith('.zip'));
  const unexpected = fs.readdirSync(dir).filter(f => ![zipName, 'bcm-starter-kit.html', 'release-manifest.json', 'sbom.cdx.json', 'SHA256SUMS', 'SHA256SUMS.sig', MARKER].includes(f));
  if (unexpected.length) return ['Unerwartete Dateien im Ausgabeordner: ' + unexpected.join(', ')];
  const entries = readZipNames(fs.readFileSync(path.join(dir, zipName)));
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'release-manifest.json'), 'utf8'));
  const prefix = zipName.replace(/\.zip$/, '') + '/';
  const byName = Object.fromEntries(entries.map(e => [e.name.slice(prefix.length), e.data]));
  for (const f of manifest.files) { if (!byName[f.path]) errs.push('fehlt im ZIP: ' + f.path); else if (sha256(byName[f.path]) !== f.sha256) errs.push('Abweichung im ZIP: ' + f.path); }
  if (entries.length !== manifest.files.length) errs.push('ZIP enthält nicht deklarierte Dateien');
  if (!byName['bcm-starter-kit.html'] || !byName['bcm-starter-kit.html'].equals(fs.readFileSync(path.join(dir, 'bcm-starter-kit.html')))) errs.push('HTML im ZIP weicht von der Einzeldatei ab');
  const problems = scanContent(entries.map(e => ({ name: e.name.slice(prefix.length), data: e.data })));
  return errs.concat(problems);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    if (args.includes('--verify')) {
      if (args.includes('--sign')) throw new Error('--sign ist mit --verify nicht kombinierbar');
      const base = fs.mkdtempSync(path.join(os.tmpdir(), 'bcm-rel-'));
      try {
        const a = build({ label: opt('--label', ''), outDir: path.join(base, 'a'), allowDirty: true }), b = build({ label: opt('--label', ''), outDir: path.join(base, 'b'), allowDirty: true });
        const errs = verifyDir(path.join(base, 'a'));
        if (a.zipSha !== b.zipSha) errs.push('Nicht reproduzierbar: zwei Builds liefern unterschiedliche ZIPs');
        console.log(`Release-Prüfung ${a.tag}: ${a.files} Dateien, ZIP sha256 ${a.zipSha} (Inhalt aus Commit ${a.commit.slice(0, 12)})`);
        if (errs.length) { console.error('FEHLER:\n  ' + errs.join('\n  ')); process.exit(1); }
      } finally { fs.rmSync(base, { recursive: true, force: true }); }
      console.log('OK: reproduzierbar, Prüfsummen gültig, Manifest vollständig, keine verbotenen Inhalte.');
    } else {
      const r = build({ label: opt('--label', ''), outDir: opt('--out', '') ? path.resolve(opt('--out', '')) : undefined, allowDirty: args.includes('--allow-dirty') });
      const errs = verifyDir(r.dir);
      if (errs.length) { console.error('FEHLER:\n  ' + errs.join('\n  ')); process.exit(1); }
      if (r.dirty) console.warn('WARNUNG: uncommittete Änderungen im Arbeitsbaum (--allow-dirty). Paketinhalt stammt trotzdem ausschließlich aus Commit ' + r.commit + '.');
      const key = opt('--sign', '');
      if (key) {
        const s = spawnSync('ssh-keygen', ['-Y', 'sign', '-f', key, '-n', 'file', path.join(r.dir, 'SHA256SUMS')], { encoding: 'utf8' });
        if (s.status !== 0) { console.error('Signatur fehlgeschlagen: ' + s.stderr); process.exit(1); }
        console.log('Signiert: SHA256SUMS.sig');
      }
      console.log(`Release ${r.tag} gebaut: ${r.dir}\n` + fs.readFileSync(path.join(r.dir, 'SHA256SUMS'), 'utf8'));
    }
  } catch (e) { console.error('FEHLER: ' + e.message); process.exit(1); }
}
