import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_ACCENT, PALETTE } from './theme';

export type Movement = { id: string; reps: number; name: string };

export type Workout = {
  id: string;
  name: string;
  capMin: number;
  color: string;
  moves: Movement[];
};

export type Cues = {
  countdown: boolean;
  timeAlerts: boolean;
  vibrate: boolean;
  /** Ding on each +1 round. Optional: data saved before v1.3 lacks it, which means on. */
  roundSound?: boolean;
  keepScreenOn: boolean;
};

export type Session = {
  id: string;
  workoutId: string;
  /** ISO timestamp of when the workout finished. */
  date: string;
  capSec: number;
  rounds: number;
  /** Seconds per completed round, in order. */
  splits: number[];
  repsPerRound: number;
  notes: string;
};

export type Data = {
  userName: string;
  workouts: Workout[];
  sessions: Session[];
  cues: Cues;
  /** Workout shown on the home card. */
  featuredId: string;
};

const KEY = 'amrap.v1';

export const uid = () => Math.random().toString(36).slice(2, 10);

export const repsPerRound = (w: Workout) => w.moves.reduce((n, m) => n + (m.reps || 0), 0);

export const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
};

function seed(): Data {
  const cindy: Workout = {
    id: 'cindy',
    name: 'CINDY',
    capMin: 20,
    color: DEFAULT_ACCENT,
    moves: [
      { id: uid(), reps: 5, name: 'Pull-ups' },
      { id: uid(), reps: 10, name: 'Push-ups' },
      { id: uid(), reps: 15, name: 'Air squats' },
    ],
  };
  // A few weeks of example history so the log has something to show.
  const rounds = [14, 15, 15, 16, 16, 17, 17, 18];
  const now = Date.now();
  const sessions: Session[] = rounds.map((r, i) => {
    const daysAgo = (rounds.length - 1 - i) * 7;
    const avg = Math.round(1200 / (r + 0.4));
    return {
      id: uid(),
      workoutId: cindy.id,
      date: new Date(now - daysAgo * 864e5).toISOString(),
      capSec: 1200,
      rounds: r,
      splits: Array.from({ length: r }, (_, k) => avg - 6 + Math.round((k / r) * 12)),
      repsPerRound: 30,
      notes: i === 3 ? 'Banded pull-ups' : '',
    };
  });
  return {
    userName: '',
    workouts: [cindy],
    sessions,
    cues: { countdown: true, timeAlerts: true, vibrate: true, roundSound: true, keepScreenOn: true },
    featuredId: cindy.id,
  };
}

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Data;
  } catch {
    /* fall through to seed */
  }
  return seed();
}

export function newWorkout(): Workout {
  return {
    id: uid(),
    name: 'New workout',
    capMin: 12,
    color: PALETTE[2].hex,
    moves: [{ id: uid(), reps: 10, name: 'Burpees' }],
  };
}

export function useStore() {
  const [data, setData] = useState<Data>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable: keep in memory */
    }
  }, [data]);

  const saveWorkout = useCallback((w: Workout) => {
    setData((d) => {
      const exists = d.workouts.some((x) => x.id === w.id);
      return {
        ...d,
        workouts: exists ? d.workouts.map((x) => (x.id === w.id ? w : x)) : [...d.workouts, w],
      };
    });
  }, []);

  const setCues = useCallback((cues: Cues) => setData((d) => ({ ...d, cues })), []);

  const setFeatured = useCallback((id: string) => setData((d) => ({ ...d, featuredId: id })), []);

  const addSession = useCallback((s: Session) => {
    setData((d) => ({ ...d, sessions: [...d.sessions, s], featuredId: s.workoutId }));
  }, []);

  const updateSession = useCallback((id: string, patch: Partial<Session>) => {
    setData((d) => ({
      ...d,
      sessions: d.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const deleteSession = useCallback((id: string) => {
    setData((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) }));
  }, []);

  /** Put back a deleted session (undo) without changing the featured workout. */
  const restoreSession = useCallback((s: Session) => {
    setData((d) => (d.sessions.some((x) => x.id === s.id) ? d : { ...d, sessions: [...d.sessions, s] }));
  }, []);

  /** Replace everything on this device, e.g. from a backup. */
  const replaceAll = useCallback((d: Data) => setData(d), []);

  return { data, saveWorkout, setCues, setFeatured, addSession, updateSession, deleteSession, restoreSession, replaceAll };
}

const BACKUP_TAG = 'workout-time-backup';

/** Everything on this device as text, for moving to another install. */
export const toBackup = (d: Data) =>
  JSON.stringify({ app: BACKUP_TAG, version: 1, exportedAt: new Date().toISOString(), data: d });

/** Reads a backup (or raw saved data); null if the text isn't one. */
export function parseBackup(text: string): Data | null {
  try {
    const o = JSON.parse(text.trim());
    const d = o?.app === BACKUP_TAG ? o.data : o;
    if (d && Array.isArray(d.workouts) && Array.isArray(d.sessions) && d.cues && typeof d.featuredId === 'string') {
      return { ...d, userName: typeof d.userName === 'string' ? d.userName : '' } as Data;
    }
  } catch {
    /* not JSON */
  }
  return null;
}

export type Store = ReturnType<typeof useStore>;

/** Sessions of one workout, oldest first. */
export const sessionsFor = (d: Data, workoutId: string) =>
  d.sessions
    .filter((s) => s.workoutId === workoutId)
    .sort((a, b) => a.date.localeCompare(b.date));
