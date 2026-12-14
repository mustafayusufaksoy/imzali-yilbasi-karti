# index.html arayüz metinlerini Türkçeye çevirir; eşleşmeyen kalıp olursa yazmaz.
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
R = [
 ('aria-label="A three-dimensional pop-up birthday card on a table"', 'aria-label="Masada duran üç boyutlu açılır yılbaşı kartı"'),
 ('aria-label="Your note"', 'aria-label="Notun"'),
 ('<p>This device cannot show the 3D card, but you can still read and sign the notes.</p>', '<p>Bu cihaz 3D kartı gösteremiyor, ama notları yine de okuyup kartı imzalayabilirsin.</p>'),
 ('<span>How signing works</span>', '<span>Nasıl imzalanır?</span>'),
 ('<button id="preview-x">Stop previewing</button>', '<button id="preview-x">Önizlemeyi kapat</button>'),
 ('<button id="notice-how">How it works</button>', '<button id="notice-how">Nasıl çalışır?</button>'),
 ('aria-label="Dismiss">Dismiss</button>', 'aria-label="Kapat">Kapat</button>'),
 ('aria-label="Previous page"', 'aria-label="Önceki sayfa"'),
 ('aria-label="Next page"', 'aria-label="Sonraki sayfa"'),
 ('<span id="cp-label">Page 1</span>', '<span id="cp-label">Sayfa 1</span>'),
 ('>Open the card</button>', '>Kartı aç</button>'),
 ('>Sign the card</button>', '>Kartı imzala</button>'),
 ('>Encore</button>', '>Bir daha</button>'),
 ('<button id="b-close" class="sec" hidden>Close</button>', '<button id="b-close" class="sec" hidden>Kapat</button>'),
 ('class="icon close" aria-label="Close"', 'class="icon close" aria-label="Kapat"'),
 ('<h2 id="how-title">How signing works</h2>', '<h2 id="how-title">Nasıl imzalanır?</h2>'),
 ('<li>Open the card and choose Sign the card. Draw or type, then move, resize or turn your note. It saves by itself and you can change it later.</li>',
  '<li>Kartı aç ve “Kartı imzala”ya bas. Parmağınla çiz ya da yaz, sonra notunu taşı, büyüt ya da döndür. Not kendiliğinden kaydedilir, sonra yine değiştirebilirsin.</li>'),
 ('<li>Everyone who can open this card sees every note. Hover or tap a note to see who left it.</li>',
  '<li>Notlar açılış anına kadar gizli (üstteki şeritte yazar): o zamana kadar yalnız kendi notunu görürsün, sonra herkes açık notları görür.</li>'),
 ('<li>Notes are shared only inside the organisation of the person who owns this card, and colleagues there need Contributor access. Anyone else can still try signing, but only they will see their note.</li>',
  '<li>Notunu “Yalnız kart sahibi görsün” diye işaretlersen yılbaşından sonra da yalnız kart sahibi okur.</li><li>Bağlantısı olan herkes imzalayabilir. Notunu aynı telefondan ve aynı tarayıcıdan düzenleyebilirsin.</li>'),
 ('<li>Want this card for your own team? Make a copy from the artifact’s menu and share your copy with Contributor access. A copy starts with a blank sheet.</li>', ''),
 ('<h3>For you, as the owner</h3>', '<h3>Yönetici için</h3>'),
 ('<p>Share this card with your organisation and set access to Contributor so colleagues can sign. As an editor you can also delete any note.</p>', '<p>Uygunsuz bir notu seçip silebilirsin.</p>'),
 ('<p>Occasion:</p>', '<p>Tasarım:</p>'),
 ('<p style="margin-top:12px">See the card as someone else would:</p>', '<p style="margin-top:12px">Kartı başkasının gözünden gör:</p>'),
 ('<button data-as="me">Yourself</button><button data-as="signer">Contributor</button><button data-as="viewer">View only</button><button data-as="outside">Outside your organisation</button><button data-as="signedout">Signed out</button>',
  '<button data-as="me">Kendin</button><button data-as="signer">İmzalayabilen</button><button data-as="viewer">Yalnız görüntüleyen</button>'),
 ('<h2 id="picker-title">What is the occasion?</h2><p>Pick a design for this card. Everyone who opens it sees the same one, and you can change it later under How signing works.</p>',
  '<h2 id="picker-title">Hangi tasarım?</h2><p>Kart için bir tasarım seç. Kartı açan herkes aynısını görür, sonra “Nasıl imzalanır?” bölümünden değiştirebilirsin.</p>'),
 ('<p>Setting the scene</p>', '<p>Sahne hazırlanıyor</p>'),
 ('<html>', '<html lang="tr">'),
]
for a, b in R:
    if s.count(a) < 1:
        sys.exit("eşleşmedi: " + a[:70])
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("tamam:", len(R))
