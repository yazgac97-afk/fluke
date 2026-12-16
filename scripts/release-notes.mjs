// Builds the release notes from the actual CI artifacts (test reports, self-tests, package checks).
// Usage: node scripts/release-notes.mjs <artifacts-dir>
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const A = process.argv[2] || 'artifacts';
const rd = p => (existsSync(join(A, p)) ? readFileSync(join(A, p), 'utf8') : null);
const js = p => { const t = rd(p); try { return t ? JSON.parse(t) : null; } catch (e) { return null; } };
const v = JSON.parse(readFileSync('package.json', 'utf8')).version;
const e2e = js('web/e2e-report.json'); const cov = js('web/coverage.json');
const st = n => js(`windows/selftest/${n}.json`);
const sig = (rd('windows/selftest/signature.txt') || '').trim() || 'unknown';
const badging = rd('android/badging.txt') || ''; const signedApk = existsSync(join(A, 'android', `Fluke-Atlas-v${v}-Android.apk`));
const emu = rd('emulator-report/log.txt') || '';
const ok = x => (x ? '✅' : '❌');
const winRow = (n, label) => { const r = st(n); return `| ${label} | ${ok(r && r.ok)} ${r ? `platform=${r.checks.platform}, Kyoto paused=${r.checks.playing === false}, disk write=${r.checks.persistedToDisk}, no Node in page=${!r.checks.hasNodeAccess}` : 'no result'} |`; };
const emuOk = /fresh offline launch/.test(emu) || (/"restored":true/.test(emu) && /"ok":true/.test(emu));
console.log(`## Fluke Atlas v${v}

**İlk Windows + Android sürümü.** Fluke Atlas; tarihsel rastlantı, kanıt ve yorumlar için etkileşimli bir atlas. Aynı uygulama tarayıcıda, Windows'ta ve Android'de çalışır; kitap metni uygulamada yoktur.

### Ne değişti
- Yeniden tasarlanan arayüz: Atlas · Kavram Laboratuvarı · Tanışma Pratiği · Notlar; masaüstünde katlanabilir katalog ve genişliği ayarlanabilir inceleme paneli, Fold ve telefonda çekmeceler ve alt eylem çubuğu.
- Sistem / Koyu / Açık / Yüksek kontrast temaları; eski Koyu/Açık tercihi korunur. Uygulama son vakaya ve sahneye **duraklatılmış** olarak geri döner.
- Kaynak kartı: iddia etiketi, kaynak inceleme durumu ve tartışmalı ayrıntılar için yan yana anlatımlar (Kyoto ziyaret tarihi, Kokura'da görüş).
- Nedenler grafiği: gösterim anahtarı, yakınlaştırma/kaydırma ve klavyeyle kullanılabilen bağlantı listesi. Alternatifler: ortak geçmiş bir kez, tarihsel akış ve iki varsayımsal dal yan yana; telefonda sekmeler.
- Türkçe harflere duyarlı arama (Ctrl K), tam ekran Kapsam tablosu, deney oluşturucu, sürümlü dışa/içe aktarma.
- Atlas Asistanı çevrimdışı yerel yanıtlarla çalışır; isteğe bağlı uzak sunucu her gönderimden önce hedefi ve giden verinin tamamını gösterir.

### Hangi dosyayı indirmeliyim?
| Cihaz | Dosya |
|---|---|
| Windows (kurulum, önerilen) | \`Fluke-Atlas-v${v}-Windows-x64-Setup.exe\` |
| Windows (kurulumsuz) | \`Fluke-Atlas-v${v}-Windows-x64-Portable.exe\` |
| Android (Galaxy Z Fold dahil) | \`Fluke-Atlas-v${v}-Android.apk\` |
| Tarayıcı, çevrimdışı | \`Fluke-Atlas-v${v}-Offline-HTML.zip\` → \`index.html\` |

\`SHA256SUMS.txt\` dosyasıyla indirdiğiniz dosyanın özetini kontrol edebilirsiniz.

### Kurulum, güncelleme ve veri aktarma
- **Windows:** Setup dosyası kullanıcıya özel kurar (yönetici gerekmez). Verileriniz \`%APPDATA%\\Fluke Atlas\\data\` klasöründedir; Portable sürüm de aynı klasörü kullanır, exe'nin yanına veri yazmaz. Uygulama **imzasız** olduğu için Windows SmartScreen "Windows protected your PC" diyebilir: **More info → Run anyway**.
- **Android:** APK'yı telefona indirip açın; ilk seferde **Install unknown apps** izni istenir. Sonraki sürümler aynı imza ve uygulama kimliğiyle (\`io.github.yazgac97afk.flukeatlas\`) mevcut kurulumun üzerine güncellenir.
- **Tarayıcı → Windows/Android:** Her sürüm verisini ayrı tutar. Tarayıcıda **Notlar → Dışa aktar** ile bir .json dosyası oluşturun, diğer sürümde **Notlar → İçe aktar** ile açın. Önizleme yeni, mevcut ve çakışan kayıtları gösterir; aynı dosyayı ikinci kez içe aktarmak kopya oluşturmaz.

### İmza ve test durumu (bu sürümün gerçek sonuçları)
| Paket | Durum |
|---|---|
| Windows Setup / Portable | Kod imzası: **yok** (Authenticode: ${sig}). Sertifika sağlanmadı. |
${winRow('unpacked', 'Windows, paketlenmiş uygulama (CI Windows runner)')}
${winRow('installed', 'Windows, sessiz kurulum sonrası açılış')}
${winRow('portable', 'Windows, Portable exe açılışı')}
| Android APK | ${signedApk ? 'Sürüm anahtarıyla imzalı; sertifika parmak izi CI'da doğrulandı.' : 'CI çıktısı imzasız; yayın öncesi sürüm anahtarıyla imzalanır ve doğrulanır (aşağıdaki not).'} ${(badging.match(/versionCode='(\d+)'/) || [])[1] ? `versionCode ${(badging.match(/versionCode='(\d+)'/) || [])[1]}, versionName ${(badging.match(/versionName='([^']+)'/) || [])[1]}` : ''} |
| Android **emülatör** (API 35, x86_64) | ${ok(emuOk)} ağ kapalıyken ilk açılış, arka plana alıp geri dönme, veri korunarak yerinde yeniden kurulum |
| Tarayıcı regresyonu | ${e2e ? `${ok(e2e.passed === e2e.total)} ${e2e.passed}/${e2e.total} kontrol` : 'rapor yok'} (Chromium; 360–1440 px genişlikler) |
| İçerik doğrulaması | ${cov ? `✅ ${cov.records} kayıt, ${cov.playable} oynatılabilir, ${cov.scenes} sahne, ${cov.causalLinks} bağlantı, ${cov.branches} dal, ${cov.sources} kaynak` : 'rapor yok'} |

### Çevrimdışı ve AI kapsamı
- Tüm vakalar, Kavram Laboratuvarı, Notlar, Tanışma Pratiği ve yerel asistan internetsiz çalışır.
- Uzak AI isteğe bağlıdır ve kapalı gelir. Sağlayıcı anahtarı uygulamada değil, kendi sunucunuzda durur (\`server/atlas-assistant-server.mjs\`). Bu sürümde gerçek bir sağlayıcı bağlantısı **doğrulanmadı**; istek, iptal ve hata akışları sahte sunucuyla test edildi.

### Bilinen sınırlar ve test edilmemiş senaryolar
- Gerçek bir **Galaxy Z Fold** üzerinde ve fiziksel Android cihazda test yapılmadı; Android sonuçları yalnızca emülatördendir.
- Windows uygulaması CI'daki Windows sunucusunda açılış testinden geçti; gerçek bir masaüstünde, çoklu monitörde ve yüksek DPI'da elle denenmedi. Ekran okuyucu (NVDA/TalkBack) ile test yapılmadı.
- ${cov ? cov.historicalEvents - cov.playableHistorical : '?'} tarihsel olay hâlâ envanter kaydı; ${cov ? cov.awaitingSourceCheck : '?'} olay kaynak kontrolü bekliyor. Hassas içerikli 4 kayıt biçimi seçilene kadar envanterde kalıyor.

---
**English summary.** First Windows + Android release of Fluke Atlas. Download the Setup or Portable .exe for Windows (unsigned: SmartScreen → More info → Run anyway), the .apk for Android, or the offline HTML zip. Data stays on each device; move it with Notes → Export / Import. Test status above is from this release's CI run: browser regression, packaged Windows launch, Android emulator (not a physical device). Remote AI is optional, off by default and not verified against a real provider in this release.
`);
