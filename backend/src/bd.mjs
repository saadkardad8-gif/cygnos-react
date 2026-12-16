// Connexion SQL Server. Toutes les requêtes sont paramétrées (aucune valeur n'est jamais collée dans le texte SQL).
import sql from 'mssql';

let pool = null;

export async function ouvrir(cfg) {
  pool = await new sql.ConnectionPool({
    server: cfg.serveur, port: cfg.port, database: cfg.base, user: cfg.utilisateur, password: cfg.motDePasse,
    options: { encrypt: true, trustServerCertificate: cfg.confianceCertificat, enableArithAbort: true, useUTC: true, appName: 'cygnos-api' },
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
    connectionTimeout: 10000, requestTimeout: 15000
  }).connect();
  pool.on('error', e => console.error('[sql]', e.code ?? e.message));
  return pool;
}
export const fermer = () => pool?.close();
export const ping = async () => { await pool.request().query('SELECT 1 AS ok'); return true; };

function lier(req, params) {
  for (const [nom, v] of Object.entries(params)) {
    if (Array.isArray(v)) req.input(nom, v[0], v[1]);                    // [type, valeur] : type explicite
    else if (typeof v === 'boolean') req.input(nom, sql.Bit, v);
    else if (typeof v === 'number') req.input(nom, Number.isInteger(v) && Math.abs(v) < 2 ** 31 ? sql.Int : sql.BigInt, v);
    else if (v instanceof Date) req.input(nom, sql.DateTime2(3), v);
    else req.input(nom, sql.NVarChar(sql.MAX), v == null ? null : String(v));
  }
  return req;
}
export const T = sql;

/** Exécute une requête paramétrée. `tx` : transaction en cours (facultatif). Renvoie { lignes, touchees }. */
export async function requete(texte, params = {}, tx = null) {
  const r = lier(tx ? new sql.Request(tx) : pool.request(), params);
  const res = await r.query(texte);
  return { lignes: res.recordset ?? [], touchees: res.rowsAffected?.reduce((a, b) => a + b, 0) ?? 0, jeux: res.recordsets };
}

/** Transaction : `fn(tx)` ; validée si tout va bien, annulée sinon. */
export async function transaction(fn) {
  const tx = new sql.Transaction(pool);
  await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
  try { const r = await fn(tx); await tx.commit(); return r; }
  catch (e) { try { await tx.rollback(); } catch { /* déjà annulée */ } throw e; }
}
