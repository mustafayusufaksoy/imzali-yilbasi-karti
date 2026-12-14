# Doğum günü sahnesini yılbaşına çevirir (app.js):
#  - ortadaki pasta -> süslü çam ağacı + tepede altın yıldız
#  - ağacın altında her imzayla biriken hediyeler (en çok 24; sayı window.__ekartGifts, shim yazar);
#  - sunucu ayıcığın sopasının ucunda dalgalanan bayrak (BAYRAK)
#  - ağacın sağında kamp çadırı ve titreyen kamp ateşi
#  - sağdaki "BİS" rozeti -> dizüstünde kod yazan gözlüklü kedi + kod balonu
#  - kapaktaki küçük pasta -> küçük çam ağacı
# Her kalıp tam bir kez eşleşmek zorunda; eşleşmezse dosyaya yazılmaz.
import sys, json

# Kendi kartında değiştir: ayıcığın sopasındaki bayrağın yazısı (büyük harflerden iki satıra bölünür).
BAYRAK = ["NextBusiness"]

p = sys.argv[1]
s = open(p, encoding="utf-8").read()

TREE = r'''Z.children.forEach(c=>c.visible=!1);t.flames.length=0;{let ek=i.ek={gifts:[]};
let tree=se({w:3.5,h:3.6,res:2.2,thick:.05,edge:"#e9f3df",draw(A,W,q){A.fillStyle="#6b3f22",at.rr(A,W/2-20,q-50,40,50,4),A.fill();
let L=[[q-42,W*.47,q*.40,"#1d5e40"],[q*.63,W*.38,q*.21,"#24734d"],[q*.41,W*.28,q*.03,"#2e8a5a"]];
for(let[yb,hw,yt,c]of L)oe(A,X=>{X.beginPath(),X.moveTo(W/2-hw,yb),X.quadraticCurveTo(W/2,yb+20,W/2+hw,yb),X.lineTo(W/2,yt),X.closePath()},c,{box:[W/2-hw,yt,hw*2,yb-yt],lo:.5});
A.fillStyle="rgba(255,255,255,.10)";for(let[yb,hw,yt]of L)for(let k=0;k<7;k++){let f=(k+.5)/7,y=yt+(yb-yt)*f,x=W/2-hw*f*.85+((k*37)%11)*hw*f*.15;at.ell(A,x,y,9*f+3,3),A.fill()}
A.strokeStyle="#f3d27c",A.lineWidth=5;for(let[yb,hw,yt]of L){let h=yb-yt;A.beginPath(),A.moveTo(W/2-hw*.78,yb-h*.42),A.quadraticCurveTo(W/2,yb-h*.08,W/2+hw*.62,yb-h*.34),A.stroke()}
let O=[[.30,.80,"#cf3a44"],[.52,.86,"#e9c46a"],[.70,.78,"#2c7fc0"],[.40,.66,"#f2a3b3"],[.62,.62,"#cf3a44"],[.36,.50,"#e9c46a"],[.58,.47,"#7b4fa0"],[.47,.34,"#cf3a44"],[.56,.24,"#2c7fc0"],[.44,.20,"#e9c46a"]];
for(let[fx,fy,c]of O){let x=W*fx,y=q*fy;A.fillStyle=at.rg(A,x-4,y-4,1,13,["#ffffff",c]),at.ell(A,x,y,11),A.fill()}},
foil(A,W,q){A.lineWidth=5;for(let[yb,hw,yt]of[[q-42,W*.47,q*.40],[q*.63,W*.38,q*.21],[q*.41,W*.28,q*.03]]){let h=yb-yt;A.beginPath(),A.moveTo(W/2-hw*.78,yb-h*.42),A.quadraticCurveTo(W/2,yb-h*.08,W/2+hw*.62,yb-h*.34),A.stroke()}}});
tree.position.set(0,.42,.06),Z.add(tree);
let top=se({w:.72,h:.72,res:3,thick:.03,anchor:"center",mat:di(16773316,.22),edge:"gilt",face:0,draw(A,W,q){A.fillStyle="#000",at.star(A,W/2,q/2,35,15),A.fill()}});top.position.set(0,3.98,.14),Z.add(top),ek.star=top;
let tent=se({w:.86,h:.74,res:3.4,thick:.035,edge:"#fff6e6",draw(A,W,q){A.strokeStyle="#5a3b22",A.lineWidth=3,A.beginPath(),A.moveTo(W*.5,q*.2),A.lineTo(W*.5,4),A.stroke(),A.fillStyle="#cf3a44",A.beginPath(),A.moveTo(W*.5,4),A.lineTo(W*.68,10),A.lineTo(W*.5,17),A.fill();
oe(A,X=>{X.beginPath(),X.moveTo(W*.5,q*.18),X.lineTo(W-3,q-3),X.lineTo(3,q-3),X.closePath()},"#e2772c",{box:[3,q*.18,W-6,q*.82]});A.fillStyle="#a94e17",A.beginPath(),A.moveTo(W*.5,q*.18),A.lineTo(W*.66,q-3),A.lineTo(W*.5,q-3),A.closePath(),A.fill();
A.fillStyle="#3a1d0c",A.beginPath(),A.moveTo(W*.5,q*.42),A.lineTo(W*.62,q-3),A.lineTo(W*.38,q-3),A.closePath(),A.fill();A.fillStyle="#f3d27c",A.beginPath(),A.moveTo(W*.5,q*.42),A.lineTo(W*.38,q-3),A.lineTo(W*.46,q-3),A.closePath(),A.fill();
A.strokeStyle="#fbf0dc",A.lineWidth=2,A.setLineDash([4,4]),A.beginPath(),A.moveTo(W*.5,q*.2),A.lineTo(10,q-6),A.moveTo(W*.5,q*.2),A.lineTo(W-10,q-6),A.stroke(),A.setLineDash([])}});
tent.position.set(1.72,.4,.16),tent.rotation.z=.02,Z.add(tent);
let fire=se({w:.44,h:.52,res:4,thick:.03,edge:"#fff6e6",draw(A,W,q){A.fillStyle="#6b3f22";for(let a of[-.35,.35])A.save(),A.translate(W/2,q-8),A.rotate(a),at.rr(A,-W*.42,-4,W*.84,9,4),A.fill(),A.restore();
for(let[c,s,y]of[["#cf3a44",1,0],["#e2772c",.74,3],["#f3d27c",.46,6]])A.fillStyle=c,A.beginPath(),A.moveTo(W/2-W*.3*s,q-12-y),A.quadraticCurveTo(W/2-W*.34*s,q*.45,W/2,q*(.08+(1-s)*.45)),A.quadraticCurveTo(W/2+W*.34*s,q*.45,W/2+W*.3*s,q-12-y),A.closePath(),A.fill()}});
fire.position.set(2.08,.34,.3),Z.add(fire),ek.fire=fire;
let GC=[["#cf3a44","#f3d27c"],["#2f8f83","#f6ead0"],["#2c3a7c","#f3d27c"],["#f2a3b3","#b3202f"],["#e9c46a","#cf3a44"],["#7b4fa0","#f6ead0"]],rows=[7,6,5,4,2],k=0;
for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r];c++){let gw=.42-r*.025,col=GC[(k*5+r)%GC.length],g=se({w:gw,h:gw*.86,res:3.2,thick:.035,edge:"#fff6e6",draw(A,W,q){let y0=q*.3;oe(A,X=>at.rr(X,2,y0,W-4,q-y0-2,4),col[0],{box:[2,y0,W-4,q-y0]}),A.fillStyle=col[1],A.fillRect(W/2-W*.07,y0,W*.14,q-y0-2),A.fillRect(2,y0+(q-y0)*.34,W-4,W*.1),at.ell(A,W/2-W*.15,y0-W*.05,W*.15,W*.09,.3),A.fill(),at.ell(A,W/2+W*.15,y0-W*.05,W*.15,W*.09,-.3),A.fill(),at.ell(A,W/2,y0-W*.02,W*.06),A.fill()}});
g.position.set((c-(rows[r]-1)/2)*gw*.96+(r%2?gw*.12:0),.36+r*gw*.66,.2+k*.004),g.rotation.z=((k*7)%5-2)*.025,g.scale.setScalar(0),g.visible=!1,Z.add(g),ek.gifts.push(g),k++}}
let et=i.layer(1.98,'''

CODER = r'''Se.position.set(4.3,0,0),Se.visible=!1,w.add(Se);{let cd=Zi({sp:"cat",fur:"#8a8fa8",belly:"#eef0f6",dark:"#3a3550",arms:"hold",face:"happy",vest:"#2c3a7c",bw:1.05,extra(A,P){if(P==="body"){oe(A,X=>at.rr(X,30,136,100,66,7),"#4a4f63",{box:[30,136,100,66]}),A.fillStyle="#2a2e3d",at.rr(A,20,198,120,9,3),A.fill(),A.fillStyle="#7fe0c8",A.font="700 22px ui-monospace,Menlo,monospace",A.textAlign="center",A.textBaseline="middle",A.fillText("</>",80,170)}else{A.strokeStyle="#1d1a26",A.lineWidth=3.2;for(let x of[65,95])A.beginPath(),A.arc(x,83,12.5,0,7),A.stroke();A.beginPath(),A.moveTo(77.5,82),A.lineTo(82.5,82),A.stroke()}}},.98);cd.position.set(3.95,.42,.05),w.add(cd);
let bub=se({w:1.45,h:.8,res:3.2,thick:.03,edge:"#fff6e6",draw(A,W,q){A.fillStyle="#fbf5e6",at.rr(A,2,2,W-4,q-20,10),A.fill(),A.beginPath(),A.moveTo(W*.55,q-19),A.lineTo(W*.62,q-2),A.lineTo(W*.75,q-19),A.fill(),A.font="600 12px ui-monospace,Menlo,monospace",A.textBaseline="middle",A.textAlign="left";[[["#7b4fa0","while"],["#1d2550"," (2027) {"]],[["#2f8f83","  kod_yaz"],["#1d2550","();"]],[["#1d2550","}"]]].forEach((ln,r)=>{let x=10;for(let[c,tx]of ln)A.fillStyle=c,A.fillText(tx,x,16+r*17),x+=A.measureText(tx).width})}});bub.position.set(4.1,2.75,.08),w.add(bub),i.ek&&(i.ek.coder=cd,i.ek.bubble=bub);
let BY=__BAYRAK__,fp=new pt;fp.position.set(1.04,1.52,.03),O.add(fp);
let fl=se({w:1.5,h:1.0,res:3.4,thick:.03,edge:"#f3d27c",draw(A,W,q){let n=W-q*.22;A.beginPath(),A.moveTo(0,0),A.lineTo(W,0),A.lineTo(n,q/2),A.lineTo(W,q),A.lineTo(0,q),A.closePath(),A.fillStyle="#1d2550",A.fill(),A.strokeStyle="#f3d27c",A.lineWidth=4,A.beginPath(),A.moveTo(8,6),A.lineTo(W-10,6),A.lineTo(n-6,q/2),A.lineTo(W-10,q-6),A.lineTo(8,q-6),A.closePath(),A.stroke(),A.fillStyle="#f3d27c",A.fillRect(0,0,7,q);
let L=BY[0].match(/[A-ZÇĞİÖŞÜ][^A-ZÇĞİÖŞÜ]*/g)||[BY[0]];L.length>2&&(L=[L.slice(0,-1).join(""),L.at(-1)]);A.textAlign="center",A.textBaseline="middle";let cx=(n+8)/2,f=q*(L.length>1?.33:.42);A.font="400 "+f+"px Limelight,serif";for(;L.some(t=>A.measureText(t).width>n-24);)f-=1,A.font="400 "+f+"px Limelight,serif";A.fillStyle="#f3d27c",L.forEach((t,k)=>A.fillText(t,cx,q*(L.length>1?.32+k*.36:.5)))},foil(A,W,q){let n=W-q*.22;A.lineWidth=4,A.beginPath(),A.moveTo(8,6),A.lineTo(W-10,6),A.lineTo(n-6,q/2),A.lineTo(W-10,q-6),A.lineTo(8,q-6),A.closePath(),A.stroke(),A.fillRect(0,0,7,q)}});
fl.position.set(.75,-.04,0),fp.add(fl),i.ek&&(i.ek.flag=fp)}'''

TICK = r'''i.insideOn=Fe;if(i.ek){let ek=i.ek,n=Math.min(ek.gifts.length,window.__ekartGifts|0);ek.gifts.forEach((g,k)=>{let tg=k<n?i.pops(q,.55,.9):0,cur=g.userData.s||0;cur+=(tg-cur)*.14,Math.abs(tg-cur)<.003&&(cur=tg),g.userData.s=cur,g.scale.setScalar(cur),g.visible=cur>.01}),ek.star.rotation.z=Math.sin(A*1.2)*.08*Q,ek.coder&&(ek.coder.userData.head.rotation.z=Math.sin(A*2.4)*.05*Q,ek.bubble.position.y=2.75+Math.sin(A*1.6)*.05*Q),ek.flag&&(ek.flag.rotation.z=Math.sin(A*2.1)*.05*Q),ek.fire&&(ek.fire.scale.y=1+(Math.sin(A*11)*.05+Math.sin(A*17.3)*.04)*Q,ek.fire.scale.x=1+Math.sin(A*13.1)*.03*Q)}}}'''

COVER_TREE = r'''cakeSmall(i){i.fillStyle="#6b3f22",mt.rr(i,103,246,24,36,3),i.fill();for(let[yb,hw,yt,c]of[[256,98,150,"#1d5e40"],[192,78,86,"#24734d"],[128,56,22,"#2e8a5a"]])i.fillStyle=c,i.beginPath(),i.moveTo(115-hw,yb),i.quadraticCurveTo(115,yb+12,115+hw,yb),i.lineTo(115,yt),i.closePath(),i.fill();for(let[x,y,c]of[[70,232,"#cf3a44"],[120,240,"#e9c46a"],[160,226,"#2c7fc0"],[92,170,"#f2a3b3"],[140,166,"#cf3a44"],[110,112,"#e9c46a"],[126,72,"#cf3a44"]])i.fillStyle=mt.rg(i,x-2,y-2,1,8,["#ffffff",c]),mt.ell(i,x,y,7),i.fill()},cakeSmallFoil(i){i.lineWidth=4;for(let[yb,hw,yt]of[[256,98,150],[192,78,86],[128,56,22]]){let h=yb-yt;i.beginPath(),i.moveTo(115-hw*.78,yb-h*.42),i.quadraticCurveTo(115,yb-h*.08,115+hw*.62,yb-h*.34),i.stroke()}mt.star(i,115,18,17,7),i.fill()},cakeSmallGloss(i){},tier:iu'''

CODER = CODER.replace("__BAYRAK__", json.dumps(BAYRAK, ensure_ascii=False))

R = [
    ("let et=i.layer(1.98,", TREE),
    ("Se.position.set(4.3,0,0),w.add(Se);", CODER),
    ("i.insideOn=Fe}}", TICK),
    ("i.coverFlame=u;", "i.coverFlame=u,u.visible=!1;"),
]
for a, b in R:
    n = s.count(a)
    if n != 1:
        sys.exit(f"eşleşme {n}: {a[:60]}")
    s = s.replace(a, b)

# kapak pastası: cakeSmall ... cakeSmallGloss ... tier:iu bloğunu tek parça değiştir
a = s.find("cakeSmall(i){")
b = s.find(",tier:iu", a)
if a < 0 or b < 0 or s.count("cakeSmall(i){") != 1:
    sys.exit("kapak pastası bulunamadı")
s = s[:a] + COVER_TREE + s[b + len(",tier:iu"):]

open(p, "w", encoding="utf-8").write(s)
print("tamam")
