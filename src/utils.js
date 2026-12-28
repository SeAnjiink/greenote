export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const fmtDate = (v, year) => new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) });
