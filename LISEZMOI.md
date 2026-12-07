# CYGNOS – version React (Vite)

Le même site que la version Next.js du club de cybersécurité de l'ISGA, refait avec **React 19 + Vite + React Router**.
Mêmes textes, même design (Bootstrap 5 + le même fichier Sass), mode clair/sombre, quiz, Cyber Arena, Cyber Lab, bouclier 3D (Three.js), formulaire de candidature.

## Lancer le site

```bash
npm install
npm run dev        # développement : http://localhost:5173
npm run build      # production : dossier dist/
npm run preview    # voir le build : http://localhost:4173
```

## Ce qui change par rapport à la version Next.js

| Next.js | React (Vite) |
| --- | --- |
| Rendu côté serveur, pages dans `src/app` | Application côté navigateur, pages dans `src/pages`, routes dans `src/App.tsx` |
| `next/image`, `next/font` | balise `<img>` (`src/components/Img.tsx`) et `@font-face` (`src/fonts/fonts.css`) |
| Actualités, événements, équipe, ressources lues dans la base SQLite | Mêmes contenus de départ dans `src/lib/contenu.ts` |
| Administration, newsletter, base de données | Non incluses : ce projet est uniquement le site public |

## Formulaire de candidature

- **Sans configuration** : mode démonstration. Le formulaire est validé (mêmes règles Zod que la version Next.js), mais rien n'est envoyé, et l'écran de succès le dit.
- **Avec le serveur du club** : créez un fichier `.env` avec `VITE_API_URL=https://cygnos-production.up.railway.app`. Le serveur doit alors accepter l'origine de ce site (il vérifie l'origine des requêtes), sinon l'envoi est refusé.

## Où modifier les textes

- Sections : `src/components/` (un fichier par section).
- Domaines, équipe, questions du formulaire : `src/lib/data.ts`, `src/lib/faq.ts`.
- Actualités, événements, ressources : `src/lib/contenu.ts`.
- Quiz : `src/lib/quiz.ts`.
