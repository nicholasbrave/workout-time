import { useState } from 'react';
import type { Go } from '../App';
import { fmtTime, sessionsFor, type Store } from '../store';
import { CheckIcon } from '../components/Icons';

export function Summary({ store, go, sessionId, justSaved }: { store: Store; go: Go; sessionId: string; justSaved?: boolean }) {
  const { data, updateSession, deleteSession } = store;
  const [sel, setSel] = useState<number | null>(null); // selected round index
  const s = data.sessions.find((x) => x.id === sessionId);
  if (!s) return null;
  const w = data.workouts.find((x) => x.id === s.workoutId);

  const earlier = sessionsFor(data, s.workoutId).filter((x) => x.id !== s.id && x.date < s.date);
  const prevBest = earlier.length ? Math.max(...earlier.map((x) => x.rounds)) : null;
  const isPR = s.rounds > 0 && (prevBest === null || s.rounds > prevBest);

  const avg = s.splits.length ? s.splits.reduce((a, b) => a + b, 0) / s.splits.length : 0;
  const fastest = s.splits.length ? Math.min(...s.splits) : 0;
  const slowest = s.splits.length ? Math.max(...s.splits) : 0;
  const lo = fastest * 0.7;
  const barH = (x: number) => Math.max(6, Math.round(((x - lo) / Math.max(1, slowest - lo)) * 64));

  return (
    <div className="screen padded">
      <header className="row" style={{ justifyContent: 'center' }}>
        {justSaved ? (
          <span role="status" className="row muted" style={{ height: 32, padding: '0 12px 0 8px', borderRadius: 16, background: 'var(--surface)', gap: 6, fontSize: 13, fontWeight: 700 }}>
            <span className="accent" style={{ display: 'flex' }}><CheckIcon size={18} sw={2.8} /></span>Saved to log
          </span>
        ) : (
          <time dateTime={s.date} className="row muted" style={{ height: 32, padding: '0 12px', borderRadius: 16, background: 'var(--surface)', fontSize: 13, fontWeight: 700 }}>
            {new Date(s.date).toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              ...(new Date(s.date).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }),
            })}
          </time>
        )}
      </header>

      <section className="col" style={{ alignItems: 'center', gap: 4, padding: '20px 0 22px' }}>
        <span className="overline">{w?.name ?? 'Workout'} · {fmtTime(s.capSec)}</span>
        <span className="accent" style={{ fontSize: 168, lineHeight: 0.9, fontWeight: 900, fontStretch: '30%', letterSpacing: -2 }}>{s.rounds}</span>
        <span style={{ fontSize: 20, fontWeight: 800 }}>round{s.rounds === 1 ? '' : 's'}</span>
        {isPR && (
          <span className="accent" style={{ marginTop: 8, border: '1px solid var(--accent)', fontSize: 12, fontWeight: 800, letterSpacing: 1, padding: '5px 12px', borderRadius: 14 }}>
            NEW PR{prevBest !== null ? ` · was ${prevBest}` : ''}
          </span>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {[
          [String(s.rounds * s.repsPerRound), 'Total reps'],
          [s.splits.length ? fmtTime(avg) : '–', 'Avg round'],
          [s.splits.length ? fmtTime(fastest) : '–', 'Fastest'],
        ].map(([v, l]) => (
          <div key={l} className="col" style={{ background: 'var(--surface)', borderRadius: 20, padding: 14, gap: 2 }}>
            <span style={{ fontSize: 28, fontWeight: 900, fontStretch: '50%' }}>{v}</span>
            <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>{l}</span>
          </div>
        ))}
      </div>

      {s.splits.length > 0 && (
        <section className="card col" style={{ padding: '14px 16px', marginTop: 8, gap: 10 }}>
          <div className="row between" style={{ fontSize: 13, fontWeight: 700 }}>
            <span className="muted">Round splits</span>
            <span aria-live="polite" className="tabular">
              {sel !== null ? <>Round {sel + 1} · <span className="accent">{fmtTime(s.splits[sel])}</span></> : <span className="muted">Tap a bar</span>}
            </span>
          </div>
          <div className="row" role="group" aria-label="Round splits" style={{ alignItems: 'flex-end', gap: 4, height: 64 }}>
            {s.splits.map((x, i) => (
              <button
                key={i}
                className="bar-btn"
                aria-label={`Round ${i + 1}: ${fmtTime(x)}`}
                aria-pressed={sel === i}
                onClick={() => setSel(sel === i ? null : i)}
              >
                <span style={{ height: barH(x), background: sel === i ? 'var(--text)' : x === fastest ? 'var(--accent)' : 'var(--bar)' }} />
              </button>
            ))}
          </div>
          <ol className="split-list">
            {s.splits.map((x, i) => (
              <li key={i} aria-current={sel === i || undefined}>
                <button onClick={() => setSel(sel === i ? null : i)}>
                  <span className="muted">Round {i + 1}</span>
                  <span className="tabular" style={{ fontWeight: 800, color: x === fastest ? 'var(--accent)' : undefined }}>
                    {fmtTime(x)}
                    {x === fastest && <span className="muted" style={{ fontSize: 11, marginLeft: 6 }}>FASTEST</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <label className="col" style={{ gap: 6, marginTop: 12 }}>
        <span className="label">Notes</span>
        <input
          className="field"
          style={{ height: 48, fontSize: 16, fontWeight: 400 }}
          type="text"
          placeholder="How did it feel?"
          value={s.notes}
          onChange={(e) => updateSession(s.id, { notes: e.target.value })}
        />
      </label>

      <div className="spacer" style={{ minHeight: 16 }} />

      <div className="row" style={{ gap: 12 }}>
        <button
          className="btn btn-text"
          style={{ height: 60, padding: '0 20px', borderRadius: 30, fontSize: 15 }}
          onClick={() => {
            if (confirm('Delete this result?')) {
              deleteSession(s.id);
              go({ name: 'home' });
            }
          }}
        >
          Delete
        </button>
        <button className="btn btn-primary" style={{ flex: 1, height: 60, borderRadius: 30, fontSize: 18 }} onClick={() => go({ name: 'log', workoutId: s.workoutId })}>
          Done
        </button>
      </div>
    </div>
  );
}
