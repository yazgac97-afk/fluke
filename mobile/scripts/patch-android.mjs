// Applies Fluke Atlas settings to the Capacitor-generated Android project (mobile/android).
// Deterministic: safe to run after every `npx cap add android`.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)); const mobile = join(here, '..'); const root = join(mobile, '..');
const android = join(mobile, 'android'); const app = join(android, 'app'); const res = join(app, 'src', 'main', 'res');
if (!existsSync(app)) throw new Error('mobile/android missing: run `npx cap add android` first');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const [maj, min, pat] = version.split('.').map(n => parseInt(n, 10));
const versionCode = maj * 10000 + min * 100 + pat; /* monotonic for semver releases: 0.1.0 → 100, 0.2.0 → 200, 1.0.0 → 10000 */
const edit = (f, fn) => { const s = readFileSync(f, 'utf8'); const o = fn(s); if (o === s) throw new Error('no change applied to ' + relative(mobile, f)); writeFileSync(f, o); };

// 1. version + release signing (credentials only from the environment of an authorized release job)
edit(join(app, 'build.gradle'), s => {
  s = s.replace(/versionCode \d+/, `versionCode ${versionCode}`).replace(/versionName "[^"]*"/, `versionName "${version}"`);
  s = s.replace(/(\n\s*buildTypes \{)/, `
    signingConfigs {
        release {
            if (System.getenv("FA_KEYSTORE_FILE")) {
                storeFile file(System.getenv("FA_KEYSTORE_FILE"))
                storePassword System.getenv("FA_KEYSTORE_PASSWORD")
                keyAlias System.getenv("FA_KEY_ALIAS")
                keyPassword System.getenv("FA_KEY_PASSWORD")
                storeType "pkcs12"
            }
        }
    }$1`);
  s = s.replace(/(release \{\s*\n\s*minifyEnabled)/, `release {\n            if (System.getenv("FA_KEYSTORE_FILE")) { signingConfig signingConfigs.release }\n            minifyEnabled`);
  return s;
});
// 2. manifest: no cloud backup of private notes; keyboard resizes the web view
edit(join(app, 'src', 'main', 'AndroidManifest.xml'), s => s
  .replace('android:allowBackup="true"', 'android:allowBackup="false"\n        android:fullBackupContent="false"')
  .replace('android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:windowSoftInputMode="adjustResize"'));
// 3. launch appearance: graphite background with the Fluke Atlas mark (replaces the default splash images)
for (const d of readdirSync(res)) { const dir = join(res, d); if (d.startsWith('drawable') && statSync(dir).isDirectory()) for (const f of readdirSync(dir)) if (/^splash\./.test(f)) rmSync(join(dir, f)); }
mkdirSync(join(res, 'drawable'), { recursive: true });
writeFileSync(join(res, 'drawable', 'splash.xml'), `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/fa_background"/>
    <item android:gravity="center" android:width="160dp" android:height="160dp" android:drawable="@mipmap/ic_launcher_foreground"/>
</layer-list>
`);
writeFileSync(join(res, 'values', 'fa_colors.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="fa_background">#101419</color>
    <color name="fa_toolbar">#191F27</color>
    <color name="fa_accent">#78D3E8</color>
</resources>
`);
writeFileSync(join(res, 'values', 'styles.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">@color/fa_toolbar</item>
        <item name="colorPrimaryDark">@color/fa_background</item>
        <item name="colorAccent">@color/fa_accent</item>
        <item name="android:windowBackground">@color/fa_background</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/fa_background</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/fa_background</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
`);
// 4. adaptive icon and legacy icons
const src = join(mobile, 'resources', 'android', 'res');
const copyTree = (from, to) => { for (const f of readdirSync(from)) { const a = join(from, f), b = join(to, f); if (statSync(a).isDirectory()) { mkdirSync(b, { recursive: true }); copyTree(a, b); } else copyFileSync(a, b); } };
copyTree(src, res);
console.log(`android patched: versionName ${version}, versionCode ${versionCode}`);
