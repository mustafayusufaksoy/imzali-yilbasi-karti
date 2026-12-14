"""Apple Wallet bileti görsellerini sahne görüntüsünden kırpar.
Kullanım: WALLET_KAYNAK=/tmp/sahne.png node scripts/ekran-goruntusu.mjs http://localhost:3000
          python3 scripts/wallet-gorselleri.py /tmp/sahne.png
Çıktı: wallet/strip*.png, wallet/icon*.png (logo için wallet/logo.html, README'ye bak)."""
import sys, os
from PIL import Image

src = Image.open(sys.argv[1]).convert("RGB")
k = src.width / 1280  # kaynak 1280x800 sahnenin kaç katı
out = os.path.join(os.path.dirname(__file__), "..", "wallet")

def kes(x0, y0, x1, y1):
    return src.crop(tuple(round(v * k) for v in (x0, y0, x1, y1)))

# Şerit: afiş ("HOŞ GELDİN 2027") + ağacın üstü + karakterlerin başı, 375:98 oranında
serit = kes(310, 198, 975, 372)
for s, (w, h) in {"": (375, 98), "@2x": (750, 196), "@3x": (1125, 294)}.items():
    serit.resize((w, h), Image.LANCZOS).save(os.path.join(out, f"strip{s}.png"), optimize=True)

# Simge: ağaç
agac = kes(552, 290, 732, 470)
for s, n in {"": 29, "@2x": 58, "@3x": 87}.items():
    agac.resize((n, n), Image.LANCZOS).save(os.path.join(out, f"icon{s}.png"), optimize=True)
print("yazıldı:", sorted(f for f in os.listdir(out) if f.endswith(".png")))
