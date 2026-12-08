import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

await build({
  entryPoints: ['src/renderer.js'],
  outfile: 'src/renderer.bundle.js',
  bundle: true,
  format: 'iife',
  legalComments: 'eof',
  target: 'chrome130'
});

const notices = await Promise.all(['marked', 'dompurify'].map(async name => {
  const license = await readFile(new URL('../node_modules/' + name + '/LICENSE', import.meta.url), 'utf8');
  return name + '\n\n' + license.trim();
}));
await writeFile(new URL('../build/THIRD_PARTY_NOTICES.txt', import.meta.url), notices.join('\n\n---\n\n') + '\n');
