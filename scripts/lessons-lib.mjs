// Bundles the authored lessons (TypeScript + JSON) and runs the packer. Used by build-lessons, load-lessons and check-bundle.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
export async function packLessons() {
  const cols = readdirSync(at('../src/lib/collections/data/')).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3)).sort();
  const entry = `export { buildParts } from './src/lib/content/parts.ts';\n${cols.map((c, i) => `import c${i} from './src/lib/collections/data/${c}.ts';`).join('\n')}\nexport const collections = { ${cols.map((c, i) => `'${c}': c${i}`).join(', ')} };`;
  const r = await build({ stdin: { contents: entry, resolveDir: at('..'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error' });
  const file = join(mkdtempSync(join(tmpdir(), 'lessons-')), 'pack.mjs');
  writeFileSync(file, r.outputFiles[0].text);
  const { buildParts, collections } = await import(pathToFileURL(file).href);
  const version = createHash('md5').update(JSON.stringify(buildParts('', collections))).digest('hex').slice(0, 10);
  return { version, parts: JSON.parse(JSON.stringify(buildParts(version, collections))) };
}
