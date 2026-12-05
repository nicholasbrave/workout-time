import type { Go } from '../App';
import { sessionsFor, type Store } from '../store';
import { unlockAudio } from '../cues';
import { FitTitle } from '../components/FitTitle';
import { CheckIcon, EditIcon, PlayIcon, PlusIcon } from '../components/Icons';
import { colorName } from '../theme';

export function Home({ store, go }: { store: Store; go: Go }) {
  const { data, setFeatured } = store;
  const w = data.workouts.find((x) => x.id === data.featuredId) ?? data.workouts[0];
  const hist = w ? sessionsFor(data, w.id) : [];
  const best = hist.length ? Math.max(...hist.map((s) => s.rounds)) : null;
  const last = hist.length ? hist[hist.length - 1].rounds : null;
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  const start = () => {
    if (!w) return;
    unlockAudio();
    go({ name: data.cues.countdown ? 'ready' : 'timer', workoutId: w.id });
  };

  return (
    <div className="screen">
      <header style={{ padding: '28px 20px 8px 24px' }} className="col">
        <span style={{ fontSize: 14, fontWeight: 500 }} className="muted">{today}</span>
        <h1 className="page-title">Ready{data.userName ? `, ${data.userName}` : ''}?</h1>
      </header>

      <main className="main">
        {w && (
          <section className="card col" style={{ borderRadius: 32, padding: 24, gap: 18 }}>
            <div className="row between" style={{ alignItems: 'flex-start', gap: 12 }}>
              <FitTitle className="condensed" text={w.name} max={88} min={44} style={{ letterSpacing: -1 }} />
              <span className="chip-outline">{w.capMin}:00</span>
            </div>
            <div className="col" style={{ gap: 6 }}>
              {w.moves.map((m) => (
                <div key={m.id} className="row muted" style={{ gap: 12, fontSize: 18, fontWeight: 600 }}>
                  <span style={{ width: 40, fontSize: 26, fontWeight: 900, fontStretch: '50%', color: 'var(--text)' }}>{m.reps}</span>
                  {m.name}
                </div>
              ))}
            </div>
            <div className="row between" style={{ alignItems: 'baseline', borderTop: '1px solid var(--divider)', paddingTop: 14, fontSize: 14 }}>
              <span className="muted">Best <span className="accent" style={{ fontWeight: 800 }}>{best ?? '–'} rounds</span></span>
              <span className="muted">Last <span style={{ color: 'var(--text)', fontWeight: 800 }}>{last ?? '–'} rounds</span></span>
            </div>
            <button className="btn btn-primary pill-lg" style={{ gap: 10 }} onClick={start}>
              <PlayIcon />Start
            </button>
          </section>
        )}

        <div className="row between" style={{ padding: '8px 8px 0' }}>
          <span className="section-title" style={{ padding: 0 }}>My workouts</span>
          <button className="btn btn-tonal" style={{ height: 40, padding: '0 16px 0 12px', borderRadius: 20, fontSize: 14, gap: 6 }} onClick={() => go({ name: 'builder' })}>
            <PlusIcon />New
          </button>
        </div>

        <ul className="list">
          {data.workouts.map((x) => {
            const on = x.id === w?.id;
            return (
              <li key={x.id} className="list-row" style={{ padding: '0 8px 0 16px', height: 64 }}>
                <button
                  onClick={() => setFeatured(x.id)}
                  aria-pressed={on}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 14, background: 'none', border: 'none', padding: 0, height: '100%', textAlign: 'left' }}
                >
                  <span
                    role="img"
                    aria-label={colorName(x.color)}
                    style={{ width: 24, height: 24, borderRadius: 12, background: x.color, color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
                  >
                    {on && <CheckIcon />}
                  </span>
                  <span className="col">
                    <span style={{ fontSize: 16, fontWeight: 700 }}>{x.name}</span>
                    <span className="muted" style={{ fontSize: 13 }}>
                      {x.capMin}:00 · {x.moves.length} movement{x.moves.length === 1 ? '' : 's'}
                    </span>
                  </span>
                </button>
                <button className="icon-btn muted" aria-label={`Edit ${x.name}`} onClick={() => go({ name: 'builder', workoutId: x.id })}>
                  <EditIcon />
                </button>
              </li>
            );
          })}
        </ul>

        <span className="muted" style={{ fontSize: 12, textAlign: 'center', padding: '12px 0 4px', opacity: 0.7 }}>
          Workout Time · v{__APP_VERSION__}
        </span>
      </main>

    </div>
  );
}
