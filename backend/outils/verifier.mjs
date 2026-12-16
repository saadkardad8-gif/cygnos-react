// Contrôle de santé : connexion, intégrité du journal, droits minimaux du compte applicatif, déchiffrement.
import { charger, problemes } from '../src/config.mjs';
import { fermer, ouvrir, requete } from '../src/bd.mjs';
import * as depot from '../src/depot.mjs';

const cfg = charger(); const p = problemes(cfg); if (p.length) { console.error(p.join('\n')); process.exit(1); }
let ok = true; const ligne = (bon, t) => { console.log(`${bon ? 'OK  ' : 'ÉCHEC'}  ${t}`); if (!bon) ok = false; };
try {
  await ouvrir(cfg.sql); ligne(true, 'connexion SQL Server chiffrée (TLS)');
  const chiffre = (await requete("SELECT CONVERT(varchar(10), CONNECTIONPROPERTY('encrypt_option')) AS e")).lignes[0]?.e;
  ligne(String(chiffre).toUpperCase() === 'TRUE', `la session est bien chiffrée (encrypt_option = ${chiffre})`);
  const j = await depot.verifierJournal(); ligne(j.ok, `journal de sécurité : ${j.total} ligne(s), chaîne ${j.ok ? 'intacte' : `ROMPUE à la ligne ${j.erreurAu}`}`);
  for (const [sqlTest, nom] of [['UPDATE dbo.journal_audit SET action = N\'x\' WHERE seq = -1', 'modifier le journal'], ['DELETE FROM dbo.journal_audit WHERE seq = -1', 'effacer le journal'], ['CREATE TABLE dbo.pirate (a INT)', 'créer une table'], ['EXEC(N\'SELECT 1/(SELECT COUNT(*) FROM sys.sql_logins WHERE name <> N\'\'cygnos_api\'\')\')', 'voir les autres comptes du serveur']]) {
    try { await requete(sqlTest); ligne(false, `le compte applicatif PEUT ${nom} (il ne devrait pas)`); } catch { ligne(true, `le compte applicatif ne peut pas ${nom}`); }
  }
  try { await depot.listerCandidatures(); await depot.listerMessages(); ligne(true, 'candidatures et messages déchiffrés avec DATA_KEY'); } catch { ligne(false, 'déchiffrement impossible : DATA_KEY ne correspond pas aux données'); }
} catch (e) { ligne(false, `connexion impossible (${e.code ?? e.message})`); }
finally { await fermer(); }
process.exit(ok ? 0 : 1);
