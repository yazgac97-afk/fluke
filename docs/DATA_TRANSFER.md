# Moving your data between the browser, Windows and Android

Each edition keeps its own storage; nothing is shared or synced automatically.

1. In the edition that has your data: **Notes → Export** (or **Settings → Data → Export**). A JSON file is created
   (browser: downloaded; Windows: a Save dialog; Android: the Share sheet).
2. Move the file (USB, e-mail to yourself, cloud drive — your choice).
3. In the other edition: **Notes → Import**, pick the file, check the preview, press **Import**.

## What a transfer file contains
`format: "fluke-atlas-transfer"`, `schemaVersion: 2`, app version, platform and export time; your notes (text in the
original language, with the case / scene / branch IDs they are attached to); saved experiments (always labelled
*Hypothetical scenario*, with sourced shared history kept separate from imagined steps); your language and theme.
The private Meeting Practice journal is included only when you export it explicitly. Book text, source files and API
keys are never included.

## How import protects existing data
The file is parsed and validated before anything changes. Invalid records are skipped and counted. A record that is
already present (same ID and content) is not added again, so re-importing the same file creates no duplicates. A record
with the same ID but different content is either skipped (default) or added as a copy — you choose in the preview.
A malformed file changes nothing. Files exported by the v0 HTML prototype (notes or experiments) are accepted.
