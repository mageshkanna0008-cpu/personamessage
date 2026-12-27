// Signed in: rows in Supabase. Guest: this browser's localStorage.
import { current, rest } from './supabase.js';
type Table = 'characters' | 'messages';
const read = <T,>(t: Table): T[] => { try { return JSON.parse(localStorage.getItem('pm.' + t) ?? '[]'); } catch { return []; } };
const write = (t: Table, rows: unknown[]) => {
  try { localStorage.setItem('pm.' + t, JSON.stringify(rows)); } catch { throw new Error('This browser’s storage is full or blocked'); }
};
export async function list<T>(t: Table): Promise<T[]> {
  if (!current()) return read<T>(t);
  return (await rest(`${t}?select=data&order=created_at.desc&limit=200`)).map((r: any) => r.data);
}
export async function put<T extends { id: string }>(t: Table, item: T) {
  if (!current()) return write(t, [item, ...read<T>(t).filter(x => x.id !== item.id)].slice(0, 100));
  await rest(`${t}?on_conflict=user_id,id`, { method: 'POST', body: JSON.stringify({ id: item.id, data: item }) }, 'resolution=merge-duplicates,return=minimal');
}
export async function remove(t: Table, id: string) {
  if (!current()) return write(t, read<{ id: string }>(t).filter(x => x.id !== id));
  await rest(`${t}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}
