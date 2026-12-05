// Audio, vibration and wake-lock helpers for workout cues.

let ctx: AudioContext | null = null;

/** Call from a user gesture (e.g. the Start tap) so later beeps are allowed to play. */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    /* no audio */
  }
}

export function beep(freq = 880, ms = 160, gain = 0.25) {
  try {
    ctx ??= new AudioContext();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    g.gain.value = gain;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.02);
  } catch {
    /* no audio */
  }
}

/**
 * Round logged: a quick, bright two-note "ding" (rising fifth, soft sine tones),
 * so it sounds rewarding and can't be mistaken for the square-wave time alerts.
 */
export function roundSound() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    [
      [880, 0, 0.12],
      [1320, 0.07, 0.22],
    ].forEach(([freq, at, len]) => {
      const osc = ctx!.createOscillator();
      const g = ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = t0 + at;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.008); // fast attack, no click
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(g).connect(ctx!.destination);
      osc.start(t);
      osc.stop(t + len + 0.02);
    });
  } catch {
    /* no audio */
  }
}

export function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

type WakeLockSentinelLike = { release: () => Promise<void> };

/** Keeps the screen on while `active`; returns a cleanup function. */
export function holdWakeLock(): () => void {
  let lock: WakeLockSentinelLike | null = null;
  let disposed = false;
  const nav = navigator as Navigator & {
    wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> };
  };
  const acquire = () => {
    nav.wakeLock
      ?.request('screen')
      .then((l) => {
        if (disposed) void l.release();
        else lock = l;
      })
      .catch(() => {});
  };
  const onVis = () => document.visibilityState === 'visible' && acquire();
  acquire();
  document.addEventListener('visibilitychange', onVis);
  return () => {
    disposed = true;
    document.removeEventListener('visibilitychange', onVis);
    void lock?.release().catch(() => {});
  };
}
