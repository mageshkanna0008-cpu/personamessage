import { useCallback, useEffect, useState } from 'react';
import { PRESETS, customCharacter } from '../shared/characters.js';
import type { Character, Message } from '../shared/types.js';
import { list, put, remove } from './lib/store.js';
import { Account } from './components/Account.js';
import { Bubble } from './components/Bubble.js';
import { Characters } from './components/Characters.js';
import { Chat } from './components/Chat.js';

type Tab = 'home' | 'history' | 'account';
const characterFor = (m: Message, mine: Character[]) => [...mine, ...PRESETS].find(c => c.name === m.characterName) ?? { ...customCharacter(m.characterName, m.category), id: m.id };

function Shared({ id, onNote }: { id: string; onNote: (s: string) => void }) {
  const [m, setM] = useState<Message | null>(null), [err, setErr] = useState('');
  useEffect(() => { fetch('/api/share?id=' + encodeURIComponent(id)).then(async r => { const d = await r.json(); r.ok ? setM(d.message) : setErr(d.error); }).catch(() => setErr('Could not load this message')); }, [id]);
  return <div className="space-y-4">
    <p className="rounded-xl bg-amber-400/20 p-3 text-xs">AI-generated roleplay shared by a PersonaMessage user. It is not a real message from any person, character or deity.</p>
    {m ? <><h1 className="font-display text-2xl">{m.characterName}, to {m.userName}</h1><Bubble m={m} c={characterFor(m, [])} onNote={onNote} /></> : <p>{err || 'Loading…'}</p>}
    <a className="btn-primary w-full" href="/">Get your own message</a>
  </div>;
}

export function App() {
  const sharedId = location.pathname.match(/^\/m\/([\w-]+)$/)?.[1];
  const query = new URLSearchParams(location.search);
  const [tab, setTab] = useState<Tab>('home');
  const [chat, setChat] = useState<Character | null>(() => PRESETS.find(p => p.id === query.get('c')) ?? null);
  const [mine, setMine] = useState<Character[]>([]), [history, setHistory] = useState<Message[]>([]);
  const [note, setNote] = useState(''), [user, setUser] = useState(0);
  const [dark, setDark] = useState(() => (localStorage.getItem('pm.theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark');
  const [install, setInstall] = useState<any>(null);
  const fail = useCallback((e: Error) => setNote(e.message), []);
  const reload = useCallback(() => { list<Character>('characters').then(setMine).catch(fail); list<Message>('messages').then(setHistory).catch(fail); }, [fail]);

  useEffect(reload, [reload, user, tab, chat]);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('pm.theme', dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 5000); return () => clearTimeout(t); }, [note]);
  useEffect(() => { const h = (e: Event) => { e.preventDefault(); setInstall(e); }; addEventListener('beforeinstallprompt', h); return () => removeEventListener('beforeinstallprompt', h); }, []);

  const invite = async () => {
    const url = `${location.origin}/?invite=${encodeURIComponent(localStorage.getItem('pm.name') || 'A friend')}${chat && PRESETS.some(p => p.id === chat.id) ? '&c=' + chat.id : ''}`;
    try {
      if (navigator.share) await navigator.share({ title: 'PersonaMessage AI', text: 'Get a personalised AI roleplay message', url });
      else { await navigator.clipboard.writeText(url); setNote('Invite link copied'); }
    } catch (e) { if ((e as Error).name !== 'AbortError') setNote(url); }
  };
  const bg = chat?.colors ?? ['#7c3aed', '#0ea5e9'];

  return <>
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="drift absolute -left-24 -top-24 h-96 w-96 rounded-full opacity-35 blur-3xl" style={{ background: bg[0] }} />
      <div className="drift absolute -bottom-24 -right-24 h-96 w-96 rounded-full opacity-35 blur-3xl" style={{ background: bg[1] }} />
    </div>
    <div className="mx-auto max-w-2xl px-4 pb-28 pt-3">
      <nav className="mb-4 flex items-center justify-between gap-2">
        <a href="/" className="font-display text-lg font-semibold">PersonaMessage <span className="text-violet-500">AI</span></a>
        <div className="flex gap-2">
          {install && <button className="btn-ghost !px-3" onClick={() => { install.prompt(); setInstall(null); }}>Install</button>}
          <button className="btn-ghost !px-3" onClick={invite}>Invite</button>
          <button className="btn-ghost !px-3" aria-label="Toggle dark mode" onClick={() => setDark(!dark)}>{dark ? '☀️' : '🌙'}</button>
        </div>
      </nav>
      {query.get('invite') && !sharedId && <p className="glass mb-4 rounded-xl p-3 text-sm">{query.get('invite')!.slice(0, 60)} invited you. Pick a character and get your own message.</p>}
      {sharedId ? <Shared id={sharedId} onNote={setNote} />
        : chat ? <Chat key={chat.id} c={chat} onBack={() => setChat(null)} onNote={setNote} />
        : tab === 'home' ? <Characters mine={mine} onPick={setChat}
            onSave={c => put('characters', c).then(reload).catch(e => { fail(e); throw e; })} onDelete={id => remove('characters', id).then(reload).catch(fail)} />
        : tab === 'history' ? <section className="space-y-4"><h1 className="font-display text-3xl">Message history</h1>
            {!history.length && <p className="opacity-60">No messages yet.</p>}
            {history.map(m => <article key={m.id} className="space-y-1"><h2 className="text-sm font-semibold">{m.characterName} → {m.userName}</h2>
              <Bubble m={m} c={characterFor(m, mine)} onNote={setNote} />
              <button className="text-xs underline opacity-60" onClick={() => remove('messages', m.id).then(reload).catch(fail)}>Delete</button></article>)}</section>
        : <Account onChange={() => setUser(u => u + 1)} onNote={setNote} />}
    </div>
    {!sharedId && <div className="glass fixed inset-x-3 bottom-3 mx-auto flex max-w-md justify-around rounded-2xl p-1.5">
      {([['home', 'Characters'], ['history', 'History'], ['account', 'Account']] as const).map(([id, label]) =>
        <button key={id} className={`btn flex-1 ${tab === id && !chat ? 'bg-violet-600 text-white' : ''}`} onClick={() => { setTab(id); setChat(null); }}>{label}</button>)}
    </div>}
    {note && <div role="status" className="rise fixed inset-x-4 bottom-20 z-20 mx-auto max-w-md rounded-xl bg-slate-900 p-3 text-sm text-white shadow-xl dark:bg-white dark:text-slate-900">{note}</div>}
  </>;
}
