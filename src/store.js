import { useCallback, useEffect, useRef, useState } from 'react';

const KINDS = ['tasks', 'notes'];
const LS_KEY = 'neonote';

/* Data disimpan di database artifact (privat per pengguna) bila tersedia,
   selain itu di localStorage browser. */
export function useStore(onError) {
  const [data, setData] = useState({ tasks: new Map(), notes: new Map() });
  const [status, setStatus] = useState('Menghubungkan…');
  const [ready, setReady] = useState(false);
  const ref = useRef(data);
  const cols = useRef(null);
  const pending = useRef({ tasks: new Map(), notes: new Map() });
  const chain = useRef({});

  const commit = (kind, map) => {
    ref.current = { ...ref.current, [kind]: map };
    setData(ref.current);
  };

  useEffect(() => {
    const unsubs = [];
    let dead = false;
    const slow = setTimeout(() => setStatus('Koneksi lambat…'), 10000);
    const done = (text) => { clearTimeout(slow); setStatus(text); setReady(true); };
    const useLocal = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
        KINDS.forEach((k) => commit(k, new Map((saved[k] || []).map((x) => [x.id, x]))));
      } catch {}
      done('');
    };
    (async () => {
      if (!window.claude?.use) return useLocal();
      try {
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        const id = db && user ? await user.id() : null;
        if (dead) return;
        if (!id) return useLocal();
        cols.current = {};
        const got = new Set();
        KINDS.forEach((kind) => {
          cols.current[kind] = db.collection(`data/users/${id}/lists/${kind}`);
          unsubs.push(cols.current[kind].onSnapshot((snap) => {
            const map = new Map(snap.docs.map((d) => [d.id, { ...d.data(), id: d.id }]));
            pending.current[kind].forEach((v, k) => (v ? map.set(k, v) : map.delete(k)));
            commit(kind, map);
            got.add(kind);
            if (got.size === KINDS.length) done('● Tersinkron & privat');
          }, () => setStatus('Gagal memuat data. Buka ulang halaman.')));
        });
      } catch {
        clearTimeout(slow);
        setStatus('Gagal memuat data. Buka ulang halaman.');
      }
    })();
    return () => { dead = true; clearTimeout(slow); unsubs.forEach((u) => u?.()); };
  }, []);

  // val = null berarti hapus
  const write = useCallback((kind, id, val) => {
    const map = new Map(ref.current[kind]);
    val ? map.set(id, val) : map.delete(id);
    commit(kind, map);
    if (!cols.current) {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(Object.fromEntries(KINDS.map((k) => [k, [...ref.current[k].values()]]))));
      } catch { onError('Gagal menyimpan di browser ini'); }
      return;
    }
    const queue = pending.current[kind];
    queue.set(id, val);
    const key = kind + id;
    chain.current[key] = (chain.current[key] || Promise.resolve()).then(async () => {
      if (queue.get(id) !== val) return;
      try {
        const doc = cols.current[kind].doc(id);
        await (val ? doc.set(val) : doc.delete());
      } catch { onError('Gagal menyimpan. Cek koneksi lalu coba lagi.'); }
      if (queue.get(id) === val) queue.delete(id);
    });
  }, [onError]);

  return { tasks: [...data.tasks.values()], notes: [...data.notes.values()], write, status, ready };
}
