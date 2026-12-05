import type { CSSProperties } from 'react';

/** Accent choices offered in the workout builder (from the design's accent options). */
export const PALETTE = [
  { name: 'Volt green', hex: '#D4FF4F' },
  { name: 'Electric cyan', hex: '#5CE1FF' },
  { name: 'Hot coral', hex: '#FF8A65' },
  { name: 'Ultraviolet', hex: '#C3A6FF' },
] as const;

export const DEFAULT_ACCENT = PALETTE[0].hex;

/** Linear blend of two #RRGGBB colors. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a);
  const y = p(b);
  return (
    '#' +
    x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
  );
}

/** CSS variables derived from an accent: text-on-accent ("ink") and a tonal container. */
export function accentVars(accent: string): CSSProperties {
  return {
    '--accent': accent,
    '--ink': mix(accent, '#000000', 0.86),
    '--container': mix(accent, '#0F1012', 0.78),
  } as CSSProperties;
}

export function colorName(hex: string): string {
  return PALETTE.find((p) => p.hex.toLowerCase() === hex.toLowerCase())?.name ?? hex;
}
