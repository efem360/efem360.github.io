# Portföy güvenli API — kurulum (henüz yayımlanmadı)

Mevcut kitap/QR/tam ekran/yakınlaştırma tasarımı korunur: yalnız veri sağlayıcı değiştirilir. CV HTML, reader.css, reader.js ve QR/PageFlip kütüphaneleri değişmez. PDF/Drive URL/anahtar hiçbir zaman halka açık katalogda bulunmaz. Orijinal PDF sadece yetkili Google Cloud servisi içinde işlenir; disk veya GitHub deposuna yazılmaz. API yanıtları JSON metadata ve WebP raster sayfalarla sınırlıdır. Görsel pikselleri ziyaretçinin cihazına doğal olarak gelir; kaydetme, ekran görüntüsü ve yeniden PDF oluşturma bütünüyle önlenemez.

## Kurulum
1. Google Cloud projesinin Cloud Run/Cloud Build faturalandırması ve izinlerini doğrula. Ücret oluşabilir; max instance sınırı bir harcama garantisi değildir. Ücret ve proje onayı olmadan çalıştırma.
2. Bu geliştirme dalını Google Cloud Shell veya yetkili terminale klonla. `cd backend/portfolio-api`.
3. `export PORTFOLIO_PROJECT='PROJE_ID'` ve gerekirse `export PORTFOLIO_REGION='europe-west1'`. `bash deploy.sh identities`.
4. Scriptin gösterdiği **portfolio-reader** servis hesabına sadece özel CV klasörü, sadece yayınlanacak belgeler için ayrılmış özel Portföy Belgeleri klasörü ve Portföy Bağlantıları Sheet üzerinde Görüntüleyen izni ver. Özel kişisel dosyalara, Drive köküne veya GA4 verilerine erişim verme. Genel bağlantı paylaşımı Kısıtlanmış kalmalı. Anahtar dosyası oluşturma. Runtime kimliğinin okuyucu kimliği için dar kapsamlı token oluşturma izni vardır.
5. Yönetim tablosu kimliğini ve iki izinli klasörün kimliğini ortam değişkenleri olarak yerelde gir: `export PORTFOLIO_SHEET_ID='SHEET_ID'`; `export PORTFOLIO_FOLDER_IDS='CV_FOLDER_ID,DOC_FOLDER_ID'`. Bunları GitHub'a commit etme.
6. `bash deploy.sh service`. Cloud Build izinleri eksikse yetkili yönetici kontrollü şekilde düzeltmeli. Public Cloud Run çağrısı yalnızca bu tasarlanmış JSON/WebP uç noktalarına erişim verir.
7. Cloud Run URL'sinde önce `/healthz`, `/v1/catalog`, ilan edilmiş her örnek ID için `/manifest` ve ilk/son `/pages/N` çağrılarını test et. JSON'da Drive linki, dosya kimliği, anahtar olmadığını doğrula; WebP magic bytes RIFF/WEBP; deaktive edilen satır için 404. Tam PDF ve eski doğrudan URL erişimi kapalı kalmalı. Kamuya açık rozetler `/v1/badges` ile kontrol edilir.
8. Yalnız canlı testler geçtikten sonra `docs/cv/sources.json` dosyasındaki `secureApiBase` değerini doğrulanmış HTTPS Cloud Run URL'sine ayarla. Taslak PR'yi hazırla; main'e merge öncesi gerçek masaüstü/mobil CV, zoom, sayfa çevirme, QR, kişi/dil, belgenin çok sayfalı önizlemesi ve rozet filtreleri regresyon testi. Eski Apps Script dağıtımını güvenli geçişten sonra arşivle; eski açık Drive bağlantılarını geri açma. API anahtarının kısıtlarını kontrol et ve artık gereksizse yetkili kullanıcıyla iptal et.
9. Geri dönüşte orijinal PDF yayınlayan eski kaynakları geri etkinleştirme. Güvenli API sorununda erişimi kapalı tut ve revizyonu düzelt.

## Katalog
CV: A dil, B başlık, C özel Drive URL, D yayın checkbox, E kişi kodu, F görünen ad, G isteğe bağlı açıklama.
Belgeler: A başlık, B özel Drive URL, C yayın checkbox, D pdf/image, E açıklama.
Her iki sekmede ilk 500 veri satırı; dosya türü ve 32 MiB üst limiti, PDF en çok 1000 sayfa ve yaklaşık 12 MP görüntü sınırı. Önizleme kaynağı PDF veya PNG/JPEG/WebP. Yalnız doğrulanmış yayın iznine sahip içerik.
Her yeni katalog ve sayfa isteğinde etkinlik kontrol edilir. Kaynağın değişmesi sırasında eski içerik verilmez. İstemci önceki görüntüleri kaydetmişse bunları geri almak mümkün değildir.

## Rozetler
Google Developer ve GitHub profilindeki herkese açık badge öğeleri sayfa açılışında, sekme/fokus değişiminde istek üzerine okunur. ChatGPT, zamanlanmış görev, cron veya GitHub push gerektirmez. Trafik/servis yükü için API içi 90 saniye önbellek var; arka plan zamanlayıcısı yok. Resmi bir kazanılmış-rozetler API/webhook'u bu incelemede doğrulanamadığı için iki profilin kamuya açık görünümü kullanılır. Google HTML'de görünmezse anonim Chromium ile herkese açık DOM okunur; reddedilen HTTP erişimi atlatılmaz. Site yapısı değişirse kaynak geçici olarak başarısız olabilir, son doğrulanmış yerel görüntü korunur. Yeni rozetlerin canlı aktarımı üretim ortamında ayrıca test edilmelidir.

## Test
`python -m unittest -v test_api.py`: sentetik PDF ve sahte Drive, çok sayfalı CV ve belge, etkinlik iptali, iki kişi/dil, girdi doğrulama, yanlış yollar, no-store, CORS, rozet parser fixture. Üretim Drive, gerçek Cloud Run, kamuya açık profil tarayıcı yürütümü ve gerçek mobil/masaüstü CV ekranı ayrı canlı kabul testidir.
