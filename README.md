# Vardiya – CNC Gölgeleme

CNC operatörlerinin vardiya boyunca faaliyetlerini tek dokunuşla kaydetmek ve sürelerini analiz etmek için bağımsız bir PWA.

- Faaliyet değiştirdiğinde önceki kayıt otomatik kapanır.
- Uygulama kapalıyken geçen süre başlangıç saatinden hesaplanır.
- Ayarlar bölümünden kategori ve faaliyet eklenebilir, düzenlenebilir veya kaldırılabilir. Renk ve simge özelleştirilebilir; kısa kod kullanılmaz.
- Kategorilerin analiz türü üretken, gerekli destek, kayıp, planlı mola veya diğer olarak seçilebilir. Faaliyetler kategori rengini/simgesini kullanabilir ya da ayrı görünüm alabilir.
- Önceki kayıtlar, faaliyet ve kategori ayarları değiştirilse veya kaldırıldıktan sonra da korunur; eski JSON yedekleri otomatik dönüştürülür.
- Vardiya analizi, CSV dışa aktarma ve JSON yedekleme vardır.
- Kayıtlar ekranından faaliyet kayıtları ve vardiya notları onay alınarak silinebilir. Silinen faaliyet süreleri analizde kayıtsız süre olarak kalır.
- Geçmiş vardiyalar ve Kayıtlar/Analiz ekranlarındaki tamamlanmış vardiyalar, tüm kayıtları ve notlarıyla birlikte onaylı olarak silinebilir; aktif vardiya önce bitirilmelidir.
- Veriler yerel tarayıcı depolamasında kalır. Sunucu veritabanı veya kullanıcı hesabı gerekmez.

## Yayınlama

GitHub Pages: Settings → Pages → Deploy from a branch → main / (root) → Save.

iPhone'da Safari üzerinden açıp Paylaş → Ana Ekrana Ekle seçeneğini kullan. İlk açılış internet bağlantısı gerektirir; sonrasında desteklenen tarayıcılarda sayfa önbelleğinden çevrimdışı çalışır.

## Veri taşıma

Eski adreste Ayarlar → Tüm verileri JSON olarak yedekle; yeni adreste Ayarlar → JSON yedeğini geri yükle. Oluşturulan yedek dosyalarını veya şirket içi verileri bu depoya yükleme.
