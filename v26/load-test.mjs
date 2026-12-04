// Loads every published Hero package (CommonJS, plus ESM entry points) and opens an in-memory SQLite DB.
// Usage: node --trace-deprecation v26/load-test.mjs [dir whose node_modules has Hero]   (default: ./build)
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(here, '..', 'build'));
const req = createRequire(path.join(root, 'package.json'));
// This branch names Hero's packages @stag-org/*; upstream's npm releases are @ulixee/*. Use whichever is installed.
const scope =
  ['@stag-org', '@ulixee'].find(s => {
    try {
      req.resolve(`${s}/hero-core`);
      return true;
    } catch {
      return false;
    }
  }) || '@stag-org';

const pkgs = [
  'commons/lib/utils',
  'net',
  'js-path',
  'unblocked-specification/agent/browser/IBrowser',
  'unblocked-agent-mitm-socket',
  'unblocked-agent-mitm',
  'unblocked-agent',
  'real-user-agents',
  'default-browser-emulator',
  'default-human-emulator',
  'hero-plugin-utils',
  'hero-timetravel',
  'execute-js-plugin',
  'hero',
  'hero-core',
  'hero-playground',
].map(p => `${scope}/${p}`);
console.log('package scope:', scope);

let failed = 0;
for (const p of pkgs) {
  try {
    const m = req(p);
    console.log('CJS ok  ', p, Object.keys(m).slice(0, 4).join(','));
  } catch (e) {
    failed += 1;
    console.log('CJS FAIL', p, '->', e.code || '', e.message.split('\n')[0]);
  }
}
for (const p of [`${scope}/hero`, `${scope}/hero-core`]) {
  try {
    const url = pathToFileURL(req.resolve(p)).href.replace(/index\.(cjs|js)$/, 'index.mjs');
    const m = await import(url);
    console.log('ESM ok  ', p, Object.keys(m).slice(0, 4).join(','));
  } catch (e) {
    failed += 1;
    console.log('ESM FAIL', p, '->', e.message.split('\n')[0]);
  }
}
try {
  const Database = req('better-sqlite3');
  const db = new Database(':memory:');
  console.log('sqlite  ', db.prepare('select sqlite_version() v').get().v);
  db.close();
} catch (e) {
  failed += 1;
  console.log('sqlite FAIL', e.message.split('\n')[0]);
}
console.log(failed ? `\n${failed} failure(s)` : '\nall packages loaded');
process.exit(failed ? 1 : 0);
