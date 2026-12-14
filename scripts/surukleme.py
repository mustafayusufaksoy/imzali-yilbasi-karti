# Parmakla sürükleyip sahneyi sağa sola çevirme, "Hareketi Azalt" açık telefonda da çalışsın.
# Kart o ayarda yalnız sahne değişince yeniden çiziyordu; sürükleme kamerayı döndürüyor
# ama ekran güncellenmiyordu (iPhone'da ölçüldü: sürükleme hiç etki etmiyor gibi).
# Parmak ekrandayken ya da kamera savrulurken her karede çizilir. Bırakınca savrulma da
# sürüklemedeki sınırda kalır (yoksa hızlı fiskede kartın arkasına dönüyordu).
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
a = "E.az+=E.vaz*X,E.el+=E.vel*X;"
b = "E.az=Sn(E.az+E.vaz*X,-.9,.9),E.el=Sn(E.el+E.vel*X,-.26,.55);(Oo||Math.abs(E.vaz)+Math.abs(E.vel)>1e-3)&&(gt=!0);"
c = 'E.zoom=Sn(E.zoom*Math.exp(X.deltaY*.0012),.45,1.25))'
d = 'E.zoom=Sn(E.zoom*Math.exp(X.deltaY*.0012),.45,1.25),gt=!0)'
for x, y in [(a, b), (c, d)]:
    if s.count(x) != 1:
        sys.exit("eşleşme yok: " + x[:40] + " " + str(s.count(x)))
    s = s.replace(x, y)
open(p, "w", encoding="utf-8").write(s)
print("tamam")
