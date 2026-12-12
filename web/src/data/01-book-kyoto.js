/* ===== Fluke Atlas — veri katmanı 1: kitap, bölümler, kaynaklar, Kyoto vakası =====
   Tüm anlatım özgün özet/parafrazdır; kitaptan uzun pasaj aktarılmaz.
   pdf = PDF sayfa numarası (bu dosyada 307 sayfa). Basılı sayfalar yalnızca kitabın dizininden alınır. */
const L = (tr, en) => ({ tr, en });

const BOOK = {
  title: `Fluke: Chance, Chaos, and Why Everything We Do Matters`,
  author: `Brian Klaas`, publisher: `Scribner`, year: 2024,
  pdfPages: 307,
  printNote: L(`Bu PDF bir e-kitap dönüşümüdür; basılı sayfa numaraları sayfalarda işaretli değildir. Basılı sayfalar yalnızca kitabın kendi dizininden (PDF s. 280–306) alındı; dizinde yoksa boş bırakıldı.`,
               `This PDF is an e-book conversion; print page numbers are not marked on its pages. Print pages come only from the book's own index (PDF pp. 280–306) and are left blank when the index has none.`)
};

const CHAPTERS = [
  { n: 1, title: L(`Giriş`, `Introduction`), pdf: [5, 20], scanned: true },
  { n: 2, title: L(`Herhangi bir şeyi değiştirmek her şeyi değiştirir`, `Changing Anything Changes Everything`), pdf: [21, 38], scanned: true },
  { n: 3, title: L(`Her şey bir sebeple olmaz`, `Everything Doesn't Happen for a Reason`), pdf: [39, 60], scanned: true },
  { n: 4, title: L(`Beynimiz gerçeği neden çarpıtır`, `Why Our Brains Distort Reality`), pdf: [61, 73], scanned: true },
  { n: 5, title: L(`İnsan sürüsü`, `The Human Swarm`), pdf: [74, 95], scanned: true },
  { n: 6, title: L(`Herakleitos kuralı`, `Heraclitus Rules`), pdf: [96, 117], scanned: true },
  { n: 7, title: L(`Hikâye anlatan hayvan`, `The Storytelling Animal`), pdf: [118, 129], scanned: true },
  { n: 8, title: L(`Yeryüzü piyangosu`, `The Lottery of Earth`), pdf: [130, 144], scanned: true },
  { n: 9, title: L(`Herkes bir kelebek`, `Everyone's a Butterfly`), pdf: [145, 163], scanned: true },
  { n: 10, title: L(`Saatler ve takvimler`, `Of Clocks and Calendars`), pdf: [164, 175], scanned: true },
  { n: 11, title: L(`İmparatorun yeni denklemleri`, `The Emperor's New Equations`), pdf: [176, 196], scanned: true },
  { n: 12, title: L(`Başka türlü olabilir miydi?`, `Could It Be Otherwise?`), pdf: [197, 221], scanned: true },
  { n: 13, title: L(`Yaptığımız her şey neden önemli`, `Why Everything We Do Matters`), pdf: [222, 237], scanned: true }
];

const SCAN_METHOD = L(
  `Tarama yöntemi: Metin PDF'ten çıkarıldı (pdftotext). 13 bölümün her sayfası için (1) tarih, yüzyıl, "yıl önce" ve benzeri dönem işaretleri taşıyan cümleler ile komşu cümleler, (2) sayfa başına özel ad (kişi/yer/kurum) listesi çıkarıldı; (3) olay içeren sayfalar hedefli olarak tam okundu; (4) kitabın dizini ve dipnotları sayfa ve kaynak eşleştirmesi için kullanıldı. Her cümle tek tek okunmadı; tarih ya da özel ad taşımayan kısa değiniler gözden kaçmış olabilir.`,
  `Scan method: text was extracted from the PDF (pdftotext). For every page of the 13 chapters: (1) sentences carrying dates, centuries, "years ago" and similar period markers, plus neighbouring sentences; (2) a per-page list of proper names (people/places/institutions); (3) pages with events were then read in full; (4) the book's index and endnotes were used to match pages and sources. Not every sentence was read one by one; brief mentions without a date or proper name may have been missed.`
);

/* Kaynak durumu:
   read      = bu oturumda okundu, iddiayı destekliyor
   conflict  = bu oturumda okundu, kitapla çelişen ayrıntı içeriyor
   snippet   = arama sonucu özetinden okundu (tam metin değil)
   cited     = kitabın dipnotunda geçiyor; bu oturumda okunmadı
   unreadable= erişildi ama metin okunamadı
   book      = kitabın kendisi */
const SOURCES = {
  book: { kind: 'book', status: 'book', title: `Brian Klaas, Fluke (Scribner, 2024)`, url: '' },
  cary1975: { kind: 'academic', status: 'cited', title: `O. Cary, "The Sparing of Kyoto—Mr. Stimson's 'Pet City'", Japan Quarterly 22(4), 1975`, url: '' },
  kelly2012: { kind: 'academic', status: 'snippet', title: `J. M. Kelly, "Why Did Henry Stimson Spare Kyoto from the Bomb? Confusion in Postwar Historiography", J. of American–East Asian Relations 19(2), 2012`, url: 'https://orca.cardiff.ac.uk/169175' },
  well2014k: { kind: 'academic', status: 'read', title: `Alex Wellerstein, "The Kyoto Misconception", Restricted Data, 8 Ağustos/August 2014`, url: 'https://blog.nuclearsecrecy.com/2014/08/08/kyoto-misconception/' },
  well2014ko: { kind: 'academic', status: 'read', title: `Alex Wellerstein, "The Luck of Kokura", Restricted Data, 22 Ağustos/August 2014`, url: 'https://blog.nuclearsecrecy.com/2014/08/22/luck-kokura/' },
  well2023: { kind: 'academic', status: 'snippet', title: `Alex Wellerstein, "Henry Stimson didn't go to Kyoto on his honeymoon", 24 Temmuz/July 2023`, url: 'https://nuclearsecrecy.com' },
  wik2025: { kind: 'secondary', status: 'conflict', title: `Writers in Kyoto, "Henry L. Stimson and His Visits to Kyoto in 1926 and 1929" (Bölüm/Part 1–2), Mart/March 2025`, url: 'https://writersinkyoto.com/2025/03/12/nonfiction/henry-l-stimson-and-his-visits-to-kyoto-in-1926-and-1929/' },
  nsa1945: { kind: 'primary', status: 'unreadable', title: `"Summary of Target Committee Meetings on 10 May and 11 May 1945", National Security Archive`, url: 'https://nsarchive2.gwu.edu/NSAEBB/NSAEBB162/6.pdf' },
  hiroCity: { kind: 'primary', status: 'snippet', title: `Hiroshima City, atomic bomb damage overview`, url: 'https://www.city.hiroshima.lg.jp/site/english/9803.html' },
  ahf: { kind: 'museum', status: 'snippet', title: `Atomic Heritage Foundation / National Museum of Nuclear Science & History, "Survivors of Hiroshima and Nagasaki"`, url: 'https://ahf.nuclearmuseum.org/ahf/history/survivors-hiroshima-and-nagasaki' },
  hhNag: { kind: 'secondary', status: 'snippet', title: `History Hit, "How Many People Died in the Hiroshima and Nagasaki Bombings?" (2018)`, url: 'https://www.historyhit.com/how-many-people-died-in-the-hiroshima-and-nagasaki-bombings/' },
  ww1914: { kind: 'secondary', status: 'snippet', title: `1914 Centenary, "Franz Ferdinand accident could have changed course of history" (Portland anıları alıntısı / quoting Portland's memoir)`, url: 'https://1914centenary.com/2013/11/25/franz-ferdinand-accident-could-have-changed-course-of-history' },
  npsSO: { kind: 'museum', status: 'conflict', title: `National Park Service (Monocacy), "The Special Orders are Written"`, url: 'https://www.nps.gov/articles/the-special-orders-are-written.htm' },
  abtSO: { kind: 'museum', status: 'snippet', title: `American Battlefield Trust, "Special Order 191: Lost and Found"`, url: 'https://www.battlefields.org/learn/articles/special-order-191-lost-and-found' },
  wikiSO: { kind: 'secondary', status: 'conflict', title: `Wikipedia, "Special Order 191"`, url: 'https://en.wikipedia.org/wiki/Special_Order_191' },
  alford2015: { kind: 'journalism', status: 'snippet', title: `Terry Alford, "The Spiritualist Who Warned Lincoln Was Also Booth's Drinking Buddy", Smithsonian, 2015`, url: 'https://www.smithsonianmag.com/history/the-spiritualist-who-warned-lincoln-was-also-booths-drinking-buddy-180954317/' },
  blount2008: { kind: 'academic', status: 'read', title: `Blount, Borland & Lenski, "Historical contingency and the evolution of a key innovation…", PNAS 2008`, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2430337' },
  lyko2018: { kind: 'academic', status: 'snippet', title: `Gutekunst et al., marbled crayfish genome & Madagascar spread, Nature Ecology & Evolution 2018`, url: 'https://www.doi.org/10.1038/S41559-018-0467-9' },
  bmc2019: { kind: 'academic', status: 'snippet', title: `Andriantsoa et al., "Ecological plasticity and commercial impact of invasive marbled crayfish populations in Madagascar", BMC Ecology 2019`, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6366054' },
  mokenG: { kind: 'journalism', status: 'snippet', title: `Susan Smillie, "Tsunami, 10 years on: the sea nomads who survived the devastation", The Guardian, 2014`, url: 'https://www.inkl.com/news/tsunami-10-years-on-the-sea-nomads-who-survived-the-devastation' },
  mokenAeon: { kind: 'journalism', status: 'snippet', title: `Julian Sayarer, "The Moken", Aeon`, url: 'https://aeon.co/world-views/julian-sayarer-the-moken/' },
  pineWiki: { kind: 'secondary', status: 'snippet', title: `Wikipedia, "Pine Tree Riot"`, url: 'https://en.wikipedia.org/wiki/Pine_Tree_Riot' },
  pineClio: { kind: 'secondary', status: 'snippet', title: `The Clio, "The Pine Tree Riot of 1772"`, url: 'https://www.theclio.com/entry/11690' },
  albert: { kind: 'secondary', status: 'snippet', title: `Wikipedia, "Albert's swarm" (Wilcove 2008'e dayanarak / citing Wilcove 2008)`, url: 'https://en.wikipedia.org/wiki/Albert%27s_swarm' },
  graff2019: { kind: 'journalism', status: 'snippet', title: `Garrett Graff, "On 9/11, Luck Meant Everything", The Atlantic, 2019`, url: 'https://americansecuritytoday.com/on-9-11-trivial-decisions-spared-peoples-lives-or-sealed-their-fate' },
  jta1998: { kind: 'journalism', status: 'snippet', title: `JTA, "Red Heifer Declared Impure After White Hairs Found on Tail", Ocak/January 1998`, url: 'https://www.jta.org/archive/red-heifer-declared-impure-after-white-hairs-found-on-tail-2' },
  storegga2008: { kind: 'academic', status: 'snippet', title: `Weninger et al., "The catastrophic final flooding of Doggerland by the Storegga Slide tsunami", Documenta Praehistorica 2008`, url: 'https://www.arch.ox.ac.uk/node/472451' },
  storegga2020: { kind: 'journalism', status: 'conflict', title: `Smithsonian, "Tiny Islands Survived Tsunami That Almost Separated Britain From Europe" (2020 çalışması / study)`, url: 'https://www.smithsonianmag.com/smart-news/tiny-islands-survived-tsunami-almost-separated-britain-europe-study-finds-180976430/' },
  frank2025: { kind: 'academic', status: 'snippet', title: `Frank, Wang, Wang, Wang & You, "Campaigning for Extinction: Eradication of Sparrows and the Great Famine in China", BFI Working Paper 2025-98`, url: 'https://bfi.uchicago.edu/wp-content/uploads/2025/07/BFI_WP_2025-98.pdf' },
  famineWiki: { kind: 'secondary', status: 'snippet', title: `Wikipedia, "Great Chinese Famine" (tahmin aralığı / estimate range)`, url: 'https://www.wikipedia.org/wiki/Great_Famine_(China)' }
};

/* İddia etiketleri: event = Kaynakta belirtilen olay, klaas = Klaas'ın yorumu, assume = Varsayım, conflict = Kaynaklar çelişiyor */

const KYOTO = {
  id: 'kyoto-kokura-1945', type: 'historical', ch: 1,
  pdf: [5, 6, 7, 8, 10, 13, 20, 28, 116, 225, 229],
  print: L(`Dizin: Kyoto 1–4, 7, 124; Stimson 1–3, 10, 17, 27, 127, 250, 255; Kokura 3–4, 7, 10–11; Miyako Hotel 1, 3`,
           `Index: Kyoto 1–4, 7, 124; Stimson 1–3, 10, 17, 27, 127, 250, 255; Kokura 3–4, 7, 10–11; Miyako Hotel 1, 3`),
  date: L(`1926 – Ağustos 1945`, `1926 – August 1945`), year: 1926,
  place: L(`Kyoto; Los Alamos; Potsdam; Hiroshima; Kokura; Nagasaki`, `Kyoto; Los Alamos; Potsdam; Hiroshima; Kokura; Nagasaki`),
  people: [`Henry L. Stimson`, `Mabel Stimson`, `Leslie Groves`, `Harry S. Truman`, `Motoo Kimura`],
  title: L(`Kyoto, Kokura ve bir şehir ziyareti`, `Kyoto, Kokura and a city visit`),
  summary: L(
    `Kitap, 1926'daki bir Kyoto ziyaretini 1945'teki hedef kararlarına bağlayarak açılır: Savaş Bakanı Stimson Kyoto'nun listeden çıkarılmasında ısrar eder; ikinci saldırı günü Kokura'da görüş kapanır ve Nagasaki vurulur. Ziyaret ile karar arasındaki bağın gücü kaynaklarda tartışmalıdır.`,
    `The book opens by linking a 1926 visit to Kyoto with the 1945 targeting decisions: Secretary of War Stimson insists Kyoto be removed; on the day of the second attack visibility over Kokura closes and Nagasaki is struck. How strongly the visit drove the decision is debated in the sources.`),
  concepts: ['contingency', 'counterfactual', 'chance', 'decision'],
  status: 'conflict',
  scenes: [
    { id: 'k1', date: L(`Ekim 1926`, `October 1926`), year: 1926.8, dateNote: 'disputed', place: L(`Kyoto, Miyako Hotel`, `Kyoto, Miyako Hotel`),
      actors: [`Henry L. Stimson`, `Mabel Stimson`],
      observed: L(`Stimson çifti Kyoto'ya trenle gelir, Miyako Hotel'e yerleşir ve şehri gezer. O tarihte Henry Stimson özel bir yolcudur; ziyaretin ilerideki bir savaşla hiçbir ilgisi yoktur.`,
                  `The Stimsons arrive in Kyoto by train, check into the Miyako Hotel and tour the city. At this point Henry Stimson is a private traveller; the visit has nothing to do with any future war.`),
      then: L(`O anda bilinen: 1926 sonbaharında bir Amerikalı çift eski imparatorluk başkentini geziyor. Kimse bu kaydın ileride bir karar tartışmasında anılacağını bilemez.`,
              `Known then: in autumn 1926 an American couple is touring the former imperial capital. No one could know this record would later be cited in a debate about a decision.`),
      now: L(`Bugün bilinen: Ziyaretin 1926'da yapıldığı konusunda kaynaklar uyuşuyor; tarih ve süre konusunda uyuşmuyor. Kitap 30 Ekim 1926 ve altı gün diyor (Cary 1975'e dayanarak). 2025 tarihli bir inceleme, Henry Stimson'ın 2–3 Ekim 1926'da kaldığını, 30 Ekim kaydının ise akrabası olmayan başka bir Stimson ailesine ait olduğunu öne sürüyor.`,
              `Known now: sources agree the visit happened in 1926; they disagree on date and length. The book says 30 October 1926 and six days (relying on Cary 1975). A 2025 investigation argues Henry Stimson stayed 2–3 October 1926 and that the 30 October entry belongs to an unrelated Stimson family.`),
      visual: { k: 'ledger', head: L(`Otel kayıt defteri — temsilî`, `Hotel register — representative`),
        lines: [L(`Mr. & Mrs. H. L. Stimson`, `Mr. & Mrs. H. L. Stimson`), L(`Kitaba göre: 30 Ekim 1926, 6 gece`, `Per the book: 30 Oct 1926, 6 nights`), L(`2025 incelemesine göre: 2–3 Ekim 1926`, `Per 2025 study: 2–3 Oct 1926`)],
        stamp: L(`TARİH TARTIŞMALI`, `DATE DISPUTED`) },
      refs: [{ s: 'book', pdf: 5 }, { s: 'cary1975' }, { s: 'wik2025' }],
      claims: [
        { tag: 'event', t: L(`Stimson çifti 1926'da Kyoto'da Miyako Hotel'de kaldı.`, `The Stimsons stayed at the Miyako Hotel in Kyoto in 1926.`), s: ['book', 'wik2025'] },
        { tag: 'conflict', t: L(`Ziyaretin tarihi ve süresi: kitap 30 Ekim/6 gün; 2025 incelemesi 2–3 Ekim.`, `Date and length: book 30 Oct/6 days; 2025 study 2–3 Oct.`), s: ['book', 'cary1975', 'wik2025'],
          dispute: { open: L(`Henry Stimson'ın 1926'daki Kyoto kaydının hangi tarihe ve kaç geceye ait olduğu çözülmüş değil.`, `Which date and how many nights the 1926 Kyoto record of Henry Stimson belongs to is unresolved.`),
            accounts: [
              { t: L(`30 Ekim 1926'da gelip altı gece kaldı.`, `Arrived 30 October 1926 and stayed six nights.`), s: ['book', 'cary1975'] },
              { t: L(`2–3 Ekim 1926'da kaldı; 30 Ekim kaydı akrabası olmayan başka bir Stimson ailesine ait.`, `Stayed 2–3 October 1926; the 30 October entry belongs to an unrelated Stimson family.`), s: ['wik2025'] }] } },
        { tag: 'klaas', t: L(`Klaas bu geziyi "tarihin belki de en sonuçlu gezisi" gibi bir çerçeveye yerleştirir.`, `Klaas frames this trip as perhaps the most consequential sightseeing trip in history.`), s: ['book'] }
      ] },
    { id: 'k2', date: L(`1926 → 1945`, `1926 → 1945`), year: 1935, place: L(`Aradaki yıllar`, `The years between`),
      actors: [`Henry L. Stimson`],
      observed: L(`Zaman çizgisi on dokuz yılı geçer. Stimson'ın 1920'lerde Kyoto'ya en az iki kez gittiği bildiriliyor. 1945'e gelindiğinde Stimson ABD Savaş Bakanıdır: savaş operasyonlarının başındaki en üst sivil yetkili.`,
                  `The timeline crosses nineteen years. Stimson is reported to have visited Kyoto at least twice in the 1920s. By 1945 he is US Secretary of War, the top civilian overseeing wartime operations.`),
      then: L(`O anda bilinen: 1920'lerin ortasında atom bombası yoktur; ileride bir hedef listesi olacağı bilinemez.`,
              `Known then: in the mid-1920s there is no atomic bomb; no one can know there will one day be a target list.`),
      now: L(`Bugün bilinen: Stimson'ın Kyoto'yu tanıması ile 1945'teki tutumu arasındaki bağ bir yorumdur. "Balayı" anlatısı kaynaklarca desteklenmiyor: 1893'teki evlilik sonrası gezisi Kanada'daydı.`,
              `Known now: the link between Stimson knowing Kyoto and his 1945 stance is an interpretation. The "honeymoon" story is not supported: his 1893 post-wedding trip was in Canada.`),
      visual: { k: 'span', from: 1926, to: 1945, marks: [[1926, L(`Kyoto ziyareti`, `Kyoto visit`)], [1929, L(`İkinci ziyaret (bildirilen)`, `Second visit (reported)`)], [1945, L(`Savaş Bakanı`, `Secretary of War`)]] },
      refs: [{ s: 'book', pdf: 7 }, { s: 'well2023' }, { s: 'wik2025' }],
      claims: [
        { tag: 'event', t: L(`1945'te Stimson ABD Savaş Bakanıydı.`, `In 1945 Stimson was US Secretary of War.`), s: ['book'] },
        { tag: 'event', t: L(`Stimson 1920'lerde Kyoto'ya en az iki kez gitti; hiçbiri balayı değildi.`, `Stimson went to Kyoto at least twice in the 1920s; neither trip was a honeymoon.`), s: ['well2023', 'wik2025'] }
      ] },
    { id: 'k3', date: L(`10–11 Mayıs 1945`, `10–11 May 1945`), year: 1945.36, place: L(`Los Alamos, New Mexico`, `Los Alamos, New Mexico`),
      actors: [`Hedef Komitesi / Target Committee`],
      observed: L(`Bilim insanları ve subaylardan oluşan Hedef Komitesi, yeni silahın ilk kullanımı için şehirleri sıralar ve Kyoto'yu listenin başına koyar. Gerekçeler arasında şehrin sanayisi, eski başkent oluşu ve "silahın anlamını kavrayabilecek" eğitimli nüfusu sayılır.`,
                  `The Target Committee of scientists and officers ranks cities for the new weapon's first use and puts Kyoto first. Stated reasons include the city's industry, its status as former capital and an educated population able to "appreciate the significance" of the weapon.`),
      then: L(`O sırada bilinenler: Henüz başarılı bir deneme yapılmamıştır. Komite, Savaş Bakanı'nın bu şehre itiraz edeceğini bilmez.`,
              `Known then: no successful test has yet been carried out. The committee does not know the Secretary of War will object to this city.`),
      now: L(`Bugün bilinen: Liste sonra birkaç kez değişti. Kitap ve Wellerstein listeyi Kyoto, Hiroshima, Yokohama, Kokura olarak aktarıyor; Wellerstein beşinci sırada Niigata'yı da sayıyor.`,
              `Known now: the list changed several times afterwards. The book and Wellerstein give Kyoto, Hiroshima, Yokohama, Kokura; Wellerstein also lists Niigata fifth.`),
      visual: { k: 'net', nodes: [{ n: L(`Hedef Komitesi`, `Target Committee`), x: 22, y: 50, kind: 'inst' }, { n: L(`Kyoto`, `Kyoto`), x: 72, y: 18, kind: 'place', hl: true }, { n: L(`Hiroshima`, `Hiroshima`), x: 78, y: 40 }, { n: L(`Yokohama`, `Yokohama`), x: 78, y: 62 }, { n: L(`Kokura`, `Kokura`), x: 72, y: 84 }],
        links: [[0, 1, L(`1. sıra`, `1st`)], [0, 2, L(`2.`, `2nd`)], [0, 3, L(`3.`, `3rd`)], [0, 4, L(`4.`, `4th`)]] },
      refs: [{ s: 'book', pdf: 5 }, { s: 'book', pdf: 6 }, { s: 'well2014k' }, { s: 'nsa1945' }],
      decision: true,
      claims: [
        { tag: 'event', t: L(`Komite 10–11 Mayıs 1945'te Los Alamos'ta toplandı ve Kyoto'yu ilk sıraya koydu.`, `The committee met at Los Alamos on 10–11 May 1945 and ranked Kyoto first.`), s: ['book', 'well2014k'] },
        { tag: 'event', t: L(`Gerekçede şehrin bir "entelektüel merkez" olduğu yazıyordu.`, `The rationale called the city an "intellectual centre".`), s: ['well2014k'] }
      ] },
    { id: 'k4', date: L(`30 Mayıs – 1 Haziran 1945`, `30 May – 1 June 1945`), year: 1945.41, place: L(`Washington`, `Washington`),
      actors: [`Henry L. Stimson`, `Leslie Groves`, `Henry H. Arnold`],
      observed: L(`Stimson, Manhattan Projesi'nin başındaki Groves'a Kyoto'nun vurulmasını istemediğini söyler. Günlüğüne göre hava kuvvetleri komutanına da izni olmadan vurulmaması gereken tek şehrin Kyoto olduğunu iletir. Askerî planlamacılar şehri listeye geri koymayı dener.`,
                  `Stimson tells Groves, head of the Manhattan Project, that he does not want Kyoto bombed. According to his diary he also tells the air forces commander that Kyoto is the one city not to be struck without his permission. Military planners keep trying to put it back on the list.`),
      then: L(`O sırada bilinenler: Generaller Kyoto'nun askeri değerini öne sürer; Stimson'ın neden bu kadar ısrar ettiğini sorgularlar.`,
              `Known then: the generals stress Kyoto's military value and wonder why Stimson insists so hard.`),
      now: L(`Bugün bilinen: Groves'un sonradan aktardığına göre Stimson kültürel merkez ve eski başkent gerekçesini kullandı. Kişisel hatıranın ne kadar etkili olduğu belgelerden okunamıyor; tarihçiler farklı yorumlar öneriyor.`,
              `Known now: by Groves' later account Stimson cited Kyoto as a cultural centre and former capital. How much personal memory weighed cannot be read off the documents; historians offer differing interpretations.`),
      visual: { k: 'net', nodes: [{ n: L(`Stimson`, `Stimson`), x: 50, y: 22, kind: 'person', hl: true }, { n: L(`Groves`, `Groves`), x: 20, y: 72, kind: 'person' }, { n: L(`Arnold`, `Arnold`), x: 80, y: 72, kind: 'person' }, { n: L(`Kyoto`, `Kyoto`), x: 50, y: 92, kind: 'place' }],
        links: [[0, 1, L(`"Kyoto vurulmasın"`, `"No Kyoto"`)], [0, 2, L(`izin şartı`, `permission`)], [1, 3, L(`listeye geri koyma çabası`, `push to re-list`)]] },
      refs: [{ s: 'book', pdf: 7 }, { s: 'well2014k' }, { s: 'kelly2012' }],
      decision: true,
      claims: [
        { tag: 'event', t: L(`Stimson 30 Mayıs'ta Groves'a Kyoto'ya itiraz etti (Groves'un sonraki anlatımı).`, `Stimson objected to Kyoto to Groves on 30 May (Groves' later account).`), s: ['book', 'well2014k'] },
        { tag: 'event', t: L(`1 Haziran günlüğü: Kyoto izni olmadan vurulmamalı.`, `1 June diary: Kyoto must not be struck without his permission.`), s: ['well2014k'] },
        { tag: 'klaas', t: L(`Klaas, generallerin otel ve sonbahar ağaçlarından habersiz olduğunu yazar; böylece ziyareti motivasyona bağlar.`, `Klaas notes the generals knew nothing of the hotel or autumn trees, tying the visit to motive.`), s: ['book'] },
        { tag: 'conflict', t: L(`Tarihçiler Stimson'ın güdüsü için ahlaki, savaşı kısaltma ve savaş sonrası siyaset gibi farklı açıklamalar önerir.`, `Historians propose moral, war-shortening and postwar-political explanations for his motive.`), s: ['kelly2012', 'well2014k'] }
      ] },
    { id: 'k5', date: L(`16 Temmuz 1945`, `16 July 1945`), year: 1945.54, place: L(`New Mexico`, `New Mexico`),
      actors: [],
      observed: L(`İlk deneme patlaması başarılı olur. Kitaba göre bu andan sonra komitenin kararları artık kuramsal değildir.`,
                  `The first test explosion succeeds. In the book's words, from this moment the committee's decisions are no longer theoretical.`),
      then: L(`O sırada bilinenler: Silahın çalıştığı biliniyor; hangi şehirlerin listede kalacağı hâlâ tartışmalı.`,
              `Known then: the weapon works; which cities stay on the list is still disputed.`),
      now: L(`Bugün bilinen: Bu deneme Atom Çağı'nın başlangıcı olarak anılır.`, `Known now: the test is remembered as the dawn of the Atomic Age.`),
      visual: { k: 'span', from: 1945.36, to: 1945.62, marks: [[1945.36, L(`Komite`, `Committee`)], [1945.41, L(`İtiraz`, `Objection`)], [1945.54, L(`Deneme`, `Test`)], [1945.56, L(`Potsdam`, `Potsdam`)]] },
      refs: [{ s: 'book', pdf: 6 }],
      claims: [{ tag: 'event', t: L(`İlk başarılı deneme 16 Temmuz 1945'te yapıldı.`, `The first successful test took place on 16 July 1945.`), s: ['book'] }] },
    { id: 'k6', date: L(`24–25 Temmuz 1945`, `24–25 July 1945`), year: 1945.56, place: L(`Potsdam`, `Potsdam`),
      actors: [`Henry L. Stimson`, `Harry S. Truman`],
      observed: L(`Stimson gerekçelerini Başkan Truman'a yeniden anlatır; Truman onaylar. Kyoto listeden çıkar. Son liste Hiroshima, Kokura, Niigata ve sonradan eklenen Nagasaki'dir.`,
                  `Stimson again lays out his reasons to President Truman, who agrees. Kyoto is removed. The final list is Hiroshima, Kokura, Niigata and the late addition Nagasaki.`),
      then: L(`O sırada bilinenler: Stimson'ın 24 Temmuz günlüğü, Kyoto'nun vurulmasının Japonları ABD ile uzlaşmaktan uzaklaştırabileceği kaygısını kaydeder. Truman'ın 25 Temmuz günlüğü, hedeflerin askeri olduğunu düşündüğünü gösterir.`,
              `Known then: Stimson's 24 July diary records concern that bombing Kyoto could breed bitterness that would hinder reconciling Japan with the US. Truman's 25 July diary suggests he believed the targets were military.`),
      now: L(`Bugün bilinen: Wellerstein'a göre Truman'ın notu hedeflerin niteliğini yanlış anladığını düşündürür. Kitap iki görüşmeden söz eder; belgeler 24 Temmuz görüşmesini ayrıntılı kaydeder.`,
              `Known now: Wellerstein reads Truman's note as a misunderstanding of what the targets were. The book mentions two meetings; the documents record the 24 July meeting in detail.`),
      visual: { k: 'net', nodes: [{ n: L(`Stimson`, `Stimson`), x: 25, y: 30, kind: 'person' }, { n: L(`Truman`, `Truman`), x: 75, y: 30, kind: 'person' }, { n: L(`Kyoto — çıkarıldı`, `Kyoto — removed`), x: 25, y: 80, kind: 'place', hl: true }, { n: L(`Son liste: Hiroshima, Kokura, Niigata, Nagasaki`, `Final list: Hiroshima, Kokura, Niigata, Nagasaki`), x: 72, y: 80, kind: 'inst' }],
        links: [[0, 1, L(`gerekçeler`, `reasons`)], [1, 2, L(`onay`, `approval`)], [1, 3, L(`25 Tem`, `25 Jul`)]] },
      refs: [{ s: 'book', pdf: 7 }, { s: 'well2014k' }],
      decision: true,
      claims: [
        { tag: 'event', t: L(`24 Temmuz'da Truman Kyoto'nun çıkarılmasına onay verdi; 25 Temmuz'da liste kesinleşti.`, `On 24 July Truman agreed to drop Kyoto; on 25 July the list was finalised.`), s: ['book', 'well2014k'] },
        { tag: 'event', t: L(`Stimson'ın belgelenmiş gerekçelerinden biri savaş sonrası ilişkilerdi.`, `One of Stimson's documented reasons was postwar relations.`), s: ['well2014k'] }
      ] },
    { id: 'k7', date: L(`6 Ağustos 1945`, `6 August 1945`), year: 1945.6, place: L(`Hiroshima`, `Hiroshima`),
      actors: [`Hiroshima halkı / people of Hiroshima`],
      observed: L(`İlk bomba Hiroshima'ya atılır. Şehrin kendi tahminine göre 1945 sonuna kadar yaklaşık 140.000 kişi ölür; çoğu sivildir. Hayatta kalanlar (hibakuşa) yıllarca radyasyonun etkileriyle, damgalanmayla ve sansürle yaşar.`,
                  `The first bomb falls on Hiroshima. By the city's own estimate about 140,000 people had died by the end of 1945, most of them civilians. Survivors (hibakusha) lived for years with radiation effects, stigma and censorship.`),
      then: L(`O sırada bilinenler: Kentte kimse uyarılmamıştır. Ölü sayısı aylarca belirsiz kalır.`, `Known then: no one in the city was warned. The death toll remained unclear for months.`),
      now: L(`Bugün bilinen: Kesin ölü sayısı bilinmiyor; 140.000 tahmini 1945 sonunu kapsar. Sonraki yıllarda ölenler sayıya farklı biçimlerde ekleniyor.`, `Known now: the exact toll is unknown; the 140,000 estimate covers the end of 1945. Later deaths are counted differently by different studies.`),
      visual: { k: 'figure', big: L(`≈ 140.000`, `≈ 140,000`), cap: L(`1945 sonuna kadar ölen tahmini insan sayısı — çoğu sivil`, `estimated deaths by the end of 1945 — most of them civilians`), note: L(`Kesin sayı bilinmiyor`, `Exact number unknown`) },
      refs: [{ s: 'book', pdf: 6 }, { s: 'hiroCity' }, { s: 'ahf' }],
      claims: [
        { tag: 'event', t: L(`1945 sonuna kadar yaklaşık 140.000 ölüm (tahmin).`, `About 140,000 deaths by end of 1945 (estimate).`), s: ['book', 'hiroCity', 'ahf'] },
        { tag: 'klaas', t: L(`Kitap bombanın Kyoto yerine Hiroshima'ya düştüğünü söyler; Hiroshima zaten listedeydi, yani "yerine" bir yorumdur.`, `The book says the bomb fell on Hiroshima "not Kyoto"; Hiroshima was already listed, so "instead" is an interpretation.`), s: ['book', 'well2014k'] }
      ] },
    { id: 'k8', date: L(`9 Ağustos 1945`, `9 August 1945`), year: 1945.61, place: L(`Kokura → Nagasaki`, `Kokura → Nagasaki`),
      actors: [`Kokura ve Nagasaki halkı / people of Kokura and Nagasaki`],
      observed: L(`Uçak Kokura üzerine geldiğinde hedef görünmez; uçuş kaydı yoğun pus ve duman yazar. Görsel bombalama şart olduğu için ekip ikincil hedefe döner. Bomba saat 11.02'de Nagasaki'ye düşer. 1945 sonuna kadar yaklaşık 74.000 kişinin öldüğü tahmin ediliyor.`,
                  `When the plane reaches Kokura the target cannot be seen; the flight log records heavy haze and smoke. Visual bombing is mandatory, so the crew turns to the secondary target. The bomb falls on Nagasaki at 11:02. About 74,000 people are estimated to have died by the end of 1945.`),
      then: L(`O sırada bilinenler: Hava keşfi Kokura için daha açık bir gökyüzü bildirmiştir; Kokura halkı neyin üstlerinden geçtiğini bilmez.`, `Known then: weather reconnaissance had reported clearer skies over Kokura; the people of Kokura do not know what passed over them.`),
      now: L(`Bugün bilinen: Görüşün neden kapandığı (bulut, önceki gün bombalanan Yahata'dan duman, başka etkenler) kesin değil. Japonya'da "Kokura'nın şansı" deyimi kullanılıyor. Kitap Nagasaki için "yaklaşık 80.000 kayıp" der; 1945 sonu tahminleri 39.000 ile 80.000 arasında değişir.`,
              `Known now: why visibility closed (cloud, smoke from Yahata bombed the day before, other factors) is uncertain. The phrase "Kokura's luck" is used in Japan. The book says "roughly 80,000 casualties" for Nagasaki; end-of-1945 estimates range from 39,000 to 80,000.`),
      visual: { k: 'places', schematic: true, pts: [{ n: L(`Kokura — görüş kapalı`, `Kokura — obscured`), x: 70, y: 28, cloud: true }, { n: L(`Nagasaki`, `Nagasaki`), x: 28, y: 72, hl: true }], route: [[0, 1]] },
      refs: [{ s: 'book', pdf: 7 }, { s: 'book', pdf: 8 }, { s: 'well2014ko' }, { s: 'ahf' }, { s: 'hhNag' }],
      claims: [
        { tag: 'event', t: L(`Kokura'da hedef görülemedi; görev Nagasaki'ye kaydı.`, `Kokura could not be seen; the mission shifted to Nagasaki.`), s: ['book', 'well2014ko'] },
        { tag: 'conflict', t: L(`Görüşün kapanma nedeni: kitap "beklenmedik bulutlar" der; Wellerstein bulut, duman ve başka olasılıkları tartar.`, `Cause of obscuration: the book says unexpected clouds; Wellerstein weighs cloud, smoke and other options.`), s: ['book', 'well2014ko'],
          dispute: { open: L(`9 Ağustos'ta Kokura üzerindeki görüşü neyin kapattığı belgelerden kesin olarak çıkarılamıyor.`, `What obscured Kokura on 9 August cannot be settled from the records.`),
            accounts: [
              { t: L(`Beklenmedik bulutlar hedefi kapattı.`, `Unexpected clouds covered the target.`), s: ['book'] },
              { t: L(`Bulut, önceki gün bombalanan Yahata'dan gelen duman ve başka etkenler birlikte tartılmalı; tek neden kesin değil.`, `Cloud, smoke from Yahata (bombed the day before) and other factors have to be weighed; no single cause is certain.`), s: ['well2014ko'] }] } },
        { tag: 'conflict', t: L(`Nagasaki ölü sayısı tahminleri 39.000–80.000 arasında değişir.`, `Nagasaki death estimates range 39,000–80,000.`), s: ['book', 'ahf', 'hhNag'],
          dispute: { open: L(`1945 sonuna kadarki ölüm sayısı için tek bir kesin rakam yok; tahminler kapsam ve yönteme göre değişiyor.`, `There is no single settled figure for deaths by the end of 1945; estimates vary with scope and method.`),
            scope: L(`Kapsam: Nagasaki, bombalamadan 1945 yılı sonuna kadar ölenler (tahmin).`, `Scope: Nagasaki, deaths from the bombing through the end of 1945 (estimates).`),
            accounts: [
              { t: L(`Kitap: yaklaşık 80.000 kayıp.`, `Book: roughly 80,000 casualties.`), s: ['book'] },
              { t: L(`Müze ve ikincil kaynak özetleri: 1945 sonu tahminleri 39.000 ile 80.000 arasında.`, `Museum and secondary-source summaries: end-of-1945 estimates between 39,000 and 80,000.`), s: ['ahf', 'hhNag'] }] } }
      ] },
    { id: 'k9', date: L(`Ağustos 1945`, `August 1945`), year: 1945.63, place: L(`Kyoto Üniversitesi`, `Kyoto University`),
      actors: [`Motoo Kimura`],
      observed: L(`Kyoto ayaktadır. Kitap, sonradan evrimde rastlantısal sürüklenmenin önemini savunacak olan Motoo Kimura'nın o ay Kyoto Üniversitesi'nde öğrenci olduğunu hatırlatır.`,
                  `Kyoto still stands. The book points out that Motoo Kimura, who would later argue for the importance of random drift in evolution, was a student at Kyoto University that month.`),
      then: L(`O sırada bilinenler: Kimura genç bir botanik öğrencisidir; fikirleri henüz yoktur.`, `Known then: Kimura is a young botany student; his ideas do not yet exist.`),
      now: L(`Bugün bilinen: Kimura'nın "Kyoto vurulsaydı büyük olasılıkla ölecekti" cümlesi Klaas'ın karşı-olgusal yorumudur.`, `Known now: "had Kyoto been bombed he would likely have died" is Klaas's counterfactual interpretation.`),
      visual: { k: 'places', schematic: true, pts: [{ n: L(`Kyoto — korunan şehir`, `Kyoto — spared`), x: 50, y: 45, hl: true }, { n: L(`Kyoto Üniversitesi`, `Kyoto University`), x: 62, y: 62 }], route: [] },
      refs: [{ s: 'book', pdf: 20 }],
      claims: [
        { tag: 'event', t: L(`Kimura Ağustos 1945'te Kyoto Üniversitesi'nde öğrenciydi.`, `Kimura was a student at Kyoto University in August 1945.`), s: ['book'] },
        { tag: 'klaas', t: L(`Ziyaret olmasaydı Kimura'nın ve fikirlerinin yok olabileceği yorumu.`, `The view that without the visit Kimura and his ideas might have been wiped out.`), s: ['book'] }
      ] }
  ],
  causes: {
    nodes: [
      { id: 'war', kind: 'bg', col: 0, row: 0, n: L(`Pasifik'te süren savaş`, `Ongoing Pacific war`) },
      { id: 'visit', kind: 'chance', col: 0, row: 1, n: L(`1926 Kyoto ziyareti`, `1926 Kyoto visit`), scene: 0 },
      { id: 'reasons', kind: 'bg', col: 0, row: 2, n: L(`Belgelenmiş gerekçeler: kültürel statü, savaş sonrası ilişkiler`, `Documented reasons: cultural status, postwar relations`) },
      { id: 'committee', kind: 'decision', col: 1, row: 0, n: L(`Komite Kyoto'yu 1. sıraya koyar`, `Committee ranks Kyoto first`), scene: 2 },
      { id: 'objection', kind: 'decision', col: 1, row: 1, n: L(`Stimson itiraz eder`, `Stimson objects`), scene: 3 },
      { id: 'removal', kind: 'decision', col: 2, row: 1, n: L(`Truman onaylar; Kyoto çıkar`, `Truman agrees; Kyoto removed`), scene: 5 },
      { id: 'hiro', kind: 'outcome', col: 3, row: 0, n: L(`Hiroshima (6 Ağu)`, `Hiroshima (6 Aug)`), scene: 6 },
      { id: 'cloud', kind: 'chance', col: 3, row: 1, n: L(`Kokura üzerinde görüş kapanır`, `Visibility closes over Kokura`), scene: 7 },
      { id: 'naga', kind: 'outcome', col: 4, row: 1, n: L(`Nagasaki (9 Ağu)`, `Nagasaki (9 Aug)`), scene: 7 },
      { id: 'kyotoLives', kind: 'outcome', col: 3, row: 2, n: L(`Kyoto ayakta kalır`, `Kyoto survives`), scene: 8 },
      { id: 'kimura', kind: 'outcome', col: 4, row: 2, n: L(`Kimura'nın hayatı ve fikirleri`, `Kimura's life and ideas`), scene: 8 }
    ],
    edges: [
      { id: 'e1', a: 'war', b: 'committee', tag: 'event', why: L(`Komite, savaşı bitirmeye yönelik yeni silahın ilk kullanımını planlamak için kuruldu (kitap, Wellerstein).`, `The committee was set up to plan the first use of the new weapon amid the war (book, Wellerstein).`), s: ['book', 'well2014k'] },
      { id: 'e2', a: 'visit', b: 'objection', tag: 'klaas', why: L(`Klaas'ın yorumu: Stimson'ın Kyoto'yu tanıması itirazının şiddetini açıklar. Belgeler Stimson'ın kişisel duygularını doğrudan göstermez; tarihçiler farklı güdüler önerir; "balayı" anlatısı desteklenmiyor. Bir kişinin özel motivasyonunu kesin bilemeyiz.`, `Klaas's interpretation: knowing Kyoto explains the force of Stimson's objection. The documents do not show his private feelings directly; historians propose other motives; the "honeymoon" story is unsupported. We cannot know a person's private motive for certain.`), s: ['book', 'kelly2012', 'well2023', 'well2014k'] },
      { id: 'e3', a: 'reasons', b: 'objection', tag: 'event', why: L(`Groves'un anlatımı (kültürel merkez, eski başkent) ve 24 Temmuz günlüğü (savaş sonrası uzlaşma) belgelenmiş gerekçelerdir.`, `Groves' account (cultural centre, former capital) and the 24 July diary (postwar reconciliation) are documented reasons.`), s: ['well2014k'] },
      { id: 'e4', a: 'committee', b: 'objection', tag: 'event', why: L(`İtiraz, Kyoto'nun listeye girmesine verilmiş bir tepkidir: önce liste, sonra itiraz.`, `The objection responded to Kyoto being listed: list first, then objection.`), s: ['book', 'well2014k'] },
      { id: 'e5', a: 'objection', b: 'removal', tag: 'event', why: L(`Stimson konuyu Truman'a taşıdı; 24 Temmuz günlüğü Truman'ın onayını kaydeder.`, `Stimson took the matter to Truman; the 24 July diary records his approval.`), s: ['book', 'well2014k'] },
      { id: 'e6', a: 'removal', b: 'hiro', tag: 'klaas', why: L(`Kitap ilk bombanın "Kyoto yerine" Hiroshima'ya düştüğünü söyler. Hiroshima Mayıs'tan beri listedeydi; Kyoto kalsaydı ilk hedefin hangisi olacağı bilinmiyor.`, `The book says the first bomb fell on Hiroshima "instead of Kyoto". Hiroshima had been listed since May; which would have been first had Kyoto stayed is unknown.`), s: ['book', 'well2014k'] },
      { id: 'e7', a: 'cloud', b: 'naga', tag: 'event', why: L(`Uçuş kaydı Kokura'da hedefin görülemediğini, ekibin ikincil hedefe yöneldiğini yazar. Görüşün neden kapandığı belirsizdir.`, `The flight log records that Kokura could not be seen and the crew turned to the secondary target. Why visibility closed is uncertain.`), s: ['well2014ko', 'book'] },
      { id: 'e8', a: 'removal', b: 'kyotoLives', tag: 'event', why: L(`Kyoto son listede yoktu ve atom bombasıyla vurulmadı.`, `Kyoto was not on the final list and was not struck by an atomic bomb.`), s: ['book', 'well2014k'] },
      { id: 'e9', a: 'kyotoLives', b: 'kimura', tag: 'assume', why: L(`Varsayım (Klaas'ın karşı-olgusalı): Kyoto vurulsaydı Kimura'nın öleceği. Şehirdeki konumu ve o günkü hareketleri bilinmeden bu kesinleşemez.`, `Assumption (Klaas's counterfactual): had Kyoto been hit, Kimura would have died. Without knowing his location and movements that day, this cannot be settled.`), s: ['book'] }
    ]
  },
  branchPoints: [
    { id: 'bp-visit', scene: 0, q: L(`Bu ziyaret gerçekleşmemiş olsaydı Stimson'ın daha sonraki tutumu yine aynı olabilir miydi?`, `Had this visit not happened, could Stimson's later stance still have been the same?`),
      change: L(`1926 Kyoto ziyareti gerçekleşmez.`, `The 1926 Kyoto visit does not happen.`),
      branches: [
        { id: 'A', title: L(`Başka gerekçeler aynı tutuma götürür`, `Other reasons lead to the same stance`),
          constants: [L(`Stimson 1945'te Savaş Bakanı olur.`, `Stimson is Secretary of War in 1945.`), L(`Komite Mayıs'ta Kyoto'yu listeler.`, `The committee lists Kyoto in May.`), L(`Stimson'ın belgelenmiş kültürel ve siyasi kaygıları vardır.`, `Stimson holds his documented cultural and political concerns.`)],
          firstEffect: L(`Stimson şehri ilk elden hatırlamaz; itirazını yalnızca okuduklarına ve danışmanlarına dayandırır.`, `Stimson has no first-hand memory of the city; he bases his objection on reading and advisers.`),
          amp: [L(`Kyoto'nun eski başkent ve kültür merkezi olarak tanınması`, `Kyoto's wide reputation as former capital and cultural centre`), L(`Savaş sonrası Japonya ile uzlaşma kaygısı (24 Temmuz günlüğü)`, `Concern for postwar reconciliation with Japan (24 July diary)`)],
          lim: [L(`Kişisel bağ olmadan iki kez başkana gitme ısrarı zayıflayabilir`, `Without a personal tie, the drive to go to the president twice might weaken`), L(`Groves'un sürekli baskısı`, `Groves' persistent pressure`)],
          extra: L(`Ek varsayım: Stimson'ın Kyoto'yu korumasının asıl nedeni kişisel hatıra değil, kültürel statü ve savaş sonrası siyaset hesabıydı.`, `Extra assumption: Stimson's main reason for protecting Kyoto was cultural status and postwar political calculation, not personal memory.`),
          why: L(`Belgeler gerekçeleri gösterir ama ağırlıklarını göstermez; aynı gerekçelerin ziyaretsiz aynı ısrarı üretip üretmeyeceği bilinemez.`, `The documents show the reasons but not their weights; whether they would produce the same insistence without the visit cannot be known.`),
          steps: [{ t: L(`Ziyaret yok`, `No visit`), d: 'div' }, { t: L(`Mayıs 1945: Kyoto listede`, `May 1945: Kyoto listed`), d: 'same' }, { t: L(`Stimson kültürel ve siyasi gerekçeyle itiraz eder`, `Stimson objects on cultural and political grounds`), d: 'hyp', aff: true }, { t: L(`Temmuz: Truman onaylar, Kyoto çıkar`, `July: Truman agrees, Kyoto removed`), d: 'hyp' }, { t: L(`Tarihsel sonuca yeniden yaklaşır`, `Re-approaches the historical outcome`), d: 're' }],
          reconverge: true },
        { id: 'B', title: L(`Ziyaretin yokluğu tutumu değiştirir; sonraki karar açık kalır`, `No visit changes the stance; the next decision stays open`),
          constants: [L(`Stimson 1945'te Savaş Bakanı olur.`, `Stimson is Secretary of War in 1945.`), L(`Komite Mayıs'ta Kyoto'yu listeler.`, `The committee lists Kyoto in May.`), L(`Groves Kyoto'yu savunmayı sürdürür.`, `Groves keeps advocating Kyoto.`)],
          firstEffect: L(`Stimson'ın itirazı daha geç ya da daha zayıf olur; Kyoto Temmuz sonuna kadar listede kalabilir.`, `Stimson objects later or more weakly; Kyoto may stay listed into late July.`),
          amp: [L(`Askeri planlamacıların şehrin değerine dair ısrarı`, `Planners' insistence on the city's value`), L(`Takvim baskısı: bomba hazırlanırken listenin kesinleşmesi`, `Schedule pressure: the list must be finalised as the bomb is readied`)],
          lim: [L(`Başka danışmanların ya da Truman'ın kendi değerlendirmesi`, `Other advisers' or Truman's own judgement`), L(`Hava koşulları ve hazırlık durumu gibi bağımsız etkenler`, `Independent factors such as weather and readiness`)],
          extra: L(`Ek varsayım: Kişisel tanışıklık, Stimson'ın itirazının şiddetini ve ısrarını anlamlı ölçüde artırmıştı.`, `Extra assumption: personal familiarity substantially increased the force and persistence of Stimson's objection.`),
          why: L(`Sonraki adımda Truman'ın, Groves'un, hava durumunun ve zamanlamanın etkileşimi belirleyici olur; tek bir sonuç türetilemez. Bu dal Kyoto'nun vurulacağını iddia etmez.`, `The next step depends on Truman, Groves, the weather and timing interacting; no single outcome follows. This branch does not claim Kyoto would have been struck.`),
          steps: [{ t: L(`Ziyaret yok`, `No visit`), d: 'div' }, { t: L(`Mayıs 1945: Kyoto listede`, `May 1945: Kyoto listed`), d: 'same' }, { t: L(`İtiraz zayıf ya da gecikmeli`, `Objection weak or delayed`), d: 'hyp', aff: true }, { t: L(`Temmuz: Kyoto listede kalabilir`, `July: Kyoto may stay listed`), d: 'hyp', aff: true }, { t: L(`Karar açık: hangi şehir, hangi gün — bilinmiyor`, `Decision open: which city, which day — unknown`), d: 'open' }],
          reconverge: false }
      ] },
    { id: 'bp-cloud', scene: 7, q: L(`9 Ağustos'ta Kokura üzerinde görüş açık olsaydı?`, `What if visibility over Kokura had been clear on 9 August?`),
      change: L(`Kokura üzerinde görüş açık kalır.`, `Visibility over Kokura stays clear.`),
      branches: [
        { id: 'C', title: L(`İnsani yıkım başka bir şehrin sivillerine kayar`, `The human devastation shifts to another city's civilians`),
          constants: [L(`Görev aynı gün ve aynı planla yürür.`, `The mission flies the same day on the same plan.`)],
          firstEffect: L(`Nagasaki o gün korunur; Kokura halkı yıkımı yaşar.`, `Nagasaki is spared that day; the people of Kokura suffer the devastation.`),
          amp: [L(`Görsel hedefleme kuralı`, `The visual-targeting rule`)], lim: [L(`Yakıt ve zamanlama gibi başka aksaklıklar`, `Other disruptions such as fuel and timing`)],
          extra: L(`Ek varsayım: Görüş dışındaki her koşul tarihsel olarak aynı kalır.`, `Extra assumption: every condition other than visibility stays as historically recorded.`),
          why: L(`Savaşın sonraki seyri, teslim kararı ve kayıpların büyüklüğü başka bir şehirde farklı olabilirdi; bunları kaynaklardan türetemeyiz.`, `The war's later course, the surrender decision and the scale of loss could differ in another city; we cannot derive them from the sources.`),
          steps: [{ t: L(`Kokura görünür`, `Kokura visible`), d: 'div' }, { t: L(`Nagasaki o gün korunur`, `Nagasaki spared that day`), d: 'hyp', aff: true }, { t: L(`Sonrası belirsiz`, `Aftermath uncertain`), d: 'open' }], reconverge: false },
        { id: 'D', title: L(`Görev başka nedenlerle yine değişir`, `The mission changes anyway for other reasons`),
          constants: [L(`Görev aynı gün yürür.`, `The mission flies the same day.`)],
          firstEffect: L(`Görüş açık olsa da gecikme ya da teknik sorun görevi yeniden saptırabilir.`, `Even with clear skies, delay or a technical problem could divert the mission again.`),
          amp: [L(`Uçağın buluşma noktasında yaklaşık yarım saat beklemesi`, `The aircraft waiting about half an hour at the rendezvous`)], lim: [L(`Açık hava bu riskleri azaltır`, `Clear weather reduces these risks`)],
          extra: L(`Ek varsayım: Kaynaklarda kayıtlı gecikme ve yakıt sınırı başka bir saptırmaya yol açacak kadar büyüktü.`, `Extra assumption: the recorded delay and fuel limits were large enough to cause another diversion.`),
          why: L(`Tek bir değişken değiştiğinde bile başka rastlantılar devreye girebilir; dal tarihsel sonuca yeniden yaklaşabilir.`, `Even with one variable changed, other chance events can intervene; the branch may re-approach the historical outcome.`),
          steps: [{ t: L(`Kokura görünür`, `Kokura visible`), d: 'div' }, { t: L(`Gecikme / teknik sorun`, `Delay / technical issue`), d: 'hyp', aff: true }, { t: L(`Tarihsel sonuca yaklaşabilir`, `May re-approach the historical outcome`), d: 're' }], reconverge: true }
      ] }
  ]
};
