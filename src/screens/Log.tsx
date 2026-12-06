import { useEffect, useState } from 'react';
import type { Go } from '../App';
import { fmtTime, sessionsFor, type Session, type Store } from '../store';
import { SwipeRow } from '../components/SwipeRow';
import { Backup } from '../components/Backup';
import { accentVars } from '../theme';
import { ChevronDown, PlusIcon } from '../components/Icons';

const RANGES = { '1M': 31, '3M': 92, All: Infinity } as const;
type Range = keyof typeof RANGES;

const W = 318;
const H = 140;

export function Log({ store, go, workoutId }: { store: Store; go: Go; workoutId?: string }) {
  const { data, deleteSession, restoreSession } = store;
  const [selId, setSelId] = useState(workoutId ?? data.featuredId);
  const [range, setRange] = useState<Range>('3M');
  const [undo, setUndo] = useState<Session | null>(null); // last deleted session, offered back for a few seconds

  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(t);
  }, [undo]);

  const remove = (s: Session) => {
    deleteSession(s.id);
    setUndo(s);
  };
  const w = data.workouts.find((x) => x.id === selId) ?? data.workouts[0];

  const all = w ? sessionsFor(data, w.id) : [];
  const cutoff = Date.now() - RANGES[range] * 864e5;
  const shown = all.filter((s) => new Date(s.date).getTime() >= cutoff);

  const best = all.length ? Math.max(...all.map((s) => s.rounds)) : 0;
  const prId = all.find((s) => s.rounds === best && best > 0)?.id;
  const delta = shown.length > 1 ? shown[shown.length - 1].rounds - shown[0].rounds : 0;

  // Chart scale: pad one round above and below the data.
  const vals = shown.map((s) => s.rounds);
  const lo = vals.length ? Math.min(...vals) - 1 : 0;
  const hi = vals.length ? Math.max(...vals) + 1 : 1;
  const span = Math.max(1, hi - lo);
  const pts = vals.map((v, i) => [
    Math.round(30 + (vals.length > 1 ? i * ((W - 42) / (vals.length - 1)) : (W - 42) / 2)),
    Math.round(120 - ((v - lo) / span) * 100),
  ]);
  const last = pts[pts.length - 1];
  const mid = Math.round((lo + hi) / 2);

  const fmtDate = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString(undefined, o);

  return (
    <div className="screen" style={w ? accentVars(w.color) : undefined}>
      <header className="col" style={{ padding: '28px 24px 8px', gap: 2 }}>
        <div className="row between" style={{ gap: 12 }}>
          <h1 className="page-title">Progress</h1>
          {w && (
            <button
              className="btn btn-tonal"
              style={{ height: 40, padding: '0 16px 0 12px', borderRadius: 20, fontSize: 14, gap: 6 }}
              onClick={() => go({ name: 'entry', workoutId: w.id })}
            >
              <PlusIcon />Add
            </button>
          )}
        </div>
        <label style={{ position: 'relative', alignSelf: 'flex-start', marginTop: 8 }}>
          <span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Workout</span>
          <select
            value={w?.id}
            onChange={(e) => setSelId(e.target.value)}
            style={{ appearance: 'none', height: 36, padding: '0 34px 0 14px', borderRadius: 10, border: '1px solid var(--outline)', background: 'var(--bg)', fontSize: 14, fontWeight: 700 }}
          >
            {data.workouts.map((x) => {
              const n = data.sessions.filter((s) => s.workoutId === x.id).length;
              return (
                <option key={x.id} value={x.id}>
                  {x.name} · {n} session{n === 1 ? '' : 's'}
                </option>
              );
            })}
          </select>
          <span style={{ position: 'absolute', right: 10, top: 9, pointerEvents: 'none', display: 'flex' }}><ChevronDown /></span>
        </label>
      </header>

      <main className="main" style={{ paddingTop: 12 }}>
        <section className="card col" style={{ borderRadius: 28, padding: 18, gap: 12 }}>
          <div className="row between" style={{ alignItems: 'flex-start', gap: 8 }}>
            <div className="col">
              <span className="accent" style={{ fontSize: 40, lineHeight: 1, fontWeight: 900, fontStretch: '45%' }}>
                {shown.length > 1 ? `${delta >= 0 ? '+' : ''}${delta} round${Math.abs(delta) === 1 ? '' : 's'}` : shown.length ? `${shown[0].rounds} rounds` : '– rounds'}
              </span>
              <span className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                {shown.length ? `since ${fmtDate(shown[0].date, { month: 'short', day: 'numeric' })}` : 'No sessions in this range'}
              </span>
            </div>
            <div role="group" aria-label="Range" className="segmented">
              {(Object.keys(RANGES) as Range[]).map((r) => (
                <button key={r} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>
              ))}
            </div>
          </div>
          <svg
            width="100%"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={vals.length ? `Rounds per session, from ${vals[0]} to ${vals[vals.length - 1]} over ${vals.length} sessions` : 'No data'}
          >
            {[20, 70, 120].map((y) => <line key={y} x1="0" y1={y} x2={W} y2={y} stroke="var(--divider)" strokeWidth="1" />)}
            {vals.length > 0 && (
              <>
                <text x="0" y="16" fill="var(--outline)" fontSize="11">{hi}</text>
                <text x="0" y="66" fill="var(--outline)" fontSize="11">{mid}</text>
                <text x="0" y="116" fill="var(--outline)" fontSize="11">{lo}</text>
                <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={last[0]} cy={last[1]} r="8" fill="var(--accent)" stroke="var(--surface)" strokeWidth="3" />
              </>
            )}
          </svg>
        </section>

        <span className="section-title">History</span>
        <ul className="list">
          {all.length === 0 && <li className="muted" style={{ padding: '8px 8px' }}>No sessions yet. Finish a workout or tap Add to log one.</li>}
          {[...all].reverse().map((s) => {
            const pr = s.id === prId;
            const avg = s.splits.length ? s.splits.reduce((a, b) => a + b, 0) / s.splits.length : 0;
            return (
              <SwipeRow key={s.id} label={`${s.rounds} rounds on ${fmtDate(s.date, { month: 'short', day: 'numeric' })}`} onDelete={() => remove(s)}>
                <button
                  className="list-row press"
                  style={{ width: '100%', border: 'none', padding: '12px 16px', minHeight: 48, textAlign: 'left' }}
                  onClick={() => go({ name: 'summary', sessionId: s.id })}
                >
                  <span className="col" style={{ width: 44, alignItems: 'center' }}>
                    <span className="muted" style={{ fontSize: 12, fontWeight: 700 }}>{fmtDate(s.date, { month: 'short' }).toUpperCase()}</span>
                    <span style={{ fontSize: 20, fontWeight: 800, lineHeight: 1 }}>{fmtDate(s.date, { day: 'numeric' })}</span>
                  </span>
                  <span className="col" style={{ flex: 1, gap: 2 }}>
                    <span style={{ fontSize: 22, fontWeight: 900, fontStretch: '50%' }}>{s.rounds} rounds</span>
                    <span className="muted" style={{ fontSize: 12 }}>{s.notes || (s.splits.length ? `Avg round ${fmtTime(avg)}` : '')}</span>
                  </span>
                  {pr && <span className="tag" style={{ background: 'var(--accent)', color: 'var(--ink)' }}>PR</span>}
                </button>
              </SwipeRow>
            );
          })}
        </ul>
        {all.length > 0 && <span className="muted" style={{ fontSize: 12, textAlign: 'center', padding: '4px 0 8px' }}>Swipe left on a session to delete it</span>}
        <Backup store={store} />
      </main>

      {undo && (
        <div role="status" className="toast">
          <span>Session deleted</span>
          <button
            onClick={() => {
              restoreSession(undo);
              setUndo(null);
            }}
          >
            Undo
          </button>
        </div>
      )}

    </div>
  );
}
