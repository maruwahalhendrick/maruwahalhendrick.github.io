import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const indexFile = resolve(distDir, 'index.html');
const fallbackFile = resolve(distDir, '404.html');
const noJekyllFile = resolve(distDir, '.nojekyll');

if (!existsSync(indexFile)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

writeFileSync(noJekyllFile, '', 'utf8');
copyFileSync(indexFile, fallbackFile);
console.log('postbuild-ghpages: created dist/.nojekyll and dist/404.html');
