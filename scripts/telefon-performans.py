# Telefonda 3D sahne ekran ölçeğini 2x ile sınırlar (kod 2-3x arası alıyordu).
# 3x ekranlı telefonda çizilen piksel %56 azalır; ekranda fark seçilmez.
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
a = "let l=a?1:s?Sn(devicePixelRatio||2,2,3):Math.min(devicePixelRatio||1,2)"
b = "let l=a?1:s?Math.min(devicePixelRatio||2,2):Math.min(devicePixelRatio||1,2)"
if s.count(a) != 1:
    sys.exit("eşleşme yok: " + str(s.count(a)))
open(p, "w", encoding="utf-8").write(s.replace(a, b))
print("tamam")
