import { useState } from 'react';
import { cloudEnabled, current, signIn, signOut, signUp } from '../lib/supabase.js';

export function Account({ onChange, onNote }: { onChange: () => void; onNote: (s: string) => void }) {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [busy, setBusy] = useState(false);
  const s = current();
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); onChange(); } catch (e) { onNote((e as Error).message); } finally { setBusy(false); } };
  if (!cloudEnabled) return <p className="glass rounded-2xl p-4">Accounts are not set up on this server. Your history and characters are kept in this browser.</p>;
  if (s) return <div className="glass space-y-3 rounded-2xl p-4"><p>Signed in as <b>{s.email}</b></p><button className="btn-ghost" onClick={() => run(signOut)}>Sign out</button></div>;
  return <form className="glass space-y-3 rounded-2xl p-4" onSubmit={e => { e.preventDefault(); void run(() => signIn(email, pw)); }}>
    <h1 className="font-display text-2xl">Private account</h1>
    <p className="text-sm opacity-70">Optional. Keeps your history and characters private and synced. Guest items stay in this browser.</p>
    <input className="field" type="email" required autoComplete="email" placeholder="Email" aria-label="Email" value={email} onChange={e => setEmail(e.target.value)} />
    <input className="field" type="password" required minLength={8} autoComplete="current-password" placeholder="Password (8+ characters)" aria-label="Password" value={pw} onChange={e => setPw(e.target.value)} />
    <div className="flex gap-2"><button className="btn-primary" disabled={busy}>Sign in</button>
      <button type="button" className="btn-ghost" disabled={busy} onClick={e => { if (e.currentTarget.form!.reportValidity()) void run(async () => { if (!(await signUp(email, pw))) onNote('Check your email to confirm, then sign in.'); }); }}>Create account</button></div>
  </form>;
}
