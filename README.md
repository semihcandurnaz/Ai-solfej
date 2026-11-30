# AI Solfej

Batı müziğini ve Türk makam müziğini sıfırdan ileri seviyeye kadar öğreten, yapay zekâ destekli solfej ve müzik eğitim platformu.

**Yapımcı:** Semih Can Durnaz

## Özellikler

- **Kişisel panel:** günlük çalışma hedefi, çalışma serisi, genel ilerleme, Batı ve Türk müziği seviyeleri, bugünün egzersizi
- **39 ders** (20 Batı müziği, 19 Türk müziği), başlangıç / orta / ileri seviye; her derste anlatım, sesli örnekler ve mini sınav
- **Türk müziği Arel–Ezgi–Uzdilek (AEU) sistemiyle:** 53 koma, perdeler, dörtlü ve beşliler, Rast, Uşşak, Hicaz, Hüseynî, Nihâvend, Kürdî makamları, usuller. Perdeler gerçek komalı frekanslarla çalınır.
- **Solfej laboratuvarı:** nota okuma (sol/fa anahtarı, uyarlanabilir seviye), ritim (metronom, dokunarak tekrar, kayıttan vuruş analizi), aralık eğitimi, dikte, makam tanıma
- **Sınavlar:** seviye belirleme, karma tekrar, kulak sınavı; sonunda eksik konular ve tekrar edilecek dersler
- **İlerleme takibi:** çalışma süresi, sınav başarısı, güçlü ve zayıf konular, öğrenme geçmişi (tarayıcıda saklanır)
- **AI öğretmen:** soru-cevap, farklı anlatım, kişiye özel egzersiz, yanlış analizi, haftalık program

## Çalıştırma

Derleme adımı ya da bağımlılık yoktur; düz HTML, CSS ve JavaScript (ES modülleri).

```bash
python3 -m http.server 8000
# tarayıcıda: http://localhost:8000
```

ES modülleri `file://` üzerinden yüklenmediği için `index.html` dosyasını doğrudan çift tıklayarak açmak yerine yukarıdaki gibi bir yerel sunucu kullanın.

### GitHub Pages ile yayınlama

Depo ayarlarında **Settings → Pages → Branch: main / (root)** seçin. Birkaç dakika içinde site `https://<kullanıcı-adı>.github.io/<depo-adı>/` adresinde yayında olur.

## AI öğretmen hakkında

AI öğretmen, uygulama claude.ai üzerinde çalışırken Claude'a claude.ai'nin güvenli köprüsüyle bağlanır; kodda API anahtarı yoktur. GitHub Pages ya da yerel sunucu gibi başka ortamlarda bu köprü bulunmadığından uygulama kendiliğinden **demo moduna** geçer ve bunu arayüzde açıkça belirtir. Demo modundaki cevaplar kural tabanlıdır ve öyle etiketlenir. Kendi sunucunuzla Claude API entegrasyonu eklemek isterseniz `js/teacher.js` içindeki `ask` ve `askJSON` fonksiyonları tek bağlantı noktasıdır; API anahtarını yalnızca sunucu tarafında tutun.

## Dosya yapısı

```
index.html            uygulama kabuğu
css/app.css           tasarım
js/main.js            yönlendirme, panel, ders, sınav ve ilerleme sayfaları
js/theory.js          müzik teorisi: diziler, aralıklar, akorlar, AEU perdeleri, makamlar, usuller
js/audio.js           Web Audio ses motoru (piyano, ney benzeri ton, düm/tek, metronom)
js/notation.js        SVG nota yazımı, klavye, koma şeridi
js/lab.js             solfej laboratuvarı araçları
js/quiz.js            soru üreteçleri ve sınav motoru
js/examples.js        derslerdeki sesli örnekler
js/teacher.js         AI öğretmen ve demo modu
js/lessons-bati.js    Batı müziği dersleri
js/lessons-turk.js    Türk müziği dersleri
js/store.js           ilerleme kaydı (localStorage)
js/ui.js              arayüz yardımcıları
```

## Notlar

- Tarayıcı güvenliği nedeniyle ritim ve ses kontrolü canlı mikrofon yerine yüklenen kayıt dosyası üzerinden yapılır.
- Makam örnek ezgileri seyir kurallarına göre otomatik üretilir; gerçek eser değildir.
- Türk müziğinde teori ile icra her zaman örtüşmez; perde değerleri AEU nazariyatındaki kuramsal değerlerdir.
