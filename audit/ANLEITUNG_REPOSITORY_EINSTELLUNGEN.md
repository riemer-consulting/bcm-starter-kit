# Anleitung für den Repository-Verantwortlichen (GitHub-Einstellungen)

Diese Einstellungen konnten im Rahmen der Entwicklung **nicht selbst geändert
werden**: Es fehlte die Berechtigung, und ohne ausdrückliche Freigabe durften
keine Repository-Einstellungen verändert werden. Alle Schritte erfolgen in der
GitHub-Weboberfläche des Repositorys `riemer-consulting/bcm-starter-kit`.

## 1. Private Vulnerability Reporting aktivieren (OPS-01, 5 Minuten)

`SECURITY.md` verweist auf diesen Meldeweg. Er war bei der Prüfung deaktiviert
(`{"enabled":false}`).

1. **Settings → Code security** (bzw. „Security & analysis“).
2. Bei **Private vulnerability reporting** auf **Enable** klicken.
3. Kontrolle: Auf der Seite **Security** erscheint „Report a vulnerability“.

## 2. Branch-Schutz für `main` (OPS-02)

1. **Settings → Branches → Add branch ruleset** (oder „Add rule“), Ziel: `main`.
2. Aktivieren:
   - **Require a pull request before merging** (mindestens 1 Review);
   - **Require status checks to pass**: die Jobs der Pipeline „Pruefung“ hinzufügen:
     - `Statische Pruefungen und Release-Artefakte`
     - `Browser-Tests Chromium`
     - `Browser-Tests WebKitGTK (WebKit-Engine, nicht Safari)`

     Die Checks erscheinen erst nach dem ersten Lauf der Pipeline;
   - **Block force pushes**;
   - optional **Require signed commits**.
3. Speichern.

## 3. Weitere Sicherheitseinstellungen

| Einstellung | Ort | Empfehlung |
|---|---|---|
| Secret scanning + Push protection | Settings → Code security | aktivieren (für öffentliche Repositories kostenlos) |
| Dependabot alerts | Settings → Code security | aktivieren (betrifft `test/package-lock.json` und `tabletop-regie`) |
| Actions-Berechtigungen | Settings → Actions → General | „Allow riemer-consulting actions and reusable workflows“ oder „Allow select actions“ (die Pipeline braucht **keine** Fremd-Actions); „Workflow permissions: Read repository contents“ |
| Fork-PR-Workflows | Settings → Actions → General | „Require approval for all outside collaborators“ |
| Tag-Schutz | Settings → Rules → Tag ruleset für `v*` | nur Maintainer dürfen Release-Tags anlegen |

## 4. Signaturschlüssel für Releases (optional, empfohlen)

1. Einen SSH-Schlüssel nur für Release-Signaturen erzeugen, z. B. mit `ssh-keygen -t ed25519 -C "release-signing"`.
2. Den öffentlichen Schlüssel auf GitHub unter **Settings (Benutzer) → SSH and GPG keys → New SSH key → Key type: Signing Key** hinterlegen.
3. Den öffentlichen Schlüssel zusätzlich in einer Datei `allowed_signers` im Repository veröffentlichen.
4. Beim Release `node tools/release/build-release.mjs --sign <privater Schlüssel>` verwenden.

## 5. Nach der Freigabe von v2.5.0

- Release gemäß `docs/release-process.md` erstellen und **alle** Dateien aus `dist/` anhängen.
- Optional ein Security Advisory zu ≤ 2.4.1 (SEC-XSS-01) veröffentlichen.
- In der Release-Beschreibung auf die verpflichtende Passwortvergabe und die Migrationsanleitung hinweisen.
