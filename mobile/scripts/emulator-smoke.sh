#!/usr/bin/env bash
# Android emulator smoke test (CI). Fresh install with networking off, background/resume, in-place reinstall with saved data.
# Results are written to $OUT (default emulator-report) and printed as GitHub annotations.
set -u
APK="$1"; PKG=io.github.yazgac97afk.flukeatlas; OUT="${OUT:-emulator-report}"; mkdir -p "$OUT"
note() { echo "$1" | tee -a "$OUT/log.txt"; }
fail=0
adb wait-for-device; adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0
adb uninstall "$PKG" >/dev/null 2>&1 || true
adb install "$APK" | tee -a "$OUT/log.txt" || { echo "::error title=emulator::install failed"; exit 1; }
adb shell svc wifi disable; adb shell svc data disable; adb shell cmd connectivity airplane-mode enable 2>/dev/null || true
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" | tee -a "$OUT/log.txt"
# the emulator's adb link can drop briefly after networking is switched off: wait and retry until the self-test line appears
for i in $(seq 1 18); do sleep 5; adb wait-for-device; adb logcat -d > "$OUT/logcat-first.txt" 2>/dev/null; grep -q 'FLUKE_SELFTEST {' "$OUT/logcat-first.txt" && break; done
B1=$(grep -o 'FLUKE_SELFTEST {.*}' "$OUT/logcat-first.txt" | head -1)
note "first launch (offline): $B1"
echo "$B1" | grep -q '"ok":true' && echo "$B1" | grep -q '"platform":"android"' && echo "$B1" | grep -q '"caseId":"kyoto-kokura-1945"' && echo "$B1" | grep -q '"playing":false' && echo "$B1" | grep -q '"lang":"tr"' || { echo "::error title=emulator first launch::$B1"; fail=1; }
adb exec-out screencap -p > "$OUT/first-launch.png"
adb shell input keyevent KEYCODE_HOME; sleep 3
adb shell am start -n "$PKG/.MainActivity"; sleep 5
TOP=$(adb shell dumpsys activity activities | grep -m1 -E 'mResumedActivity|topResumedActivity' || true); note "after resume: $TOP"
echo "$TOP" | grep -q "$PKG" || { echo "::error title=emulator resume::$TOP"; fail=1; }
adb shell am force-stop "$PKG"
adb install -r "$APK" | tee -a "$OUT/log.txt" || { echo "::error title=emulator::reinstall failed"; fail=1; }
adb logcat -c; adb shell am start -W -n "$PKG/.MainActivity" >/dev/null
for i in $(seq 1 18); do sleep 5; adb wait-for-device; adb logcat -d > "$OUT/logcat-second.txt" 2>/dev/null; grep -q 'FLUKE_SELFTEST {' "$OUT/logcat-second.txt" && break; done
B2=$(grep -o 'FLUKE_SELFTEST {.*}' "$OUT/logcat-second.txt" | head -1)
note "after in-place reinstall: $B2"
echo "$B2" | grep -q '"restored":true' || { echo "::error title=emulator data after reinstall::$B2"; fail=1; }
adb shell input keyevent KEYCODE_BACK; sleep 3
adb exec-out screencap -p > "$OUT/after-back.png"
adb shell dumpsys package "$PKG" | grep -E 'versionCode|versionName' | head -2 | tee -a "$OUT/log.txt"
[ $fail -eq 0 ] && echo "::notice title=emulator::fresh offline launch, resume and in-place reinstall passed (emulator, not a physical device)"
exit $fail
