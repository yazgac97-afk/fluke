# Signing

## Windows
No code-signing certificate was provided, so the Windows installer and portable executables are **unsigned**.
Windows SmartScreen may show "Windows protected your PC" → **More info → Run anyway**. Release notes state the
Authenticode status measured in CI for every release. To sign later, obtain an authorized certificate (or an Azure
Trusted Signing account), store it only as GitHub Actions secrets (`CSC_LINK` / `CSC_KEY_PASSWORD`, or the Azure
variables electron-builder documents), and remove `CSC_IDENTITY_AUTO_DISCOVERY: false` from the release workflow.
Never commit certificates.

## Android release key
- Application ID: `io.github.yazgac97afk.flukeatlas` — permanent once released.
- Key: RSA 4096, PKCS12, alias `fluke-atlas`, valid until 2057 (generated 16 Dec 2026).
  SHA-256 certificate fingerprint `04:C2:7B:60:DD:FB:57:64:E5:58:EB:69:D4:89:17:58:15:2C:B7:9E:4D:DB:94:A3:05:2C:30:AF:AC:DE:B1:2C`.
- The first key generated during development (fingerprint `ED:68:…:03:6C`) was lost before any release was published;
  no APK signed with it was ever released, so it was replaced by the key above before v0.1.0.
- Every future APK must be signed with this same key, or Android will refuse to update installed copies in place.

### Custody
The keystore file and its password are held by the repository owner (delivered privately, outside Git, outside release
assets and logs). Keep two offline backups (for example an encrypted USB drive and a password manager attachment).
If the key is lost, existing installs cannot be updated; users would have to uninstall (losing local data unless they
export first) and install a newly keyed app.

### Signing in CI (recommended for future releases)
Add these repository secrets (GitHub → Settings → Secrets and variables → Actions → New repository secret):

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_B64` | base64 of the `.p12` file (`base64 -w0 fluke-atlas-release.p12`; PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("fluke-atlas-release.p12"))`) |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | `fluke-atlas` |
| `ANDROID_KEY_PASSWORD` | key password (same as the keystore password) |

Only the tag-triggered `release` workflow reads them; pull-request workflows never do. The key file is written to the
runner's temp folder for the Gradle step and deleted right after.

### Signing outside CI (used for v0.1.0)
Without the secrets, CI builds an unsigned release APK. It is then signed with the release key using Google's
`apksig` library (APK Signature Scheme v2/v3), zip-aligned, verified, and only then attached to the draft release.
