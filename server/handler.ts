import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { SYSTEM, userPrompt } from '../shared/prompt.js';
import { crisisText, isCrisis, isNoVoice } from '../shared/safety.js';
import type { GenerateInput, GenerateResult, Message } from '../shared/types.js';

export type Env = Record<string, string | undefined>;
class Fail extends Error { constructor(public status: number, message: string) { super(message); } }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const str = (v: unknown, max: number, field: string, required = true) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new Fail(400, `${field} is required`);
  if (s.length > max) throw new Fail(400, `${field} is too long (max ${max})`);
  return s;
};
const CATS = ['deity','historical','anime','screen','superhero','fantasy','fiction','custom'];

export function parseInput(b: any): GenerateInput {
  if (!b || typeof b !== 'object') throw new Fail(400, 'Invalid request');
  if (!['short','medium','long'].includes(b.length)) throw new Fail(400, 'Invalid length');
  if (!['en','ta'].includes(b.lang)) throw new Fail(400, 'Invalid language');
  if (!CATS.includes(b.character?.category)) throw new Fail(400, 'Invalid category');
  return {
    character: { name: str(b.character.name, 80, 'Character'), category: b.character.category,
      persona: str(b.character.persona, 600, 'Personality', false), tone: str(b.character.tone, 100, 'Tone', false) },
    userName: str(b.userName, 60, 'Your name'), topic: str(b.topic, 500, 'Topic'), emotion: str(b.emotion, 100, 'Emotion'),
    length: b.length, lang: b.lang,
    avoid: Array.isArray(b.avoid) ? b.avoid.slice(0, 3).map((x: unknown) => String(x).slice(0, 120)) : [],
  };
}

const secret = (env: Env) => { if (!env.SHARE_SECRET || env.SHARE_SECRET.length < 16) throw new Fail(500, 'Server setup incomplete: SHARE_SECRET'); return env.SHARE_SECRET; };
const canonical = (m: Message) => JSON.stringify([m.id, m.characterName, m.category, m.userName, m.lang, m.text, m.createdAt]);
export const sign = (m: Message, env: Env) => createHmac('sha256', secret(env)).update(canonical(m)).digest('hex');
export const verify = (m: Message, sig: string, env: Env) => {
  const a = Buffer.from(sign(m, env)), b = Buffer.from(String(sig));
  return a.length === b.length && timingSafeEqual(a, b);
};

const db = (env: Env, path: string, init: RequestInit = {}) => {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Fail(503, 'Public links are not set up on this server');
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  // New sb_secret_ keys are not JWTs and go only in the apikey header.
  const auth: Record<string, string> = key.startsWith('sb_') ? { apikey: key } : { apikey: key, authorization: `Bearer ${key}` };
  return fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...auth, 'content-type': 'application/json' } });
};

const memory = new Map<string, number>();
export async function rateLimit(req: Request, env: Env, bucket: string, limit: number) {
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
  const key = createHash('sha256').update(`${env.SHARE_SECRET}|${bucket}|${ip}`).digest('hex');
  let ok: boolean;
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const r = await db(env, 'rpc/bump_usage', { method: 'POST', body: JSON.stringify({ p_key: key, p_limit: limit }) });
    if (!r.ok) throw new Fail(503, 'Database not ready. Run supabase/schema.sql.');
    ok = await r.json();
  } else {
    // Best effort only: each serverless instance keeps its own count.
    const k = key + new Date().toISOString().slice(0, 10);
    const n = (memory.get(k) ?? 0) + 1; memory.set(k, n); ok = n <= limit;
  }
  if (!ok) throw new Fail(429, 'Daily limit reached. Please try again tomorrow.');
}

async function askGemini(input: GenerateInput, env: Env) {
  if (!env.GEMINI_API_KEY) throw new Fail(500, 'Server setup incomplete: GEMINI_API_KEY');
  const base = env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
  const model = env.GEMINI_MODEL || 'gemini-3.8-flash';
  const r = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(45000),
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt(input) }] }],
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8192 },
    }),
  });
  if (!r.ok) {
    console.error('Gemini error', r.status, (await r.text()).slice(0, 500));
    throw new Fail(r.status === 429 ? 429 : 502, r.status === 429 ? 'The AI service is busy. Try again in a minute.' : 'The AI service failed. Please try again.');
  }
  const data: any = await r.json();
  const text = (data.candidates?.[0]?.content?.parts ?? []).filter((p: any) => !p.thought).map((p: any) => p.text ?? '').join('');
  if (data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason === 'SAFETY') return { refused: true };
  try { return JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()); }
  catch { throw new Fail(502, 'The AI reply was unreadable. Please try again.'); }
}

const REFUSED = { en: 'This character or request can’t be turned into a message. Try an original, fictional or historical character.', ta: 'இந்தக் கதாபாத்திரம் அல்லது கோரிக்கைக்குச் செய்தி உருவாக்க முடியாது. வேறு ஒன்றை முயற்சிக்கவும்.' };

export async function generate(req: Request, env: Env): Promise<Response> {
  return guard(async () => {
    const i = parseInput(await body(req));
    // Crisis check runs before the rate limit and the AI, so help is never blocked.
    if (isCrisis(i.topic, i.emotion)) return json({ kind: 'crisis', text: crisisText(i.lang) } satisfies GenerateResult);
    if (isNoVoice(i.character.name)) return json({ kind: 'refused', text: REFUSED[i.lang] } satisfies GenerateResult);
    secret(env);
    await rateLimit(req, env, 'gen', Number(env.DAILY_LIMIT) || 30);
    const out = await askGemini(i, env);
    if (out.crisis) return json({ kind: 'crisis', text: crisisText(i.lang) });
    if (out.refused) return json({ kind: 'refused', text: REFUSED[i.lang] });
    if (typeof out.message !== 'string' || !out.message.trim()) throw new Fail(502, 'The AI returned no message. Please try again.');
    const message: Message = { id: randomUUID(), characterName: i.character.name, category: i.character.category, userName: i.userName,
      lang: i.lang, text: out.message.trim().slice(0, 4000), createdAt: new Date().toISOString() };
    return json({ kind: 'message', message, sig: sign(message, env) });
  });
}

export async function share(req: Request, env: Env): Promise<Response> {
  return guard(async () => {
    if (req.method === 'GET') {
      const id = new URL(req.url, 'http://x').searchParams.get('id') ?? '';
      if (!/^[A-Za-z0-9_-]{16}$/.test(id)) throw new Fail(404, 'Message not found');
      const r = await db(env, `shared_messages?id=eq.${id}&select=message`);
      const rows: any = r.ok ? await r.json() : [];
      if (!rows[0]) throw new Fail(404, 'Message not found');
      return json({ message: rows[0].message });
    }
    const b: any = await body(req);
    const m = b?.message as Message;
    // Only text this server generated can be published, so nobody can forge a "message" from a character.
    if (!m || !verify(m, b.sig, env)) throw new Fail(403, 'This message cannot be shared');
    await rateLimit(req, env, 'share', 50);
    const id = randomBytes(12).toString('base64url');
    const r = await db(env, 'shared_messages', { method: 'POST', body: JSON.stringify({ id, message: m }) });
    if (!r.ok) throw new Fail(503, 'Could not create the link');
    return json({ id });
  });
}

async function body(req: Request) {
  const t = await req.text();
  if (t.length > 20000) throw new Fail(413, 'Request too large');
  try { return JSON.parse(t); } catch { throw new Fail(400, 'Invalid JSON'); }
}
async function guard(fn: () => Promise<Response>) {
  try { return await fn(); }
  catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
}
