// Bilet güncelleme servisi: Apple'ın kayıt/sorgu/indirme uçları ve bildirim (APNs taklit edilir).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";
import { walletConfig } from "../wallet.mjs";
import { createWalletService } from "../wallet-servis.mjs";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wallet-servis-"));
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2",
  "-keyout", path.join(dir, "pass.key"), "-out", path.join(dir, "pass.pem"),
  "-subj", "/UID=pass.test.kart/CN=x/OU=TEAM123456/O=Test/C=TR"], { stdio: "ignore" });
fs.copyFileSync(path.join(dir, "pass.pem"), path.join(dir, "wwdr.pem"));
const cfg = walletConfig(dir);

let state = { hediye: 1, acik: false };
const gonderilen = [];
let pushSonuc = {};
const svc = createWalletService({
  cfg, dataDir: dir, serial: "yilbasi-2027", state: () => state,
  pass: () => Buffer.from("PKPASS"), push: async (t) => { gonderilen.push(t); return pushSonuc; },
});
const server = http.createServer(async (req, res) => {
  if (!(await svc.handle(req, res, new URL(req.url, "http://x")))) { res.writeHead(418); res.end(); }
});
let base;
before(() => new Promise((r) => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/wallet/v1`; r(); })));
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const auth = { authorization: "ApplePass " + svc.token, "content-type": "application/json" };
const reg = `/devices/cihaz1/registrations/pass.test.kart/yilbasi-2027`;
const TOKEN = "ab".repeat(32);

test("kayıt: token'sız 401, ilk kayıt 201, tekrar 200", async () => {
  assert.equal((await fetch(base + reg, { method: "POST", body: JSON.stringify({ pushToken: TOKEN }) })).status, 401);
  assert.equal((await fetch(base + reg, { method: "POST", headers: { ...auth, authorization: "ApplePass yanlis" }, body: JSON.stringify({ pushToken: TOKEN }) })).status, 401);
  assert.equal((await fetch(base + reg, { method: "POST", headers: auth, body: JSON.stringify({ pushToken: TOKEN }) })).status, 201);
  assert.equal((await fetch(base + reg, { method: "POST", headers: auth, body: JSON.stringify({ pushToken: TOKEN }) })).status, 200);
  assert.equal(svc.devices(), 1);
});

test("değişen biletler: güncel etiketten sonrası boş (204)", async () => {
  svc.tick();
  const r = await fetch(base + "/devices/cihaz1/registrations/pass.test.kart");
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.deepEqual(j.serialNumbers, ["yilbasi-2027"]);
  assert.equal((await fetch(base + "/devices/cihaz1/registrations/pass.test.kart?passesUpdatedSince=" + j.lastUpdated)).status, 204);
  assert.equal((await fetch(base + "/devices/baskasi/registrations/pass.test.kart")).status, 204);
});

test("bilet indirme: yetkisiz 401, sonra pkpass ve If-Modified-Since ile 304", async () => {
  const u = base + "/passes/pass.test.kart/yilbasi-2027";
  assert.equal((await fetch(u)).status, 401);
  const r = await fetch(u, { headers: auth });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-type"), "application/vnd.apple.pkpass");
  assert.equal((await fetch(u, { headers: { ...auth, "if-modified-since": r.headers.get("last-modified") } })).status, 304);
});

test("hediye değişimi hemen değil topluca; açılış hemen bildirilir", async () => {
  gonderilen.length = 0;
  state = { hediye: 2, acik: false };
  assert.equal(svc.tick(), null);          // zamanlayıcıya kaldı
  assert.equal(gonderilen.length, 0);
  state = { hediye: 2, acik: true };
  await svc.tick();                        // açılış: anında
  assert.deepEqual(gonderilen[0], [TOKEN]);
  assert.equal(svc.tick(), null, "durum aynıysa bir şey yapmaz");
});

test("Apple 410 derse cihaz kaydı silinir; DELETE de siler", async () => {
  pushSonuc = { [TOKEN]: 410 };
  await svc.gonder();
  assert.equal(svc.devices(), 0);
  await fetch(base + reg, { method: "POST", headers: auth, body: JSON.stringify({ pushToken: TOKEN }) });
  assert.equal((await fetch(base + reg, { method: "DELETE", headers: auth })).status, 200);
  assert.equal(svc.devices(), 0);
});
