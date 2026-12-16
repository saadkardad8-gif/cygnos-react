import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PAGES, type Page } from '@/lib/pages';
import { DOMAINES } from '@/lib/data';
import { aujourdhuiMaroc } from '@/lib/dates';
import { DRAPEAUX, SECRET_TERMINAL, trouves, valider } from '@/lib/chasse';
import { basculerTheme } from './BoutonTheme';

export type DonneesTerminal = {
  actualiser: () => void;
  equipe: { nom: string; role: string }[];
  evenements: { titre: string; type: string; date: string; lieu: string }[];
  nbRessources: number;
};
type Ligne = { t: 'cmd' | 'out'; texte: string; c?: 'ok' | 'mut' | 'ambre' | 'err' };

const dateFr = (iso: string) => {
  const d = new Date(iso + 'T00:00:00Z');
  return isNaN(d.getTime()) ? 'date à venir' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};
const SECTIONS: Record<string, [string, string]> = {
  accueil: ['accueil', 'l’accueil'], apropos: ['apropos', 'À propos'], domaines: ['domaines', 'les domaines'], actualites: ['actualites', 'les actualités'],
  evenements: ['evenements', 'les événements'], arene: ['arene', 'la Cyber Arena'], arena: ['arene', 'la Cyber Arena'], quiz: ['quiz', 'le quiz'],
  ressources: ['ressources', 'les ressources'], lab: ['cyberlab', 'le Cyber Lab'], cyberlab: ['cyberlab', 'le Cyber Lab'], equipe: ['equipe', 'l’équipe'],
  join: ['rejoindre', 'le formulaire de candidature'], rejoindre: ['rejoindre', 'le formulaire de candidature']
};
const COMMANDES = ['help', 'about', 'team', 'events', 'domains', 'resources', 'join', 'open', 'whoami', 'date', 'clear', 'ls', 'cat', 'base64', 'nmap', 'ping', 'neofetch', 'matrix', 'hack', 'history', 'theme', 'ctf', 'flag', 'echo', 'pwd', 'uname', 'id'];
const pause = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const CLE_HISTORIQUE = 'cygnos-terminal-historique';
const lireHistorique = (): string[] => { try { const v = JSON.parse(localStorage.getItem(CLE_HISTORIQUE) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 30) : []; } catch { return []; } };
const LOUP = [
  '      /\\       /\\', '     /  \\_____/  \\', '    /  _       _  \\', '   |  (o)     (o)  |', '    \\      /\\      /', '     \\    /__\\    /', '      \\__\\____/__/'
];
const PUCES = ['help', 'team', 'events', 'join'];

/** Page du site pour une rubrique du terminal (la Cyber Arena est au bas de la page Événements). */
const cheminDe = (id: string) => id === 'arene' ? `${PAGES.evenements[0]}#arene` : (PAGES[id as Page]?.[0] ?? '/');

export default function TerminalAccueil({ equipe, evenements, nbRessources, actualiser: recharger }: DonneesTerminal) {
  const accueil: Ligne[] = [
    { t: 'out', texte: 'CYGNOS — club de cybersécurité de l’ISGA', c: 'ok' },
    { t: 'out', texte: 'Tapez « help » pour voir les commandes, ou touchez une suggestion ci-dessous.', c: 'mut' }
  ];
  const [lignes, setLignes] = useState<Ligne[]>(accueil);
  const [saisie, setSaisie] = useState('');
  const [occupe, setOccupe] = useState(false);
  const historique = useRef<string[]>(lireHistorique());
  const position = useRef(-1);
  const corps = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const navigue = useNavigate();
  const aller = (id: string) => { setTimeout(() => navigue(cheminDe(id)), 450); };

  useEffect(() => { const el = corps.current; if (el) el.scrollTop = el.scrollHeight; }, [lignes, occupe]);

  const sortie = (...l: (string | [string, Ligne['c']])[]): Ligne[] => l.map(x => typeof x === 'string' ? { t: 'out', texte: x } : { t: 'out', texte: x[0], c: x[1] });

  const executer = useCallback(async (brut: string) => {
    const texte = brut.trim().replace(/\s+/g, ' ');
    const eco: Ligne = { t: 'cmd', texte: brut.trim().slice(0, 120) };
    if (!texte) { setLignes(l => [...l, { t: 'cmd', texte: '' }]); return; }
    historique.current = [texte, ...historique.current.filter(h => h !== texte)].slice(0, 30);
    try { localStorage.setItem(CLE_HISTORIQUE, JSON.stringify(historique.current)); } catch { /* stockage indisponible */ }
    position.current = -1;
    const [mot, ...args] = texte.split(' ');
    const cmd = mot.toLowerCase();
    const ajouter = (...l: Ligne[]) => setLignes(p => [...p, eco, ...l].slice(-150));
    /** Sortie qui arrive ligne après ligne, comme une vraie commande qui travaille. */
    const lent = async (delai: number, ...l: Ligne[]) => {
      setLignes(p => [...p, eco].slice(-150)); setOccupe(true);
      for (const x of l) { await pause(delai); setLignes(p => [...p, x].slice(-150)); }
      setOccupe(false);
    };
    const fichiers: Record<string, () => Ligne[]> = {
      'about.txt': () => sortie('CYGNOS : club de cybersécurité de l’ISGA. Ateliers, défis CTF, conférences, laboratoire isolé.'),
      'equipe.txt': () => equipe.map<Ligne>(m => ({ t: 'out', texte: `${m.nom.padEnd(24)} ${m.role}` })),
      'evenements.txt': () => evenements.length ? evenements.map<Ligne>(e => ({ t: 'out', texte: `${e.date || 'à venir'}  ${e.titre}` })) : sortie('Aucun événement annoncé.'),
      'flag.txt': () => sortie(['Permission refusée. Le vrai défi t’attend dans la Cyber Arena : tape « open arene ».', 'ambre']),
      '.secret': () => sortie(SECRET_TERMINAL, ['(ça ressemble à du base64 : essaie « base64 -d » suivi de ce texte)', 'mut'])
    };
    const cible = args[0] && !args[0].startsWith('-') ? args[0] : 'cygnos.lab';

    switch (cmd) {
      case 'help': case 'aide': case '?':
        return ajouter(...sortie(
          ['Commandes disponibles :', 'ok'],
          '  about          qui sommes-nous',
          '  team           le bureau du club',
          '  events         les prochains événements',
          '  domains        les domaines que l’on explore',
          '  resources      ressources pour apprendre',
          '  join           rejoindre le club',
          '  open <section> aller à une section (ex. open arene)',
          '  ls, cat <f>    explorer les fichiers (essayez « ls -a »)',
          '  nmap, ping     simulations pédagogiques',
          '  neofetch       le club en un coup d’œil',
          '  ctf, flag <x>  chasse au flag (cinq drapeaux cachés)',
          '  matrix, theme  pour s’amuser',
          '  clear          vider l’écran'
        ));
      case 'about':
        return ajouter(...sortie(
          'CYGNOS est le club de cybersécurité de l’ISGA (Institut supérieur d’ingénierie et des affaires).',
          'Au programme : ateliers, défis CTF, conférences et un laboratoire isolé pour s’entraîner.',
          ['Ouvert à tous les niveaux. Tapez « join » pour candidater.', 'mut']
        ));
      case 'team': case 'equipe': case 'équipe':
        return ajouter(...(equipe.length ? [...sortie(['Le bureau :', 'ok']), ...equipe.map<Ligne>(m => ({ t: 'out', texte: `  ${m.nom.padEnd(24)} ${m.role}` }))] : sortie('Le bureau sera présenté bientôt.')));
      case 'events': case 'evenements': case 'événements': {
        const aVenir = evenements.filter(e => !e.date || e.date >= aujourdhuiMaroc()).slice(0, 5);
        return ajouter(...(aVenir.length
          ? [...sortie(['Prochains événements :', 'ok']), ...aVenir.flatMap<Ligne>(e => [{ t: 'out', texte: `  ${e.titre}` }, { t: 'out', texte: `    ${e.type} · ${e.date ? dateFr(e.date) : 'date à venir'} · ${e.lieu || 'lieu à préciser'}`, c: 'mut' }])]
          : sortie('Aucun événement annoncé pour le moment. Revenez bientôt.')));
      }
      case 'domains': case 'domaines':
        return ajouter(...sortie(['Domaines explorés :', 'ok'], ...DOMAINES.map(d => `  • ${d.titre}`)));
      case 'resources': case 'ressources':
        aller('ressources');
        return ajouter(...sortie(nbRessources ? `${nbRessources} ressource(s) sélectionnées par le bureau : cours, outils, plateformes.` : 'Les ressources arrivent bientôt.', ['Ouverture de la section Ressources…', 'mut']));
      case 'join': case 'rejoindre':
        aller('rejoindre');
        return ajouter(...sortie(
          ['Rejoindre CYGNOS :', 'ok'],
          '  1. Remplissez le formulaire de candidature (2 minutes).',
          '  2. Téléchargez le fichier récapitulatif.',
          '  3. Le bureau vous répond.',
          ['Ouverture du formulaire…', 'mut']
        ));
      case 'open': case 'goto': case 'cd': {
        const cle = (args[0] ?? '').toLowerCase().replace(/^\//, '');
        const s = SECTIONS[cle];
        if (!s) return ajouter(...sortie([`Section inconnue. Essayez : ${['accueil', 'apropos', 'domaines', 'evenements', 'arene', 'ressources', 'lab', 'equipe', 'join'].join(', ')}.`, 'err']));
        aller(s[0]);
        return ajouter(...sortie([`Ouverture de ${s[1]}…`, 'mut']));
      }
      case 'whoami': return ajouter(...sortie('visiteur — futur membre de CYGNOS ?'));
      case 'date': return ajouter(...sortie(new Date().toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Casablanca' })));
      case 'ls': {
        const tout = args.some(x => /^-[a-z]*a/.test(x));
        return ajouter(...sortie(tout ? '.  ..  about.txt  equipe.txt  evenements.txt  flag.txt  .secret' : 'about.txt  equipe.txt  evenements.txt  flag.txt'));
      }
      case 'cat': {
        const nom = (args[0] ?? '').replace(/^\.\//, '');
        if (!nom) return ajouter(...sortie(['Usage : cat <fichier>. Essayez « ls ».', 'err']));
        const f = fichiers[nom];
        return ajouter(...(f ? f() : sortie([`cat : ${nom.slice(0, 30)} : fichier introuvable.`, 'err'])));
      }
      case 'base64': {
        const decoder = args[0] === '-d' || args[0] === '--decode';
        const texteB64 = (decoder ? args.slice(1) : args).join('');
        if (!decoder || !texteB64) return ajouter(...sortie(['Usage : base64 -d <texte>', 'err']));
        try {
          const octets = Uint8Array.from(atob(texteB64), c => c.charCodeAt(0));
          return ajouter(...sortie(new TextDecoder('utf-8', { fatal: true }).decode(octets).slice(0, 200)));
        } catch { return ajouter(...sortie(['base64 : entrée invalide.', 'err'])); }
      }
      case 'echo': {
        const m = texte.match(/^echo\s+(.+?)\s*\|\s*base64\s+(-d|--decode)\s*$/i);   // echo XXX | base64 -d
        if (m) {
          try { return ajouter(...sortie(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[1].replace(/^["']|["']$/g, '')), c => c.charCodeAt(0))).slice(0, 200))); }
          catch { return ajouter(...sortie(['base64 : entrée invalide.', 'err'])); }
        }
        return ajouter(...sortie(args.join(' ').slice(0, 120)));
      }
      case 'nmap': {
        const hote = cible.replace(/[^\w.\-]/g, '').slice(0, 40) || 'cygnos.lab';
        return lent(380,
          { t: 'out', texte: `Starting Nmap (simulation pédagogique, aucun paquet envoyé)`, c: 'mut' },
          { t: 'out', texte: `Nmap scan report for ${hote}` },
          { t: 'out', texte: 'PORT     STATE   SERVICE' },
          { t: 'out', texte: '22/tcp   open    ssh      (chiffré)', c: 'ok' },
          { t: 'out', texte: '80/tcp   open    http' },
          { t: 'out', texte: '443/tcp  open    https', c: 'ok' },
          { t: 'out', texte: '23/tcp   closed  telnet   (bien vu : à ne jamais exposer)', c: 'ambre' },
          { t: 'out', texte: 'Nmap done : 1 IP, 4 ports en 1,52 s. Scanner sans autorisation est illégal.', c: 'mut' });
      }
      case 'ping': {
        const hote = cible.replace(/[^\w.\-]/g, '').slice(0, 40) || 'cygnos.lab';
        const ms = () => (8 + Math.random() * 30).toFixed(1);
        return lent(450,
          { t: 'out', texte: `PING ${hote} (simulation) : 56 octets de données`, c: 'mut' },
          ...[1, 2, 3, 4].map<Ligne>(i => ({ t: 'out', texte: `64 octets de ${hote} : icmp_seq=${i} ttl=57 temps=${ms()} ms` })),
          { t: 'out', texte: '4 paquets émis, 4 reçus, 0 % de perte.', c: 'ok' });
      }
      case 'hack': {
        const barre = (n: number) => `[${'#'.repeat(n)}${'.'.repeat(10 - n)}] ${n * 10} %`;
        return lent(420,
          { t: 'out', texte: 'Initialisation de l’attaque…', c: 'mut' },
          ...[2, 5, 8, 10].map<Ligne>(n => ({ t: 'out', texte: barre(n) })),
          { t: 'out', texte: 'ACCÈS REFUSÉ. Ici, on apprend à défendre. 😉 Essayez « nmap » ou « ctf ».', c: 'ambre' });
      }
      case 'neofetch': case 'cygnos': {
        const infos = ['visiteur@cygnos', '---------------', 'Club : CYGNOS (ISGA)', 'Domaine : cybersécurité', `Équipe : ${equipe.length} membres du bureau`, `Ressources : ${nbRessources}`, `Chasse au flag : ${trouves().length}/${DRAPEAUX.length}`];
        return ajouter(...LOUP.map<Ligne>((l, i) => ({ t: 'out', texte: `${l.padEnd(26)}${infos[i] ?? ''}`, c: 'ok' })), ...infos.slice(LOUP.length).map<Ligne>(x => ({ t: 'out', texte: ' '.repeat(26) + x })));
      }
      case 'matrix':
        window.dispatchEvent(new Event('cygnos-matrix'));
        return ajouter(...sortie(['Suivez le lapin blanc… (Échap ou un clic pour arrêter)', 'ok']));
      case 'history': case 'historique': {
        const h = [...historique.current].reverse();
        return ajouter(...(h.length ? h.map<Ligne>((x, i) => ({ t: 'out', texte: `${String(i + 1).padStart(3)}  ${x}` })) : sortie('Historique vide.')));
      }
      case 'theme': { const s = basculerTheme(); return ajouter(...sortie([`Thème : ${s === 'light' ? 'clair' : 'sombre'}.`, 'mut'])); }
      case 'pwd': return ajouter(...sortie('/home/visiteur'));
      case 'id': return ajouter(...sortie('uid=1000(visiteur) gid=1000(curieux) groupes=1000(curieux),4242(futurs-membres)'));
      case 'uname': return ajouter(...sortie(args.includes('-a') ? 'CYGNOS-OS 1.0 cygnos.lab #1 SMP React/Vite x86_64 (club ISGA)' : 'CYGNOS-OS'));
      case 'ctf': {
        const n = trouves().length;
        aller('chasse');
        return ajouter(...sortie(
          ['Chasse au flag : cinq drapeaux cachés dans le site.', 'ok'],
          `Progression : ${n}/${DRAPEAUX.length}.`,
          'Validez un drapeau avec : flag CYGNOS{…}',
          ['Ouverture de la page Chasse au flag…', 'mut']
        ));
      }
      case 'flag': {
        const saisie = texte.slice(cmd.length).trim();
        if (!saisie) return ajouter(...sortie(['Usage : flag CYGNOS{…}', 'err']));
        const v = valider(saisie);
        if (!v.ok) return ajouter(...sortie(['Ce n’est pas un drapeau du jeu. Il a la forme CYGNOS{…}.', 'err']));
        return ajouter(...sortie(v.nouveau ? [`Drapeau validé : « ${v.drapeau.titre} » (${v.total}/${DRAPEAUX.length}).`, 'ok'] : ['Celui-là, vous l’aviez déjà.', 'ambre']));
      }
      case 'sudo': return ajouter(...sortie(['Bien tenté. Ici, on apprend à défendre, pas à devenir root. 😉', 'ambre']));
      case 'clear': case 'cls': setLignes([]); return;
      default: {
        const proche = COMMANDES.find(c => c.startsWith(cmd.slice(0, 2)));
        return ajouter(...sortie([`${cmd.slice(0, 30)} : commande introuvable.${proche ? ` Vouliez-vous dire « ${proche} » ?` : ''} Tapez « help ».`, 'err']));
      }
    }
  }, [equipe, evenements, nbRessources]);

  /** Bouton « Actualiser » : efface l'écran et l'historique, remet le message d'accueil et recharge les données publiques (équipe, événements). */
  const actualiser = () => {
    setLignes(accueil); setSaisie(''); setOccupe(false); historique.current = []; position.current = -1;
    try { localStorage.removeItem(CLE_HISTORIQUE); } catch { /* stockage indisponible */ }
    recharger();
    champ.current?.focus({ preventScroll: true });
  };

  const envoyer = (e: React.FormEvent) => { e.preventDefault(); if (occupe) return; const v = saisie; setSaisie(''); void executer(v); };
  const touche = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); const h = historique.current; if (!h.length) return; position.current = Math.min(position.current + 1, h.length - 1); setSaisie(h[position.current]); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); position.current = Math.max(position.current - 1, -1); setSaisie(position.current < 0 ? '' : historique.current[position.current]); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const v = saisie.trim().toLowerCase(); if (!v || v.includes(' ')) return;
      const c = COMMANDES.filter(x => x.startsWith(v)); if (c.length === 1) setSaisie(c[0] + ' ');
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLignes([]); }
  };

  return (
    <div className="console term" onClick={() => { if (!getSelection()?.toString()) champ.current?.focus({ preventScroll: true }); }}>
      <div className="console-bar"><i /><i /><i /><span>cygnos@club — terminal interactif</span>
        <button type="button" className="term-refresh" onClick={e => { e.stopPropagation(); actualiser(); }} aria-label="Actualiser le terminal : vider l’écran et recharger les données" title="Actualiser le terminal">↻ Actualiser</button>
      </div>
      <div className="term-corps" ref={corps} role="log" aria-live="polite" aria-label="Sortie du terminal">
        {lignes.map((l, i) => l.t === 'cmd'
          ? <div key={i}><span className="c-ok">visiteur@cygnos:~$ </span>{l.texte}</div>
          : <div key={i} className={l.c ? `c-${l.c}` : undefined}>{l.texte}</div>)}
        {occupe && <div className="c-mut">Vérification en cours…</div>}
      </div>
      <form className="term-saisie" onSubmit={envoyer}>
        <label htmlFor="term-entree" className="c-ok">visiteur@cygnos:~$</label>
        <input id="term-entree" ref={champ} value={saisie} onChange={e => setSaisie(e.target.value)} onKeyDown={touche} maxLength={120}
          autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send" placeholder="tapez help" aria-describedby="term-aide" />
      </form>
      <div className="term-puces" id="term-aide">
        <span className="sr-only-cy">Suggestions de commandes :</span>
        {PUCES.map(p => <button key={p} type="button" className="tag" disabled={occupe} onClick={e => { e.stopPropagation(); void executer(p); }}>{p}</button>)}
      </div>
    </div>
  );
}
