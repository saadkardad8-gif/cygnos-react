// Point d'entrée : charge la configuration, ouvre SQL Server, démarre le serveur HTTP.
import { createServer } from 'node:http';
import { charger, problemes } from './config.mjs';
import { fermer, ouvrir } from './bd.mjs';
import * as depot from './depot.mjs';
import { creerApp } from './app.mjs';

const cfg = charger();
const p = problemes(cfg);
if (p.length) { console.error('Configuration incomplète :\n - ' + p.join('\n - ')); process.exit(1); }

try { await ouvrir(cfg.sql); }
catch (e) { console.error(`Connexion à SQL Server impossible (${e.code ?? e.message}). Vérifiez SQL_SERVEUR, SQL_PORT, le compte cygnos_api et que TCP/IP est activé.`); process.exit(1); }

const serveur = createServer(creerApp({ cfg, depot }));
serveur.headersTimeout = 10_000; serveur.requestTimeout = 20_000; serveur.keepAliveTimeout = 5_000; serveur.maxHeadersCount = 50; serveur.maxRequestsPerSocket = 200;
serveur.on('clientError', (_e, socket) => socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'));
serveur.listen(cfg.port, cfg.hote, () => console.log(`CYGNOS API : http://${cfg.hote}:${cfg.port} (SQL Server ${cfg.sql.serveur}:${cfg.sql.port}/${cfg.sql.base})`));

const arret = () => { serveur.close(() => fermer()?.finally(() => process.exit(0))); setTimeout(() => process.exit(0), 5000).unref(); };
process.on('SIGINT', arret); process.on('SIGTERM', arret);
process.on('unhandledRejection', e => console.error('[rejet non géré]', e?.code ?? e?.message));
