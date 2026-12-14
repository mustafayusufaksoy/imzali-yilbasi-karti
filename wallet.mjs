// Apple Wallet bileti (.pkpass) üretir. npm bağımlılığı yok:
//  - imza: `openssl smime` (PKCS#7, Apple'ın istediği ayrık imza; Node'un crypto'su bunu üretmiyor)
//  - zip: aşağıdaki küçük "store" (sıkıştırmasız) zip yazıcısı
//
// Gereken dosyalar WALLET_DIR (varsayılan DATA_DIR/wallet) altında:
//   pass.pem  Pass Type ID sertifikası (Apple'dan inen pass.cer, PEM'e çevrilmiş)
//   pass.key  o sertifikanın özel anahtarı
//   wwdr.pem  Apple WWDR ara sertifikası (pass.pem'in issuer'ındaki OU ile aynı nesil, ör. G4)
// Dosyalar yoksa Wallet kapalıdır, kartta düğme görünmez.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";

const IMAGES = ["icon.png", "icon@2x.png", "icon@3x.png", "logo.png", "logo@2x.png", "logo@3x.png",
  "strip.png", "strip@2x.png", "strip@3x.png"];

export function walletConfig(dir) {
  const f = (n) => path.join(dir, n);
  if (![f("pass.pem"), f("pass.key"), f("wwdr.pem")].every((p) => fs.existsSync(p))) return null;
  const cert = new crypto.X509Certificate(fs.readFileSync(f("pass.pem")));
  // Kimlikler sertifikanın kendisinden okunur: elle yazılan değer tutmazsa Wallet sessizce reddeder.
  const subj = Object.fromEntries(cert.subject.split("\n").map((l) => l.split("=")));
  if (!subj.UID?.startsWith("pass.") || !subj.OU) throw new Error("pass.pem bir Pass Type ID sertifikası değil");
  return { passTypeIdentifier: subj.UID, teamIdentifier: subj.OU, validTo: cert.validTo,
    files: { cert: f("pass.pem"), key: f("pass.key"), wwdr: f("wwdr.pem") } };
}

// Bilet metinleri. Tarihler REVEAL_AT'tan, saat dilimi SAAT_DILIMI'nden (varsayılan Europe/Istanbul).
// hediye/acik: canlı durum. webServiceURL + authenticationToken verilirse bilet güncellenebilir olur.
export function passJson(cfg, { url, revealAt, timeZone = "Europe/Istanbul", hediye = 0, acik = false, webServiceURL, authenticationToken }) {
  const fmt = (ms, o) => new Intl.DateTimeFormat("tr-TR", { timeZone, ...o }).format(ms);
  const gece = revealAt - 60_000;
  const pass = {
    formatVersion: 1,
    passTypeIdentifier: cfg.passTypeIdentifier,
    teamIdentifier: cfg.teamIdentifier,
    serialNumber: "yilbasi-" + fmt(revealAt, { year: "numeric" }),
    organizationName: "Yılbaşı Galası",
    description: "Yılbaşı Galası kartı",
    backgroundColor: "rgb(150,24,44)",
    foregroundColor: "rgb(255,244,226)",
    labelColor: "rgb(246,205,110)",
    // Yılbaşı gecesi kilit ekranında öne çıksın. relevantDates iOS 18+, relevantDate eski sürümler için.
    relevantDate: new Date(gece).toISOString(),
    relevantDates: [{ startDate: new Date(revealAt - 6 * 3600_000).toISOString(), endDate: new Date(revealAt + 2 * 3600_000).toISOString() }],
    barcodes: [{ format: "PKBarcodeFormatQR", message: url, messageEncoding: "iso-8859-1", altText: "Kartı aç ve imzala" }],
    eventTicket: {
      headerFields: [{ key: "gece", label: "GECE", value: fmt(gece, { day: "numeric", month: "short" }) }],
      secondaryFields: [
        { key: "konuk", label: "KONUK", value: "Onur Konuğu" },
        { key: "kapi", label: "KAPI", value: fmt(gece, { hour: "2-digit", minute: "2-digit" }), textAlignment: "PKTextAlignmentRight" },
      ],
      auxiliaryFields: [
        // Açılışta değer değişir ve changeMessage kilit ekranında bildirim olarak çıkar.
        { key: "acilis", label: "NOTLARIN AÇILIŞI", changeMessage: "İyi yıllar! Notlar %@",
          value: acik ? "açıldı, kartı aç" : `${fmt(revealAt, { day: "numeric", month: "long", year: "numeric" })} · ${fmt(revealAt, { hour: "2-digit", minute: "2-digit" })}` },
        // Hediye sayısı sessiz güncellenir (changeMessage yok): her imzada bildirim gelmesin.
        { key: "hediye", label: "AĞAÇTAKİ HEDİYE", value: hediye, textAlignment: "PKTextAlignmentRight" },
      ],
      backFields: [
        { key: "kart", label: "Kart", value: url, attributedValue: `<a href="${url}">Kartı aç ve imzala</a>` },
        { key: "nasil", label: "Nasıl?", value: "Kartı aç, parmağınla çiz ya da yaz. Notlar açılış anına kadar gizli kalır; her imzada ağacın altına bir hediye eklenir." },
      ],
    },
  };
  if (webServiceURL && authenticationToken) Object.assign(pass, { webServiceURL, authenticationToken });
  return pass;
}

function sign(cfg, manifest) {
  return execFileSync("openssl", ["smime", "-binary", "-sign", "-signer", cfg.files.cert, "-inkey", cfg.files.key,
    "-certfile", cfg.files.wwdr, "-outform", "DER"], { input: manifest });
}

// Sıkıştırmasız zip (yöntem 0). Wallet bunu kabul eder; PNG'ler zaten sıkışık.
export function zip(entries) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const n = Buffer.from(name, "utf8"), crc = zlib.crc32(data) >>> 0;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(offset, 42);
    local.push(h, n, data); central.push(c, n);
    offset += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, end]);
}

export function buildPass(cfg, imageDir, opts) {
  const files = [["pass.json", Buffer.from(JSON.stringify(passJson(cfg, opts)))]];
  for (const n of IMAGES) files.push([n, fs.readFileSync(path.join(imageDir, n))]);
  const manifest = Buffer.from(JSON.stringify(Object.fromEntries(
    files.map(([n, d]) => [n, crypto.createHash("sha1").update(d).digest("hex")]))));
  return zip([...files, ["manifest.json", manifest], ["signature", sign(cfg, manifest)]]);
}
