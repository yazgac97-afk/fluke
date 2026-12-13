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
- Key: RSA 4096, PKCS12, alias `fluke-atlas`, valid until 2056.
  SHA-256 certificate fingerprint `ED:68:12:23:9A:57:03:69:2C:C0:4A:4D:7E:E9:86:FB:7E:CB:D0:84:44:49:AF:EE:B7:FE:F3:64:F9:D9:03:6C`.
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
