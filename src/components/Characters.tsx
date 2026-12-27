import { useState } from 'react';
import { CATEGORIES, PRESETS, customCharacter } from '../../shared/characters.js';
import type { Category, Character, Lang } from '../../shared/types.js';
import { Avatar } from './Avatar.js';

async function shrink(file: File) {
  const bmp = await createImageBitmap(file), s = Math.min(bmp.width, bmp.height);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  cv.getContext('2d')!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  return cv.toDataURL('image/jpeg', 0.8);
}

function Editor({ start, onSave, onClose }: { start: Character; onSave: (c: Character) => void; onClose: () => void }) {
  const [c, set] = useState(start);
  const [ok, setOk] = useState(Boolean(start.image));
  const [err, setErr] = useState('');
  return <form className="glass rise space-y-3 rounded-2xl p-4" onSubmit={e => { e.preventDefault(); if (c.name.trim()) onSave(c); }}>
    <div className="flex items-center gap-3"><Avatar c={c} size={56} /><h2 className="font-display text-xl">Character profile</h2></div>
    <label className="block text-sm">Name<input className="field" required maxLength={80} value={c.name} onChange={e => set({ ...c, name: e.target.value })} /></label>
    <label className="block text-sm">Personality and background<textarea className="field" rows={3} maxLength={600} value={c.persona} onChange={e => set({ ...c, persona: e.target.value })} /></label>
    <label className="block text-sm">Tone<input className="field" maxLength={100} value={c.tone} onChange={e => set({ ...c, tone: e.target.value })} /></label>
    <label className="block text-sm">Preferred language<select className="field" value={c.lang ?? ''} onChange={e => set({ ...c, lang: (e.target.value || undefined) as Lang | undefined })}>
      <option value="">Ask each time</option><option value="en">English</option><option value="ta">தமிழ்</option></select></label>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={ok} onChange={e => { setOk(e.target.checked); if (!e.target.checked) set({ ...c, image: undefined }); }} />
      I have permission to use the picture I upload.</label>
    <input type="file" accept="image/*" disabled={!ok} aria-label="Character picture" className="text-sm disabled:opacity-40"
      onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { set({ ...c, image: await shrink(f) }); setErr(''); } catch { setErr('Could not read that image'); } }} />
    {err && <p role="alert" className="text-sm text-rose-500">{err}</p>}
    <div className="flex gap-2"><button className="btn-primary">Save and chat</button><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button></div>
  </form>;
}

export function Characters({ mine, onPick, onSave, onDelete }: { mine: Character[]; onPick: (c: Character) => void; onSave: (c: Character) => Promise<void>; onDelete: (id: string) => void }) {
  const [cat, setCat] = useState<Category | 'all' | 'fav'>('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Character | null>(null);
  const all = [...mine, ...PRESETS.filter(p => !mine.some(m => m.id === p.id))];
  const shown = all.filter(c => (cat === 'all' || (cat === 'fav' ? c.favourite : c.category === cat)) && c.name.toLowerCase().includes(q.trim().toLowerCase()));
  if (editing) return <Editor start={editing} onClose={() => setEditing(null)} onSave={async c => { await onSave(c); setEditing(null); onPick(c); }} />;
  return <section className="space-y-4">
    <h1 className="font-display text-3xl">Who should message you?</h1>
    <input className="field" placeholder="Search, or type any character name" aria-label="Character name" value={q} maxLength={80} onChange={e => setQ(e.target.value)} />
    {q.trim() && <button className="btn-primary w-full" onClick={() => onPick(customCharacter(q))}>Message me as “{q.trim()}”</button>}
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {[{ id: 'all', label: 'All' }, { id: 'fav', label: '★ Favourites' }, ...CATEGORIES].map(x =>
        <button key={x.id} onClick={() => setCat(x.id as Category)} className={`btn shrink-0 ${cat === x.id ? 'bg-violet-600 text-white' : 'glass'}`}>{x.label}</button>)}
    </div>
    <button className="btn-ghost w-full" onClick={() => setEditing(customCharacter(''))}>＋ Create your own character</button>
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {shown.map(c => <li key={c.id} className="rise glass relative overflow-hidden rounded-2xl">
        <button className="flex w-full flex-col items-center gap-2 p-4 pt-6 text-center transition hover:-translate-y-0.5" onClick={() => onPick(c)}>
          <Avatar c={c} size={64} /><span className="text-sm font-semibold">{c.name}</span>
        </button>
        <button className="absolute left-1 top-1 p-2" aria-label={`Favourite ${c.name}`} aria-pressed={!!c.favourite} onClick={() => onSave({ ...c, favourite: !c.favourite })}>{c.favourite ? '★' : '☆'}</button>
        <button className="absolute right-1 top-1 p-2 text-xs" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}>✎</button>
        {mine.some(m => m.id === c.id) && <button className="absolute bottom-0 right-0 p-2 text-xs opacity-60" aria-label={`Reset or delete ${c.name}`}
          onClick={() => { if (confirm(`Remove your saved profile for ${c.name}?`)) onDelete(c.id); }}>🗑</button>}
      </li>)}
    </ul>
    {!shown.length && <p className="text-center text-sm opacity-60">Nothing here yet.</p>}
  </section>;
}
