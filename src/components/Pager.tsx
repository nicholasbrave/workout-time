import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

type Side = { render: () => ReactNode; go: () => void; style?: CSSProperties };

type Props = {
  /** Identity of the current page; changing it resets the drag. */
  pageKey: string;
  /** The page to the left (revealed by swiping right). */
  prev?: Side;
  /** The page to the right (revealed by swiping left). */
  next?: Side;
  children: ReactNode;
};

const SNAP_MS = 260;
const EASE = `transform ${SNAP_MS}ms cubic-bezier(0.2, 0.9, 0.3, 1)`;

/**
 * Horizontal page swiping that follows the finger: the neighbouring page
 * peeks in while you drag and snaps into place on release.
 * Vertical drags are left to the browser so pages still scroll. A child that
 * handles its own horizontal drag (SwipeRow) stops propagation to opt out.
 */
export function Pager({ pageKey, prev, next, children }: Props) {
  const [dx, setDx] = useState(0);
  const [anim, setAnim] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; axis: 'x' | 'y' | null; id: number; t: number; vx: number; lx: number } | null>(null);
  const swiped = useRef(false);
  const busy = useRef(false);

  // New page: start centred, no animation.
  useLayoutEffect(() => {
    setDx(0);
    setAnim(false);
    busy.current = false;
  }, [pageKey]);

  const width = () => ref.current?.offsetWidth || window.innerWidth;

  const settle = (to: number, after?: () => void) => {
    setAnim(true);
    setDx(to);
    if (after) {
      busy.current = true;
      setTimeout(after, SNAP_MS);
    } else {
      setTimeout(() => setAnim(false), SNAP_MS);
    }
  };

  const side = dx < 0 ? next : dx > 0 ? prev : undefined;

  return (
    <div
      ref={ref}
      className="pager"
      onPointerDown={(e) => {
        if (busy.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
        if ((e.target as HTMLElement).closest('input, select, textarea')) return;
        drag.current = { x: e.clientX, y: e.clientY, axis: null, id: e.pointerId, t: e.timeStamp, vx: 0, lx: e.clientX };
        swiped.current = false;
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const mx = e.clientX - d.x;
        const my = e.clientY - d.y;
        if (!d.axis) {
          if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
          // Favour vertical scrolling: only a clearly horizontal drag pages.
          d.axis = Math.abs(mx) > Math.abs(my) * 1.2 ? 'x' : 'y';
          if (d.axis === 'y') {
            drag.current = null;
            return;
          }
          try { ref.current?.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
          swiped.current = true;
          setAnim(false);
        }
        const dt = Math.max(1, e.timeStamp - d.t);
        d.vx = (e.clientX - d.lx) / dt;
        d.lx = e.clientX;
        d.t = e.timeStamp;
        // Rubber-band where there is no page to go to.
        const has = mx < 0 ? next : prev;
        setDx(has ? mx : mx * 0.25);
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.axis !== 'x') return;
        const w = width();
        const target = dx < 0 ? next : dx > 0 ? prev : undefined;
        const flick = Math.abs(d.vx) > 0.4 && Math.sign(d.vx) === Math.sign(dx);
        if (target && (Math.abs(dx) > w * 0.3 || flick)) {
          settle(dx < 0 ? -w : w, target.go);
        } else {
          settle(0);
        }
      }}
      onPointerCancel={() => {
        if (drag.current?.axis === 'x') settle(0);
        drag.current = null;
      }}
      onClickCapture={(e) => {
        // Swallow the click that ends a swipe.
        if (swiped.current) {
          e.stopPropagation();
          e.preventDefault();
          swiped.current = false;
        }
      }}
    >
      <div
        className="pager-page"
        style={dx !== 0 ? { transform: `translateX(${dx}px)`, transition: anim ? EASE : 'none' } : undefined}
      >
        {children}
      </div>
      {side && (
        <div
          className="pager-peek"
          aria-hidden
          inert
          style={{
            ...side.style,
            transform: `translateX(calc(${dx < 0 ? '100%' : '-100%'} + ${dx}px))`,
            transition: anim ? EASE : 'none',
          }}
        >
          {side.render()}
        </div>
      )}
    </div>
  );
}
