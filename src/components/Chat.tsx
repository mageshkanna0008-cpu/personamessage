import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Character, GenerateResult, Lang, Length, Message } from '../../shared/types.js';
import { setMusic } from '../lib/audio.js';
import { list, put } from '../lib/store.js';
import { Avatar } from './Avatar.js';
import { Bubble } from './Bubble.js';

type Item = { kind: 'message'; message: Message; sig: string } | { kind: 'mine'; text: string } | { kind: 'crisis' | 'refused' | 'error'; text: string };
const EMOTIONS = ['Happy', 'Stressed', 'Sad', 'Anxious', 'Lonely', 'Unmotivated', 'Angry', 'Grateful'];

export function Chat({ c, onBack, onNote }: { c: Character; onBack: () => void; onNote: (s: string) => void }) {
  const [name, setName] = useState(() => localStorage.getItem('pm.name') ?? '');
  const [topic, setTopic] = useState('');
  const [emotion, setEmotion] = useState('Stressed');
  const [length, setLength] = useState<Length>('short');
  const [lang, setLang] = useState<Lang>(c.lang ?? 'en');
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [music, toggle] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => () => { setMusic(false); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [items, busy]);

  async function send(e: FormEvent) {
    e.preventDefault(); if (busy) return;
    setBusy(true); localStorage.setItem('pm.name', name);
    setItems(x => [...x, { kind: 'mine', text: `${topic} · feeling ${emotion.toLowerCase()}` }]);
    try {
      const past = await list<Message>('messages').catch(() => []);
      const avoid = past.filter(m => m.characterName === c.name).slice(0, 3).map(m => m.text.slice(0, 120));
      const r = await fetch('/api/generate', { method: 'POST', body: JSON.stringify({
        character: { name: c.name, category: c.category, persona: c.persona, tone: c.tone }, userName: name, topic, emotion, length, lang, avoid }) });
      const d = await r.json().catch(() => ({ error: 'The server did not respond correctly' }));
      if (!r.ok) throw new Error(d.error);
      const res = d as GenerateResult;
      setItems(x => [...x, res]);
      if (res.kind === 'message') await put('messages', res.message).catch(err => onNote(err.message));
    } catch (err) {
      setItems(x => [...x, { kind: 'error', text: navigator.onLine ? (err as Error).message : 'You are offline' }]);
    } finally { setBusy(false); }
  }

  return <section className="space-y-4">
    <header className="glass sticky top-2 z-10 flex items-center gap-3 rounded-2xl p-3">
      <button className="px-2 text-xl" aria-label="Back" onClick={onBack}>‹</button><Avatar c={c} />
      <div className="min-w-0 flex-1"><h1 className="truncate font-display text-lg">{c.name}</h1>
        <p className="text-xs opacity-60" aria-live="polite">{busy ? 'typing…' : 'AI roleplay'}</p></div>
      <button className="btn glass !px-3" aria-pressed={music} aria-label="Background music" onClick={() => { setMusic(!music); toggle(!music); }}>{music ? '🔊' : '🔈'}</button>
    </header>
    <p className="rounded-xl bg-amber-400/20 p-3 text-xs">This is AI-generated roleplay. It is not a real message from {c.name}.{c.category === 'deity' && ' It is a devotional reflection written by AI, not divine communication.'}</p>
    <div className="space-y-3">
      {items.map((it, i) => it.kind === 'message' ? <Bubble key={i} m={it.message} sig={it.sig} c={c} onNote={onNote} />
        : it.kind === 'mine' ? <div key={i} className="rise ml-auto w-fit max-w-[85%] rounded-3xl rounded-tr-md bg-violet-600 p-3 text-sm text-white">{it.text}</div>
        : <div key={i} role="alert" className={`rise whitespace-pre-wrap rounded-2xl p-4 text-sm ${it.kind === 'crisis' ? 'bg-rose-600 text-white' : 'glass'}`}>{it.text}</div>)}
      {busy && <div className="glass flex w-fit gap-1.5 rounded-3xl p-4" aria-label="Typing">
        {[0, 1, 2].map(i => <span key={i} className="dot h-2 w-2 rounded-full bg-current" style={{ animationDelay: `${i * 0.2}s` }} />)}</div>}
      <div ref={end} />
    </div>
    <form onSubmit={send} className="glass space-y-3 rounded-2xl p-4">
      <label className="block text-sm">Your name<input className="field" required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="block text-sm">What should the message be about?<textarea className="field" required maxLength={500} rows={2} value={topic} onChange={e => setTopic(e.target.value)} /></label>
      <label className="block text-sm">How are you feeling?<input className="field" required maxLength={100} list="emotions" value={emotion} onFocus={e => e.target.select()} onChange={e => setEmotion(e.target.value)} />
        <datalist id="emotions">{EMOTIONS.map(x => <option key={x} value={x} />)}</datalist></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">Length<select className="field" value={length} onChange={e => setLength(e.target.value as Length)}><option value="short">Short</option><option value="medium">Medium</option><option value="long">Long</option></select></label>
        <label className="text-sm">Language<select className="field" value={lang} onChange={e => setLang(e.target.value as Lang)}><option value="en">English</option><option value="ta">தமிழ்</option></select></label>
      </div>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Writing…' : 'Send me a message'}</button>
    </form>
  </section>;
}
