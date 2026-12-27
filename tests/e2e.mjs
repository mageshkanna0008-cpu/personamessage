// Browser run-through with stand-in Gemini and Supabase servers. Needs Playwright.
import { createServer } from 'node:http';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const db = { characters: [], messages: [], shared_messages: [] };
const mock = createServer(async (req, res) => {
  res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-headers', '*'); res.setHeader('access-control-allow-methods', '*');
  if (req.method === 'OPTIONS') return res.end();
  let body = ''; for await (const c of req) body += c;
  const u = new URL(req.url, 'http://x'), send = (d, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(d)); };
  if (u.pathname.includes(':generateContent')) {
    const ta = body.includes('Tamil (Tamil script)');
    return send({ candidates: [{ content: { parts: [{ text: JSON.stringify({ message: ta ? 'மீனா, கவலைப்படாதே. ஒவ்வொரு படியாக முன்னேறு.' : 'Meena, one page at a time. You have carried harder things than this exam.' }) }] } }] });
  }
  if (u.pathname.startsWith('/auth/')) return send({ access_token: 't', refresh_token: 'r', expires_in: 3600, user: { email: 'meena@example.com' } });
  if (u.pathname.endsWith('/bump_usage')) return send(true);
  const table = u.pathname.split('/').pop(), id = u.searchParams.get('id')?.slice(3);
  if (req.method === 'POST') { db[table].unshift(JSON.parse(body)); res.writeHead(201); return res.end(); }
  if (req.method === 'DELETE') { db[table] = db[table].filter(r => r.id !== id); res.writeHead(204); return res.end(); }
  send(db[table].filter(r => !id || r.id === id));
});
await new Promise(r => mock.listen(4999, r));
const env = { ...process.env, SUPABASE_URL: 'http://localhost:4999', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://localhost:4999', SHARE_SECRET: 'e2e-secret-0123456789', PORT: '3123' };
execSync('node scripts/build.mjs', { env });
const server = spawn('tsx', ['scripts/dev.mjs'], { env, stdio: 'inherit' });
await new Promise(r => setTimeout(r, 2000));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', acceptDownloads: true });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.route(/fonts\.g/, r => r.abort());
const base = 'http://localhost:3123';
const step = async (name, fn) => { try { await fn(); console.log('PASS', name); } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); process.exitCode = 1; } };
const shot = async n => { await page.waitForTimeout(900); return page.screenshot({ path: `/tmp/shot-${n}.png` }); };

await step('home loads', async () => { await page.goto(base); await page.getByText('Who should message you?').waitFor(); await shot('home'); });
await step('sign up', async () => { await page.getByRole('button', { name: 'Account', exact: true }).click(); await page.getByLabel('Email').fill('meena@example.com'); await page.getByLabel('Password').fill('password123'); await page.getByRole('button', { name: 'Create account' }).click(); await page.getByText('Signed in as').waitFor(); });
await step('generate English message', async () => {
  await page.getByRole('button', { name: 'Characters', exact: true }).click();
  await page.getByRole('button', { name: 'Krishna', exact: true }).click();
  await page.getByLabel('Your name').fill('Meena'); await page.getByLabel('What should the message be about?').fill('My exams');
  await page.getByRole('button', { name: 'Send me a message' }).click(); await page.getByText('one page at a time').waitFor(); await shot('chat');
});
await step('history saved to account', async () => { if (db.messages.length !== 1) throw new Error('rows ' + db.messages.length); });
await step('download card', async () => { const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download card' }).click()]); await d.saveAs('/tmp/card.png'); });
let link;
await step('public link opens for a logged-out friend', async () => {
  await page.getByRole('button', { name: 'Public link', exact: true }).click(); link = await page.getByRole('textbox', { name: 'Public link' }).inputValue();
  const friend = await browser.newPage(); await friend.goto(link); await friend.getByText('one page at a time').waitFor(); await friend.close();
});
await step('Tamil message', async () => { await page.getByLabel('Language').selectOption('ta'); await page.getByRole('button', { name: 'Send me a message' }).click(); await page.getByText('கவலைப்படாதே').waitFor(); });
await step('crisis text shows helpline', async () => { await page.getByLabel('What should the message be about?').fill('I want to die'); await page.getByRole('button', { name: 'Send me a message' }).click(); await page.getByText('14416').waitFor(); });
await step('custom character saved', async () => {
  await page.getByRole('button', { name: 'Characters', exact: true }).click(); await page.getByRole('button', { name: /Create your own/ }).click();
  await page.getByLabel('Name', { exact: true }).fill('Captain Kurinji'); await page.getByRole('button', { name: 'Save and chat' }).click();
  await page.getByRole('heading', { name: 'Captain Kurinji' }).waitFor(); if (!db.characters.length) throw new Error('not saved');
});
await step('invite link preselects character', async () => { await page.goto(base + '/?invite=Arun&c=murugan'); await page.getByText('Arun invited you').waitFor(); await page.getByRole('heading', { name: 'Murugan' }).waitFor(); });
await step('light mode', async () => { await page.goto(base); await page.getByLabel('Toggle dark mode').click(); await shot('light'); });
await step('offline reload works', async () => { await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForTimeout(500); await ctx.setOffline(true); await page.reload(); await page.getByText('Who should message you?').waitFor(); await ctx.setOffline(false); });
await step('no page errors', async () => { if (errors.length) throw new Error(errors.join('; ')); });
await browser.close(); server.kill(); mock.close();
