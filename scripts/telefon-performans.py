# Telefonda sahneyi hafifletir. İkisi de ölçüldü, ekranda fark seçilmez.
#  1) 3D sahne ekran ölçeği 2x ile sınırlı (kod 2-3x arası alıyordu):
#     3x ekranlı telefonda çizilen piksel %56 azalır.
#  2) Kâğıt parçaları %72 çözünürlükle çizilir. Açılıştaki kurulumun
#     ~%80'i bu 138 parçanın çizilip kenarının çıkarılması; Mac'te telefon
#     modunda kurulum 1,85 sn'den 1,39 sn'ye indi (telefonda oran aynı).
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
for a, b in [
    ("let l=a?1:s?Sn(devicePixelRatio||2,2,3):Math.min(devicePixelRatio||1,2)",
     "let l=a?1:s?Math.min(devicePixelRatio||2,2):Math.min(devicePixelRatio||1,2)"),
    ("let e=i.w,t=i.h,n=i.res??1,s=e*a0",
     "let e=i.w,t=i.h,n=(i.res??1)*(rr.phone?.72:1),s=e*a0"),
]:
    if s.count(a) != 1:
        sys.exit("eşleşme yok: " + a[:40] + " " + str(s.count(a)))
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("tamam")
