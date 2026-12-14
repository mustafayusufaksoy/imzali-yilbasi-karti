# 🎄 İmzalı Yılbaşı Kartı

**Arkadaşlarının, ekibinin ya da ailenin birlikte imzaladığı, telefonda açılan 3D açılır yılbaşı kartı.** Notlar yılbaşı gecesine kadar gizli kalır, her imzada ağacın altına bir hediye eklenir. Tek Node.js dosyası, veritabanı yok, bağımlılık yok.

*A pop-up 3D New Year card that a group signs together on their phones. Notes stay sealed until midnight, every signature drops a gift under the tree. One Node.js file, no database, no dependencies. [English below](#english).*

[![test](https://github.com/mustafayusufaksoy/imzali-yilbasi-karti/actions/workflows/test.yml/badge.svg)](https://github.com/mustafayusufaksoy/imzali-yilbasi-karti/actions/workflows/test.yml)
[![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![three.js](https://img.shields.io/badge/3D-three.js-000000?logo=three.js&logoColor=white)
![Bağımlılık yok](https://img.shields.io/badge/npm%20bağımlılığı-0-16a34a)
![Docker](https://img.shields.io/badge/Docker-hazır-2496ED?logo=docker&logoColor=white)
![Ücretsiz](https://img.shields.io/badge/maliyet-0%20TL-f97316)

<p align="center">
  <img src="assets/telefon-kapak.jpg" alt="Kapalı kart: Yılbaşı Galası yazan tiyatro kutusu, penceresinde çam ağacı" width="30%">
  <img src="assets/telefon-sahne.jpg" alt="Açılmış kart: ortada süslü çam ağacı ve altında hediyeler, solda ayı, sağda tilki ve dizüstünde kod yazan kedi" width="30%">
</p>

## 🤔 Sorun

Yılbaşında bir gruba (ekip, sınıf, aile) ortak kart göndermek istiyorsun. Hazır servisler ya ücretli, ya reklamlı, ya da herkesin notunu yazar yazmaz herkese gösteriyor; sürpriz kalmıyor. Kendi sunucunda çalışan, telefonda açılınca "vay" dedirten ve notları yılbaşı gecesi açan bir şey yok.

## ✅ Ne çalışıyor

Aralık 2026'da Chrome (macOS, masaüstü ve telefon görünümü) ve Ubuntu sunucuda Docker ile denendi:

| Özellik | Durum |
|---|---|
| 3D açılır kart, kapanıp açılma animasyonu | ✅ çalışıyor |
| Parmakla çizerek ya da yazarak not bırakma, notu taşıma/döndürme | ✅ çalışıyor |
| Notlar açılış anına kadar gizli (sunucu göndermez, tarayıcıdan da okunamaz); kâğıtta yerlerinde "✉ Mühürlü not" etiketi görünür | ✅ çalışıyor, testli |
| Not başına "herkes görsün / yalnız kart sahibi görsün" | ✅ çalışıyor, testli |
| Her imzada ağacın altına hediye (kart açıkken canlı) | ✅ çalışıyor (en çok 24) |
| Türkçe arayüz | ✅ çalışıyor |
| Parmakla sağa sola çevirme (iPhone'da "Hareketi Azalt" açıkken de) | ✅ çalışıyor |
| Müzik kutusu "Jingle Bells" (tarayıcıda sentez, ses dosyası yok; üstteki düğmeyle kapanır) | ✅ çalışıyor |
| Apple Cüzdan bileti (yılbaşı gecesi kilit ekranında çıkar, QR kartı açar) | ✅ iPhone'da eklendi; isteğe bağlı, [Apple sertifikası ister](#-apple-cüzdan-bileti-isteğe-bağlı) |
| Gerçek telefonda akıcılık (iPhone / Android) | ❓ ölçülmedi, [cihaz raporu](https://github.com/mustafayusufaksoy/imzali-yilbasi-karti/issues/new?template=cihaz-raporu.yml) bekliyorum |
| Notun üstünde imzalayanın adı | ❌ yok, giriş sistemi olmadığı için "Biri" yazar |
| Notu başka telefondan düzenlemek | ❌ yok, not yazıldığı tarayıcıya bağlı |

<p align="center">
  <img src="assets/masaustu-sahne.jpg" alt="Masaüstünde açılmış kart" width="80%">
</p>

## ⚙️ Nasıl çalışır

```
telefon ── public/index.html + app.js (3D kart, three.js)
             │
             └─ public/shim.js ──HTTP──▶ server.mjs ──▶ data/store.json
                  (window.claude yerine)    (görünürlük kuralları)
```

- **Kart (`public/app.js`)** ilk olarak Claude ile bir artifact olarak üretildi. Orada notlar Claude'un veri katmanında (`window.claude`) tutuluyordu.
- **`public/shim.js`** aynı arayüzü (`db.doc().get/set/delete`, `collection().onSnapshot`, `user.id()`) bu sunucunun `/api/*` uçlarına bağlıyor. Kart kodu değişmeden kendi sunucunda çalışıyor. Canlı güncelleme 4 saniyelik yoklamayla; değişiklik yoksa sunucu boş döner.
- **`server.mjs`** yalnız Node.js'in kendi modülleriyle yazılmış (npm bağımlılığı 0). Notlar `data/store.json`'da, atomik yazılır.
- **Kimlik:** tarayıcı ilk açılışta rastgele bir `uid` ve gizli bir `key` üretir. Sunucu ilk kayıtta `key`'in özetini saklar; başkasının `uid`'sini bilen onun notunu değiştiremez ya da yılbaşından önce okuyamaz.
- **Apple Cüzdan bileti (`wallet.mjs`)** sunucuda üretilir ve `openssl smime` ile imzalanır (Node'un `crypto`'su Apple'ın istediği PKCS#7 imzayı üretmiyor); zip'i de dosyanın kendisi yazar. Sertifika yoksa özellik kapalıdır, kartta düğme görünmez.
- **Görünürlük** tek fonksiyonda (`canSee`): açılış anına kadar herkes yalnız kendi notunu görür, yönetici dahil. Sonra açık notları herkes, özel notları yalnız yönetici ve yazan görür.

### Kart kodu neden derlenmiş dosya?

Kart Claude'dan derlenmiş tek bir `app.js` olarak çıktı, kaynak dosyaları yok. Değişiklikler (yılbaşı metinleri, Türkçe arayüz, çam ağacı, hediyeler, kod yazan kedi, telefon performansı) bu dosyaya `scripts/` altındaki **yama script'leriyle** uygulanıyor:

```bash
./scripts/hazirla.sh   # kaynak/app.orijinal.js -> public/app.js (bütün yamalar)
```

| script | ne yapar |
|---|---|
| `scripts/yilbasi-metinleri.py` | kapak, afiş, bilet metinleri |
| `scripts/turkce-arayuz.py` | düğme, ipucu, durum metinleri |
| `scripts/turkce-sayfa.py` | `index.html` metinleri |
| `scripts/telefon-performans.py` | telefonda çözünürlük en çok 2x, kâğıt parçaları %72 çözünürlükle (açılış ~%25 kısa) |
| `scripts/surukleme.py` | "Hareketi Azalt" açıkken sürükleyince sahne yeniden çizilir |
| `scripts/sahne-yilbasi.py` | pasta → çam ağacı, imza başına hediye, kod yazan kedi, ayıcığın sopasında bayrak, kamp çadırı ve ateşi |
| `scripts/surum-damgala.sh` | `app.js?v=<özet>`: telefon eski kopyayı önbellekte tutmaz |

Her yama, aradığı metni tam bir kez bulamazsa dosyaya hiç yazmaz. `public/` dosyalarını elle düzenleme; yamayı düzenleyip `hazirla.sh`'ı çalıştır. CI, `public/`'in yamalardan birebir üretildiğini kontrol eder.

## 🧰 Gerekenler

- **Node.js 22** (ya da Docker)
- Kartı internete açmak için bir sunucu ve HTTPS veren bir ters vekil (Caddy, nginx). Yerelde denemek için gerekmez.
- Yamaları yeniden üretmek istersen **Python 3** (çalıştırmak için gerekmez).
- Apple Cüzdan bileti istersen: **Apple Developer Program** üyeliği ve sunucuda `openssl` (Docker imajında var).

## 🚀 Kurulum

1. Repoyu indir:
   ```bash
   git clone https://github.com/mustafayusufaksoy/imzali-yilbasi-karti.git
   cd imzali-yilbasi-karti
   ```
2. Ayar dosyasını oluştur ve `ADMIN_TOKEN`'ı uzun, rastgele bir değerle değiştir:
   ```bash
   cp .env.example .env
   openssl rand -hex 24   # çıkan değeri ADMIN_TOKEN'a yaz
   ```
3. Başlat:
   ```bash
   docker compose up -d --build     # 127.0.0.1:3510
   # ya da Docker'sız:
   set -a; . ./.env; set +a; PORT=3510 npm start
   ```
4. Ters vekili ayarla (Caddy örneği):
   ```
   kart.ornek-alan-adi.com {
   	encode zstd gzip
   	reverse_proxy 127.0.0.1:3510
   }
   ```
5. Yönetici olarak bir kez `https://kart.ornek-alan-adi.com/?admin=<ADMIN_TOKEN>` adresine gir. Tarayıcı seni hatırlar, adres çubuğundan token silinir. Yönetici özel notları (açılıştan sonra) görür ve uygunsuz notu silebilir.
6. Adresi gruba gönder. Token'lı adresi **paylaşma**.

### Ayarlar (`.env`)

| değişken | varsayılan | ne işe yarar |
|---|---|---|
| `ADMIN_TOKEN` | (boş: yönetici yok) | yönetici girişi |
| `REVEAL_AT` | `2027-01-01T00:00:00+03:00` | notların açıldığı an (ISO 8601, saat dilimiyle) |
| `MAX_NOTES` | `1000` | en çok not sayısı |
| `DEFAULT_DESIGN` | `birthday` | sahne; yılbaşı sahnesi bu kimlikte durur |
| `PUBLIC_URL` | (isteğin adresi) | Cüzdan biletindeki QR'ın açacağı adres |
| `SAAT_DILIMI` | `Europe/Istanbul` | bilet üzerindeki tarih ve saatler |
| `WALLET_DIR` | `data/wallet` | Cüzdan sertifikalarının klasörü |

### 🎟️ Apple Cüzdan bileti (isteğe bağlı)

Kartın yanında, Apple Cüzdan'a eklenen bir "giriş bileti" verilebilir. Yılbaşı gecesi kilit ekranında kendiliğinden çıkar, QR kodu kartı açar. Apple, imzasız bileti kabul etmediği için **ücretli Apple Developer Program üyeliği** gerekir.

1. Özel anahtarı ve sertifika isteğini kendi bilgisayarında üret (anahtar Apple'a gitmez):
   ```bash
   mkdir -p data/wallet && cd data/wallet
   openssl genrsa -out pass.key 2048
   openssl req -new -key pass.key -out pass.csr -subj "/CN=Yilbasi Karti Pass/C=TR"
   ```
2. developer.apple.com › Certificates, Identifiers & Profiles › **Identifiers** › **+** › **Pass Type IDs**: ör. `pass.com.ornek.yilbasi`.
3. **Certificates** › **+** › **Pass Type ID Certificate** › bu kimliği seç › `pass.csr`'ı yükle › `pass.cer`'ı indir.
4. Sertifikayı ve Apple'ın ara sertifikasını PEM'e çevir. Ara sertifikanın nesli `openssl x509 -inform DER -in pass.cer -noout -issuer` çıktısındaki `OU`'dur (ör. G4):
   ```bash
   openssl x509 -inform DER -in pass.cer -out pass.pem
   curl -sLO https://www.apple.com/certificateauthority/AppleWWDRCAG4.cer
   openssl x509 -inform DER -in AppleWWDRCAG4.cer -out wwdr.pem
   chmod 600 pass.key
   ```
5. `data/wallet/` altında `pass.pem`, `pass.key`, `wwdr.pem` olsun; sunucuyu yeniden başlat. Kayıtta `wallet açık: pass.…` satırı görünür, kart Apple cihazlarda "Apple Cüzdan'a ekle" düğmesini gösterir.

Bilet kimliği ve takım kimliği sertifikanın kendisinden okunur, ayrıca yazılmaz. Bilet metinleri ve renkleri `wallet.mjs` içinde; görseller `wallet/` altında (`scripts/wallet-gorselleri.py` sahne görüntüsünden üretir). **`data/wallet/` klasörünü asla repoya koyma.**

## 🩺 Sorun giderme

| belirti | sebep | çözüm |
|---|---|---|
| Kart açılıyor ama not kaydedilmiyor, "Kaydedilemedi" yazıyor | sunucuya ulaşılamıyor ya da `data/` yazılamıyor | `docker compose logs`, `data/` klasörünün sahibine bak |
| Değişiklik telefonda görünmüyor | `hazirla.sh` çalıştırılmadı, eski `app.js` önbellekte | `./scripts/hazirla.sh`, sonra yeniden başlat; adres `?v=` ile değişir |
| Yönetici düğmeleri çıkmıyor | `?admin=` ile girilmedi ya da token yanlış | doğru token'la bir kez gir; `/api/me` `admin: true` dönmeli |
| Yılbaşı geçti ama notlar açılmadı | `REVEAL_AT` saat dilimi yanlış | değeri `+03:00` gibi saat dilimiyle yaz |
| `hazirla.sh` "eşleşme 0" diye duruyor | yama aradığı metni bulamadı | `kaynak/` dosyaları değişmiş olabilir; yamadaki kalıbı güncelle |
| "Apple Cüzdan'a ekle" düğmesi çıkmıyor | sertifika okunamadı ya da cihaz Apple değil | kayıtta `wallet kapalı: …` satırına bak; `/api/me` `wallet: true` dönmeli |
| Bilet indiriliyor ama Cüzdan açmıyor | yanlış WWDR nesli ya da süresi geçmiş sertifika | `pass.cer`'ın issuer `OU`'su ile aynı WWDR'ı kullan |
| Telefonda takılıyor | eski/zayıf cihaz | kart kendiliğinden çözünürlüğü düşürür; `?lite` ile daha hafif açılır |

## 🧪 Denenen ve vazgeçilen yollar

- **Notları tarayıcıda gizlemek:** kolaydı, ama ağ sekmesine bakan herkes notları okurdu. Gizleme sunucuda: açılıştan önce başkasının notu hiçbir uçtan dönmüyor (testli).
- **WebSocket ile canlı güncelleme:** birkaç düzine kişilik bir kart için gereksiz karmaşıklık. 4 saniyelik yoklama, değişiklik yoksa boş cevap dönüyor.
- **Telefonda 3x çözünürlük:** orijinal kart telefonda 2-3x ile çiziyordu. 3x ekranda fark görülmüyor ama çizilen piksel 2,25 kat; 2x ile sınırlandı.

## 🤝 Katkı

Başka bir sahne (doğum günü, mezuniyet, bayram), başka bir dil ya da gerçek telefonda performans raporu çok işe yarar. Ayrıntı: [CONTRIBUTING.md](CONTRIBUTING.md).

## 🙏 Teşekkür

- **[three.js](https://threejs.org/)** (MIT), 3D sahne. `app.js` içinde lisans notuyla birlikte duruyor.
- **[postprocessing](https://github.com/pmndrs/postprocessing)**, Raoul van Rüschen (Zlib), ışık ve parlama efektleri.
- **[Google Fonts](https://fonts.google.com/)** (SIL Open Font License): Limelight, Abril Fatface, Josefin Sans, Caveat ve el yazısı fontları.
- Kartın ilk hâli **[Claude](https://claude.ai)** ile üretildi.

## 📄 Lisans

[MIT](LICENSE). `public/app.js` ve `kaynak/app.orijinal.js` içindeki üçüncü taraf kodlar kendi lisanslarıyla (yukarıda) gelir.

---

## English

**A pop-up 3D New Year card that a group signs together on their phones.** Everyone draws or types a note; notes stay **sealed until midnight** (enforced on the server, not just hidden in the browser), each note can be **public or visible only to the card owner**, and every signature adds a gift under the tree, live.

- The card itself (`public/app.js`, three.js) was originally generated with Claude as an artifact that stored notes through `window.claude`. `public/shim.js` re-implements that small API (`db.doc/collection`, `user.id`) against this server, so the card runs unchanged on your own box.
- `server.mjs` uses only Node.js built-ins (zero npm dependencies) and stores notes in `data/store.json`. Each browser generates a random `uid` + secret `key`; the server pins the key hash on first write.
- Optional **Apple Wallet ticket** (`wallet.mjs`): built and signed on the server with `openssl smime`, shows up on the lock screen on New Year's Eve, its QR opens the card. Needs a paid Apple Developer membership; drop `pass.pem`, `pass.key`, `wwdr.pem` into `data/wallet/` (steps in the Turkish section, commands are the same). Without them the feature is off.
- Visibility lives in one function (`canSee`): before `REVEAL_AT` everyone sees only their own note, including the admin; after it, public notes are visible to all and private notes only to the admin and the author.
- The card ships as a compiled bundle, so all changes (New Year texts, Turkish UI, pine tree, gifts, a coding cat, mobile performance) are applied by patch scripts in `scripts/` via `./scripts/hazirla.sh`. Each patch refuses to write unless its anchor matches exactly once; CI checks that `public/` is reproducible.

**Run:** `cp .env.example .env`, set `ADMIN_TOKEN`, then `docker compose up -d --build` (listens on `127.0.0.1:3510`) and put a reverse proxy with HTTPS in front. Open `/?admin=<token>` once to become the admin. `REVEAL_AT` sets the unseal moment.

**Not yet:** signer names (no login), editing your note from another device, measured frame rates on real phones (device reports welcome). The UI is Turkish; translations are a great first contribution.

License: MIT. Bundled third-party code: three.js (MIT), postprocessing (Zlib); fonts from Google Fonts (OFL).
