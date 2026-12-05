import matches from '../../data/matches.json';
import club from '../../data/club.json';
import MatchCard from '../../components/match/MatchCard/MatchCard.jsx';
import Badge from '../../components/ui/Badge/Badge.jsx';
import RecentForm from '../../components/match/RecentForm/RecentForm.jsx';
import { resultOutcome } from '../../utils/dates.js';
import styles from './Results.module.css';

export default function Results() {
  const played = matches
    .filter(m => m.status === 'played')
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const league = played.filter(m => m.competition !== 'Copa del Rei');
  const cup = played.filter(m => m.competition === 'Copa del Rei');

  const totals = league.reduce((acc, m) => {
    const o = resultOutcome(m);
    if (o) acc[o]++;
    return acc;
  }, { win: 0, draw: 0, loss: 0 });

  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.head}>
        <Badge variant="primary">{club.competition} · {club.group}</Badge>
        <h1 className={styles.title}>Resultats</h1>
        <p className={styles.sub}>Temporada {club.season}</p>
      </header>

      <div className={styles.stats}>
        <Stat label="Jugats (lliga)" value={league.length} />
        <Stat label="Victòries" value={totals.win} tone="win" />
        <Stat label="Empats" value={totals.draw} tone="draw" />
        <Stat label="Derrotes" value={totals.loss} tone="loss" />
      </div>

      {cup.length > 0 && (
        <section className={styles.cup} aria-labelledby="copa">
          <h2 id="copa">🏆 Copa del Rei</h2>
          <p>
            El Reus FC Reddis és a <strong>setzens de final</strong> després d'eliminar el Barakaldo CF als penals
            i el Racing de Santander (3-1). Els setzens es juguen entre el 15 i el 17 de desembre contra un rival
            de Primera Divisió, pendent del sorteig.
          </p>
          <div className={styles.list}>{cup.map(m => <MatchCard key={m.id} match={m} />)}</div>
        </section>
      )}

      <div className={styles.form}>
        <RecentForm matches={matches} count={5} label="Últims 5 partits" />
      </div>

      {played.length === 0
        ? <p className={styles.empty}>Encara no hi ha resultats.</p>
        : <><h2 className={styles.h2}>Lliga</h2><div className={styles.list}>{league.map(m => <MatchCard key={m.id} match={m} />)}</div></>}
    </main>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`${styles.stat} ${tone ? styles[tone] : ''}`}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
