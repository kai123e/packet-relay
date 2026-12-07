import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const files = ['index.html', 'src/styles.css', 'src/levels.mjs', 'src/engine.mjs', 'src/game.mjs'];
const [page, styles, levels, engine, game] = await Promise.all(
  files.map((path) => readFile(new URL(path, root), 'utf8'))
);

const stylesTag = '<link rel="stylesheet" href="src/styles.css">';
const scriptTag = '<script type="module" src="src/game.mjs"></script>';
if (!page.includes(stylesTag) || !page.includes(scriptTag)) {
  throw new Error('The development page must include the source stylesheet and module.');
}

const bundle = [levels, engine, game].map((source) =>
  source.replace(/^import .*;\n/gm, '').replace(/^export /gm, '')
).join('\n');

if (/^\s*(import|export)\s/m.test(bundle) || /<\/script/i.test(bundle) || /<\/style/i.test(styles)) {
  throw new Error('This single-file build only supports internal modules and inline-safe source.');
}

const output = page
  .replace(stylesTag, () => `<style>\n${styles}</style>`)
  .replace(scriptTag, () => `<script type="module">\n${bundle}</script>`);

await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/index.html', root), output, 'utf8');
console.log('Built dist/index.html. Open it in a browser, including offline.');
