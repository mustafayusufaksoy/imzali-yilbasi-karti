# Kartın arayüz metinlerini Türkçeye çevirir (app.js). Her kalıp en az bir kez
# eşleşmek zorunda; eşleşmeyen olursa dosyaya hiç yazılmaz.
import re, sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
U = "\\u2026"   # app.js içinde üç nokta kaçışlı yazılı
R = [
 ('"Edit your note"', '"Notunu düzenle"'),
 ('"Sign the card"', '"Kartı imzala"'),
 ('"Read the notes"', '"Notları oku"'),
 ('"1 person has signed"', '"1 kişi imzaladı"'),
 ('`${K} people have signed`', '`${K} kişi imzaladı`'),
 ('`Page ${D+1} of ${E}`', '`Sayfa ${D+1} / ${E}`'),
 ('`Page ${c.page+1} of ${Z}`', '`Sayfa ${c.page+1} / ${Z}`'),
 ('saving:"Saving'+U+'"', 'saving:"Kaydediliyor'+U+'"'),
 ('saved:"Saved"', 'saved:"Kaydedildi"'),
 ('unsaved:"Saving'+U+'"', 'unsaved:"Kaydediliyor'+U+'"'),
 ('"Could not save. Trying again'+U+'"', '"Kaydedilemedi, yeniden deneniyor'+U+'"'),
 ('"Still loading the notes'+U+'"', '"Notlar hâlâ yükleniyor'+U+'"'),
 ('"The notes could not be loaded."', '"Notlar yüklenemedi."'),
 ('"Your access to this card changed."', '"Bu karta erişimin değişti."'),
 ('"This card is full."', '"Kart doldu."'),
 ('"That note is too big to save."', '"Bu not kaydedilemeyecek kadar büyük."'),
 ('"Only you can see your signature"', '"İmzanı yalnız sen görebilirsin"'),
 ('"This note is too big to save. Remove a few strokes."', '"Bu not kaydedilemeyecek kadar büyük. Birkaç çizgiyi sil."'),
 ('"Tap to write here"', '"Yazmak için dokun"'),
 ('"Click to write here"', '"Yazmak için tıkla"'),
 ('`You can leave up to ${Ji.items} notes.`', '`En fazla ${Ji.items} not bırakabilirsin.`'),
 ('`You can leave up to ${Ji.items} notes. Edit or delete one.`', '`En fazla ${Ji.items} not bırakabilirsin. Birini düzenle ya da sil.`'),
 ('"This drawing is full. Tap Finish drawing and start another."', '"Bu çizim doldu. Çizimi bitir\'e bas, yenisine başla."'),
 ('"Could not remove that note."', '"Not silinemedi."'),
 ('`That page is full, so here is page ${H.g+1}.`', '`O sayfa doldu, ${H.g+1}. sayfaya geçtin.`'),
 ('"Back to card"', '"Karta dön"'),
 ('S.q.length?"Done":', 'S.q.length?"Tamam":'),
 ('"You are viewing the notes. Drag to pan, pinch or scroll to zoom."', '"Notlara bakıyorsun. Kaydırmak için sürükle, yakınlaştırmak için iki parmakla aç."'),
 ('`That is the ${Ji.chars}-character limit.`', '`${Ji.chars} karakter sınırına ulaştın.`'),
 ('"Type your note. Pick a font or ink below, then Done."', '"Notunu yaz. Aşağıdan yazı tipi ya da renk seç, sonra Tamam\'a bas."'),
 ('"Keep drawing inside the dashed box, or Finish drawing."', '"Kesikli çerçevenin içinde çizmeye devam et ya da Çizimi bitir."'),
 ('"Draw with your finger. Two fingers pan and zoom."', '"Parmağınla çiz. İki parmakla kaydırıp yakınlaştırabilirsin."'),
 ('"Draw with the mouse or a pen."', '"Fareyle ya da kalemle çiz."'),
 ('"Tap the paper where your note should go."', '"Notunun duracağı yere dokun."'),
 ('"Click the paper where your note should go."', '"Notunun duracağı yere tıkla."'),
 ('"Someone else\\u2019s note. As an editor you can delete it."', '"Başkasının notu. Yönetici olarak silebilirsin."'),
 ('"This overlaps someone else\\u2019s note. You can leave it, or drag it clear."', '"Başkasının notunun üstüne geliyor. Böyle bırakabilir ya da kenara çekebilirsin."'),
 ('"Drag to move. Corners resize, the round handle turns, side handles wrap. Click again to edit."', '"Taşımak için sürükle. Köşeler boyutlandırır, yuvarlak tutamak döndürür, yan tutamaklar satırı kaydırır. Düzenlemek için yeniden tıkla."'),
 ('"Drag to move. Corners resize, the round handle turns."', '"Taşımak için sürükle. Köşeler boyutlandırır, yuvarlak tutamak döndürür."'),
 ('"Pick a note to move it, or add another with Draw or Type."', '"Taşımak için bir not seç ya da Çiz / Yaz ile yenisini ekle."'),
 ('"Tap the paper to write, or pick Draw."', '"Yazmak için kâğıda dokun ya da Çiz\'i seç."'),
 ('"Click the paper to write, or pick Draw."', '"Yazmak için kâğıda tıkla ya da Çiz\'i seç."'),
 ('"Try signing it! Only you will see your note. Make your own to start a new card."', '"İmzalamayı dene! Notunu yalnız sen göreceksin."'),
 ('"Signing works for people in the card owner\\u2019s organisation. If that is not you, make a copy for your own team."', '"Bu kartı şu an imzalayamıyorsun."'),
 ('"Only you can see your signature. Make your own to start a new card."', '"İmzanı şu an yalnız sen görebilirsin, kaydedilemedi."'),
 ('"A card for you"', '"Sana bir kart var"'),
 ('"Could not change the occasion."', '"Tasarım değiştirilemedi."'),
 ('"Reopen the card to see the new design."', '"Yeni tasarımı görmek için kartı yeniden aç."'),
 ('"This card could not be loaded. Try reloading the page."', '"Kart yüklenemedi. Sayfayı yenilemeyi dene."'),
 ('xe||"Someone"', 'xe||"Biri"'),
 ('Ae[E.u]||"Someone"', 'Ae[E.u]||"Biri"'),
 ('"Previewing as: "', '"Önizleme: "'),
 ('signer:"Contributor",viewer:"View only",outside:"Outside your organisation",signedout:"Signed out"', 'signer:"İmzalayabilen",viewer:"Yalnız görüntüleyen",outside:"Kuruluş dışı",signedout:"Giriş yapmamış"'),
 ('A.fillText("ENCORE",62,60)', 'A.fillText("BİS",62,60)'),
 # imza araç çubuğu
 ('aria-label="Tool"', 'aria-label="Araç"'),
 ('title="Move (V)">${de("move")}<span>Move</span>', 'title="Taşı (V)">${de("move")}<span>Taşı</span>'),
 ('title="Draw (D)">${de("draw")}<span>Draw</span>', 'title="Çiz (D)">${de("draw")}<span>Çiz</span>'),
 ('title="Type (T)">${de("type")}<span>Type</span>', 'title="Yaz (T)">${de("type")}<span>Yaz</span>'),
 ('title="Undo" aria-label="Undo"', 'title="Geri al" aria-label="Geri al"'),
 ('title="Redo" aria-label="Redo"', 'title="Yinele" aria-label="Yinele"'),
 ('title="Delete note" aria-label="Delete note"', 'title="Notu sil" aria-label="Notu sil"'),
 ('aria-label="Previous page"', 'aria-label="Önceki sayfa"'),
 ('aria-label="Next page"', 'aria-label="Sonraki sayfa"'),
 ('<span id="pg-label">Page 1</span>', '<span id="pg-label">Sayfa 1</span>'),
 ('title="Fit the sheet" aria-label="Fit the sheet"', 'title="Sayfayı sığdır" aria-label="Sayfayı sığdır"'),
 ('<button id="b-done" class="primary">Done</button>', '<button id="b-done" class="primary">Tamam</button>'),
 ('aria-label="Pen size">', 'aria-label="Kalem kalınlığı">'),
 ('aria-label="Pen size ${F+1}"', 'aria-label="Kalem kalınlığı ${F+1}"'),
 ('aria-label="Ink">', 'aria-label="Mürekkep">'),
 ('aria-label="${E.n} ink"', 'aria-label="${E.n} mürekkep"'),
 ('<button id="b-finish" class="ghost">Finish drawing</button>', '<button id="b-finish" class="ghost">Çizimi bitir</button>'),
]
for a, b in R:
    n = s.count(a)
    if n < 1:
        sys.exit("eşleşmedi: " + a[:70])
    s = s.replace(a, b)
# mürekkep renk adları: n:"Navy" biçiminde
INK = {"Navy":"Lacivert","Black":"Siyah","Red":"Kırmızı","Teal":"Turkuaz","Purple":"Mor","Orange":"Turuncu","Gold":"Altın","Silver":"Gümüş","Green":"Yeşil","Blue":"Mavi","Pink":"Pembe"}
for en, tr in INK.items():
    s = s.replace('n:"%s"' % en, 'n:"%s"' % tr)
open(p, "w", encoding="utf-8").write(s)
print("tamam:", len(R), "kalıp")
