// Minimal Supabase Auth + REST client using fetch.
declare const __SUPABASE_URL__: string, __SUPABASE_ANON_KEY__: string;
const URL_ = __SUPABASE_URL__, KEY = __SUPABASE_ANON_KEY__;
export const cloudEnabled = Boolean(URL_ && KEY);
export interface Session { access_token: string; refresh_token: string; expires_at: number; email: string }
const SKEY = 'pm.session';

const save = (d: any): Session => {
  const s = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + d.expires_in * 1000, email: d.user?.email ?? '' };
  localStorage.setItem(SKEY, JSON.stringify(s)); return s;
};
export const current = (): Session | null => { try { return JSON.parse(localStorage.getItem(SKEY) ?? 'null'); } catch { return null; } };

async function auth(path: string, body: unknown, token?: string) {
  const r = await fetch(`${URL_}/auth/v1/${path}`, { method: 'POST', body: JSON.stringify(body),
    headers: { apikey: KEY, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.msg || d.error_description || d.message || 'Sign-in failed');
  return d;
}
export async function signIn(email: string, password: string) { return save(await auth('token?grant_type=password', { email, password })); }
export async function signUp(email: string, password: string): Promise<Session | null> {
  const d = await auth('signup', { email, password });
  return d.access_token ? save(d) : null; // null: email confirmation is on
}
export async function signOut() {
  const s = current(); localStorage.removeItem(SKEY);
  if (s) await auth('logout', {}, s.access_token).catch(() => {});
}
async function token() {
  let s = current();
  if (!s) throw new Error('Please sign in');
  if (s.expires_at - Date.now() < 60000) s = save(await auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token }));
  return s.access_token;
}
export async function rest(path: string, init: RequestInit = {}, prefer?: string) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { apikey: KEY, authorization: `Bearer ${await token()}`,
    'content-type': 'application/json', ...(prefer ? { prefer } : {}) } });
  if (!r.ok) throw new Error('Could not sync with your account');
  return r.status === 204 || r.status === 201 ? null : r.json();
}
