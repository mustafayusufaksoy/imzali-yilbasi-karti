# Güvenlik / Security

## Güvenlik açığı bildirimi

Bir güvenlik sorunu bulduysan (ör. gizli bir notun açılış anından önce okunabilmesi, başkasının notunun değiştirilebilmesi, yönetici yetkisi alınabilmesi) **herkese açık issue açma**. Bunun yerine:

- GitHub'da **[özel güvenlik bildirimi](https://github.com/mustafayusufaksoy/imzali-yilbasi-karti/security/advisories/new)** gönder, ya da
- X'te [@codewandertech](https://x.com/codewandertech) hesabına özel mesaj at.

Birkaç gün içinde dönüş yaparım.

## Bilinen sınırlar

- **Kimlik tarayıcıya bağlı.** Notun sahibi, tarayıcıda saklanan rastgele bir anahtarla tanınır. Tarayıcı verisi silinirse not düzenlenemez; aynı cihazı kullanan biri notu düzenleyebilir.
- **Kim imzaladı bilinmez.** Giriş yok; bağlantıyı bilen herkes imzalayabilir. Kartı yalnız güvendiğin gruba gönder. Uygunsuz notu yönetici silebilir.
- **`ADMIN_TOKEN` adreste bir kez geçer.** Token'lı adresi paylaşma; tarayıcı geçmişinde kalabilir. Sızdıysa `.env`'de değiştirip yeniden başlat.
- **Hız sınırı basit.** IP başına dakikada 60 yazma. Büyük ölçekli kötüye kullanıma karşı önüne bir ters vekil sınırı koy.

---

## Reporting a vulnerability

Please **do not open a public issue**. Use a [private security advisory](https://github.com/mustafayusufaksoy/imzali-yilbasi-karti/security/advisories/new) or a DM to [@codewandertech](https://x.com/codewandertech).

Known limits: identity is a random key stored in the browser (no login, no signer names); anyone with the link can sign; the admin token is passed once in the URL; rate limiting is a simple 60 writes/min per IP.
