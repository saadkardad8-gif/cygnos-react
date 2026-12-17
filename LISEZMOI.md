# CYGNOS – version React (Vite)

Le même site que la version Next.js du club de cybersécurité de l'ISGA, refait avec **React 19 + Vite + React Router**.
Mêmes textes, même design (Bootstrap 5 + le même fichier Sass), mode clair/sombre, quiz, Cyber Arena, Cyber Lab, bouclier 3D (Three.js), formulaire de candidature, et **l'espace d'administration** (`/admin`) identique à celui de la version Railway.

## Lancer le site

```bash
npm install
npm run dev        # développement : http://localhost:5173
npm run build      # production : dossier dist/
npm run preview    # voir le build : http://localhost:4173
```

## Relier le site au serveur du club (candidatures + administration)

L'administration, la newsletter, les messages, le sondage et les candidatures utilisent l'API du site Next.js (`/api/...`). Le serveur n'est pas dupliqué : la version React parle au même serveur et à la même base que le site Railway.

1. Copiez `.env.example` en `.env` et mettez l'adresse du serveur : `API_URL=https://cygnos-production.up.railway.app`
2. **En développement / aperçu** : `npm run dev` ou `npm run preview` relaie `/api` vers ce serveur (Vite).
3. **En production** : `npm run build` puis `npm start` (fichier `serveur.mjs`) : il sert `dist/` et relaie `/api` vers le serveur. Exemple : `API_URL=https://cygnos-production.up.railway.app PORT=8080 node serveur.mjs`.

Pourquoi un relais ? Le cookie de session de l'administration est `httpOnly` + `SameSite=Strict`, et le serveur n'accepte les écritures que si l'origine correspond à son propre domaine. Le site React doit donc passer par le même domaine que l'API : le relais s'en charge et rien n'est modifié côté serveur.

**Sans `API_URL`** (ou si le serveur ne répond pas) : mode démonstration. Le formulaire est validé (mêmes règles Zod) mais rien n'est envoyé, et `/admin` affiche « Administration indisponible ».

### Administration

Mêmes 12 onglets que la version Railway : tableau de bord, candidatures (fiche, statut, export CSV), messages, newsletter, événements, sondage, équipe, actualités, défis CTF, ressources, paramètres, mon compte, comptes administrateurs.
Connexion avec un compte individuel (e-mail + mot de passe). **La création du tout premier compte reste à faire sur le site principal** (Next.js) ; ensuite les comptes se gèrent depuis l'onglet « Comptes ».

### Questions du formulaire de candidature (optionnel, côté serveur)

Les réponses aux « questions du club » sont rattachées aux questions de la base du serveur. Pour que le formulaire React les affiche, ajoutez au site Next.js le fichier `serveur-patch/faq-questions-route.ts` sous `src/app/api/faq-questions/route.ts` (lecture seule). Sans cette route, la section est simplement masquée quand le site est relié au serveur.

## Ce qui change par rapport à la version Next.js

| Next.js | React (Vite) |
| --- | --- |
| Rendu côté serveur, pages dans `src/app` | Application côté navigateur, pages dans `src/pages`, routes dans `src/App.tsx` |
| `next/image`, `next/font` | balise `<img>` (`src/components/Img.tsx`) et `@font-face` (`src/fonts/fonts.css`) |
| Actualités, événements, équipe, ressources lues dans la base SQLite | Contenus de départ dans `src/lib/contenu.ts` (l'administration lit et modifie ceux du serveur) |
| API, base de données, e-mails dans le même projet | API non dupliquée : appelée via `API_URL` |

## Où modifier les textes

- Sections : `src/components/` (un fichier par section) ; administration : `src/components/admin/`.
- Domaines, équipe, questions du formulaire : `src/lib/data.ts`, `src/lib/faq.ts`.
- Actualités, événements, ressources : `src/lib/contenu.ts`.
- Quiz : `src/lib/quiz.ts`.

## Publication sur GitHub Pages

Le fichier `.github/workflows/pages.yml` construit le site (avec `BASE=/cygnos-react/`) et le publie à chaque envoi sur `main` : https://saadkardad8-gif.github.io/cygnos-react/
Sur GitHub Pages, le site est statique. La variable `VITE_SERVEUR_CLUB` (dans le workflow) le relie au serveur Railway : les événements, actualités, membres et ressources viennent de sa base, les candidatures et inscriptions y sont envoyées, et `/admin` ouvre l'administration du serveur. Côté serveur, seule l'origine du site GitHub est acceptée (`src/lib/vitrine.ts`, variable facultative `ORIGINES_VITRINE`).

## Backend SQL Server (dossier `backend/`)
API sécurisée (comptes admin + 2FA, candidatures et messages chiffrés, contenu du club, classement de la chasse au flag) sur SQL Server. Installation et détails de sécurité : `backend/LISEZMOI.md`.

## Plateforme CYGNOS (12 modules)
Page `/plateforme` : portfolio, bourse de stages, mentorat, labs, parcours 30 jours, compétition, audit PME (FR/AR), registre loi 09-08, coffre de secrets (AES-GCM), formations, marque blanche, certificats vérifiables.
Les données saisies restent dans le navigateur (mode découverte). Registre des certificats : `public/certificats.json` (empreintes seulement). Contact des formations : `CONTACT_CLUB` dans `src/lib/plateforme.ts`.
