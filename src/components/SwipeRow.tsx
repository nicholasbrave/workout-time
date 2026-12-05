import { useRef, useState, type ReactNode } from 'react';

const REVEAL = 96; // px the Delete button takes when the row is left open

/**
 * A list row that slides left to reveal Delete (iOS Mail style).
 * Drag past half the row width, or tap the revealed button, to delete.
 * Vertical drags are left to the page so the list still scrolls, and a right
 * drag on a closed row is left to the page swipe (Pager).
 */
export function SwipeRow({ onDelete, children, label }: { onDelete: () => void; children: ReactNode; label: string }) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const drag = useRef<{ x: number; y: number; base: number; axis: 'x' | 'y' | null; id: number } | null>(null);
  const swiped = useRef(false); // swallow the click that ends a swipe

  const width = () => ref.current?.offsetWidth ?? 360;

  const remove = () => {
    setLeaving(true);
    setDx(-width());
    setTimeout(onDelete, 200);
  };

  return (
    <li
      ref={ref}
      className={`swipe-row${leaving ? ' leaving' : ''}`}
      onPointerDown={(e) => {
        if (leaving || (e.pointerType === 'mouse' && e.button !== 0)) return;
        drag.current = { x: e.clientX, y: e.clientY, base: dx, axis: null, id: e.pointerId };
        swiped.current = false;
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const mx = e.clientX - d.x;
        const my = e.clientY - d.y;
        if (!d.axis) {
          if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
          d.axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
          // A right drag on a closed row isn't ours: leave it to the page swipe.
          if (d.axis === 'x' && d.base === 0 && mx > 0) {
            drag.current = null;
            return;
          }
          if (d.axis === 'x') {
            try { ref.current?.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
            setDragging(true);
            swiped.current = true;
          }
        }
        if (d.axis === 'x') {
          e.stopPropagation(); // keep the page swipe out of it
          setDx(Math.min(0, Math.max(-width(), d.base + mx)));
        }
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.axis !== 'x') return;
        setDragging(false);
        if (dx < -width() / 2) remove();
        else setDx(dx < -REVEAL / 2 ? -REVEAL : 0);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
        setDx(0);
      }}
      onClickCapture={(e) => {
        if (swiped.current) {
          e.stopPropagation();
          e.preventDefault();
          swiped.current = false;
        } else if (dx !== 0 && !(e.target as HTMLElement).closest('.swipe-delete')) {
          // Tapping an open row closes it instead of opening it.
          e.stopPropagation();
          setDx(0);
        }
      }}
    >
      <button className="swipe-delete" aria-label={`Delete ${label}`} tabIndex={dx === 0 ? -1 : 0} onClick={remove}>
        Delete
      </button>
      <div className="swipe-content" style={{ transform: `translateX(${dx}px)`, transition: dragging ? 'none' : undefined }}>
        {children}
      </div>
    </li>
  );
}
