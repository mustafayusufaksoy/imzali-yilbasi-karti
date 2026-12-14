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
    const others = Math.max(0, j.total - j.docs.length);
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
    dock.insertBefore(a, btns);
    const top = document.getElementById("top");
    const sync = () => { a.hidden = top.classList.contains("signing"); a.style.display = a.hidden ? "none" : "inline-flex"; };
    new MutationObserver(sync).observe(top, { attributes: true, attributeFilter: ["class"] });
    sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", walletButton);
  else walletButton();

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
