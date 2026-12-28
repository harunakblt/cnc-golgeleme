# Vardiya – CNC Gölgeleme

CNC operatörlerinin vardiya boyunca faaliyetlerini tek dokunuşla kaydetmek ve sürelerini analiz etmek için bağımsız bir PWA.

- Faaliyet değiştirdiğinde önceki kayıt otomatik kapanır. Aktif faaliyetin yanında Düzelt ile yanlış seçim, başlangıç ve geçen süre korunarak düzeltilebilir.
- Kayıtlar düzenlenebilir; tamamlanmış kaydın başlangıç/bitiş saatleri vardiya sınırlarında ve çakışmasız olarak değiştirilebilir. Analiz kayıtlar üzerinden yeniden hesaplanır.
- Uygulama kapalıyken geçen süre başlangıç saatinden hesaplanır.
- Ayarlar bölümünden kategori ve faaliyet eklenebilir, düzenlenebilir veya kaldırılabilir. Renk ve simge özelleştirilebilir; kısa kod kullanılmaz.
- Analiz türleri Ayarlar bölümünde adı, rengi ve verimlilik hesabındaki karşılığı ile eklenebilir, düzenlenebilir veya silinebilir. Yalın üretim için Değer katan, Değer katmayan ve İsraf türleri isteğe bağlı eklenebilir. Kategorilere özel analiz türü atanır; analiz ekranında ve CSV’de analiz türüne göre toplam ve yüzde gösterilir. Eski sınıflandırmalar varsayılan olarak korunur, düzenlerken eski ve aktif kayıtların da sınıflandırmasını güncellemek seçilebilir.
- Kategorilerde analiz türü kullanıcı tarafından oluşturulan türlerden seçilir. Faaliyetler kategori rengini/simgesini kullanabilir ya da ayrı görünüm alabilir.
- Önceki kayıtlar, faaliyet ve kategori ayarları değiştirilse veya kaldırıldıktan sonra da korunur; eski JSON yedekleri otomatik dönüştürülür.
- CSV dışa aktarma tek dosyada faaliyet kayıtları, notlar, vardiya özeti, kategori dağılımı, faaliyet toplamları ve üretken + destek oranını içerir. JSON yedekleme de vardır.
- Alt menü ekranın altında kalır; yalnızca içerik alanı kaydırılır.
- Kayıtlar ekranından faaliyet kayıtları ve vardiya notları onay alınarak silinebilir. Silinen faaliyet süreleri analizde kayıtsız süre olarak kalır.
- Geçmiş vardiyalar ve Kayıtlar/Analiz ekranlarındaki tamamlanmış vardiyalar, tüm kayıtları ve notlarıyla birlikte onaylı olarak silinebilir; aktif vardiya önce bitirilmelidir.
- Veriler yerel tarayıcı depolamasında kalır. Sunucu veritabanı veya kullanıcı hesabı gerekmez.

## Yayınlama

GitHub Pages: Settings → Pages → Deploy from a branch → main / (root) → Save.

iPhone'da Safari üzerinden açıp Paylaş → Ana Ekrana Ekle seçeneğini kullan. İlk açılış internet bağlantısı gerektirir; sonrasında desteklenen tarayıcılarda sayfa önbelleğinden çevrimdışı çalışır.

## Veri taşıma

Eski adreste Ayarlar → Tüm verileri JSON olarak yedekle; yeni adreste Ayarlar → JSON yedeğini geri yükle. Oluşturulan yedek dosyalarını veya şirket içi verileri bu depoya yükleme.
