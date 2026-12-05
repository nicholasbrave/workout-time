import { useState } from 'react';
import type { Go } from '../App';
import { repsPerRound, sessionsFor, uid, type Store } from '../store';
import { accentVars } from '../theme';
import { BackIcon, ChevronDown, MinusIcon, PlusIcon } from '../components/Icons';

/** yyyy-mm-dd in local time, for <input type="date">. */
const localDay = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Log a result by hand: a workout done without the timer, or one done elsewhere. */
export function Entry({ store, go, workoutId }: { store: Store; go: Go; workoutId?: string }) {
  const { data, addSession } = store;
  const first = data.workouts.find((w) => w.id === (workoutId ?? data.featuredId)) ?? data.workouts[0];
  const lastRounds = (id: string) => {
    const list = sessionsFor(data, id);
    return list.length ? list[list.length - 1].rounds : 0;
  };

  const [wid, setWid] = useState(first?.id ?? '');
  const [day, setDay] = useState(localDay(new Date()));
  const [rounds, setRounds] = useState(() => (first ? lastRounds(first.id) : 0));
  const [notes, setNotes] = useState('');

  const w = data.workouts.find((x) => x.id === wid);
  const today = localDay(new Date());
  const canSave = !!w && rounds >= 0 && day !== '' && day <= today;

  const back = () => go({ name: 'log', workoutId: wid || undefined });

  const save = () => {
    if (!w || !canSave) return;
    // Today: now. Another day: midday, so it sorts within that day and time zones don't shift the date.
    const date = day === today ? new Date() : new Date(`${day}T12:00:00`);
    addSession({
      id: uid(),
      workoutId: w.id,
      date: date.toISOString(),
      capSec: w.capMin * 60,
      rounds,
      splits: [],
      repsPerRound: repsPerRound(w),
      notes: notes.trim(),
    });
    back();
  };

  if (!w) {
    return (
      <div className="screen padded">
        <p className="muted">Create a workout first, then you can log results for it.</p>
        <button className="btn btn-tonal pill-md" onClick={() => go({ name: 'home' })}>Back</button>
      </div>
    );
  }

  return (
    <div className="screen" style={accentVars(w.color)}>
      <header className="row" style={{ gap: 4, padding: '24px 12px 8px' }}>
        <button className="icon-btn" aria-label="Back" onClick={back}><BackIcon /></button>
        <h1 style={{ flex: 1, margin: 0, fontSize: 22, fontWeight: 700 }}>Add result</h1>
        <button className="btn btn-primary pill-sm" style={{ padding: '0 20px', opacity: canSave ? 1 : 0.5 }} disabled={!canSave} onClick={save}>
          Save
        </button>
      </header>

      <main className="main" style={{ gap: 16, padding: '8px 16px 24px' }}>
        <label className="col" style={{ gap: 6 }}>
          <span className="label">Workout</span>
          <span style={{ position: 'relative' }}>
            <select
              className="field"
              style={{ appearance: 'none', paddingRight: 40 }}
              value={wid}
              onChange={(e) => {
                setWid(e.target.value);
                setRounds(lastRounds(e.target.value));
              }}
            >
              {data.workouts.map((x) => (
                <option key={x.id} value={x.id}>{x.name} · {x.capMin}:00</option>
              ))}
            </select>
            <span style={{ position: 'absolute', right: 14, top: 17, pointerEvents: 'none', display: 'flex' }}><ChevronDown /></span>
          </span>
        </label>

        <label className="col" style={{ gap: 6 }}>
          <span className="label">Date</span>
          <input className="field" type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} />
        </label>

        <section className="card row between" style={{ padding: '12px 12px 12px 20px' }}>
          <label className="col">
            <span className="label" style={{ padding: 0 }}>Rounds</span>
            <input
              className="condensed tabular accent rounds-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={999}
              value={rounds}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setRounds(Math.max(0, Math.min(999, Math.floor(Number(e.target.value) || 0))))}
            />
          </label>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-tonal round-btn" aria-label="One round less" onClick={() => setRounds((r) => Math.max(0, r - 1))}><MinusIcon /></button>
            <button className="btn btn-tonal round-btn" aria-label="One round more" onClick={() => setRounds((r) => Math.min(999, r + 1))}><PlusIcon size={22} /></button>
          </div>
        </section>

        <label className="col" style={{ gap: 6 }}>
          <span className="label">Notes</span>
          <input
            className="field"
            style={{ fontSize: 16, fontWeight: 400 }}
            type="text"
            placeholder="Optional, e.g. scaled to ring rows"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </main>
    </div>
  );
}
