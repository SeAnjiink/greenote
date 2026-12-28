import { useState } from 'react';
import Modal from './Modal.jsx';
import { uid, today, fmtDate } from './utils.js';

const PRIO = { high: 'Tinggi', mid: 'Sedang', low: 'Rendah' };
const RANK = { high: 0, mid: 1, low: 2 };
const FILTERS = [['all', 'Semua'], ['active', 'Aktif'], ['done', 'Selesai']];

const PrioSelect = ({ value, onChange }) => (
  <select className="field" aria-label="Prioritas" value={value} onChange={(e) => onChange(e.target.value)}>
    {['low', 'mid', 'high'].map((p) => <option key={p} value={p}>Prioritas {PRIO[p].toLowerCase()}</option>)}
  </select>
);

export default function Tasks({ tasks, ready, write, toast }) {
  const [text, setText] = useState('');
  const [prio, setPrio] = useState('mid');
  const [due, setDue] = useState('');
  const [filter, setFilter] = useState('all');
  const [edit, setEdit] = useState(null);

  const done = tasks.filter((t) => t.done);
  const pct = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0;
  const list = tasks
    .filter((t) => filter === 'all' || (filter === 'done') === t.done)
    .sort((a, b) => a.done - b.done || RANK[a.prio] - RANK[b.prio] || (a.due || '9').localeCompare(b.due || '9') || b.created - a.created);

  const add = (e) => {
    e.preventDefault();
    if (!ready || !text.trim()) return;
    const id = uid();
    write('tasks', id, { id, text: text.trim(), prio, due, done: false, created: Date.now() });
    setText(''); setDue('');
  };
  const remove = (items, msg) => {
    items.forEach((t) => write('tasks', t.id, null));
    toast(msg, () => items.forEach((t) => write('tasks', t.id, t)));
  };
  const save = (e) => {
    e.preventDefault();
    const current = tasks.find((t) => t.id === edit.id);
    if (current && edit.text.trim()) write('tasks', edit.id, { ...current, text: edit.text.trim(), prio: edit.prio, due: edit.due });
    setEdit(null);
  };

  return (
    <section>
      <form className="add" onSubmit={add}>
        <input className="field" placeholder="Apa yang mau dikerjakan?" aria-label="Tugas baru" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="primary" disabled={!ready}>+ Tambah</button>
        <div className="opts">
          <PrioSelect value={prio} onChange={setPrio} />
          <input className="field" type="date" aria-label="Tenggat" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
      </form>

      <div className="progress">
        <small><span>{done.length} dari {tasks.length} selesai</span><span>{pct}%</span></small>
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="chips">
        {FILTERS.map(([key, label]) => (
          <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
        ))}
        {done.length > 0 && <button className="clear" onClick={() => remove(done, `${done.length} tugas dihapus`)}>Hapus yang selesai</button>}
      </div>

      <ul>
        {!list.length && (
          <li className="empty">
            {!ready ? 'Memuat…' : filter === 'done' ? 'Belum ada tugas selesai.' : filter === 'active' && tasks.length ? 'Semua beres! 🎉' : 'Belum ada tugas. Tambahkan yang pertama.'}
          </li>
        )}
        {list.map((t) => {
          const late = !t.done && t.due && t.due < today();
          return (
            <li key={t.id} className={`task${t.done ? ' done' : ''}`}>
              <button className="check" role="checkbox" aria-checked={t.done} aria-label={t.text} onClick={() => write('tasks', t.id, { ...t, done: !t.done })}>✓</button>
              <button className="body" onClick={() => setEdit({ ...t })}>
                <div className="title">{t.text}</div>
                <div className="meta">
                  <span className={t.prio}>● {PRIO[t.prio]}</span>
                  {t.due && <span className={late ? 'late' : ''}>{t.due === today() ? 'Hari ini' : (late ? 'Terlambat · ' : '') + fmtDate(`${t.due}T00:00`)}</span>}
                </div>
              </button>
              <button className="x" aria-label="Hapus tugas" onClick={() => remove([t], 'Tugas dihapus')}>×</button>
            </li>
          );
        })}
      </ul>

      {edit && (
        <Modal label="Ubah tugas" onClose={() => setEdit(null)}>
          <form onSubmit={save}>
            <input className="field" aria-label="Nama tugas" required maxLength={300} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} />
            <PrioSelect value={edit.prio} onChange={(v) => setEdit({ ...edit, prio: v })} />
            <input className="field" type="date" aria-label="Tenggat" value={edit.due} onChange={(e) => setEdit({ ...edit, due: e.target.value })} />
            <div className="row">
              <button type="button" className="ghost" onClick={() => setEdit(null)}>Batal</button>
              <button className="primary">Simpan</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
