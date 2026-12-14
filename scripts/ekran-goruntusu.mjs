// README görsellerini üretir: headless Chrome'da kartı açıp assets/ altına JPG kaydeder.
// Kullanım: önce sunucuyu başlat (npm start), sonra
//   node scripts/ekran-goruntusu.mjs http://localhost:3000
// CHROME ortam değişkeniyle Chrome yolu verilebilir.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:3000";
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "assets");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ekart-chrome-"));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  // Mac'te ekran kartı (Metal); başka sistemde CHROME_GL=swiftshader (yavaş ama her yerde çalışır).
  `--use-angle=${process.env.CHROME_GL || (process.platform === "darwin" ? "metal" : "swiftshader")}`,
  "--enable-unsafe-swiftshader", "--hide-scrollbars", "about:blank",
], { stdio: "ignore" });

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return new WebSocket(page.webSocketDebuggerUrl);
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome açılmadı");
}

const ws = await connect();
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id;
  pending.set(n, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
  ws.send(JSON.stringify({ id: n, method, params }));
});
const js = (expr) => cdp("Runtime.evaluate", { expression: expr, awaitPromise: true });

async function waitFor(expr, ms = 120000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = await js(`(()=>{try{return !!(${expr})}catch{return false}})()`);
    if (r.result.value) return;
    await sleep(500);
  }
  throw new Error("beklenen durum gelmedi: " + expr);
}

async function shot(name, { width, height, scale, mobile, open }) {
  await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: mobile });
  await cdp("Page.navigate", { url: BASE + "/" });
  // Yükleme ekranı kalkıp "Kartı aç" basılabilir olana kadar bekle (yazılımla çizimde yavaş).
  await waitFor(`!document.getElementById("loading") && !document.getElementById("b-open").disabled`);
  await sleep(2500);
  if (open) {
    await js(`document.getElementById("b-open").click()`);
    // Kart tamamen açılınca "imzala" düğmesi etkinleşir.
    await waitFor(`!document.getElementById("b-sign").hidden && !document.getElementById("b-sign").disabled`);
    await sleep(4000);
  }
  const png = name.endsWith(".png");
  const { data } = await cdp("Page.captureScreenshot", png ? { format: "png" } : { format: "jpeg", quality: 82 });
  fs.writeFileSync(path.isAbsolute(name) ? name : path.join(OUT, name), Buffer.from(data, "base64"));
  console.log("yazıldı:", name);
}

try {
  fs.mkdirSync(OUT, { recursive: true });
  await cdp("Page.enable");
  if (process.env.WALLET_KAYNAK) {
    // Wallet bileti görselleri için yüksek çözünürlüklü sahne (scripts/wallet-gorselleri.py kırpar).
    await shot(path.resolve(process.env.WALLET_KAYNAK), { width: 1280, height: 800, scale: 3, mobile: false, open: true });
  } else {
  await shot("telefon-kapak.jpg", { width: 390, height: 780, scale: 2, mobile: true, open: false });
  await shot("telefon-sahne.jpg", { width: 390, height: 780, scale: 2, mobile: true, open: true });
  await shot("masaustu-sahne.jpg", { width: 1280, height: 800, scale: 1, mobile: false, open: true });
  }
} finally {
  ws.close();
  await new Promise((r) => { chrome.once("exit", r); chrome.kill(); });
  await sleep(1000); // yardımcı süreçler profil klasörüne yazmayı bitirsin
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
}
