// Serveur de production : sert le site (dossier dist/) et transmet /api au serveur du club.
//   API_URL=https://cygnos-production.up.railway.app PORT=8080 node serveur.mjs
import { createServer, request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const API = process.env.API_URL ? new URL(process.env.API_URL.replace(/\/+$/, '')) : null;
const PORT = Number(process.env.PORT || 8080);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
// Fichiers qui doivent toujours être revérifiés : pages, service worker et page « hors ligne » (leur nom ne change pas d'une version à l'autre).
const SANS_CACHE = new Set(['.html', '/sw.js', '/hors-ligne.css', '/hors-ligne.js']);

function passerelle(req, res) {
  if (!API) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('API non configurée (variable API_URL).'); }
  const entetes = { ...req.headers, host: API.host, 'x-forwarded-for': [req.headers['x-forwarded-for'], req.socket.remoteAddress].filter(Boolean).join(', ') };
  if (entetes.origin) entetes.origin = API.origin; // le serveur du club n'accepte les écritures que depuis sa propre origine
  const envoyer = API.protocol === 'https:' ? httpsRequest : httpRequest;
  const sortie = envoyer({ hostname: API.hostname, port: API.port || undefined, path: req.url, method: req.method, headers: entetes }, r => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); });
  sortie.on('error', () => { res.writeHead(502, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ erreur: 'Le serveur du club ne répond pas.' })); });
  req.pipe(sortie);
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname.startsWith('/api/')) return passerelle(req, res);
  let fichier = normalize(join(RACINE, decodeURIComponent(url.pathname)));
  if (!fichier.startsWith(RACINE)) { res.writeHead(403); return res.end(); }
  if (!existsSync(fichier) || statSync(fichier).isDirectory()) fichier = join(RACINE, 'index.html'); // routes de l'application (/admin…)
  const ext = extname(fichier);
  res.writeHead(200, { 'Content-Type': TYPES[ext] ?? 'application/octet-stream', 'Cache-Control': ext === '.html' || SANS_CACHE.has(url.pathname) ? 'no-cache' : 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
  createReadStream(fichier).pipe(res);
}).listen(PORT, () => console.log(`CYGNOS : http://localhost:${PORT}${API ? ` (API : ${API.origin})` : ' (mode démonstration)'}`));
