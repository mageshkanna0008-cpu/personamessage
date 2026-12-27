import { build } from 'esbuild';
import { compile } from 'tailwindcss';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

try { process.loadEnvFile('.env'); } catch {}
const require = createRequire(import.meta.url);
await rm('dist', { recursive: true, force: true }); await mkdir('dist');

await build({ entryPoints: { app: 'src/main.tsx' }, bundle: true, minify: true, format: 'esm', outdir: 'dist', jsx: 'automatic', target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"',
    __SUPABASE_URL__: JSON.stringify(process.env.SUPABASE_URL ?? ''),
    __SUPABASE_ANON_KEY__: JSON.stringify(process.env.SUPABASE_ANON_KEY ?? '') } });

const sources = (await readdir('src', { recursive: true })).filter(f => /\.(tsx?|html)$/.test(f));
const tokens = new Set();
for (const f of sources) for (const t of (await readFile(join('src', f), 'utf8')).split(/[\s"'`<>{}]+/)) tokens.add(t);
const compiler = await compile(await readFile('src/styles.css', 'utf8'), {
  loadStylesheet: async id => {
    const path = require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id);
    return { path, base: dirname(path), content: await readFile(path, 'utf8') };
  },
});
await writeFile('dist/app.css', compiler.build([...tokens]));
await cp('public', 'dist', { recursive: true });
await writeFile('dist/index.html', (await readFile('src/index.html', 'utf8')).replaceAll('__V__', Date.now().toString(36)));
console.log('Built dist/');
