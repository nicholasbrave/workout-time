import { useState } from 'react';
import type { Go } from '../App';
import { newWorkout, uid, type Cues, type Store, type Workout } from '../store';
import { accentVars, colorName, PALETTE } from '../theme';
import { ArrowUp, BackIcon, CheckIcon, CloseIcon, MinusIcon, PlusIcon } from '../components/Icons';

const CUE_DEFS: { key: keyof Cues; label: string; hint: string }[] = [
  { key: 'countdown', label: '3-2-1 countdown', hint: 'Beeps before the clock starts' },
  { key: 'timeAlerts', label: 'Time alerts', hint: 'Beep at halfway and the last minute' },
  { key: 'roundSound', label: 'Sound each round', hint: 'Ding when you tap +1 round' },
  { key: 'vibrate', label: 'Vibrate each round', hint: 'Buzz when you tap +1 round' },
  { key: 'keepScreenOn', label: 'Keep screen on', hint: 'For the whole workout' },
];

export function Builder({ store, go, workoutId }: { store: Store; go: Go; workoutId?: string }) {
  const { data, saveWorkout, setCues, setFeatured } = store;
  const [draft, setDraft] = useState<Workout>(
    () => structuredClone(data.workouts.find((w) => w.id === workoutId)) ?? newWorkout(),
  );
  const [cues, setLocalCues] = useState<Cues>(data.cues);

  const set = (patch: Partial<Workout>) => setDraft((d) => ({ ...d, ...patch }));
  const setMove = (i: number, patch: Partial<Workout['moves'][number]>) =>
    set({ moves: draft.moves.map((m, k) => (k === i ? { ...m, ...patch } : m)) });
  const moveUp = (i: number) => {
    if (i === 0) return;
    const next = draft.moves.slice();
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    set({ moves: next });
  };

  const canSave = draft.name.trim() !== '' && draft.moves.some((m) => m.name.trim() && m.reps > 0);
  const save = () => {
    if (!canSave) return;
    saveWorkout({
      ...draft,
      name: draft.name.trim(),
      moves: draft.moves.filter((m) => m.name.trim() && m.reps > 0),
    });
    setCues(cues);
    setFeatured(draft.id);
    go({ name: 'home' });
  };

  return (
    <div className="screen" style={accentVars(draft.color)}>
      <header className="row" style={{ gap: 4, padding: '24px 12px 8px' }}>
        <button className="icon-btn" aria-label="Back" onClick={() => go({ name: 'home' })}><BackIcon /></button>
        <h1 style={{ flex: 1, margin: 0, fontSize: 22, fontWeight: 700 }}>{workoutId ? 'Edit workout' : 'New workout'}</h1>
        <button className="btn btn-primary pill-sm" style={{ padding: '0 20px', opacity: canSave ? 1 : 0.5 }} disabled={!canSave} onClick={save}>
          Save
        </button>
      </header>

      <main className="main" style={{ gap: 16, padding: '8px 16px 24px' }}>
        <label className="col" style={{ gap: 6 }}>
          <span className="label">Name</span>
          <input className="field" type="text" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        </label>

        <section className="card row between" style={{ padding: '12px 12px 12px 20px' }}>
          <div className="col">
            <span className="label" style={{ padding: 0 }}>Time cap</span>
            <span className="condensed tabular" style={{ fontSize: 48, lineHeight: 1 }}>{draft.capMin}:00</span>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-tonal round-btn" aria-label="One minute less" onClick={() => set({ capMin: Math.max(1, draft.capMin - 1) })}><MinusIcon /></button>
            <button className="btn btn-tonal round-btn" aria-label="One minute more" onClick={() => set({ capMin: Math.min(60, draft.capMin + 1) })}><PlusIcon size={22} /></button>
          </div>
        </section>

        <section className="card row between" style={{ padding: '14px 16px 14px 20px', gap: 8 }}>
          <div className="col" style={{ gap: 2 }}>
            <span className="label" style={{ padding: 0 }}>Accent color</span>
            <span className="accent" style={{ fontSize: 16, fontWeight: 700 }}>{colorName(draft.color)}</span>
          </div>
          <div role="group" aria-label="Accent color" className="row" style={{ gap: 6 }}>
            {PALETTE.map((p) => {
              const on = p.hex === draft.color;
              return (
                <button
                  key={p.hex}
                  aria-pressed={on}
                  aria-label={p.name}
                  onClick={() => set({ color: p.hex })}
                  style={{ width: 48, height: 48, borderRadius: 24, border: `2px solid ${on ? 'var(--text)' : 'transparent'}`, background: 'transparent', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <span style={{ width: 36, height: 36, borderRadius: 18, background: p.hex, color: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <CheckIcon size={18} sw={3.2} />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="col" style={{ gap: 4 }}>
          <span className="label" style={{ padding: '0 4px 4px' }}>Each round</span>
          {draft.moves.map((m, i) => (
            <div key={m.id} className="list-row" style={{ gap: 8, padding: '0 4px 0 4px', height: 56 }}>
              <button className="icon-btn muted" style={{ width: 40 }} aria-label={`Move ${m.name || 'movement'} up`} disabled={i === 0} onClick={() => moveUp(i)}>
                <span style={{ opacity: i === 0 ? 0.3 : 1, display: 'flex' }}><ArrowUp /></span>
              </button>
              <input
                aria-label={`Reps of ${m.name || 'movement'}`}
                inputMode="numeric"
                value={m.reps || ''}
                onChange={(e) => setMove(i, { reps: Math.min(999, parseInt(e.target.value.replace(/\D/g, '') || '0', 10)) })}
                style={{ width: 48, height: 36, borderRadius: 10, background: 'var(--surface-2)', border: 'none', textAlign: 'center', fontSize: 20, fontWeight: 900, fontStretch: '50%', flex: 'none' }}
              />
              <input
                aria-label="Movement name"
                value={m.name}
                placeholder="Movement"
                onChange={(e) => setMove(i, { name: e.target.value })}
                style={{ flex: 1, minWidth: 0, height: 40, background: 'transparent', border: 'none', fontSize: 16, fontWeight: 600, padding: '0 4px' }}
              />
              <button className="icon-btn muted" aria-label={`Remove ${m.name || 'movement'}`} onClick={() => set({ moves: draft.moves.filter((_, k) => k !== i) })}>
                <CloseIcon size={20} />
              </button>
            </div>
          ))}
          <button
            className="btn"
            style={{ height: 52, borderRadius: 16, border: '1px dashed var(--outline)', background: 'transparent', color: 'var(--text)', fontSize: 15, marginTop: 4 }}
            onClick={() => set({ moves: [...draft.moves, { id: uid(), reps: 10, name: '' }] })}
          >
            <PlusIcon />Add movement
          </button>
        </section>

        <section className="card col" style={{ padding: '4px 0' }}>
          {CUE_DEFS.map((c) => {
            const on = cues[c.key] ?? true; // settings saved before a cue existed count as on
            return (
            <div key={c.key} className="row" style={{ gap: 12, padding: '10px 16px 10px 20px', minHeight: 52 }}>
              <div className="col" style={{ flex: 1, gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{c.label}</span>
                <span className="muted" style={{ fontSize: 12 }}>{c.hint}</span>
              </div>
              <button
                role="switch"
                className="switch"
                aria-checked={on}
                aria-label={c.label}
                onClick={() => setLocalCues({ ...cues, [c.key]: !on })}
              >
                <span className="thumb" />
              </button>
            </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
