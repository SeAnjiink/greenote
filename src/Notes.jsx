import { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { uid, fmtDate } from './utils.js';

function Editor({ note, exists, write, onClose, onDelete }) {
  const [draft, setDraft] = useState(note);
  const latest = useRef(note);
  const dirty = useRef(false);
  const timer = useRef();
  const existsRef = useRef(exists);
  existsRef.current = exists;

  const flush = () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const n = { ...latest.current, updated: Date.now() };
    if (n.title.trim() || n.body.trim()) write('notes', n.id, n);
    else if (existsRef.current) write('notes', n.id, null);
  };
  const change = (patch) => {
    latest.current = { ...latest.current, ...patch };
    dirty.current = true;
    setDraft(latest.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 700);
  };
  useEffect(() => {
    addEventListener('pagehide', flush);
    return () => { removeEventListener('pagehide', flush); clearTimeout(timer.current); };
  }, []);

  const close = () => { flush(); onClose(); };

  return (
    <Modal label="Catatan" onClose={close}>
      <input className="field" placeholder="Judul" aria-label="Judul catatan" maxLength={200} value={draft.title} onChange={(e) => change({ title: e.target.value })} />
      <textarea className="field" placeholder="Tulis sesuatu…" aria-label="Isi catatan" maxLength={20000} value={draft.body} onChange={(e) => change({ body: e.target.value })} />
      <div className="row">
        <div>
          <button className="ghost" onClick={() => { change({ pin: !draft.pin }); flush(); }}>{draft.pin ? '★ Disematkan' : '☆ Sematkan'}</button>
          <button className="ghost" onClick={() => { flush(); onDelete(latest.current); }}>Hapus</button>
        </div>
        <button className="primary" onClick={close}>Selesai</button>
      </div>
    </Modal>
  );
}

export default function Notes({ notes, ready, write, toast }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);
  const q = query.trim().toLowerCase();
  const list = notes
    .filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(q))
    .sort((a, b) => b.pin - a.pin || b.updated - a.updated);
  const exists = open && notes.some((n) => n.id === open.id);

  const remove = (n) => {
    setOpen(null);
    if (!n.title.trim() && !n.body.trim()) return;
    write('notes', n.id, null);
    toast('Catatan dihapus', () => write('notes', n.id, n));
  };

  return (
    <section>
      <div className="notebar">
        <input className="field" type="search" placeholder="Cari catatan…" aria-label="Cari catatan" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="primary" disabled={!ready} onClick={() => setOpen({ id: uid(), title: '', body: '', pin: false, updated: Date.now() })}>+ Catatan</button>
      </div>
      <div id="notes">
        {!list.length && <div className="empty">{!ready ? 'Memuat…' : q ? 'Tidak ada catatan yang cocok.' : 'Belum ada catatan.'}</div>}
        {list.map((n) => (
          <button key={n.id} className={`note${n.pin ? ' pin' : ''}`} onClick={() => setOpen(n)}>
            <strong>{n.pin && '★ '}{n.title || 'Tanpa judul'}</strong>
            <p>{n.body}</p>
            <small>{fmtDate(n.updated, true)}</small>
          </button>
        ))}
      </div>
      {open && <Editor key={open.id} note={open} exists={exists} write={write} onClose={() => setOpen(null)} onDelete={remove} />}
    </section>
  );
}
