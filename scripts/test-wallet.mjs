// Wallet bileti: zip yapısı, manifest özetleri, imza, sertifikadan okunan kimlikler.
// Gerçek Apple sertifikası gerekmez: openssl ile aynı biçimde (UID + OU) kendinden imzalı bir sertifika üretilir.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { walletConfig, buildPass, passJson } from "../wallet.mjs";

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), "..");

function readZip(buf) {
  const out = {};
  let p = 0;
  while (buf.readUInt32LE(p) === 0x04034b50) {
    const size = buf.readUInt32LE(p + 18), nlen = buf.readUInt16LE(p + 26), xlen = buf.readUInt16LE(p + 28);
    const name = buf.subarray(p + 30, p + 30 + nlen).toString();
    const data = buf.subarray(p + 30 + nlen + xlen, p + 30 + nlen + xlen + size);
    assert.equal(buf.readUInt32LE(p + 14) >>> 0, zlib.crc32(data) >>> 0, name + " crc");
    out[name] = data;
    p += 30 + nlen + xlen + size;
  }
  assert.equal(buf.readUInt32LE(p), 0x02014b50, "merkez dizin yok");
  return out;
}
function fakeCerts() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wallet-test-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2",
    "-keyout", path.join(dir, "pass.key"), "-out", path.join(dir, "pass.pem"),
    "-subj", "/UID=pass.test.kart/CN=Pass Type ID: pass.test.kart/OU=TEAM123456/O=Test/C=TR"], { stdio: "ignore" });
  fs.copyFileSync(path.join(dir, "pass.pem"), path.join(dir, "wwdr.pem"));
  return dir;
}

test("sertifika yoksa wallet kapalı", () => {
  assert.equal(walletConfig(fs.mkdtempSync(path.join(os.tmpdir(), "wallet-bos-"))), null);
});

test("kimlikler sertifikadan okunur, bilet imzalı ve manifest tutarlı", () => {
  const dir = fakeCerts();
  const cfg = walletConfig(dir);
  assert.equal(cfg.passTypeIdentifier, "pass.test.kart");
  assert.equal(cfg.teamIdentifier, "TEAM123456");
  const revealAt = Date.parse("2027-01-01T00:00:00+03:00");
  const files = readZip(buildPass(cfg, path.join(ROOT, "wallet"), { url: "https://kart.example.com/", revealAt }));
  for (const n of ["pass.json", "manifest.json", "signature", "icon.png", "icon@2x.png", "strip@3x.png", "logo.png"]) assert.ok(files[n], n);
  const manifest = JSON.parse(files["manifest.json"]);
  for (const [n, h] of Object.entries(manifest)) assert.equal(crypto.createHash("sha1").update(files[n]).digest("hex"), h, n);
  const pass = JSON.parse(files["pass.json"]);
  assert.equal(pass.passTypeIdentifier, "pass.test.kart");
  assert.equal(pass.barcodes[0].message, "https://kart.example.com/");
  // İmza manifest'i doğruluyor mu (zincir kontrolü olmadan)
  fs.writeFileSync(path.join(dir, "m.json"), files["manifest.json"]);
  fs.writeFileSync(path.join(dir, "sig"), files["signature"]);
  execFileSync("openssl", ["smime", "-verify", "-binary", "-inform", "DER", "-in", path.join(dir, "sig"),
    "-content", path.join(dir, "m.json"), "-noverify"], { stdio: "ignore" });
  fs.rmSync(dir, { recursive: true, force: true });
});

test("tarihler REVEAL_AT ve saat diliminden", () => {
  const cfg = { passTypeIdentifier: "pass.x", teamIdentifier: "T" };
  const p = passJson(cfg, { url: "https://a/", revealAt: Date.parse("2027-01-01T00:00:00+03:00") });
  assert.equal(p.eventTicket.headerFields[0].value, "31 Ara");
  assert.equal(p.eventTicket.secondaryFields[1].value, "23:59");
  assert.equal(p.relevantDate, "2026-12-31T20:59:00.000Z");
});
