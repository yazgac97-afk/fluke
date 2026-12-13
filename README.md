# Fluke Atlas

An interactive atlas of contingency, evidence and historical interpretation, inspired by Brian Klaas's
*Fluke: Chance, Chaos, and Why Everything We Do Matters* (Scribner, 2024). Turkish and English.

> Open a case → view a scene → inspect what was known then → examine a source or causal interpretation →
> compare possible paths → save a note or experiment.

One shared web application runs everywhere:

| Edition | How it is built | Where personal data lives |
|---|---|---|
| Offline HTML (double-click `index.html`) | `npm run build` → `dist/web/index.html` | the browser's local storage |
| Windows x64 (installer + portable) | Electron 45 wrapper in `desktop/` | `%APPDATA%\Fluke Atlas\data` (atomic JSON files) |
| Android (universal APK) | Capacitor 9 wrapper in `mobile/` | the app's private data folder |

The book itself, extracted book text, signing keys and provider credentials are **not** in this repository.

## Repository layout
```
web/src/data/       structured content (cases, scenes, claims, sources, causes, branches)
web/src/i18n*.js    TR/EN interface strings
web/src/app/        the application, in readable modules (concatenated in name order)
web/src/style.css   design tokens (dark / light / high contrast) and layout
scripts/            build, content validation, offline packaging, release notes, icons
tests/              unit tests (node:test) and the browser walkthrough (Playwright)
desktop/            Electron main process, preload bridge, electron-builder config, Windows smoke test
mobile/             Capacitor config, Android patch script, icons, emulator smoke test
server/             optional remote-assistant server boundary (holds the provider key; has a --mock mode)
docs/               authoring, data transfer, signing, releasing; baseline-v0 screenshots and reports
```

## Develop
```bash
node scripts/validate-content.mjs     # content gate: IDs, references, dates, links, branches, translations
node scripts/build-web.mjs            # dist/web/index.html (self-contained, offline)
node --test "tests/unit/*.test.mjs"
pip install -r tests/requirements.txt && python -m playwright install chromium
python tests/e2e/walkthrough.py       # acceptance walkthrough (writes dist/e2e-report.json)
```
Windows app: `cd desktop && npm ci && npm start` (dev window) or `npm run dist:win` on Windows.
Android app: Node 24 + JDK 21 + Android SDK, then `cd mobile && npm ci && npm run copy-www && npm run android:create`
and `cd android && ./gradlew assembleRelease`.

## Documents
- [docs/AUTHORING.md](docs/AUTHORING.md) — adding and validating a case
- [docs/DATA_TRANSFER.md](docs/DATA_TRANSFER.md) — moving notes between browser, Windows and Android
- [docs/SIGNING.md](docs/SIGNING.md) — Windows code-signing status, Android release key custody
- [docs/RELEASING.md](docs/RELEASING.md) — tags, CI gates, draft-to-published releases
- [CHANGELOG.md](CHANGELOG.md)
