import { useCallback, useEffect, useState } from 'react';
import Tasks from './Tasks.jsx';
import Notes from './Notes.jsx';
import { useStore } from './store.js';

export default function App() {
  const [tab, setTab] = useState('tasks');
  const [msg, setMsg] = useState(null);
  const toast = useCallback((text, undo) => setMsg({ text, undo }), []);
  const store = useStore(toast);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 5000);
    return () => clearTimeout(t);
  }, [msg]);

  return (
    <>
      <div className="wrap">
        <header>
          <div className="logo">GreeNote</div>
        </header>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'tasks'} onClick={() => setTab('tasks')}>✓ Tugas</button>
          <button role="tab" aria-selected={tab === 'notes'} onClick={() => setTab('notes')}>✎ Catatan</button>
        </div>
        {tab === 'tasks'
          ? <Tasks tasks={store.tasks} ready={store.ready} write={store.write} toast={toast} />
          : <Notes notes={store.notes} ready={store.ready} write={store.write} toast={toast} />}
      </div>
      {msg && (
        <div id="toast" role="status">
          <span>{msg.text}</span>
          {msg.undo && <button onClick={() => { msg.undo(); setMsg(null); }}>Urungkan</button>}
        </div>
      )}
    </>
  );
}
