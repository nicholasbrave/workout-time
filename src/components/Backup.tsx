import { useState } from 'react';
import { parseBackup, toBackup, type Store } from '../store';

type Sheet = { kind: 'copy'; text: string } | { kind: 'restore' } | null;

/**
 * Backup & restore for moving data between installs (each web address keeps
 * its own storage). Copy puts everything on the clipboard as text; Restore
 * takes that text and replaces what's on this device, after confirming.
 */
export function Backup({ store }: { store: Store }) {
  const { data, replaceAll } = store;
  const [sheet, setSheet] = useState<Sheet>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');

  const flash = (msg: string) => {
    setNote(msg);
    setTimeout(() => setNote(''), 4000);
  };

  const copy = async () => {
    const t = toBackup(data);
    try {
      await navigator.clipboard.writeText(t);
      flash('Backup copied. Paste it into Restore on the other install.');
    } catch {
      setSheet({ kind: 'copy', text: t }); // clipboard blocked: let the user copy by hand
    }
  };

  const paste = async () => {
    try {
      setText(await navigator.clipboard.readText());
    } catch {
      /* permission denied: they can long-press the box and paste */
    }
  };

  const parsed = sheet?.kind === 'restore' ? parseBackup(text) : null;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

  const restore = () => {
    if (!parsed) return;
    const what = `${plural(parsed.workouts.length, 'workout')} and ${plural(parsed.sessions.length, 'session')}`;
    if (!confirm(`Replace everything on this device with the backup (${what})? What's here now will be lost.`)) return;
    replaceAll(parsed);
    setSheet(null);
    setText('');
    flash(`Restored ${what}.`);
  };

  return (
    <section className="card col" style={{ padding: 16, gap: 10, marginTop: 8 }}>
      <span style={{ fontSize: 15, fontWeight: 800 }}>Backup</span>
      <span className="muted" style={{ fontSize: 13 }}>
        Move your workouts and log to another install: copy a backup here, then restore it there.
      </span>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn btn-tonal pill-sm" style={{ flex: 1 }} onClick={copy}>Copy backup</button>
        <button className="btn btn-tonal pill-sm" style={{ flex: 1 }} onClick={() => setSheet({ kind: 'restore' })}>Restore…</button>
      </div>
      {note && <span role="status" className="accent" style={{ fontSize: 13, fontWeight: 700 }}>{note}</span>}

      {sheet && (
        <div className="sheet-backdrop" onPointerDown={(e) => e.stopPropagation()} onClick={() => setSheet(null)}>
          <div role="dialog" aria-modal="true" aria-label={sheet.kind === 'copy' ? 'Copy backup' : 'Restore backup'} className="sheet col" onClick={(e) => e.stopPropagation()}>
            {sheet.kind === 'copy' ? (
              <>
                <span style={{ fontSize: 18, fontWeight: 800 }}>Copy backup</span>
                <span className="muted" style={{ fontSize: 13 }}>Copying was blocked. Select all the text below and copy it.</span>
                <textarea className="field backup-text" readOnly value={sheet.text} onFocus={(e) => e.target.select()} autoFocus />
              </>
            ) : (
              <>
                <span style={{ fontSize: 18, fontWeight: 800 }}>Restore backup</span>
                <span className="muted" style={{ fontSize: 13 }}>Paste a backup copied from the other install.</span>
                <textarea
                  className="field backup-text"
                  placeholder="Paste backup here"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <span className="muted" style={{ fontSize: 13, minHeight: 18 }}>
                  {text.trim() === ''
                    ? ''
                    : parsed
                      ? `Contains ${plural(parsed.workouts.length, 'workout')} and ${plural(parsed.sessions.length, 'session')}.`
                      : "That doesn't look like a Workout Time backup."}
                </span>
              </>
            )}
            <div className="row" style={{ gap: 8 }}>
              {sheet.kind === 'restore' && 'readText' in (navigator.clipboard ?? {}) && (
                <button className="btn btn-tonal pill-sm" onClick={paste}>Paste</button>
              )}
              <span className="spacer" />
              <button className="btn btn-text pill-sm" onClick={() => setSheet(null)}>{sheet.kind === 'copy' ? 'Done' : 'Cancel'}</button>
              {sheet.kind === 'restore' && (
                <button className="btn btn-primary pill-sm" disabled={!parsed} style={{ opacity: parsed ? 1 : 0.4 }} onClick={restore}>
                  Restore
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
