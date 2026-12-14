# app.js içindeki doğum günü metinlerini 2027 yılbaşı metinleriyle değiştirir.
# Her değiştirme tam bir kez eşleşmek zorunda; eşleşmezse dosyaya dokunmaz.
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
R = [
 ('Pn={title:"The Birthday Spectacular",cover1:"THE BIRTHDAY",cover2:"SPECTACULAR",coverTop:"ONE NIGHT ONLY",ticket1:"ADMIT ONE",ticket2:"GUEST OF HONOUR",ticket3:"ROW A \\xB7 BEST SEAT IN THE HOUSE",headline1:"HAPPY",headline2:"BIRTHDAY",banner:"HELD OVER FOR ANOTHER SENSATIONAL YEAR",sign:"APPLAUSE",flap1:"THE REVIEWS ARE IN",flap2:"unfold to read them, then add yours",sheetTitle:"RAVE REVIEWS",sheetSub:"Draw, type or scribble yours anywhere"}',
  'Pn={title:"2027 Yılbaşı Galası",cover1:"YILBAŞI",cover2:"GALASI",coverTop:"31 ARALIK GECESİ",ticket1:"GİRİŞ BİLETİ",ticket2:"ONUR KONUĞU",ticket3:"SIRA A \\xB7 EN İYİ KOLTUK",headline1:"HOŞ GELDİN",headline2:"2027",banner:"YENİ YILDA NİCE GÜZEL BAŞARILARA",sign:"ALKIŞ",flap1:"DİLEKLER BURADA",flap2:"aç, oku, sonra sen de yaz",sheetTitle:"YENİ YIL DİLEKLERİ",sheetSub:"İstediğin yere çiz, yaz ya da karala"}'),
 ('Fo.label="Birthday";Fo.blurb="The Birthday Spectacular: a toy theatre"',
  'Fo.label="Yılbaşı";Fo.blurb="2027 Yılbaşı Galası: oyuncak tiyatro"'),
 ('${l||"Happy birthday"}', '${l||"İyi yıllar"}'),
]
for a, b in R:
    n = s.count(a)
    if n != 1:
        sys.exit(f"eşleşme {n}: {a[:60]}")
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("tamam")
