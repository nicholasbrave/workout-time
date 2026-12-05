import { useEffect, useState } from 'react';
import type { Go } from '../App';
import type { Store } from '../store';
import { beep, holdWakeLock } from '../cues';
import { CloseIcon, SunIcon } from '../components/Icons';

export function GetReady({ store, go, workoutId }: { store: Store; go: Go; workoutId: string }) {
  const { data } = store;
  const w = data.workouts.find((x) => x.id === workoutId);
  const [n, setN] = useState(3);

  useEffect(() => {
    if (n === 0) {
      go({ name: 'timer', workoutId });
      return;
    }
    beep(660, 150);
    const t = setTimeout(() => setN(n - 1), 1000);
    return () => clearTimeout(t);
  }, [n, go, workoutId]);

  useEffect(() => (data.cues.keepScreenOn ? holdWakeLock() : undefined), [data.cues.keepScreenOn]);

  if (!w) return null;
  return (
    <div className="screen padded">
      <header className="row between">
        <button className="icon-btn" aria-label="Cancel" onClick={() => go({ name: 'home' })}><CloseIcon /></button>
        {data.cues.keepScreenOn && (
          <span className="row muted" style={{ gap: 6, fontSize: 12, fontWeight: 600, paddingRight: 8 }}>
            <SunIcon />Screen stays on
          </span>
        )}
      </header>

      <section className="col" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }} className="muted">Get ready</span>
        <span aria-live="assertive" className="accent" style={{ fontSize: 300, lineHeight: 0.9, fontWeight: 900, fontStretch: '30%' }}>
          {Math.max(n, 1)}
        </span>
        <div className="row" style={{ gap: 8, marginTop: 12 }} aria-hidden="true">
          {[3, 2, 1].map((k) => (
            <span key={k} style={{ width: 40, height: 6, borderRadius: 3, background: n <= k ? 'var(--accent)' : 'var(--divider)' }} />
          ))}
        </div>
      </section>

      <section className="card col" style={{ padding: '18px 20px', gap: 6 }}>
        <div className="row between" style={{ alignItems: 'baseline' }}>
          <span style={{ fontSize: 22, fontWeight: 900, fontStretch: '50%', letterSpacing: 0.5 }}>{w.name}</span>
          <span className="muted" style={{ fontSize: 14, fontWeight: 700 }}>{w.capMin}:00 AMRAP</span>
        </div>
        <span className="muted" style={{ fontSize: 15 }}>
          {w.moves.map((m) => `${m.reps} ${m.name.toLowerCase()}`).join(' · ')}
        </span>
      </section>

      <button className="btn btn-tonal" style={{ marginTop: 12, height: 56, borderRadius: 28, fontSize: 16 }} onClick={() => go({ name: 'timer', workoutId })}>
        Skip countdown
      </button>
    </div>
  );
}
