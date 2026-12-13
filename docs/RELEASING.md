# Releasing

1. Bump `version` in `package.json` and `desktop/package.json` (semantic versioning; Android `versionCode` is derived
   as `major*10000 + minor*100 + patch`, so it always increases).
2. Update `CHANGELOG.md`. Commit on `main`; CI (`ci.yml`) runs content validation, unit tests, the browser walkthrough
   and an unsigned Android build.
3. Tag the commit: `git tag vX.Y.Z && git push origin vX.Y.Z`. `release.yml` then, from that exact commit:
   - validates content, builds the web bundle, runs unit + browser tests, packages the offline HTML zip;
   - builds the Windows installer and portable exe on a Windows runner and launches the packaged app three ways
     (unpacked, silently installed, portable) with a self-test, checking version info and Authenticode status;
   - builds the Android release APK (signed when the release-key secrets exist), checks application ID, versionName and
     signature, and runs an emulator smoke test (offline first launch, resume, in-place reinstall keeping data);
   - creates a **draft** release with the assets, `SHA256SUMS.txt` and notes generated from the actual test results.
     Only this last job has `contents: write`.
4. Verify the draft (asset names, non-zero sizes, hashes, tag commit, versions), then publish it.
5. A published binary is never replaced. If a package needs a fix, release a new patch version.

A failed job leaves annotations explaining the failure and no draft release.
