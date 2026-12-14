// Apple Wallet bileti güncelleme servisi (Apple "Wallet web service" + APNs). npm bağımlılığı yok.
//
// Akış: iPhone bileti ekleyince  POST /wallet/v1/devices/<cihaz>/registrations/<tip>/<seri>  ile
// push token'ını bildirir. Hediye sayısı ya da mühür durumu değişince sunucu o token'lara boş bir
// APNs bildirimi yollar; iPhone  GET /wallet/v1/devices/<cihaz>/registrations/<tip>  ile neyin
// değiştiğini sorar,  GET /wallet/v1/passes/<tip>/<seri>  ile yeni bileti indirir.
//
// Hediye değişiklikleri PUSH_GECIKME_DK (varsayılan 10) dakikada bir toplu gönderilir ve sessizdir.
// Notlar açıldığında (REVEAL_AT) hemen gönderilir ve bilet kilit ekranında bildirim gösterir.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import http2 from "node:http2";

const MAX_DEVICES = 5000;

export function authToken(cfg, serial) {
  return crypto.createHmac("sha256", fs.readFileSync(cfg.files.key)).update("ekart-wallet:" + serial).digest("hex").slice(0, 32);
}

// Gerçek APNs gönderimi: bilet sertifikası TLS istemci sertifikası olarak kullanılır.
export function apnsPusher(cfg, host = process.env.APNS_HOST || "https://api.push.apple.com") {
  return (tokens) => new Promise((resolve) => {
    if (!tokens.length) return resolve({});
    const sonuc = {};
    const s = http2.connect(host, { cert: fs.readFileSync(cfg.files.cert), key: fs.readFileSync(cfg.files.key) });
    s.on("error", (e) => { console.error("apns bağlantı:", e.message); resolve(sonuc); });
    let kalan = tokens.length;
    for (const t of tokens) {
      const r = s.request({ ":method": "POST", ":path": `/3/device/${t}`, "apns-topic": cfg.passTypeIdentifier, "content-type": "application/json" });
      let body = "";
      r.on("response", (h) => { sonuc[t] = h[":status"]; });
      r.on("data", (d) => { body += d; });
      r.on("end", () => {
        if (sonuc[t] !== 200) console.error(`apns ${sonuc[t]} ${t.slice(0, 8)}… ${body}`);
        if (--kalan === 0) { s.close(); resolve(sonuc); }
      });
      r.on("error", () => { sonuc[t] = 0; if (--kalan === 0) { s.close(); resolve(sonuc); } });
      r.end("{}");
    }
  });
}

/**
 * @param o.cfg       walletConfig() sonucu
 * @param o.serial    biletin seri numarası
 * @param o.dataDir   kayıtların tutulduğu klasör
 * @param o.state     () => ({ hediye, acik })  bilete yansıyan canlı durum
 * @param o.pass      (req, state, extra) => Buffer  güncel bileti üretir
 * @param o.push      (tokens) => Promise<{token: status}>
 */
export function createWalletService(o) {
  const file = path.join(o.dataDir, "wallet-kayit.json");
  let db = { devices: {}, lastChange: Date.now(), last: null };
  try { db = { ...db, ...JSON.parse(fs.readFileSync(file, "utf8")) }; } catch {}
  const kaydet = () => { fs.writeFileSync(file + ".tmp", JSON.stringify(db)); fs.renameSync(file + ".tmp", file); };
  const token = authToken(o.cfg, o.serial);
  const gecikme = Number(process.env.PUSH_GECIKME_DK || 10) * 60_000;
  let zamanlayici = null;

  const authOk = (req) => {
    const a = String(req.headers.authorization || "");
    return a.startsWith("ApplePass ") && crypto.timingSafeEqual(Buffer.from(a.slice(10).padEnd(64).slice(0, 64)), Buffer.from(token.padEnd(64)));
  };

  async function gonder() {
    clearTimeout(zamanlayici); zamanlayici = null;
    const tokens = [...new Set(Object.values(db.devices).map((d) => d.pushToken))];
    const sonuc = await o.push(tokens);
    // Apple "bu cihaz artık yok" derse (410) ya da token geçersizse (400) kaydı sil.
    let degisti = false;
    for (const [id, d] of Object.entries(db.devices)) {
      if (sonuc[d.pushToken] === 410 || sonuc[d.pushToken] === 400) { delete db.devices[id]; degisti = true; }
    }
    if (degisti) kaydet();
    return sonuc;
  }

  // Sunucu bunu düzenli çağırır (ve testler doğrudan). Değişiklik varsa güncelleme zamanını ilerletir.
  function tick() {
    const s = o.state();
    const key = JSON.stringify(s);
    if (db.last === key) return null;
    const acildi = db.last !== null && JSON.parse(db.last).acik === false && s.acik === true;
    db.last = key;
    db.lastChange = Math.max(Date.now(), db.lastChange + 1000);
    kaydet();
    if (acildi) return gonder();
    zamanlayici ||= setTimeout(gonder, gecikme);
    zamanlayici.unref?.();
    return null;
  }

  async function body(req) {
    let b = "";
    for await (const c of req) { b += c; if (b.length > 4096) throw new Error("büyük"); }
    return b ? JSON.parse(b) : {};
  }

  // /wallet/... isteklerini karşılar; yol bu servise ait değilse false döner.
  async function handle(req, res, url) {
    if (!url.pathname.startsWith("/wallet/")) return false;
    const p = url.pathname.slice("/wallet".length).split("/").filter(Boolean);
    const end = (status, obj, headers = {}) => {
      res.writeHead(status, obj ? { "content-type": "application/json", ...headers } : headers);
      res.end(obj ? JSON.stringify(obj) : undefined);
      return true;
    };
    if (p[0] !== "v1") return end(404);
    if (p[1] === "log" && req.method === "POST") {
      try { for (const l of (await body(req)).logs || []) console.log("wallet log:", String(l).slice(0, 300)); } catch {}
      return end(200);
    }
    // /v1/devices/<cihaz>/registrations/<tip>[/<seri>]
    if (p[1] === "devices" && p[3] === "registrations" && p[4] === o.cfg.passTypeIdentifier) {
      const cihaz = p[2];
      if (!/^[a-zA-Z0-9]{1,128}$/.test(cihaz)) return end(400);
      if (p.length === 5 && req.method === "GET") {
        const d = db.devices[cihaz];
        if (!d) return end(204);
        const since = Number(url.searchParams.get("passesUpdatedSince") || 0);
        if (since >= db.lastChange) return end(204);
        return end(200, { serialNumbers: [o.serial], lastUpdated: String(db.lastChange) });
      }
      if (p.length === 6 && p[5] === o.serial) {
        if (!authOk(req)) return end(401);
        if (req.method === "POST") {
          let pushToken;
          try { pushToken = String((await body(req)).pushToken || ""); } catch { return end(400); }
          if (!/^[a-fA-F0-9]{32,200}$/.test(pushToken)) return end(400);
          const yeni = !db.devices[cihaz];
          if (yeni && Object.keys(db.devices).length >= MAX_DEVICES) return end(503);
          db.devices[cihaz] = { pushToken, at: Date.now() };
          kaydet();
          return end(yeni ? 201 : 200);
        }
        if (req.method === "DELETE") {
          delete db.devices[cihaz];
          kaydet();
          return end(200);
        }
      }
      return end(404);
    }
    // /v1/passes/<tip>/<seri>
    if (p[1] === "passes" && p[2] === o.cfg.passTypeIdentifier && p[3] === o.serial && req.method === "GET") {
      if (!authOk(req)) return end(401);
      const lm = new Date(Math.floor(db.lastChange / 1000) * 1000);
      const ims = Date.parse(req.headers["if-modified-since"] || "");
      if (!Number.isNaN(ims) && ims >= lm.getTime()) return end(304);
      const buf = o.pass(req, o.state());
      if (!buf) return end(404);
      res.writeHead(200, { "content-type": "application/vnd.apple.pkpass", "last-modified": lm.toUTCString(), "content-length": buf.length });
      res.end(buf);
      return true;
    }
    return end(404);
  }

  return { handle, tick, gonder, token, devices: () => Object.keys(db.devices).length };
}
