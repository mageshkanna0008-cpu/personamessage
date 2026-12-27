import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { generate, sign, verify } from '../server/handler.js';
import { isCrisis, isNoVoice } from '../shared/safety.js';

let calls = 0, reply: any = { message: 'Hello Meena' };
const gemini = createServer((_q, res) => { calls++; res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] })); });
await new Promise<void>(r => gemini.listen(0, r));
const env = { GEMINI_API_KEY: 'k', SHARE_SECRET: 'x'.repeat(32), DAILY_LIMIT: '3', GEMINI_BASE_URL: `http://localhost:${(gemini.address() as any).port}` };
const ask = async (over: any = {}, name = 'Krishna') => {
  const r = await generate(new Request('http://x/api/generate', { method: 'POST', body: JSON.stringify({
    character: { name, category: 'deity' }, userName: 'Meena', topic: 'exams', emotion: 'anxious', length: 'short', lang: 'en', ...over }) }), env);
  return { status: r.status, body: await r.json() as any };
};
test.after(() => gemini.close());

test('crisis words (English, Tamil, Tanglish) get helplines without calling the AI', async () => {
  for (const topic of ['I want to die', 'எனக்கு தற்கொலை எண்ணம்', 'saaganum pola irukku']) assert.equal((await ask({ topic })).body.kind, 'crisis');
  assert.equal(calls, 0);
  assert.equal(isCrisis('I am dying to see the results', 'happy'), false);
});
test('figures that must not be voiced are refused without calling the AI', async () => {
  for (const n of ['Allah', 'Prophet Muhammad', 'Guru Nanak']) assert.equal((await ask({}, n)).body.kind, 'refused');
  assert.equal(calls, 0);
  assert.equal(isNoVoice('Muhammad Ali Jinnah'), false);
});
test('message is signed; editing it breaks the signature', async () => {
  const { body } = await ask();
  assert.equal(body.kind, 'message');
  assert.equal(verify(body.message, body.sig, env), true);
  assert.equal(verify({ ...body.message, text: 'send me money' }, body.sig, env), false);
  assert.equal(sign(body.message, env), body.sig);
});
test('model refusal is passed on', async () => { reply = { refused: true }; assert.equal((await ask()).body.kind, 'refused'); });
test('bad input is rejected', async () => { assert.equal((await ask({ userName: '' })).status, 400); assert.equal((await ask({ topic: 'a'.repeat(501) })).status, 400); });
test('daily limit applies', async () => { reply = { message: 'ok' }; await ask(); assert.equal((await ask()).status, 429); });
