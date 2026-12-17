// Chasse au flag : cinq drapeaux cachés dans le site. Seules les empreintes SHA-256 sont dans ce fichier : on vérifie une saisie
// sans jamais écrire la réponse ici. La progression reste dans ce navigateur (localStorage), aucune donnée n'est envoyée.
export type Drapeau = { id: string; titre: string; indice: string; empreinte: string };

export const DRAPEAUX: Drapeau[] = [
  { id: 'terminal', titre: 'Le fichier caché du terminal', indice: 'Le terminal de l’accueil cache un fichier. Pense à « ls -a », puis à décoder ce que tu trouves.', empreinte: '76bd9652b0e5fed46d71452aea49043a3a54b709ca32876917c87650dee8d5d6' },
  { id: 'source', titre: 'Ce que la page ne montre pas', indice: 'Une page affiche ce qu’on veut bien te montrer. Le code source en dit plus.', empreinte: '64ede42063292262f6565b6b0dac3b3db53c33bd6a06015cfda8cd596de58eb9' },
  { id: 'robots', titre: 'Là où les robots n’ont pas le droit d’aller', indice: 'Les moteurs de recherche reçoivent des consignes à l’entrée du site. Lis-les, puis désobéis (avec respect).', empreinte: '72ba1f5565d0f7ac137257c47d23b31284b726c44a0e074cd04326302863e6fb' },
  { id: 'loup', titre: 'Le loup n’aime pas qu’on le titille', indice: 'Le logo réagit quand on insiste. Éteins et rallume ses yeux sans t’arrêter.', empreinte: 'f994ac5dfeef70e0b5cb1de9663b64dfe0f4951024985940cd1363633674ead9' },
  { id: 'console', titre: 'Ouvre la console', indice: 'Les développeurs laissent parfois un mot dans la console du navigateur (F12).', empreinte: 'cf5430a6ec173f7ff477bb864cd0e629d69011265233d69818a1cb0793a74cff' }
];

const CLE = 'cygnos-chasse';
const EVENEMENT = 'cygnos-chasse';

/** SHA-256 en JavaScript pur : crypto.subtle n'existe que sur HTTPS ou localhost, et le site doit aussi marcher en HTTP (réseau local). */
export function sha256(texte: string): string {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const octets = new TextEncoder().encode(texte);
  const n = octets.length, total = ((n + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(total); m.set(octets); m[n] = 0x80;
  const vue = new DataView(m.buffer); vue.setUint32(total - 4, (n * 8) >>> 0); vue.setUint32(total - 8, Math.floor((n * 8) / 4294967296));
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64), rot = (x: number, k: number) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = vue.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return Array.from(H, x => x.toString(16).padStart(8, '0')).join('');
}

/** Identifiants des drapeaux déjà trouvés dans ce navigateur. */
export function trouves(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && DRAPEAUX.some(d => d.id === x)) : [];
  } catch { return []; }
}

export function effacer() {
  try { localStorage.removeItem(CLE); } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event(EVENEMENT));
}

export type Verdict = { ok: true; drapeau: Drapeau; nouveau: boolean; total: number } | { ok: false };

/** Vérifie une saisie ; si elle est juste, le drapeau est enregistré. */
export function valider(saisie: string): Verdict {
  const v = saisie.trim();
  if (!v || v.length > 80) return { ok: false };
  const e = sha256(v);
  const drapeau = DRAPEAUX.find(d => d.empreinte === e);
  if (!drapeau) return { ok: false };
  const deja = trouves();
  const nouveau = !deja.includes(drapeau.id);
  if (nouveau) {
    try { localStorage.setItem(CLE, JSON.stringify([...deja, drapeau.id])); } catch { /* stockage indisponible : le drapeau compte pour cette session seulement */ }
    window.dispatchEvent(new Event(EVENEMENT));
  }
  return { ok: true, drapeau, nouveau, total: nouveau ? deja.length + 1 : deja.length };
}

/** Se réabonne à chaque changement de progression (autre composant, autre onglet). */
export function surChangement(f: () => void): () => void {
  window.addEventListener(EVENEMENT, f); window.addEventListener('storage', f);
  return () => { window.removeEventListener(EVENEMENT, f); window.removeEventListener('storage', f); };
}

/** Texte du fichier caché du terminal : le premier drapeau, encodé en base64. */
export const SECRET_TERMINAL = 'Q1lHTk9Te2JpZW52ZW51ZV9kYW5zX2xlX3Rlcm1pbmFsfQ==';
