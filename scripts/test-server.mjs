import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ekart-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_TOKEN = "admintoken";
const { server } = await import("../server.mjs");
let base;
before(() => new Promise((r) => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); })));
after(async () => { server.close(); await new Promise((r) => setTimeout(r, 400)); fs.rmSync(dir, { recursive: true, force: true }); });

const A = { uid: "a".repeat(24), key: "k".repeat(48) };
const B = { uid: "b".repeat(24), key: "q".repeat(48) };
const h = (s, extra = {}) => ({ "x-uid": s.uid, "x-key": s.key, "content-type": "application/json", ...extra });
const put = (p, s, body, extra) => fetch(`${base}/api/doc?path=${encodeURIComponent(p)}`, { method: "PUT", headers: h(s, extra), body: JSON.stringify(body) });

test("varsayılan tasarım doğum günü", async () => {
  const j = await (await fetch(`${base}/api/doc?path=card/config`)).json();
  assert.equal(j.data.design, "birthday");
});

test("kendi notunu yazar, başkasınınkini yazamaz", async () => {
  assert.equal((await put(`notes/${A.uid}`, A, { items: [{ t: "selam" }] })).status, 200);
  assert.equal((await put(`notes/${A.uid}`, B, { items: [] })).status, 403);
});

test("uid çalınırsa farklı key reddedilir", async () => {
  const thief = { uid: A.uid, key: "z".repeat(48) };
  assert.equal((await put(`notes/${A.uid}`, thief, { items: [] })).status, 401);
});

test("tasarımı yalnız admin değiştirir", async () => {
  assert.equal((await put("card/config", A, { design: "farewell" })).status, 403);
  assert.equal((await put("card/config", A, { design: "farewell" }, { "x-admin": "admintoken" })).status, 200);
  assert.equal((await put("card/config", A, { design: "x" }, { "x-admin": "admintoken" })).status, 400);
});

const coll = (s, v = "-1") => fetch(`${base}/api/collection?name=notes&v=${v}`, { headers: s ? h(s) : {} }).then((r) => r.json());
const SEALED = String(Date.parse("2026-12-31T23:59:00+03:00"));
const OPEN = String(Date.parse("2027-01-01T00:00:01+03:00"));

test("yılbaşından önce herkes yalnız kendi notunu görür", async () => {
  process.env.NOW_OVERRIDE = SEALED;
  assert.equal((await put(`notes/${B.uid}`, B, { items: [{ t: "B notu" }] })).status, 200);
  const anon = await coll(null);
  assert.equal(anon.sealed, true);
  assert.equal(anon.docs.filter((d) => !d.muhur).length, 0);
  assert.equal(anon.total, 2);
  // başkasının notu kâğıtta mühürlü etiket olarak görünür: metni ve yazanın kimliği gitmez
  const metin = JSON.stringify(anon);
  assert.equal(anon.docs.filter((d) => d.muhur).length, 2);
  assert.ok(!metin.includes("B notu") && !metin.includes(B.uid) && !metin.includes(A.uid), "mühürlü yanıtta not sızdı");
  assert.ok(anon.docs.every((d) => d.data.items.length === 1 && d.data.items[0].t.includes("Mühürlü")));
  const a = await coll(A);
  assert.deepEqual(a.docs.filter((d) => !d.muhur).map((d) => d.id), [A.uid]);
  assert.equal(a.docs.filter((d) => d.muhur).length, 1);
  // başkasının notu doc yoluyla da okunamaz, yönetici de okuyamaz
  const r = await fetch(`${base}/api/doc?path=notes/${B.uid}`, { headers: h(A, { "x-admin": "admintoken" }) }).then((x) => x.json());
  assert.equal(r.data, null);
  // uid'yi bilip yanlış key gönderen kendi notu sanılmaz
  const thief = await coll({ uid: B.uid, key: "z".repeat(48) });
  assert.equal(thief.docs.filter((d) => !d.muhur).length, 0);
  assert.ok(!JSON.stringify(thief).includes("B notu"));
});

test("yılbaşında mühür açılır, sürüm değişir", async () => {
  process.env.NOW_OVERRIDE = SEALED;
  const before = await coll(A);
  process.env.NOW_OVERRIDE = OPEN;
  const after = await coll(A, before.version);
  assert.notEqual(after.same, true);
  assert.equal(after.sealed, false);
  assert.equal(after.docs.length, 2);
  const again = await coll(null, after.version);
  assert.equal(again.same, true);
  const r = await fetch(`${base}/api/doc?path=notes/${B.uid}`).then((x) => x.json());
  assert.equal(r.data.items[0].t, "B notu");
  process.env.NOW_OVERRIDE = SEALED;
});

const C = { uid: "c".repeat(24), key: "w".repeat(48) };
test("özel notu yılbaşından sonra yalnız yönetici ve yazan görür", async () => {
  process.env.NOW_OVERRIDE = SEALED;
  assert.equal((await put(`notes/${C.uid}`, C, { items: [{ t: "gizli" }], private: true })).status, 200);
  // yılbaşından önce yönetici de göremez
  const admBefore = await coll(A, "-1").then(() => fetch(`${base}/api/collection?name=notes&v=-1`, { headers: h(A, { "x-admin": "admintoken" }) }).then((r) => r.json()));
  assert.equal(admBefore.docs.some((d) => d.id === C.uid), false);
  process.env.NOW_OVERRIDE = OPEN;
  const other = await coll(A);
  assert.equal(other.docs.some((d) => d.id === C.uid), false);
  // yılbaşından sonra da özel not başkasına yalnız "Özel not" etiketi olarak gider
  assert.ok(!JSON.stringify(other).includes("gizli"));
  assert.equal(other.docs.filter((d) => d.muhur).map((d) => d.data.items[0].t).join(), "\u2709 Özel not");
  assert.equal(other.total, 3);
  const doc = await fetch(`${base}/api/doc?path=notes/${C.uid}`, { headers: h(A) }).then((r) => r.json());
  assert.equal(doc.data, null);
  const adm = await fetch(`${base}/api/collection?name=notes&v=-1`, { headers: h(A, { "x-admin": "admintoken" }) }).then((r) => r.json());
  assert.equal(adm.docs.find((d) => d.id === C.uid).data.items[0].t, "gizli");
  const self = await coll(C);
  assert.equal(self.docs.find((d) => d.id === C.uid).private, true);
  // notu düzenlemek (private alanı göndermeden) özel kalmasını bozmaz
  await put(`notes/${C.uid}`, C, { items: [{ t: "gizli 2" }] });
  assert.equal((await coll(A)).docs.some((d) => d.id === C.uid), false);
  // açığa çevirince herkes görür, sürüm değişir
  const v0 = (await coll(A)).version;
  const r = await fetch(`${base}/api/visibility`, { method: "PUT", headers: h(C), body: JSON.stringify({ private: false }) });
  assert.equal(r.status, 200);
  const after = await coll(A, v0);
  assert.equal(after.docs.some((d) => d.id === C.uid), true);
  process.env.NOW_OVERRIDE = SEALED;
});

test("admin başkasının notunu silebilir", async () => {
  const r = await fetch(`${base}/api/doc?path=notes/${A.uid}`, { method: "DELETE", headers: h(B, { "x-admin": "admintoken" }) });
  assert.equal(r.status, 200);
  assert.equal((await (await fetch(`${base}/health`)).json()).notes, 2);
});

test("dizin dışı dosya verilmez", async () => {
  const r = await fetch(`${base}/..%2fserver.mjs`);
  assert.equal(r.status, 404);
});

test("wallet sertifikası yokken bilet ucu 404, /api/me wallet:false", async () => {
  const me = await (await fetch(base + "/api/me")).json();
  assert.equal(me.wallet, false);
  assert.equal((await fetch(base + "/yilbasi.pkpass")).status, 404);
});

test("kapanma sinyalinde bekleyen not diske yazılır", async () => {
  const { spawn } = await import("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ekart-sig-"));
  const port = 30000 + Math.floor(Math.random() * 20000);
  const child = spawn(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), "..", "server.mjs")],
    { env: { ...process.env, PORT: String(port), DATA_DIR: dir }, stdio: "ignore" });
  const u = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(u + "/health"); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  const s = { uid: "ab".repeat(16), key: "k".repeat(40) };
  const r = await fetch(`${u}/api/doc?path=notes/${s.uid}`, { method: "PUT",
    headers: { "x-uid": s.uid, "x-key": s.key, "content-type": "application/json" }, body: JSON.stringify({ items: [{ t: "son not" }] }) });
  assert.equal(r.status, 200);
  child.kill("SIGTERM"); // 200 ms dolmadan
  await new Promise((r) => child.once("exit", r));
  const saved = JSON.parse(fs.readFileSync(path.join(dir, "store.json"), "utf8"));
  assert.ok(saved.docs[`notes/${s.uid}`], "not diske yazılmamış");
  fs.rmSync(dir, { recursive: true, force: true });
});
