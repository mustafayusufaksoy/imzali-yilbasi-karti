#!/bin/sh
# index.html'deki shim.js/app.js adreslerine içerik özetini ekler; dosya değişince telefon eski kopyayı tutmaz.
cd "$(dirname "$0")/../public" || exit 1
for f in shim.js app.js; do
  h=$(shasum "$f" | cut -c1-10)
  sed -i.bak -E "s#src=\"$f(\?v=[a-f0-9]+)?\"#src=\"$f?v=$h\"#" index.html && rm -f index.html.bak
done
grep -o '<script[^>]*>' index.html
