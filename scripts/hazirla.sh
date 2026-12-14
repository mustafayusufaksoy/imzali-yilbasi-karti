#!/bin/sh
# kaynak/ altındaki orijinal kart dosyalarından public/ sürümünü üretir:
# yılbaşı metinleri, Türkçe arayüz, telefon performansı, shim ve sürüm damgası.
set -e
cd "$(dirname "$0")/.."
cp kaynak/app.orijinal.js public/app.js
sed 's#<script src="app.js">#<script src="shim.js"></script><script src="app.js">#; s#<title>Signable E-Card (Copy)</title>#<title>2027 Yılbaşı Galası</title>#; s#<h1>Happy Birthday</h1>#<h1>İyi Yıllar 2027</h1>#; s#<h1>A card for you</h1>#<h1>Sana bir kart var</h1>#' kaynak/index.orijinal.html > public/index.html
python3 scripts/yilbasi-metinleri.py public/app.js
python3 scripts/turkce-arayuz.py public/app.js
python3 scripts/telefon-performans.py public/app.js
python3 scripts/sahne-yilbasi.py public/app.js
python3 scripts/surukleme.py public/app.js
python3 scripts/turkce-sayfa.py public/index.html
./scripts/surum-damgala.sh
