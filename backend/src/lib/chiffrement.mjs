import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";
const FORMAT = /^[0-9a-f]{64}$/i;
const memo = /* @__PURE__ */ new Map();
const cleDonneesOk = () => FORMAT.test(process.env.DATA_KEY ?? "");
function sousCle(usage) {
  const hex = process.env.DATA_KEY ?? "";
  if (!FORMAT.test(hex)) {
    throw new Error("DATA_KEY absente ou invalide dans .env.local. Lancez \xAB npm run setup \xBB pour la cr\xE9er (64 caract\xE8res hexad\xE9cimaux).");
  }
  const cle = `${hex.slice(0, 8)}:${usage}`;
  let k = memo.get(cle);
  if (!k) {
    k = Buffer.from(hkdfSync("sha256", Buffer.from(hex, "hex"), Buffer.alloc(0), `cygnos:${usage}`, 32));
    memo.set(cle, k);
  }
  return k;
}
function chiffrer(clair, contexte) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", sousCle("chiffrement"), iv);
  c.setAAD(Buffer.from(contexte));
  const texte = Buffer.concat([c.update(clair, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), texte.toString("base64url")].join(".");
}
function dechiffrer(stocke, contexte) {
  const [version, iv, etiquette, texte] = stocke.split(".");
  if (version !== "v1" || !iv || !etiquette || texte === void 0) throw new Error("Donn\xE9e chiffr\xE9e illisible.");
  const d = createDecipheriv("aes-256-gcm", sousCle("chiffrement"), Buffer.from(iv, "base64url"));
  d.setAAD(Buffer.from(contexte));
  d.setAuthTag(Buffer.from(etiquette, "base64url"));
  return Buffer.concat([d.update(Buffer.from(texte, "base64url")), d.final()]).toString("utf8");
}
const indexEmail = (email) => createHmac("sha256", sousCle("index-email")).update(email.normalize("NFKC").trim().toLowerCase()).digest("hex");
const empreinteCle = (nature, valeur) => createHmac("sha256", sousCle("cle-court-terme")).update(`${nature}:${valeur.trim().toLowerCase()}`).digest("hex").slice(0, 32);
const signerJournal = (champs) => createHmac("sha256", sousCle("journal")).update(champs.join("|")).digest("hex");
export {
  chiffrer,
  cleDonneesOk,
  dechiffrer,
  empreinteCle,
  indexEmail,
  signerJournal
};
