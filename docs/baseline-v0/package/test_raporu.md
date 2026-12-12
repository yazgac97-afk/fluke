# Test raporu — Fluke Atlas HTML prototipi

Tarih: 12.12.2026 · Ortam: headless Google Chrome (Playwright) · Masaüstü 1440×900 ve 1280×860, telefon 390×844 · Çevrimdışı mod, kayıt hatası benzetimi (`?failstore=1`).

## 1. Kabul denemesi — 40/40 passed
Talimatın 10. bölümündeki 7 adım (S1–S7) ile ilk açılış, kayıt hatasında metnin korunması ve düz metin güvenliği.

| Sonuç | Kontrol |
|---|---|
| ✓ | first open TR/dark/Kyoto |
| ✓ | scene 1 shows place/date/source |
| ✓ | S1 paused on scene 2 |
| ✓ | S1 scene 2 book reference visible |
| ✓ | S2 question shown |
| ✓ | S2 history + two hypothetical branches |
| ✓ | S2 first divergence + assumptions |
| ✓ | S2 shared history shown once until divergence (Kokura bp) |
| ✓ | S3 note saved |
| ✓ | S3 EN UI |
| ✓ | S3 note kept in Turkish |
| ✓ | S3 scene/branch/tab preserved |
| ✓ | S3 unsaved draft preserved |
| ✓ | S3 light theme applied |
| ✓ | S4 interpretation tagged |
| ✓ | S4 sourced event tagged |
| ✓ | S4 assumption tagged separately |
| ✓ | S4 time-order caveat |
| ✓ | S4 demo states limits on unmatched |
| ✓ | S5 character wants to leave |
| ✓ | S5 close accepted as completed practice |
| ✓ | S5 exited without saving |
| ✓ | S5 practice not in history chat |
| ✓ | S5 same line in two situations |
| ✓ | S6 offline: case + timeline |
| ✓ | S6 offline: saved note persists |
| ✓ | S6 offline: demo chat answers from scene |
| ✓ | S6 prefs remembered after reload (TR/light) |
| ✓ | S7 mobile: stage on top, controls right below |
| ✓ | S7 mobile: touch targets >= 44px |
| ✓ | S7 mobile: catalog drawer opens |
| ✓ | S7 mobile: case opened from drawer |
| ✓ | S7 mobile: source drawer shows conflict |
| ✓ | S7 mobile: back closes drawer |
| ✓ | S7 export keeps hypothetical label |
| ✓ | S7 export keeps source refs |
| ✓ | S7 export keeps assumptions + note |
| ✓ | Save failure keeps typed text |
| ✓ | User input shown as plain text |
| ✓ | No page errors |

## 2. Ek işlev kontrolleri — 37/37 passed

| Sonuç | Kontrol |
|---|---|
| ✓ | Keyboard → advances |
| ✓ | Keyboard Home restarts |
| ✓ | Space plays |
| ✓ | Space pauses |
| ✓ | Scrub slider jumps |
| ✓ | Theme change keeps scene + play state |
| ✓ | Now view shows hindsight |
| ✓ | Next scene resets to "then" view |
| ✓ | Reduced motion class |
| ✓ | Demo answers differ per question |
| ✓ | Coverage answer uses live data |
| ✓ | Remote provider shows outbound payload |
| ✓ | Outbound excludes PDF text |
| ✓ | Removing case chip updates payload |
| ✓ | Remote send explains it is off |
| ✓ | Removed context can be restored |
| ✓ | Chat draft fills custom branch form |
| ✓ | Custom branch saved as experiment |
| ✓ | Toy model reproducible with same seed |
| ✓ | Different seed changes run |
| ✓ | Two experiments compared side by side |
| ✓ | Note search filters |
| ✓ | Note edit saved |
| ✓ | Note delete (two-step) |
| ✓ | Notes JSON export |
| ✓ | Note added to context chips |
| ✓ | Sensitivity diverges |
| ✓ | Sensitivity run/stop |
| ✓ | Sensitivity reset |
| ✓ | Rule shown as MathML |
| ✓ | Path: early choice closes options |
| ✓ | Path reset |
| ✓ | Hindsight shows guesses unchanged + outcome + question |
| ✓ | Back to related case |
| ✓ | All 24 playable cases render scenes/causes/alt |
| ✓ | Inventory record shows pending work in EN |
| ✓ | Practice UI in EN |

## 3. Veri bütünlüğü
`validate.js`: 107 kaydın tümünde kimlik tekilliği, bölüm ve PDF sayfa aralığı, her sahnede kitap sayfası referansı, iddia etiketleri, kaynak kimlikleri, nedensel bağlantı uçları, dönüm noktası sahneleri ve TR/EN çeviri anahtarları — 0 hata.

## 4. Yapılmayan testler
- Gerçek Android cihaz (Galaxy Z Fold kapalı/açık ekran) ve Windows masaüstü
- Gerçek ekran okuyucu (NVDA, TalkBack) ile dinleme
- Gerçek AI sağlayıcısı (henüz bağlı değil)
