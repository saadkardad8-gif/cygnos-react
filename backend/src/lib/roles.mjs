const ROLES_ACCES = {
  president: "Pr\xE9sident",
  encadrant: "Encadrant",
  webmaster: "Webmaster",
  chef_ctf: "Chef d\u2019\xE9quipe CTF",
  membre: "Membre"
};
const ROLE_IDS = Object.keys(ROLES_ACCES);
const PERMISSIONS = {
  candidatures: ["encadrant", "president", "webmaster"],
  messages: ["encadrant", "president", "webmaster"],
  comptes: [],
  equipe: ["encadrant", "president", "webmaster"],
  parametres: ["encadrant", "president", "webmaster"],
  evenements: ["encadrant", "president", "webmaster", "chef_ctf"],
  actualites: ["encadrant", "president", "webmaster", "chef_ctf"],
  ctf: ["encadrant", "president", "webmaster", "chef_ctf"],
  ressources: ["encadrant", "president", "webmaster", "chef_ctf"],
  newsletter: ["encadrant", "president", "webmaster"]
};
const peut = (role, permission) => PERMISSIONS[permission].includes(role);
const permissionsDe = (role) => Object.keys(PERMISSIONS).filter((p) => peut(role, p));
const estAdministrateur = (role) => role === "encadrant" || role === "president" || role === "webmaster";
function roleParDefaut(fonction) {
  const f = fonction.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (f.includes("president")) return "president";
  if (f.includes("encadrant")) return "encadrant";
  if (f.includes("ctf")) return "chef_ctf";
  return "membre";
}
export {
  PERMISSIONS,
  ROLES_ACCES,
  ROLE_IDS,
  estAdministrateur,
  permissionsDe,
  peut,
  roleParDefaut
};
