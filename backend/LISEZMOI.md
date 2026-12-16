# CYGNOS : API sécurisée sur SQL Server

API Node.js (sans framework, une seule dépendance de base de données : `mssql`) qui remplace le backend SQLite du site du club par **SQL Server**, avec les mêmes garanties de sécurité.

## Ce qu'elle fait
- **Public** : `GET /api/vitrine` (équipe, événements, actualités, ressources), `POST /api/contact`, `POST /api/candidatures`, `GET /api/chasse/classement`, `POST /api/chasse/score`, `GET /api/sante`.
- **Administration** (cookie de session, rôles, 2FA) : candidatures, messages, événements, équipe, actualités, ressources, journal de sécurité, statistiques, classement de la chasse au flag.

## Sécurité, couche par couche
| Couche | Mesure |
|---|---|
| Base | Compte SQL `cygnos_api` aux droits minimaux : pas de `db_owner`, pas de lecture globale, pas de création de table. Le journal est en **ajout seul** (trigger + `DENY UPDATE/DELETE`). |
| Requêtes | 100 % paramétrées. Aucune concaténation de texte utilisateur dans le SQL. |
| Données personnelles | Nom, e-mail, téléphone, motivation, messages et secret 2FA **chiffrés dans l'application** (AES-256-GCM, lié à la table, la colonne et la ligne). Même un vol de la base ou des sauvegardes ne livre rien sans `DATA_KEY`. |
| Doublons | E-mail indexé par HMAC (« blind index ») : détection des doublons sans stocker l'e-mail en clair. |
| Mots de passe | scrypt (N=32768), minimum 14 caractères, vérification en temps constant même pour un compte inconnu. |
| Sessions | Cookie signé HMAC, `HttpOnly`, `SameSite=Strict`, `Secure`. Révocation immédiate (« déconnecter tous les appareils ») et rôle relu en base à chaque requête. |
| 2FA | TOTP (RFC 6238) + 8 codes de secours à usage unique (seule l'empreinte est stockée). Un code ne peut servir qu'une fois. |
| Anti-force-brute | Limites par IP, par compte et par couple compte+appareil ; clés stockées sous forme d'empreintes. |
| Journal | Chaîne de signatures HMAC : toute modification ou suppression d'une ligne est détectée (`npm run verifier`). |
| HTTP | CORS en liste blanche (routes publiques uniquement), contrôle `Origin`/`Sec-Fetch-Site` contre le CSRF, corps limité à 64 Ko, en-têtes de sécurité, délais d'attente, erreurs 500 génériques. |
| Comptes admin | **Aucune page web ne crée le premier compte** : seulement la commande locale `npm run creer-admin`. |

## Installation (Windows, SQL Server sur ce PC)
1. SQL Server : activer l'authentification **mixte** et **TCP/IP** (Gestionnaire de configuration SQL Server), redémarrer le service.
2. `cd backend` puis `npm install`.
3. `npm run preparer` : crée `.env` avec `DATA_KEY` et `SESSION_SECRET` aléatoires. **Sauvegardez `DATA_KEY` ailleurs** (gestionnaire de mots de passe) : sans elle, les données chiffrées sont perdues.
4. `npm run installer-base -- --serveur localhost\SQLEXPRESS` : crée la base `cygnos_bastion` et le compte `cygnos_api` (son mot de passe est généré et écrit dans `.env`, jamais affiché).
5. `npm run creer-admin` : crée le premier compte (mot de passe saisi masqué dans le terminal).
6. `npm start`, puis `npm run verifier` (contrôle de connexion chiffrée, journal, droits minimaux, déchiffrement).
7. Dans le site : `API_URL=http://127.0.0.1:8090` (le serveur du front relaie `/api`).

## Lien avec Railway
Railway est dans le cloud : il ne voit pas SQL Server sur votre PC. Il faut une exposition (tunnel) du port 1433 **ou** de l'API. Recommandation : exposer **l'API** (port 8090) par un tunnel chiffré, jamais le port SQL Server directement. Autorisez-la en pare-feu uniquement pour le tunnel, gardez `COOKIE_SECURISE=1` et `ORIGINES_AUTORISEES` strictes.

## Sauvegardes
`BACKUP DATABASE cygnos_bastion TO DISK = ...` régulièrement. Les sauvegardes sont déjà inutilisables sans `DATA_KEY` pour les données personnelles. Le chiffrement du disque (TDE) est optionnel : `sql/03-chiffrement-disque-OPTIONNEL.sql` (non disponible sur SQL Server Express).

## Tests
`npm test` (17 tests : chiffrement, TOTP, mots de passe, CORS, CSRF, session falsifiée/révoquée, droits, blocage anti-force-brute, 2FA et rejeu, chasse au flag), sans SQL Server (dépôt simulé).

## En ligne : Azure SQL + Railway (recommandé)
Architecture : **navigateur → site (Railway) → API (Railway, réseau privé, sans adresse publique) → Azure SQL**.
1. **Azure** : créer une base *Azure SQL Database* (offre gratuite), nommée `cygnos_bastion`, avec une connexion administrateur SQL. Dans « Mise en réseau » : cocher « Autoriser les services Azure » **et** ajouter votre adresse IP (pour installer la base et créer le compte admin depuis votre PC).
2. Sur votre PC, dans `backend/` : `npm install`, `npm run preparer`, `npm run installer-azure` (schéma + compte `cygnos_api` aux droits minimaux), `npm run creer-admin` (se connecte à Azure et crée votre compte).
3. **Railway** : nouveau service depuis le même dépôt GitHub, *Root Directory* = `backend`. Onglet *Variables* → *Raw Editor* → coller (`npm run variables-railway` copie tout dans le presse-papiers). Ne pas créer de domaine public pour ce service.
4. Dans le service du **site** : variable `API_URL=http://<nom-du-service-api>.railway.internal:<PORT>` (le port est la variable `PORT` du service API, affichée dans Railway). Le site relaie alors `/api` vers l'API en réseau privé.
5. Vérifier : `https://<votre-site>/api/sante` doit répondre `{"ok":true,"base":"sqlserver"}`, puis se connecter sur `/admin`.

`PROXYS_DE_CONFIANCE=2` : l'adresse du visiteur est lue après deux relais (Railway puis le site), pour que les limites anti-force-brute visent le bon visiteur.
