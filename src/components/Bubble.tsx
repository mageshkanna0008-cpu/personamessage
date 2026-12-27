import { useState } from 'react';
import type { Character, Message } from '../../shared/types.js';
import { download, makeCard } from '../lib/card.js';
import { speak } from '../lib/audio.js';

export function Bubble({ m, c, sig, onNote }: { m: Message; c: Character; sig?: string; onNote: (s: string) => void }) {
  const [speaking, setSpeaking] = useState(false);
  const [link, setLink] = useState('');
  const full = `${m.characterName}:\n\n${m.text}\n\n(AI-generated roleplay — PersonaMessage AI)`;
  const run = (fn: () => Promise<unknown>) => fn().catch(e => { if (e?.name !== 'AbortError') onNote(e.message); });
  const publicLink = async () => {
    if (link) return link;
    const r = await fetch('/api/share', { method: 'POST', body: JSON.stringify({ message: m, sig }) });
    const d = await r.json(); if (!r.ok) throw new Error(d.error);
    const url = `${location.origin}/m/${d.id}`; setLink(url); return url;
  };
  const instagram = async () => {
    const blob = await makeCard(m, c), file = new File([blob], 'personamessage.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
    download(blob); onNote('Card downloaded. Open Instagram and post it from your gallery.');
  };
  const small = 'btn glass !px-3 !py-1.5 !text-xs';
  return <div className="rise max-w-[90%] space-y-2">
    <div lang={m.lang} className="glass whitespace-pre-wrap rounded-3xl rounded-tl-md p-4 leading-relaxed">{m.text}</div>
    <p className="px-2 text-[11px] opacity-60">AI-generated · {new Date(m.createdAt).toLocaleString()} · ✓✓</p>
    <div className="flex flex-wrap gap-2">
      <button className={small} onClick={() => window.open('https://wa.me/?text=' + encodeURIComponent(full), '_blank', 'noopener')}>WhatsApp</button>
      <button className={small} onClick={() => run(instagram)}>Instagram</button>
      <button className={small} onClick={() => run(async () => download(await makeCard(m, c)))}>Download card</button>
      {sig && <button className={small} onClick={() => run(async () => { const url = await publicLink(); await navigator.clipboard?.writeText(url).catch(() => {}); onNote('Public link ready. Anyone with it can read this message.'); })}>Public link</button>}
      <button className={small} onClick={() => { if (speaking) { speechSynthesis.cancel(); return setSpeaking(false); } const e = speak(m.text, m.lang, () => setSpeaking(false)); e ? onNote(e) : setSpeaking(true); }}>{speaking ? '■ Stop' : '▶ Listen'}</button>
    </div>
    {link && <input readOnly aria-label="Public link" className="field !text-xs" value={link} onFocus={e => e.target.select()} />}
  </div>;
}
