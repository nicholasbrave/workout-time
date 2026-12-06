import { useEffect, useRef, useState } from 'react';
import type { Go } from '../App';
import { fmtTime, repsPerRound, uid, type Store } from '../store';
import { beep, holdWakeLock, roundSound, vibrate } from '../cues';
import { CloseIcon, PauseIcon, PlayIcon, UndoIcon } from '../components/Icons';

/** Elapsed-time clock that survives re-renders and background tabs (uses wall time, not tick counts). */
function useClock(capSec: number) {
  const [acc, setAcc] = useState(0); // ms accumulated while paused
  const [since, setSince] = useState<number | null>(() => performance.now());
  const [, force] = useState(0);

  useEffect(() => {
    if (since === null) return;
    const t = setInterval(() => force((x) => x + 1), 200);
    return () => clearInterval(t);
  }, [since]);

  const raw = acc + (since !== null ? performance.now() - since : 0);
  const elapsed = Math.min(capSec, raw / 1000);
  const finished = elapsed >= capSec;

  useEffect(() => {
    if (finished && since !== null) {
      setAcc(capSec * 1000);
      setSince(null);
    }
  }, [finished, since, capSec]);

  const toggle = () => {
    if (finished) return;
    if (since === null) setSince(performance.now());
    else {
      setAcc(raw);
      setSince(null);
    }
  };
  return { elapsed, running: since !== null && !finished, finished, toggle };
}

export function Timer({ store, go, workoutId }: { store: Store; go: Go; workoutId: string }) {
  const { data, addSession } = store;
  const w = data.workouts.find((x) => x.id === workoutId)!;
  const capSec = w.capMin * 60;
  const { elapsed, running, finished, toggle } = useClock(capSec);
  const [marks, setMarks] = useState<number[]>([]); // elapsed seconds at each completed round
  const savedId = useRef<string | null>(null);
  const alerts = useRef({ half: false, lastMin: false });
  const cues = data.cues;

  const [pulse, setPulse] = useState(0); // bumps on each +1 to replay the flash animation

  const splits = marks.map((m, i) => m - (i ? marks[i - 1] : 0));
  const remaining = capSec - elapsed;
  const roundElapsed = elapsed - (marks.length ? marks[marks.length - 1] : 0);

  // Time alerts: halfway, final minute, time's up.
  useEffect(() => {
    if (!cues.timeAlerts) return;
    if (!alerts.current.half && elapsed >= capSec / 2 && capSec >= 120) {
      alerts.current.half = true;
      beep(880, 200);
    }
    if (!alerts.current.lastMin && remaining <= 60 && capSec > 60) {
      alerts.current.lastMin = true;
      beep(880, 150);
      setTimeout(() => beep(880, 150), 250);
    }
  }, [elapsed, remaining, capSec, cues.timeAlerts]);

  useEffect(() => (cues.keepScreenOn ? holdWakeLock() : undefined), [cues.keepScreenOn]);

  const save = () => {
    if (savedId.current) return savedId.current;
    const id = uid();
    savedId.current = id;
    addSession({
      id,
      workoutId,
      date: new Date().toISOString(),
      capSec,
      rounds: marks.length,
      splits: splits.map((s) => Math.round(s)),
      repsPerRound: repsPerRound(w),
      notes: '',
    });
    return id;
  };

  // Time's up: long beep, buzz, save.
  useEffect(() => {
    if (!finished) return;
    beep(1200, 900, 0.3);
    vibrate([300, 100, 300]);
    save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const addRound = () => {
    if (finished) return;
    if (cues.roundSound !== false) roundSound();
    if (cues.vibrate) vibrate(80);
    setMarks((m) => [...m, elapsed]);
    setPulse((p) => p + 1);
  };
  const undo = () => setMarks((m) => m.slice(0, -1));
  const finish = () => go({ name: 'summary', sessionId: save(), justSaved: true });
  const quit = () => {
    if (marks.length === 0 || confirm('End this workout without saving?')) go({ name: 'home' });
  };

  const avg = splits.length ? splits.reduce((a, b) => a + b, 0) / splits.length : 0;

  return (
    <div className="screen padded">
      <header className="row between">
        <button className="icon-btn" aria-label="End workout" onClick={finished ? finish : quit}><CloseIcon /></button>
        <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: 1.5 }}>{w.name}</span>
        <button className="btn btn-tonal pill-sm" onClick={finish}>Finish</button>
      </header>

      <section className="col" style={{ alignItems: 'center', marginTop: 8 }}>
        <span className="overline">{finished ? 'Time' : running ? 'Remaining' : 'Paused'}</span>
        <span className="tabular" role="timer" style={{ fontSize: 148, lineHeight: 0.95, fontWeight: 900, fontStretch: '30%', letterSpacing: -2 }}>
          {fmtTime(Math.ceil(remaining))}
        </span>
        {!finished && (
          <span className="muted tabular" style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>
            Round {marks.length + 1} · <span style={{ color: 'var(--text)' }}>{fmtTime(Math.floor(roundElapsed))}</span>
          </span>
        )}
        <div style={{ width: '100%', height: 8, borderRadius: 4, background: 'var(--surface-2)', marginTop: 12, overflow: 'hidden' }} aria-hidden="true">
          <div style={{ height: 8, borderRadius: 4, background: 'var(--accent)', width: `${(elapsed / capSec) * 100}%` }} />
        </div>
      </section>

      <section className="row between" style={{ alignItems: 'flex-end', marginTop: 24, padding: '0 4px' }}>
        <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
          <span key={marks.length} className={`accent${pulse ? ' pop' : ''}`} aria-live="polite" style={{ fontSize: 120, lineHeight: 0.85, fontWeight: 900, fontStretch: '30%' }}>{marks.length}</span>
          <span className="muted" style={{ fontSize: 18, fontWeight: 700 }}>rounds</span>
        </div>
        <div className="col" style={{ alignItems: 'flex-end', gap: 4, paddingBottom: 6, fontSize: 14 }}>
          <span className="muted">Last <b style={{ color: 'var(--text)', fontWeight: 800 }}>{splits.length ? fmtTime(splits[splits.length - 1]) : '–'}</b></span>
          <span className="muted">Avg <b style={{ color: 'var(--text)', fontWeight: 800 }}>{splits.length ? fmtTime(avg) : '–'}</b></span>
        </div>
      </section>

      <p className="muted" style={{ margin: '16px 4px 0', fontSize: 15 }}>
        {w.moves.map((m) => `${m.reps} ${m.name.toLowerCase()}`).join(' · ')}
      </p>

      {/* Fixed gap; the big button grows to fill the rest, so the space above it never varies. */}

      {finished ? (
        <button className="btn btn-primary col" style={{ flex: 1, minHeight: 200, marginTop: 20, borderRadius: 40, gap: 4, width: '100%' }} onClick={finish}>
          <span className="condensed" style={{ fontSize: 56 }}>TIME!</span>
          <span style={{ fontSize: 17, fontWeight: 700 }}>Saved · see results</span>
        </button>
      ) : (
        <div className="col" style={{ gap: 12, flex: 1, marginTop: 20 }}>
          <div className="row" style={{ gap: 12 }}>
            <button className="btn btn-tonal pill-md" style={{ flex: 1 }} onClick={undo} disabled={!marks.length}>
              <UndoIcon />Undo
            </button>
            <button className="btn btn-tonal pill-md" style={{ flex: 1 }} onClick={toggle}>
              {running ? <PauseIcon /> : <PlayIcon size={20} />}
              {running ? 'Pause' : 'Resume'}
            </button>
          </div>
          <button className="btn btn-primary btn-big col" style={{ flex: 1, minHeight: 200, borderRadius: 40, gap: 2, width: '100%', touchAction: 'manipulation', position: 'relative', overflow: 'hidden' }} onClick={addRound}>
            {pulse > 0 && <span key={pulse} className="flash" aria-hidden="true" />}
            <span className="condensed" style={{ fontSize: 64, lineHeight: 1 }}>+1 ROUND</span>
            <span style={{ fontSize: 15, fontWeight: 700 }}>Tap anywhere here</span>
          </button>
        </div>
      )}
    </div>
  );
}
