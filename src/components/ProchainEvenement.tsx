import { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import type { EvenementListe } from '@/lib/types';
import { aujourdhuiMaroc } from '@/lib/dates';
import { telechargerIcs } from '@/lib/ics';
import { PAGES } from '@/lib/pages';

const dateFr = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Temps restant avant le début de la journée de l'événement (heure du Maroc, UTC+1). */
function reste(iso: string, maintenant: number) {
  const ms = new Date(`${iso}T00:00:00+01:00`).getTime() - maintenant;
  if (ms <= 0) return null;
  const min = Math.floor(ms / 60000);
  return { j: Math.floor(min / 1440), h: Math.floor((min % 1440) / 60), m: min % 60 };
}

/** Bandeau de l'accueil : le prochain événement daté, un compte à rebours et le bouton « Ajouter à mon calendrier ». Rien ne s'affiche s'il n'y en a pas. */
export default function ProchainEvenement({ evenements }: { evenements: EvenementListe[] }) {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 30000); return () => clearInterval(t); }, []);
  const aujourdhui = aujourdhuiMaroc();
  const prochain = evenements.filter(e => e.date && e.date >= aujourdhui).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!prochain) return null;
  const r = reste(prochain.date, maintenant);
  const cestAujourdhui = prochain.date === aujourdhui;
  return (
    <section className="prochain" aria-labelledby="t-prochain">
      <Container>
        <div className="prochain-carte">
          <div className="prochain-texte">
            <p className="prochain-etiquette" id="t-prochain">Prochain événement</p>
            <h2>{prochain.titre}</h2>
            <p className="prochain-quand">{dateFr(prochain.date)}{prochain.lieu ? ` · ${prochain.lieu}` : ''}</p>
          </div>
          <div className="prochain-compte" role="timer" aria-label="Temps restant">
            {cestAujourdhui ? <b className="prochain-jour">C’est aujourd’hui !</b> : r ? (
              <>
                <span><b>{r.j}</b> j</span><span><b>{String(r.h).padStart(2, '0')}</b> h</span><span><b>{String(r.m).padStart(2, '0')}</b> min</span>
              </>
            ) : null}
          </div>
          <div className="prochain-actions">
            <button type="button" className="btn btn-primary btn-facette btn-sm" onClick={() => telechargerIcs(prochain)}>Ajouter à mon calendrier</button>
            <Link className="btn btn-ligne btn-sm" to={PAGES.evenements[0]}>Tous les événements</Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
