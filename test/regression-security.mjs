#!/usr/bin/env node
/**
 * Sicherheits-Regression (seit v2.4.2; ab v2.5.0 Teil der E2E-Suite).
 * Führt die sicherheitsrelevanten Szenarien der Suite aus:
 *   T-03 kein Klartext · T-04 fremde HTML-Datei · T-07 Manipulation ·
 *   T-12 Bereinigung (PRIV-01) · T-13 Snapshot/Logo (PRIV-02) ·
 *   T-14 präparierte Datei (SEC-XSS-01) · T-15 CSP (SEC-CSP-01) ·
 *   T-19 mehrere Tabs · T-21 offline · T-22 Export/CSV (SEC-CSV-01)
 * Nutzung: node test/regression-security.mjs   (Voraussetzung wie test/e2e/suite.mjs)
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const r = spawnSync(process.execPath, [path.join(here, 'e2e', 'suite.mjs'), '--browser', 'chromium', '--only', 'T-03,T-04,T-07,T-12,T-13,T-14,T-15,T-19,T-21,T-22'].concat(process.argv.slice(2)), { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);
