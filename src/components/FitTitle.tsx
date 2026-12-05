import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

type Props = {
  text: string;
  /** Largest font size in px, used whenever the text fits. */
  max: number;
  /** Smallest font size in px; below this a long word may break. */
  min: number;
  maxLines?: number;
  lineHeight?: number;
  className?: string;
  style?: CSSProperties;
};

/**
 * A display title that never breaks inside a word. It keeps `max` size when
 * it can, otherwise shrinks until the longest word fits on one line and the
 * whole title fits in `maxLines`. Lines are balanced (text-wrap: balance), so
 * "New workout" sets as "New / workout" rather than a lone word on top.
 */
export function FitTitle({ text, max, min, maxLines = 3, lineHeight = 0.9, className, style }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(max);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastWidth = -1;

    const fit = () => {
      const avail = el.clientWidth;
      if (!avail || avail === lastWidth) return;
      lastWidth = avail;

      // Measure the widest word with a probe that shares the title's font.
      const words = text.split(/\s+/).filter(Boolean);
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0';
      el.appendChild(probe);
      const widestAt = (px: number) => {
        el.style.fontSize = `${px}px`;
        let wid = 0;
        for (const word of words) {
          probe.textContent = word;
          wid = Math.max(wid, probe.getBoundingClientRect().width);
        }
        return wid;
      };

      // Width isn't quite proportional to size (fixed letter-spacing, optical
      // sizing), so estimate, then step down until the longest word truly fits.
      const w0 = widestAt(max);
      let s = w0 > avail ? Math.max(min, Math.floor((max * avail) / w0)) : max;
      while (s > min && widestAt(s) > avail) s = Math.max(min, s - 2);
      el.removeChild(probe);

      // Then shrink further until it fits in maxLines.
      for (;;) {
        el.style.fontSize = `${s}px`;
        const lines = Math.round(el.getBoundingClientRect().height / (s * lineHeight));
        if (lines <= maxLines || s <= min) break;
        s = Math.max(min, s - 4);
      }
      setSize(s);
    };

    fit();
    // Re-fit when the column width changes or the web font arrives.
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(() => {
      lastWidth = -1;
      fit();
    });
    return () => ro.disconnect();
  }, [text, max, min, maxLines, lineHeight]);

  return (
    <span ref={ref} className={`fit-title ${className ?? ''}`} style={{ ...style, position: 'relative', fontSize: size, lineHeight }}>
      {text}
    </span>
  );
}
