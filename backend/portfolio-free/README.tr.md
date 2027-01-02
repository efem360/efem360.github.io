# Ücretsiz, korumalı portföy bağlantısı

**Canlıya almadan önce:** GitHub Actions yalnızca public efem360/efem360.github.io deposunda standart ubuntu-latest runner kullanır. Private depoda veya farklı dalda çalıştırılmaz; public standart runner ücretsizdir. Artifact/cache kullanılmaz. Google Cloud faturalandırmasını açmayın. Cloud Run kullanılmaz. Apps Script ve Drive ücretsiz kotalarına tabidir.

## Mimari
- Kaynak PDF/PNG/JPEG/WebP dosyalar, Google Drive'da "Kısıtlı" paylaşımda kalır.
- Özel Apps Script projesi, Portföy Bağlantıları tablosunun CV / Belgeler sekmelerini her istekte okur. Açık olmayan veya kaldırılan satırların önizlemeleri sunulmaz. Özel Drive linkleri ziyaretçiye dönmez.
- Mevcut public `efem360/efem360.github.io` deposunda `backend/portfolio-free/worker/` altında yalnızca işleyici kodu saklanır. Orijinal dosyalar ve sayfa görüntüleri hiçbir GitHub deposuna, artefakta, cache'e veya loga kaydedilmez. Standart runner yalnızca bellek içinde dönüşüm yapar, WebP'yi özel Drive önizleme klasörüne gönderir.
- HMAC ile yalnızca yetkili işçi kaynak dosyayı alabilir. Genel API yalnızca yayınlanan kaydın metaverisini ve WebP sayfalarını döndürür. PDF'nin kendisi verilmez. Ekranda görünen sayfa görsellerinin kopyalanması veya ekran görüntüsü alınması tamamen engellenemez.
- Google Developer ve GitHub rozetleri, halkın görebildiği resmi profil sayfalarından istek üzerine alınır. Sağlayıcıların belgelenmiş kazanılan rozet webhook'u/API'si bulunmadığından ziyaretle tetiklenen yenileme kullanılır; zamanlayıcı yoktur. Son doğrulanmış kayıtlar hata halinde korunur. Rozet yenilemesi, bir önceki başarı veya girişimden en az 24 saat sonra bir kez yapılır; belge işçileri de aynı atomik kilit sınırına tabidir.
- Koruma/kota sınırları: 25 MiB kaynak, 1000 sayfa, her sayfa en çok 12.5 MP, günlük 30 belge ve 1 rozet iş tetiklemesi, bir dakikalık tetikleme aralığı. İşler ücretsiz kotayla ayrıca sınırlandırılır. Kaynak belge düzenlemesinde ilk sonraki ziyarette yeni sürüm hazırlanır.

## Kurulum
1. Mevcut public depo `efem360/efem360.github.io` içinde `.github/workflows/portfolio-render.yml` ve `backend/portfolio-free/worker/` kullanılır. Yeni depo oluşturulmaz.
2. Yalnızca bu depo ile sınırlanmış, yalnızca Actions read/write ve zorunlu Metadata read yetkili fine-grained PAT oluşturun. Token'ı hiçbir sohbete veya GitHub dosyasına yapıştırmayın.
3. Google Apps Script'te yeni, sahibi siz olan bağımsız bir proje oluşturun. `Code.gs` kodunu yerleştirin. Proje ayarlarında Script Properties:
   - `PORTFOLIO_SHEET_ID`: mevcut Portföy Bağlantıları Google Sheet ID
   - `PORTFOLIO_CACHE_FOLDER_ID`: yalnızca sizin erişebildiğiniz önizleme Drive klasörünün ID'si
   - `PORTFOLIO_WORKER_REPO`: efem360/efem360.github.io
   - `PORTFOLIO_ACTIONS_TOKEN`: 2. adımda oluşturulan token
   - `PORTFOLIO_WORKER_SECRET`: yerel `openssl rand -hex 32` ile üretilmiş 64 karakterlik rastgele değer.
4. Dağıt > Yeni dağıtım > Web uygulaması: çalıştıran **Ben**, erişim **Herkes** (anonim dahil). Web uygulaması adresini not edin. Özel Script Properties, web uygulamasından döndürülmez.
5. Mevcut GitHub deposunda Settings > Environments > portfolio-render ortamını oluşturun; Deployment branches: Selected branches, yalnız main. Environment secrets bölümünde: `PORTFOLIO_SCRIPT_URL` (web app URL'si) ve `PORTFOLIO_WORKER_SECRET` (3. adımla aynı) ekleyin.
6. Apps Script editöründe `installPortfolioTriggers` işlevini çalıştırıp izin verin. Sadece public standart runner, ortam kısıtları ve gizli ayarlar doğrulandıktan sonra `requestInitialRender` çalıştırın.
7. Workflow görünürlüğü nedeniyle tüm belge işleyicisi stdout/stderr'i bastırır; yalnız genel başarı/hata görünür. İlk işin sonunda anonim olarak `?op=catalog`, `?op=manifest&id=...`, `?op=page&id=...&n=1` kontrol edin. `?op=source` ve imzasız POST reddedilmelidir. Her iki CV'nin testini, silme/pasif alma, tekrar etkinleştirme, çok sayfalı belge ve rozet testini tamamlayın.
8. Yalnızca doğrulandıktan sonra `docs/cv/sources.json` içindeki `protectedScriptEndpoint` değerini yeni /exec URL ile değiştirip PR birleştirin. Eski açık PDF/Drive-link API'sini doğrulanmış geçiş sonrasında devre dışı bırakın.
9. CV ekranının HTML, CSS, okuyucu kontrolleri ve mevcut kitap görünümü değişmez. Yalnızca katalog/veri katmanı güncellenir. Geri alma: eski API'yi tekrar açık hale getirmeden güvenli önceki uygulama sürümüne dönün.

## Tabloda günlük kullanım
CV: dil kodu (tr/en vb.), başlık, özel Drive PDF linki, yayınla, kişi kodu (kemal/gulsen vb.), görünen ad, açıklama.
Belgeler: başlık, özel Drive PDF veya PNG/JPG/WebP linki, yayınla, tür (isteğe bağlı; boşsa otomatik tanımlanır), açıklama.
Linki silmek, satırı silmek veya tiki kaldırmak kaydı bir sonraki katalog/önizleme isteğinde kaldırır; Drive'daki asıl dosyayı silmez. Önceden ziyaretçiye gösterilmiş görüntüler geri alınamaz.

### Belge kategorisi ve kurum ikonları

Belgeler tablosundaki F sütunu (Belge kategorisi) PDF/image biçiminden bağımsızdır; G sütununda kurum adı veya üç hazır "Diğer" tasarımından biri seçilir. Kurum İkonları tablosunda benzersiz bir kod ve kurum adı, logo bağlantısı ve Yayınla onayı tutulur. Önceden hazırlanmış kurum logoları yerel 96×96 WebP dosyalarıdır. Yeni kurum için yalnızca yayınlanması onaylanan 16 KB altı PNG/WebP logo dosyasının Drive bağlantısı kullanılabilir; katalog logo verisini kısa süreli önbellekte tutar, herkese açık PDF/Drive bağlantısı oluşturmaz. Logo yoksa kategori ikonu gösterilir. İSGGM, resmî bakanlık amblemi ve ayrı İSGGM etiketiyle ayırt edilir. Görülmüş belge halkası yalnızca yüklenen ve gerçekten çözümlenen önizlemeler için tarayıcının yerel belleğinde tutulur, sunucuya gönderilmez.


## Yükleme performansı (mevcut dağıtımın güncellenmesi)
- CV açılışı yalnız CV satırlarını ve ilgili özel kaynakları kontrol eder; belge vitrini başlıkları/ikonları CV açılışını engellemez. Tam kalite WebP, kitap görünümü ve tüm sayfaları açılıştan önce yükleyen mevcut davranış korunur.
- Belge kataloğunda mevcut satırlar her istekte yeniden okunur; Drive API v3 destekliyorsa en fazla 80 dosyanın metaverisi tek toplu HTTPS çağrısında doğrulanır. Yanıt uygun değilse mevcut DriveApp denetimine geri dönülür; izin kararı önbelleğe alınmaz. PDF ve WebP dosyaları toplu istemde çekilmez. DriveApp ile gerçek kaynak ve sürüm kontrolü her önizleme/işçi isteğinde korunur.
- Belge balonu yeni `preview` işlemiyle manifest ve ilk WebP'yi tek istekte alır. Eski dağıtımda önceki çift istekle çalışır. Kaynağın kaldırılması, izin veya sürüm değişikliği ve geçersiz WebP yayımlanmaz.
- Güncellemeyi yayınlamadan önce mevcut Apps Script sürümünü kaydedin, ayrı test dağıtımında anonim CV/59 belge kataloğu ve ilk belge ölçümlerini tekrar gerçekleştirin. Drive API kapalıysa mevcut yol çalışır; yalnızca doğrulanmış ücretsiz API ve mevcut kapsamlar kullanılmalıdır. Sonuçlar iyileşmeden canlı dağıtım değiştirilmez.

- Tümü görünümünde kurum grupları doğrudan ve ilk sırada yüklenir. Mobil şerit boyutu ve kurum/rozet filtreleri korunur.
- Tarayıcı destekliyorsa CV ve belge ilk önizlemelerinin yalnızca WebP baytları en fazla 24 saat / 12 kayıtlık sınırlı normal tarayıcı önbelleğinde tutulur. Her yeniden açılış canlı kaynak ve render sürümünü doğrular; aynı sürümde görseller yeniden taşınmaz, kaynak kaldırılırsa görüntülenmez. Asıl PDF, Drive linki, indirme düğmesi veya Downloads'a kayıt eklenmez.

- İlk açılışta `institutions` isimli küçük yanıt, yalnız yayımlanması seçilen kurum markalarını önden gösterir. Bunlar gerçek ve tıklanabilir belge kaydı sayılmaz; tam canlı kataloğun izin kontrolü bitmeden belge açılmaz. Eski API sürümünde bu ön yükleme desteklenmiyorsa mevcut katalog yolu çalışır.

## İsteğe bağlı ücretsiz Cloudflare KV dağıtımı
- Orijinal PDF/PNG/JPEG ve özel Google Sheet, mevcut Google Drive / Apps Script projesinde kalır. Cloudflare'e yalnız mevcut korumalı API'nin doğruladığı WebP sayfalar ve yayımlanması seçilmiş, adresleri temizlenmiş katalog metaverisi gider. GitHub'a hiçbir belge baytı eklenmez.
- Yeni `edge/worker.mjs` yalnız GET/OPTIONS okuma sunar; herkese açık yazma, kaynak PDF, ham bağlantı veya listeleme ucu yoktur. Her istekte kısa ömürlü etkin kayıt listesi kontrol edilir; bulunamayan/uygun olmayan veri korumalı Google uç noktasına sınırlı geri düşer (yalnız yapılandırılan tek script adresi ve izin verilen sorgular). Belgeleri siteye indir düğmesi eklenmez.
- Cloudflare Workers Free + KV Free, ücretli plan/faturalandırma açılmadan; 100 bin günlük Worker isteği, KV 100 bin günlük okuma, 1.000 günlük yazma, 1 GB depolama. Anahtar sürümü başına tek paket ve sayfa verileri önceden üretilir. KV güncellemeleri bölgeler arasında 30–60 saniye veya daha fazla sürebilir; etkin liste 60 dakikadan uzun geçerli değildir, silinen kayıtlar yeni listeden çıkar. Eski özel KV rasterları 72 saat içinde sona erer; önceden görüntülenmiş tarayıcı önbelleği geri alınamaz. Kısıtlı ücretsiz kota aşılırsa ücretliye geçilmez.
- Mevcut public repo işleyicisinin `portfolio-render` ortamına yalnız şu sınırlı ayarları ekleyin: `PORTFOLIO_CF_ACCOUNT_ID` ve `PORTFOLIO_CF_KV_NAMESPACE_ID` değişkenleri (gizli anahtar değil), yalnız bu Cloudflare hesabında Workers KV Storage Edit izinli `PORTFOLIO_EDGE_KV_TOKEN` secret. Worker'ın deploy edilmesi ayrı, sadece bu Worker için sınırlı deploy tokenıyla yapılabilir; tüm GitHub depolarını bağlamak gerekmez. Token değerlerini kod, log veya sohbete koymayın.
- Aktif Apps Script'in yeni sürümünde HMAC korumalı `edgeCatalog` ve `edgePage` işlemleri aynı özel kaynağı canlı denetler. Sadece önceden hazırlanmış rasterları verir; eski görsel erişim anahtarını kullanmaz. Önce sentetik test, gerçek veri aktarımının gizlilik kontrolü ve anonim gerçek süre ölçümü; başarılı olursa depo Actions değişkeni `PORTFOLIO_EDGE_ENABLED=true` ve Apps Script property `PORTFOLIO_EDGE_ENABLED=1` etkinleştirilir. Sitedeki `sources.json` içinde `edgeEnabled=true`, `edgeEndpoint=https://efem360-portfolio-preview.kemalkalender18.workers.dev/api` yalnız canlı doğrulama tamamlandıktan sonra ayarlanır. Varsayılan kapalı, mevcut canlı site değişmez. Saatlik native GitHub Actions yenilemesi yalnız bu etkinleştirmeyle çalışır (24 takvim yenilemesi/gün); CV, Belgeler ve Kurum İkonları tablosundaki değişiklikler mevcut Apps Script tetikleyicisiyle de yenilemeyi başlatır. Tetikleyicide bir dakikalık aralık ve günde en çok 30 ek render sınırı korunur. Tetikleyici başarısız veya atlanmışsa en geç 60 dakikalık etkin liste süresi dolunca korumalı kaynak kullanılır; GitHub zamanlayıcısının gecikebileceği unutulmamalıdır. Drive kaynağının doğrudan değiştirilmesi tablo düzenlemesi değildir ve saatlik kontrolle yakalanır.
- Her eşitleme gerçek kayıt listesine yeniden bakar; yeni veya değişen renderlar yazılır, aynılar tekrar taşınmaz. 200 yazma/tur üst sınırı ve 72 saatlik KV raster süresi vardır. Büyük/henüz aktarılmamış belgeler doğrudan eski güvenli kaynağa geri düşer. Gerçek ölçüm ve erişim teyidi olmadan linkler değiştirilmez.
