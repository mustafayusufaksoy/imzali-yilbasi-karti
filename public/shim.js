// claude.ai artifact'ının window.claude arayüzünün bu sunucudaki karşılığı.
// Kart (app.js) yalnız şunları kullanıyor: use("db"), use("user"),
// user.id/can/isOwner/canEdit, db.doc(path).get/set/delete,
// db.collection("notes").onSnapshot. Hepsi /api/* uçlarına gider.
(() => {
  const SESSION_KEY = "ekart.session.v1";
  const ADMIN_KEY = "ekart.admin.v1";

  // ?admin=TOKEN bir kez verilir, tarayıcıda saklanır, adresten silinir.
  const qs = new URLSearchParams(location.search);
  if (qs.get("admin")) {
    try { localStorage.setItem(ADMIN_KEY, qs.get("admin")); } catch {}
    qs.delete("admin");
    const rest = qs.toString();
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
  }

  function rand(n) {
    const a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  // Kimlik tarayıcıda üretilir: uid herkese görünür (not kimliği), key gizli kalır.
  function session() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (s && s.uid && s.key) return s;
    } catch {}
    const s = { uid: rand(12), key: rand(24) };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch {}
    return s;
  }

  function fail(code, message) {
    const e = new Error(message || code);
    e.code = code;
    return e;
  }

  async function api(method, url, body) {
    const s = session();
    const headers = { "x-uid": s.uid, "x-key": s.key };
    let admin = null;
    try { admin = localStorage.getItem(ADMIN_KEY); } catch {}
    if (admin) headers["x-admin"] = admin;
    if (body !== undefined) headers["content-type"] = "application/json";
    let r;
    try {
      r = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw fail("unavailable");
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw fail(j.code || "unavailable", j.error);
    return j;
  }

  const enc = encodeURIComponent;

  // Not görünürlüğü: "0" herkese açık, "1" yalnız kart sahibi. null = henüz sorulmadı.
  const PRIV_KEY = "ekart.private.v1";
  const getPriv = () => { try { return localStorage.getItem(PRIV_KEY); } catch { return null; } };
  function setPriv(v) {
    try { localStorage.setItem(PRIV_KEY, v ? "1" : "0"); } catch {}
    paintPriv();
    api("PUT", "/api/visibility", { private: !!v }).catch(() => {});
  }

  const PILL_CSS = "position:fixed;left:50%;transform:translateX(-50%);z-index:7;padding:8px 14px;border-radius:999px;border:1px solid #3a3566;background:rgba(25,22,48,.92);color:#f6ead0;font:600 13px/1.2 'Josefin Sans',system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.35);cursor:pointer;white-space:nowrap";
  let pill = null, ask = null;
  function paintPriv() {
    if (pill) pill.textContent = getPriv() === "1" ? "Yalnız kart sahibi görür · değiştir" : "Herkes görür · değiştir";
  }
  function openAsk() {
    if (!ask) {
      ask = document.createElement("div");
      ask.setAttribute("role", "dialog");
      ask.setAttribute("aria-modal", "true");
      ask.style.cssText = "position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:rgba(8,6,16,.6);padding:20px";
      ask.innerHTML = '<section style="max-width:340px;width:100%;background:#191630;border:1px solid #3a3566;border-radius:18px;padding:20px 18px;color:#f6ead0;font:500 15px/1.4 \'Josefin Sans\',system-ui,sans-serif;text-align:center">'
        + '<h2 style="margin:0 0 6px;font:400 22px/1.2 Limelight,Georgia,serif;color:#e9c46a">Notunu kim görsün?</h2>'
        + '<p id="ask-when" style="margin:0 0 16px;color:#b9b2d6;font-size:14px"></p>'
        + '<button data-v="0" style="display:block;width:100%;margin:0 0 10px;padding:12px;border-radius:12px;border:0;background:#e9c46a;color:#1b2550;font:700 15px \'Josefin Sans\',sans-serif;cursor:pointer">Herkes görsün</button>'
        + '<button data-v="1" style="display:block;width:100%;padding:12px;border-radius:12px;border:1px solid #3a3566;background:#231f42;color:#f6ead0;font:600 15px \'Josefin Sans\',sans-serif;cursor:pointer">Yalnız kart sahibi görsün</button>'
        + '</section>';
      ask.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (!b) return;
        setPriv(b.dataset.v === "1");
        ask.hidden = true;
      });
      document.body.appendChild(ask);
    }
    ask.querySelector("#ask-when").textContent = `Notlar ${revealText} itibarıyla açılır. Sonra da değiştirebilirsin.`;
    ask.hidden = false;
  }
  function watchSigning() {
    const top = document.getElementById("top");
    const bar = document.getElementById("bar");
    if (!top || !bar) return;
    pill = document.createElement("button");
    pill.type = "button";
    pill.style.cssText = PILL_CSS + ";top:calc(env(safe-area-inset-top,0px) + 52px)";
    pill.hidden = true;
    pill.addEventListener("click", openAsk);
    document.body.appendChild(pill);
    paintPriv();
    const sync = () => {
      const signing = top.classList.contains("signing");
      pill.hidden = !signing || bar.classList.contains("typing");
      if (signing && getPriv() === null && (!ask || ask.hidden)) openAsk();
    };
    new MutationObserver(sync).observe(top, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(sync).observe(bar, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchSigning);
  else watchSigning();

  // Yılbaşına kadar notlar mühürlü: üstte küçük bir şerit gösterilir.
  // Açılış anı sunucudan gelir (REVEAL_AT); varsayılan metin yalnız ilk yanıt gelene kadar.
  let revealText = "yılbaşı gecesi";
  const fmtReveal = (ts) => new Date(ts).toLocaleString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  let sealEl = null;
  function showSeal(j) {
    if (!j.sealed) { if (sealEl) sealEl.hidden = true; return; }
    if (!sealEl) {
      sealEl = document.createElement("div");
      sealEl.id = "seal";
      sealEl.setAttribute("role", "status");
      sealEl.style.cssText = "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);z-index:6;max-width:calc(100vw - 120px);padding:7px 14px;border-radius:999px;background:rgba(25,22,48,.88);border:1px solid #3a3566;color:#f6ead0;font:500 13px/1.3 'Josefin Sans',system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 4px 18px rgba(0,0,0,.35)";
      document.body.appendChild(sealEl);
    }
    if (j.revealAt) revealText = fmtReveal(j.revealAt);
    const others = j.docs.filter((d) => d.muhur).length;
    sealEl.textContent = `Notların açılışı: ${revealText}` + (others ? ` · ${others} gizli not` : "");
    sealEl.hidden = false;
  }

  const db = {
    doc(path) {
      const id = String(path).split("/").pop();
      return {
        id,
        async get() {
          const j = await api("GET", "/api/doc?path=" + enc(path));
          return { id, exists: j.data != null, data: () => j.data };
        },
        async set(data) {
          // Kendi notuna görünürlük tercihini ekle (kart bunu bilmiyor).
          if (path === "notes/" + session().uid && getPriv() !== null) data = { ...data, private: getPriv() === "1" };
          await api("PUT", "/api/doc?path=" + enc(path), data);
        },
        async delete() {
          await api("DELETE", "/api/doc?path=" + enc(path));
        },
      };
    },
    collection(name) {
      return {
        // Canlı dinleme yerine yoklama: değişiklik yoksa sunucu boş döner.
        onSnapshot(next) {
          const known = new Map();
          let version = -1;
          let stopped = false;
          let timer = null;
          let first = true;
          const mk = (d) => ({ id: d.id, data: () => d.data });

          async function tick() {
            if (stopped) return;
            try {
              const j = await api("GET", "/api/collection?name=" + enc(name) + "&v=" + version);
              if (!j.same) {
                version = j.version;
                window.__ekartGifts = j.total || 0; // sahnede ağacın altındaki hediye sayısı
                showSeal(j);
                const changes = [];
                const seen = new Set();
                for (const d of j.docs) {
                  seen.add(d.id);
                  const prev = known.get(d.id);
                  if (prev === undefined) changes.push({ type: "added", doc: mk(d) });
                  else if (prev !== d.rev) changes.push({ type: "modified", doc: mk(d) });
                  known.set(d.id, d.rev);
                }
                for (const id of [...known.keys()]) {
                  if (!seen.has(id)) {
                    known.delete(id);
                    changes.push({ type: "removed", doc: { id, data: () => undefined } });
                  }
                }
                if (changes.length || first) {
                  next({ docChanges: () => changes, metadata: { fromCache: false } });
                }
                first = false;
              }
            } catch {
              // Kart hata geri çağrısında kaydı kalıcı kapatıyor; geçici
              // ağ hatasında onu çağırmayıp yeniden deniyoruz.
            }
            if (!stopped) timer = setTimeout(tick, document.hidden ? 15000 : 4000);
          }

          tick();
          return () => { stopped = true; clearTimeout(timer); };
        },
      };
    },
  };

  let mePromise = null;
  const me = () => (mePromise ||= api("GET", "/api/me").catch(() => ({ admin: false })));

  // Apple Wallet bileti: sunucuda sertifika varsa ve cihaz Apple ise düğmelerin üstünde görünür.
  async function walletButton() {
    const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
    const dock = document.getElementById("dock"), btns = dock && dock.querySelector(".btns");
    if (!apple || !btns || !(await me()).wallet) return;
    const a = document.createElement("a");
    a.href = "/yilbasi.pkpass";
    a.id = "wallet";
    a.style.cssText = "display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:10px;background:#000;color:#fff;border:1px solid #a6a6a6;font:600 14px/1 -apple-system,system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 18px rgba(0,0,0,.35)";
    a.innerHTML = '<svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true"><rect x="1" y="1" width="20" height="14" rx="3" fill="#fff"/><rect x="1" y="3" width="20" height="3" fill="#ff9f0a"/><rect x="1" y="6" width="20" height="3" fill="#34c759"/><rect x="1" y="9" width="20" height="3" fill="#0a84ff"/></svg><span>Apple Cüzdan\u2019a ekle</span>';
    // Instagram/Facebook/TikTok gibi uygulama içi tarayıcılar .pkpass açamıyor (Wallet yalnız
    // Safari'de). iOS'ta x-safari- öneki bağlantıyı Safari'de açar; olmazsa kısa yol tarifi çıkar.
    if (/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Twitter|LinkedInApp|Snapchat/i.test(navigator.userAgent) && /iPhone|iPad/.test(navigator.userAgent)) {
      a.href = "x-safari-" + location.origin + "/yilbasi.pkpass";
      a.addEventListener("click", () => {
        setTimeout(() => {
          if (document.hidden) return;
          let t = document.getElementById("wallet-ipucu");
          if (!t) {
            t = document.createElement("div");
            t.id = "wallet-ipucu";
            t.setAttribute("role", "status");
            t.style.cssText = "position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);transform:translateX(-50%);z-index:20;width:min(320px,calc(100vw - 32px));padding:12px 14px;border-radius:12px;background:rgba(25,22,48,.95);border:1px solid #3a3566;color:#f6ead0;font:500 14px/1.4 'Josefin Sans',system-ui,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.45)";
            t.textContent = "Cüzdan bileti yalnız Safari'de eklenebiliyor. Sağ üstteki ••• menüsünden \u201cDış tarayıcıda aç\u201d de, sonra bu düğmeye tekrar bas.";
            document.body.appendChild(t);
            t.addEventListener("click", () => t.remove());
          }
          clearTimeout(t._k); t._k = setTimeout(() => t.remove(), 9000);
        }, 1200);
      });
    }
    // Basınca belli olsun: basılı hâl, sonra bilet gelene kadar dönen halka + "Hazırlanıyor…".
    if (!document.getElementById("wallet-stil")) {
      const st = document.createElement("style");
      st.id = "wallet-stil";
      st.textContent = "#wallet{transition:transform .12s,filter .12s,opacity .2s;-webkit-tap-highlight-color:transparent;cursor:pointer}" +
        "#wallet:hover{filter:brightness(1.25)}#wallet:active{transform:scale(.95);filter:brightness(1.4)}" +
        "#wallet[aria-busy=true]{opacity:.85;pointer-events:none}" +
        "#wallet .yukle{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;animation:wdon .7s linear infinite}" +
        "@keyframes wdon{to{transform:rotate(360deg)}}";
      document.head.appendChild(st);
    }
    const etiket = a.innerHTML;
    let bekle = null;
    const bitir = () => { clearTimeout(bekle); bekle = null; a.removeAttribute("aria-busy"); a.innerHTML = etiket; };
    a.addEventListener("click", () => {
      if (bekle) return;
      a.setAttribute("aria-busy", "true");
      a.innerHTML = '<span class="yukle" aria-hidden="true"></span><span>Bilet hazırlanıyor\u2026</span>';
      bekle = setTimeout(bitir, 4000);
    });
    // Cüzdan ekranı açılıp kapanınca (sayfa gizlenip geri gelince) düğme eski hâline döner.
    document.addEventListener("visibilitychange", () => { if (!document.hidden && bekle) setTimeout(bitir, 300); });
    addEventListener("pageshow", () => bekle && bitir());
    dock.insertBefore(a, btns);
    const top = document.getElementById("top");
    const sync = () => { a.hidden = top.classList.contains("signing"); a.style.display = a.hidden ? "none" : "inline-flex"; };
    new MutationObserver(sync).observe(top, { attributes: true, attributeFilter: ["class"] });
    sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", walletButton);
  else walletButton();

  // Müzik kutusu: "Jingle Bells" (J. L. Pierpont, 1857; kamu malı) tarayıcıda sentezlenir,
  // ses dosyası yok. Tarayıcılar sesi ancak bir dokunuştan sonra açtığı için ilk dokunuşta
  // başlar; üstteki düğme kapatır, tercih bu cihazda hatırlanır.
  const MELODI = [
    [71,1],[71,1],[71,2],[71,1],[71,1],[71,2],[71,1],[74,1],[67,1.5],[69,.5],[71,4],
    [72,1],[72,1],[72,1.5],[72,.5],[72,1],[71,1],[71,1],[71,.5],[71,.5],[71,1],[69,1],[69,1],[71,1],[69,2],[74,2],
    [71,1],[71,1],[71,2],[71,1],[71,1],[71,2],[71,1],[74,1],[67,1.5],[69,.5],[71,4],
    [72,1],[72,1],[72,1.5],[72,.5],[72,1],[71,1],[71,1],[71,.5],[71,.5],[74,1],[74,1],[72,1],[69,1],[67,4],
  ];
  const BAS = [[43,48],[43,50],[43,47],[43,50],[48,52],[43,47],[45,50],[50,54],[43,48],[43,50],[43,47],[43,50],[48,52],[43,47],[50,54],[43,43]];
  const VURUS = 60 / 132, ARA = 4; // 132 bpm, döngüler arası 4 vuruş sessizlik
  function muzikKutusu() {
    let ctx = null, ana = null, zaman = 0, sira = 0, saat = null;
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function nota(m, t, guc, uzun) {
      for (const [k, g] of [[1, 1], [2, .18], [4.2, .07]]) {
        const o = ctx.createOscillator(), v = ctx.createGain();
        o.type = "sine"; o.frequency.value = hz(m) * k;
        v.gain.setValueAtTime(0, t);
        v.gain.linearRampToValueAtTime(guc * g, t + .004);
        v.gain.exponentialRampToValueAtTime(.0001, t + uzun / k ** .5);
        o.connect(v).connect(ana); o.start(t); o.stop(t + uzun + .05);
      }
    }
    function planla() {
      while (zaman < ctx.currentTime + .4) {
        if (sira === 0) {
          // döngünün başında bas: her ölçünün 1. ve 3. vuruşu
          BAS.forEach(([a, b], i) => { nota(a, zaman + i * 4 * VURUS, .16, 1.6); nota(b, zaman + (i * 4 + 2) * VURUS, .1, 1.2); });
        }
        const [m, b] = MELODI[sira];
        nota(m + 12, zaman, .22, 1.4);
        zaman += b * VURUS;
        if (++sira === MELODI.length) { sira = 0; zaman += ARA * VURUS; }
      }
    }
    return {
      get acik() { return !!saat; },
      baslat() {
        if (!ctx) {
          try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          ana = ctx.createGain(); ana.gain.value = .5;
          const yanki = ctx.createDelay(), geri = ctx.createGain(), yumusak = ctx.createBiquadFilter();
          yanki.delayTime.value = .23; geri.gain.value = .28; yumusak.frequency.value = 2400;
          ana.connect(ctx.destination); ana.connect(yanki); yanki.connect(yumusak).connect(geri).connect(yanki); geri.connect(ctx.destination);
        }
        ctx.resume();
        if (saat) return;
        zaman = ctx.currentTime + .15; sira = 0;
        saat = setInterval(planla, 100); planla();
      },
      durdur() {
        clearInterval(saat); saat = null;
        if (ctx) { ana.gain.setTargetAtTime(0, ctx.currentTime, .05); const a = ana; setTimeout(() => { ctx.suspend(); a.gain.value = .5; }, 300); }
      },
      uyut(e) { if (!ctx || !saat) return; e ? ctx.suspend() : ctx.resume(); },
    };
  }
  function muzikDugmesi() {
    const top = document.getElementById("top"), how = document.getElementById("how");
    if (!top || !how || !(window.AudioContext || window.webkitAudioContext)) return;
    const mk = muzikKutusu();
    const KAPALI = "yilbasi.muzik.kapali";
    const b = document.createElement("button");
    b.id = "muzik"; b.className = "pill"; b.type = "button";
    b.style.cssText = "margin-left:auto;padding:8px;display:inline-grid;place-items:center";
    const ikon = (on) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>${on ? "" : '<path d="M3 3l18 18"/>'}</svg>`;
    const ciz = () => { b.innerHTML = ikon(mk.acik); b.setAttribute("aria-label", mk.acik ? "Müziği kapat" : "Müziği aç"); b.setAttribute("aria-pressed", String(mk.acik)); };
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (mk.acik) { mk.durdur(); localStorage.setItem(KAPALI, "1"); }
      else { mk.baslat(); localStorage.removeItem(KAPALI); }
      ciz();
    });
    top.insertBefore(b, how);
    ciz();
    // iOS sesi dokunuşun bittiği anda açıyor (pointerup), basıldığı anda değil.
    const ilk = (e) => {
      if (e.target.closest && e.target.closest("#muzik")) return;
      removeEventListener("pointerup", ilk, true);
      if (localStorage.getItem(KAPALI) !== "1" && !mk.acik) { mk.baslat(); ciz(); }
    };
    addEventListener("pointerup", ilk, true);
    document.addEventListener("visibilitychange", () => mk.uyut(document.hidden));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", muzikDugmesi);
  else muzikDugmesi();

  const user = {
    async id() { return session().uid; },
    async can(cap) { return cap === "data.write"; },
    async isOwner() { return !!(await me()).admin; },
    async canEdit() { return !!(await me()).admin; },
  };

  window.claude = {
    async use(name) {
      if (name === "db") return db;
      if (name === "user") return user;
      return null;
    },
  };
})();
