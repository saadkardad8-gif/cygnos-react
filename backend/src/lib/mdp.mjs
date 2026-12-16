const LONGUEUR_MIN = 14;
const LONGUEUR_MAX = 128;
const LONGUEUR_PHRASE = 24;
const COURANTS = [
  "password",
  "passw0rd",
  "motdepasse",
  "azertyuiop",
  "azerty",
  "qwertyuiop",
  "qwerty",
  "azerty123",
  "qwerty123",
  "administrateur",
  "administrator",
  "admin",
  "letmein",
  "welcome",
  "bienvenue",
  "iloveyou",
  "jetaime",
  "soleil",
  "marseille",
  "football",
  "doudou",
  "princesse",
  "dragon",
  "monkey",
  "master",
  "superman",
  "trustno1",
  "cygnos",
  "isga",
  "ismail",
  "maroc",
  "morocco",
  "casablanca",
  "rabat",
  "marrakech",
  "hacker",
  "cybersecurite",
  "cybersecurity",
  "changeme",
  "changeit",
  "default",
  "secret",
  "login",
  "abc123",
  "123456",
  "12345678",
  "123456789",
  "1234567890",
  "0123456789",
  "1q2w3e4r",
  "zaq12wsx",
  "azertyazerty",
  "motdepasse123",
  "password123"
];
const SUITES = ["abcdefghijklmnopqrstuvwxyz", "zyxwvutsrqponmlkjihgfedcba", "0123456789", "9876543210", "azertyuiopqsdfghjklmwxcvbn", "qwertyuiopasdfghjklzxcvbnm"];
const leet = (t) => t.replace(/[@4]/g, "a").replace(/3/g, "e").replace(/[1!|]/g, "i").replace(/0/g, "o").replace(/[$5]/g, "s").replace(/7/g, "t");
function normaliser(texte) {
  return leet(texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
}
function classesDe(mdp) {
  return {
    minuscule: new RegExp("\\p{Ll}", "u").test(mdp),
    majuscule: new RegExp("\\p{Lu}", "u").test(mdp),
    chiffre: /\d/.test(mdp),
    symbole: /[^\p{L}\d]/u.test(mdp)
  };
}
const nbClasses = (c) => Object.values(c).filter(Boolean).length;
function aSuite(mdp, longueur = 4) {
  const s = mdp.toLowerCase();
  return SUITES.some((suite) => {
    for (let i = 0; i + longueur <= suite.length; i++) if (s.includes(suite.slice(i, i + longueur))) return true;
    return false;
  });
}
function motsInterdits(contexte) {
  const mots = /* @__PURE__ */ new Set();
  for (const brut of contexte) {
    const base = normaliser(brut.split("@")[0] ?? "");
    if (base.length >= 4) mots.add(base.replace(/[^a-z0-9]/g, ""));
    for (const part of base.split(/[^a-z0-9]+/)) if (part.length >= 4) mots.add(part);
  }
  return [...mots].filter(Boolean);
}
function verifierPolitique(mdp, contexte = []) {
  if (mdp.length < LONGUEUR_MIN) return `Au moins ${LONGUEUR_MIN} caract\xE8res (actuellement ${mdp.length}).`;
  if (mdp.length > LONGUEUR_MAX) return `Au plus ${LONGUEUR_MAX} caract\xE8res.`;
  if (mdp !== mdp.trim()) return "Pas d\u2019espace au d\xE9but ni \xE0 la fin.";
  const c = classesDe(mdp);
  if (mdp.length < LONGUEUR_PHRASE && nbClasses(c) < 3)
    return "M\xE9langez au moins 3 types : minuscules, majuscules, chiffres, symboles. Ou faites une phrase de passe de 24 caract\xE8res ou plus.";
  if (/(.)\1{2,}/u.test(mdp)) return "\xC9vitez de r\xE9p\xE9ter le m\xEAme caract\xE8re 3 fois de suite.";
  if (aSuite(mdp)) return "\xC9vitez les suites \xE9videntes (abcd, 1234, azerty\u2026).";
  const n = normaliser(mdp);
  if (new Set(n).size < 6) return "Trop peu de caract\xE8res diff\xE9rents.";
  const trouve = COURANTS.find((m) => n.includes(leet(m)) && n.split(leet(m)).join("").length < 8);
  if (trouve) return "Ce mot de passe ressemble \xE0 un mot de passe courant ou au nom du club.";
  const perso = motsInterdits(contexte).find((m) => n.includes(m));
  if (perso) return "Ne reprenez pas votre nom, votre pr\xE9nom ou votre e-mail dans le mot de passe.";
  return null;
}
const NOMS_NIVEAU = ["Insuffisant", "Moyen", "Fort", "Tr\xE8s fort"];
function niveauDe(mdp, contexte = []) {
  const classes = classesDe(mdp);
  if (!mdp) return { niveau: 0, probleme: null, classes };
  const probleme = verifierPolitique(mdp, contexte);
  const pool = (classes.minuscule ? 26 : 0) + (classes.majuscule ? 26 : 0) + (classes.chiffre ? 10 : 0) + (classes.symbole ? 32 : 0);
  const bits = Math.log2(Math.max(pool, 2)) * new Set(mdp).size * 0.9 + Math.log2(Math.max(pool, 2)) * Math.max(0, mdp.length - new Set(mdp).size) * 0.3;
  if (probleme) return { niveau: mdp.length >= LONGUEUR_MIN && bits > 60 ? 1 : 0, probleme, classes };
  return { niveau: bits >= 120 ? 3 : bits >= 85 ? 2 : 1, probleme: null, classes };
}
export {
  LONGUEUR_MAX,
  LONGUEUR_MIN,
  LONGUEUR_PHRASE,
  NOMS_NIVEAU,
  classesDe,
  motsInterdits,
  niveauDe,
  verifierPolitique
};
