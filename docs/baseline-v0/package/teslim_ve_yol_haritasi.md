# Teslim notu ve yol haritası

## Teslim durumu
- **HTML prototipi** — `uygulama/index.html`, tek dosya, harici bağımlılık yok, çevrimdışı çalışır.
- Windows masaüstü paketi — henüz üretilmedi.
- Android APK — henüz üretilmedi.

## Platform uyarlama noktaları
Platforma bağlı her şey kodda tek bir `Platform` nesnesinde toplanmıştır:

| İşlev | HTML (şimdi) | Masaüstü (Electron/Tauri) | Android (Capacitor) |
|---|---|---|---|
| Yerel depolama | `localStorage` | dosya / SQLite | Preferences / Filesystem |
| Dosya kaydetme (JSON dışa aktarma) | indirme bağlantısı | kaydet penceresi + dosya sistemi | Filesystem + paylaş menüsü |
| Geri gezinme | `popstate` | — | donanım geri tuşu |
| Gerçek AI | yerel demo | `RemoteProvider.send` → sunucu | `RemoteProvider.send` → sunucu |

API anahtarı istemcide tutulmaz; gerçek çağrılar sunucu üzerinden yapılacaktır. Dışarı gidecek içerik kullanıcıya önceden gösterilir.

Masaüstünde pencere yeniden boyutlandırma (duyarlı düzen hazır), Android'de dokunma hedefleri (≥44 px), ekran döndürme ve Z Fold'un iki ekran genişliği hesaba katılmıştır; gerçek cihazda denenmesi gerekir.

## Bilinen sınırlar
- 75 tarihsel olay henüz envanterde (eksik işleri `veri/vaka_envanteri.csv` ve uygulamadaki Kapsam görünümünde).
- 86 olay kaynak kontrolü bekliyor; dış kaynakların çoğu arama özetinden okundu.
- Hassas içerikli dört kayıt (1905 aile trajedisi, 1966 Whitman vakası, Kubbetüs Sahra planı, Marc Bloch) bilinçli olarak canlandırılmadı; biçimi kullanıcı kararı bekliyor.
- Kitap taraması tarih ve özel ad işaretli cümleler + olay sayfalarının tam okunmasıyla yapıldı; işaretsiz kısa değiniler kaçmış olabilir.
- Tasarım token'ları talimattaki Autospreader değerlerinden uygulandı; tema dosyasının kendisi teslim edilmemişti.

## Sonraki adımlar
1. Windows masaüstü paketi
2. Android APK (Z Fold)
3. Sunucu üzerinden gerçek AI bağlantısı
4. Kalan tarihsel olayların sahneleri, nedenler ağı, alternatif dalları ve kaynak kontrolü
