import type { Character } from '../../shared/types.js';
export function Avatar({ c, size = 48 }: { c: Character; size?: number }) {
  return <div className="grid shrink-0 place-items-center overflow-hidden rounded-full ring-2 ring-white/60"
    style={{ width: size, height: size, background: `linear-gradient(135deg, ${c.colors[0]}, ${c.colors[1]})`, fontSize: size * 0.5 }}>
    {c.image ? <img src={c.image} alt="" className="h-full w-full object-cover" /> : <span aria-hidden>{c.emoji}</span>}
  </div>;
}
