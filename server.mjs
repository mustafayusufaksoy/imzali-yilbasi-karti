// E-kart sunucusu: public/ altındaki kartı sunar, imzaları DATA_DIR/store.json'da tutar.
// Bağımlılık yok (yalnız node:*).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { walletConfig, buildPass, passJson } from "./wallet.mjs";
import { createWalletService, apnsPusher } from "./wallet-servis.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, "public");
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const DEFAULT_DESIGN = process.env.DEFAULT_DESIGN || "birthday";
const DESIGNS = new Set(["birthday", "farewell", "anniversary", "baby"]);
const MAX_BODY = 60 * 1024; // kart kendi içinde 48 KB'ta kesiyor
const MAX_NOTES = Number(process.env.MAX_NOTES || 1000);
const WRITES_PER_MIN = 60;
// Notlar bu ana kadar mühürlü: herkes yalnız kendi notunu görür (yönetici dahil).
const REVEAL_AT = Date.parse(process.env.REVEAL_AT || "2027-01-01T00:00:00+03:00");
if (Number.isNaN(REVEAL_AT)) throw new Error("REVEAL_AT okunamadı");
const now = () => Number(process.env.NOW_OVERRIDE || Date.now()); // testler için
const sealed = () => now() < REVEAL_AT;

const STORE_FILE = path.join(DATA_DIR, "store.json");
fs.mkdirSync(DATA_DIR, { recursive: true });

// Apple Wallet bileti: sertifika WALLET_DIR'de varsa açık (wallet.mjs). Bilet içindeki adres
// PUBLIC_URL'den, yoksa isteğin geldiği adresten alınır.
const WALLET_DIR = process.env.WALLET_DIR || path.join(DATA_DIR, "wallet");
let wallet = null;
try { wallet = walletConfig(WALLET_DIR); } catch (e) { console.error("wallet kapalı:", e.message); }
if (wallet) console.log(`wallet açık: ${wallet.passTypeIdentifier} (sertifika bitişi ${wallet.validTo})`);
const passCache = new Map();
function cardUrl(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, "") + "/";
  const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "localhost").split(",")[0].trim();
  if (!/^[a-z0-9.:\-\[\]]+$/i.test(host) || !/^https?$/.test(proto)) return null;
  return `${proto}://${host}/`;
}
const walletState = () => ({ hediye: noteCount(), acik: !sealed() });
// Güncellenen bilet: Apple yalnız https adreslere bağlanır, http'de bilet durağan kalır.
function passFor(req, state) {
  const url = cardUrl(req);
  if (!url) return null;
  const opts = { url, revealAt: REVEAL_AT, timeZone: process.env.SAAT_DILIMI || "Europe/Istanbul", ...state };
  if (walletSvc && url.startsWith("https://")) Object.assign(opts, { webServiceURL: url + "wallet", authenticationToken: walletSvc.token });
  const key = url + JSON.stringify(state);
  let buf = passCache.get(key);
  if (!buf) {
    buf = buildPass(wallet, path.join(ROOT, "wallet"), opts);
    if (passCache.size > 20) passCache.clear();
    passCache.set(key, buf);
  }
  return buf;
}
function servePass(req, res) {
  if (!wallet) return err(res, 404, "not_found");
  const buf = passFor(req, walletState());
  if (!buf) return err(res, 400, "invalid_argument");
  res.writeHead(200, {
    "content-type": "application/vnd.apple.pkpass",
    "content-disposition": 'attachment; filename="yilbasi.pkpass"',
    "content-length": buf.length,
    "cache-control": "no-cache",
  });
  res.end(req.method === "HEAD" ? undefined : buf);
}

function emptyStore() {
  return { version: 0, sessions: {}, docs: {} };
}

let store;
try {
  store = JSON.parse(fs.readFileSync(STORE_FILE, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e; // bozuk dosyayı sessizce ezme
  store = emptyStore();
}
if (!store.docs["card/config"]) {
  store.docs["card/config"] = { rev: 1, data: { design: DEFAULT_DESIGN, at: Date.now() } };
}

// Yazmalar 200 ms içinde toplanıp tek seferde diske gider (zamanlayıcı ertelenmez, sürekli
// yazmada da en geç 200 ms). Kapanma sinyalinde bekleyen kayıt hemen yazılır: deploy ya da
// yeniden başlatma son notu kaybettirmesin.
let saveTimer = null, dirty = false;
export function flush() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!dirty) return;
  dirty = false;
  const tmp = STORE_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(store));
  fs.renameSync(tmp, STORE_FILE);
}
function save() {
  dirty = true;
  saveTimer ||= setTimeout(flush, 200);
}
save();

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const safeEq = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

function send(res, status, obj) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(obj));
}
const err = (res, status, code, error) => send(res, status, { code, error: error || code });

// Kimlik: tarayıcı uid+key üretir; uid ilk yazışta key'in özetine bağlanır.
function auth(req) {
  const uid = String(req.headers["x-uid"] || "");
  const key = String(req.headers["x-key"] || "");
  const admin = !!ADMIN_TOKEN && safeEq(req.headers["x-admin"] || "", ADMIN_TOKEN);
  if (!/^[a-f0-9]{16,64}$/.test(uid) || key.length < 32) return { uid: null, admin };
  const known = store.sessions[uid];
  if (known && !safeEq(known, sha(key))) return { uid: null, admin, bad: true };
  return { uid, admin, isNew: !known, keyHash: sha(key) };
}

const hits = new Map();
function rateOk(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length <= WRITES_PER_MIN;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error("too big"), { code: "invalid_argument" })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "null")); }
      catch { reject(Object.assign(new Error("bad json"), { code: "invalid_argument" })); }
    });
    req.on("error", reject);
  });
}

// İzinli yollar: card/config ve notes/<uid>
function parsePath(p) {
  if (p === "card/config") return { kind: "config" };
  const m = /^notes\/([a-f0-9]{16,64})$/.exec(p || "");
  if (m) return { kind: "note", owner: m[1] };
  return null;
}

// Görünürlük: yılbaşına kadar herkes yalnız kendi notunu görür (yönetici dahil).
// Sonra açık notları herkes, özel notları yalnız yönetici ve yazan görür.
function canSee(key, doc, viewer, admin) {
  if (viewer && key === `notes/${viewer}`) return true;
  if (sealed()) return false;
  return !doc.priv || admin;
}

// Göremediği notun yerine kâğıtta mühürlü bir etiket: yalnız yeri, açısı, rengi ve
// yazı tipi gider; metin, çizim ve yazanın kimliği gitmez. Kart boş görünmesin diye.
function stubDoc(key, doc) {
  const items = Array.isArray(doc.data?.items) ? doc.data.items : [];
  const it = items.find((x) => x && x.k === "t") || items[0] || {};
  const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  return {
    id: sha("muhur:" + key).slice(0, 24),
    rev: doc.rev,
    muhur: true,
    data: { v: 1, items: [{
      i: "m" + sha(key).slice(0, 7), k: "t",
      x: num(it.x, 0, 2000, 1000), y: num(it.y, 0, 900, 440), s: num(it.s, 1.25, 1.6, 1.25), r: num(it.r, -.3, .3, 0),
      z: 0, g: 0, t: sealed() ? "\u2709 Mühürlü not" : "\u2709 Özel not",
      f: num(it.f, 0, 30, 0) | 0, c: num(it.c, 0, 30, 0) | 0, w: 0,
    }] },
  };
}

const noteCount = () => Object.keys(store.docs).filter((k) => k.startsWith("notes/")).length;

// Bilet güncelleme servisi (wallet-servis.mjs): hediye sayısı ya da mühür değişince iPhone'lara haber verir.
export const walletSvc = wallet && createWalletService({
  cfg: wallet, dataDir: DATA_DIR, serial: passJson(wallet, { url: "", revealAt: REVEAL_AT }).serialNumber,
  state: walletState, pass: (req, state) => passFor(req, state), push: apnsPusher(wallet),
});

async function handleApi(req, res, url) {
  const a = auth(req);
  // Oturumu doğrulanmış (key'i kayıtlı özetle eşleşen) kullanıcı
  const verified = a.uid && !a.bad && !a.isNew ? a.uid : null;
  if (url.pathname === "/api/me") return send(res, 200, { admin: a.admin, sealed: sealed(), revealAt: REVEAL_AT, wallet: !!wallet });

  if (url.pathname === "/api/collection" && req.method === "GET") {
    if (url.searchParams.get("name") !== "notes") return err(res, 400, "invalid_argument");
    const isSealed = sealed();
    // Mühür açılınca sürüm değişir, böylece açık sayfalar notları kendiliğinden alır.
    const version = `${store.version}${isSealed ? "s" : "o"}`;
    if (url.searchParams.get("v") === version) return send(res, 200, { same: true });
    const all = Object.entries(store.docs).filter(([k]) => k.startsWith("notes/"));
    const docs = all.map(([k, d]) => canSee(k, d, verified, a.admin)
      ? { id: k.slice(6), rev: d.rev, data: d.data, ...(k === `notes/${verified}` ? { private: !!d.priv } : {}) }
      : stubDoc(k, d));
    return send(res, 200, { version, docs, sealed: isSealed, revealAt: REVEAL_AT, total: all.length });
  }

  // Kendi notunun görünürlüğünü değiştirir (not yazılmadan önce de çağrılabilir; o zaman ilk kayıtta gelir).
  if (url.pathname === "/api/visibility" && req.method === "PUT") {
    if (!rateOk(req)) return err(res, 429, "resource_exhausted");
    if (!verified) return send(res, 200, { ok: true, pending: true });
    let body;
    try { body = await readBody(req); } catch (e) { return err(res, 413, e.code || "invalid_argument"); }
    if (!body || typeof body.private !== "boolean") return err(res, 400, "invalid_argument");
    const d = store.docs[`notes/${verified}`];
    if (d && !!d.priv !== body.private) { d.priv = body.private; d.rev++; store.version++; save(); }
    return send(res, 200, { ok: true });
  }

  if (url.pathname !== "/api/doc") return err(res, 404, "not_found");
  const p = url.searchParams.get("path");
  const target = parsePath(p);
  if (!target) return err(res, 400, "invalid_argument", "bad path");

  if (req.method === "GET") {
    const d = store.docs[p];
    if (target.kind === "note" && d && !canSee(p, d, verified, a.admin)) return send(res, 200, { data: null });
    return send(res, 200, { data: d?.data ?? null, ...(target.kind === "note" && target.owner === verified && d ? { private: !!d.priv } : {}) });
  }

  if (req.method !== "PUT" && req.method !== "DELETE") return err(res, 405, "invalid_argument");
  if (!rateOk(req)) return err(res, 429, "resource_exhausted");
  if (a.bad) return err(res, 401, "unauthenticated");

  if (target.kind === "config") {
    if (!a.admin) return err(res, 403, "permission_denied");
  } else if (!a.admin && target.owner !== a.uid) {
    return err(res, 403, "permission_denied");
  }

  if (req.method === "DELETE") {
    if (target.kind === "config") return err(res, 400, "invalid_argument");
    if (store.docs[p]) { delete store.docs[p]; store.version++; save(); }
    return send(res, 200, { ok: true });
  }

  let body;
  try { body = await readBody(req); } catch (e) { return err(res, 413, e.code || "invalid_argument"); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return err(res, 400, "invalid_argument");
  let priv = false;

  if (target.kind === "config") {
    if (!DESIGNS.has(body.design)) return err(res, 400, "invalid_argument", "unknown design");
    body = { design: body.design, at: Date.now() };
  } else {
    if (!Array.isArray(body.items) || body.items.length > 50) return err(res, 400, "invalid_argument");
    if (!store.docs[p] && noteCount() >= MAX_NOTES) return err(res, 507, "quota_exceeded");
    const own = target.owner === a.uid;
    priv = own && typeof body.private === "boolean" ? body.private : !!store.docs[p]?.priv;
    body = { v: 1, items: body.items, at: Date.now() };
    if (a.uid && a.isNew && own) store.sessions[a.uid] = a.keyHash;
  }

  store.docs[p] = { rev: (store.docs[p]?.rev || 0) + 1, data: body, ...(priv ? { priv: true } : {}) };
  store.version++;
  save();
  return send(res, 200, { ok: true });
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/" || rel === "") rel = "/index.html";
  const file = path.join(PUBLIC, path.normalize(rel));
  if (!file.startsWith(PUBLIC + path.sep)) return err(res, 404, "not_found");
  fs.readFile(file, (e, buf) => {
    if (e) return err(res, 404, "not_found");
    const ext = path.extname(file);
    res.writeHead(200, {
      "content-type": TYPES[ext] || "application/octet-stream",
      // ?v=<özet> taşıyan dosya değişmez: telefon bir kez indirir, sonra hiç sormaz.
      "cache-control": ext !== ".html" && url.searchParams.has("v") ? "public, max-age=31536000, immutable" : "no-cache",
      "x-content-type-options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : buf);
  });
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (url.pathname === "/health") return send(res, 200, { ok: true, notes: noteCount(), sealed: sealed() });
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    if (walletSvc && await walletSvc.handle(req, res, url)) return;
    if (req.method !== "GET" && req.method !== "HEAD") return err(res, 405, "invalid_argument");
    if (url.pathname === "/yilbasi.pkpass") return servePass(req, res);
    return serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) err(res, 500, "internal");
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => console.log(`e-kart http://0.0.0.0:${PORT} (veri: ${STORE_FILE})`));
  if (walletSvc) { walletSvc.tick(); setInterval(() => walletSvc.tick(), 30_000).unref(); }
  for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { flush(); process.exit(0); });
}
