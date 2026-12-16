import { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';
import { DRAPEAUX, effacer, surChangement, trouves, valider } from '@/lib/chasse';
import { useToast } from './ToastProvider';

/** Chasse au flag : cinq drapeaux cachés dans le site. On saisit ici ceux qu'on trouve ; tout reste dans ce navigateur. */
export default function Chasse() {
  const [faits, setFaits] = useState<string[]>(() => trouves());
  const [saisie, setSaisie] = useState('');
  const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);
  const notifier = useToast();
  useEffect(() => surChangement(() => setFaits(trouves())), []);

  const total = DRAPEAUX.length, reussi = faits.length === total;
  const envoyer = (e: React.FormEvent) => {
    e.preventDefault();
    const v = valider(saisie);
    if (!v.ok) { setRetour({ ok: false, texte: 'Ce n’est pas un drapeau du jeu. Il a la forme CYGNOS{…} : vérifiez les majuscules et les accolades.' }); return; }
    setSaisie('');
    setRetour({ ok: true, texte: v.nouveau ? `Drapeau validé : « ${v.drapeau.titre} ». ${v.total}/${total}` : 'Celui-là, vous l’aviez déjà. Cherchez-en un autre.' });
  };
  const copier = async () => {
    const message = `J’ai trouvé les ${total} drapeaux cachés du site du club CYGNOS (ISGA) ! #CTF #CYGNOS`;
    try { await navigator.clipboard.writeText(message); notifier('Message copié : collez-le où vous voulez.'); } catch { notifier(message, 'alerte'); }
  };

  return (
    <section className="sec chasse" id="chasse" aria-labelledby="t-chasse">
      <Container>
        <div className="tete">
          <h1 className="h2" id="t-chasse">Chasse au flag</h1>
          <p className="chapo">Cinq drapeaux sont cachés dans le site. Ils ressemblent à <code>CYGNOS{'{…}'}</code>. Trouvez-les, saisissez-les ici : la progression reste dans votre navigateur.</p>
        </div>

        <div className="chasse-score" role="group" aria-label="Progression">
          <div className="chasse-jauge" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={faits.length} aria-label="Drapeaux trouvés"><i style={{ width: `${(faits.length / total) * 100}%` }} /></div>
          <b>{faits.length}/{total}</b>
        </div>

        <form className="chasse-form" onSubmit={envoyer} noValidate>
          <label htmlFor="chasse-saisie">Votre drapeau</label>
          <div className="chasse-champ">
            <input id="chasse-saisie" className="form-control" value={saisie} onChange={e => setSaisie(e.target.value)} placeholder="CYGNOS{…}" maxLength={80}
              autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby="chasse-retour" />
            <button type="submit" className="btn btn-primary btn-facette">Valider</button>
          </div>
          <p id="chasse-retour" className={`chasse-retour${retour ? (retour.ok ? ' ok' : ' non') : ''}`} role="status">{retour?.texte}</p>
        </form>

        {reussi && (
          <div className="chasse-bravo" role="status">
            <h2>Bravo, la chasse est terminée !</h2>
            <p>Vous avez trouvé les {total} drapeaux. Parlez-en au bureau du club : on a toujours besoin de gens qui lisent le code source.</p>
            <button type="button" className="btn btn-ligne btn-sm" onClick={copier}>Copier mon message de réussite</button>
          </div>
        )}

        <ol className="chasse-liste">
          {DRAPEAUX.map((d, i) => {
            const fait = faits.includes(d.id);
            return (
              <li key={d.id} className={fait ? 'fait' : undefined}>
                <span className="chasse-num" aria-hidden="true">{fait ? '✓' : i + 1}</span>
                <div>
                  <h3>{fait ? d.titre : `Drapeau ${i + 1}`}</h3>
                  <p>{fait ? 'Trouvé.' : d.indice}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <p className="chasse-bas">Règle du jeu : on explore ce site, rien d’autre. Les attaques contre d’autres sites sont interdites et illégales. {faits.length > 0 && <button type="button" className="chasse-reset" onClick={() => { effacer(); setRetour(null); }}>Recommencer à zéro</button>}</p>
      </Container>
    </section>
  );
}
