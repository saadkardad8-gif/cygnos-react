import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const PAS_SECONDES = 30;
const CHIFFRES = 6;
function base32Encoder(donnees) {
  let bits = 0, valeur = 0, sortie = "";
  for (const octet of donnees) {
    valeur = valeur << 8 | octet;
    bits += 8;
    while (bits >= 5) {
      sortie += ALPHABET[valeur >>> bits - 5 & 31];
      bits -= 5;
    }
  }
  if (bits > 0) sortie += ALPHABET[valeur << 5 - bits & 31];
  return sortie;
}
function base32Decoder(texte) {
  let bits = 0, valeur = 0;
  const octets = [];
  for (const c of texte.replace(/[\s=-]/g, "").toUpperCase()) {
    const i = ALPHABET.indexOf(c);
    if (i < 0) throw new Error("Secret TOTP invalide.");
    valeur = valeur << 5 | i;
    bits += 5;
    if (bits >= 8) {
      octets.push(valeur >>> bits - 8 & 255);
      bits -= 8;
    }
  }
  return Buffer.from(octets);
}
const genererSecretTotp = () => base32Encoder(randomBytes(20));
function codePourPas(secret, pas) {
  const compteur = Buffer.alloc(8);
  compteur.writeBigUInt64BE(BigInt(pas));
  const h = createHmac("sha1", base32Decoder(secret)).update(compteur).digest();
  const decalage = h[h.length - 1] & 15;
  const nombre = (h[decalage] & 127) << 24 | h[decalage + 1] << 16 | h[decalage + 2] << 8 | h[decalage + 3];
  return String(nombre % 10 ** CHIFFRES).padStart(CHIFFRES, "0");
}
const pasCourant = (maintenantMs = Date.now()) => Math.floor(maintenantMs / 1e3 / PAS_SECONDES);
function verifierCodeTotp(secret, saisi, dernierPas = 0, maintenantMs = Date.now()) {
  const code = saisi.replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return null;
  const courant = pasCourant(maintenantMs);
  let accepte = null;
  for (const pas of [courant - 1, courant, courant + 1]) {
    const attendu = Buffer.from(codePourPas(secret, pas));
    if (timingSafeEqual(attendu, Buffer.from(code)) && pas > dernierPas && (accepte === null || pas > accepte)) accepte = pas;
  }
  return accepte;
}
const urlOtpauth = (identifiant, secret) => `otpauth://totp/${encodeURIComponent("CYGNOS")}:${encodeURIComponent(identifiant)}?secret=${secret}&issuer=${encodeURIComponent("CYGNOS")}&algorithm=SHA1&digits=${CHIFFRES}&period=${PAS_SECONDES}`;
const ALPHABET_SECOURS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function genererCodesSecours(n = 8) {
  const un = () => Array.from({ length: 4 }, () => ALPHABET_SECOURS[randomInt(ALPHABET_SECOURS.length)]).join("");
  return Array.from({ length: n }, () => `${un()}-${un()}`);
}
const normaliserCodeSecours = (saisi) => saisi.replace(/[\s-]/g, "").toUpperCase();
const ressembleCodeSecours = (saisi) => /^[A-Z2-9]{8}$/.test(normaliserCodeSecours(saisi));
export {
  base32Decoder,
  base32Encoder,
  codePourPas,
  genererCodesSecours,
  genererSecretTotp,
  normaliserCodeSecours,
  pasCourant,
  ressembleCodeSecours,
  urlOtpauth,
  verifierCodeTotp
};
