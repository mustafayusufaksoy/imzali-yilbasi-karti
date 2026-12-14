# Katkı rehberi / Contributing

Katkı yapmak istediğin için teşekkürler. En çok işe yarayanlar:

## 1. Kendi telefonunda denedin mi?

Kart şu an yalnız masaüstü Chrome'da ve telefon görünümünde denendi; gerçek telefonda akıcılık ölçülmedi. Kendi telefonunda açtıysan, akıcı olsun ya da takılsın, **["Cihaz raporu"](https://github.com/mustafayusufaksoy/imzali-yilbasi-karti/issues/new?template=cihaz-raporu.yml)** şablonuyla yaz. README'deki tabloya eklerim.

## 2. Bir sorunla mı karşılaştın?

Önce README'deki **Sorun giderme** tablosuna bak. Orada yoksa **["Hata bildirimi"](https://github.com/mustafayusufaksoy/imzali-yilbasi-karti/issues/new?template=hata.yml)** şablonuyla issue aç. **`ADMIN_TOKEN`, sunucu adresi ya da başkalarının notlarını paylaşma.**

## 3. Yeni sahne, dil ya da özellik

Kart derlenmiş bir dosya (`kaynak/app.orijinal.js`), değişiklikler `scripts/` altındaki yamalarla yapılıyor:

1. Fork'la, bir dal aç.
2. `public/` dosyalarını elle düzenleme. Yeni bir yama yaz ya da var olanı değiştir, `scripts/hazirla.sh`'a ekle, `./scripts/hazirla.sh` çalıştır. Yama, aradığı metni tam bir kez bulamazsa dosyaya yazmamalı.
3. `npm test` temiz geçsin. Sunucuda görünürlük kuralına dokunduysan `scripts/test-server.mjs`'e test ekle.
4. Görsel bir değişiklikse `npm run gorseller` ile `assets/` görsellerini yenile ve PR'a ekran görüntüsü koy.
5. README'de bir şey değiştirdiysen Türkçe ve İngilizce kısımları birlikte güncelle.

Fikirler: başka sahneler (doğum günü, mezuniyet, bayram), arayüz çevirileri, imzalayanın adını sormak, notu başka cihazdan düzenlemek.

Güvenlik sorunları için issue değil [SECURITY.md](SECURITY.md)'deki yolu kullan.

---

## English

Thanks for helping. Most useful: **device reports** (how smooth is it on your phone? use the "Device report" template), **bug reports** (never share your `ADMIN_TOKEN`, server address or other people's notes), and new scenes/translations. The card is a compiled bundle; change it through patch scripts in `scripts/` and `./scripts/hazirla.sh`, never by editing `public/` by hand. `npm test` must pass; add a test to `scripts/test-server.mjs` if you touch visibility rules. Keep the Turkish and English parts of the README in sync. Security issues: see [SECURITY.md](SECURITY.md).
