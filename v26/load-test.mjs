// Loads every published Hero package (CommonJS, plus ESM entry points) and opens an in-memory SQLite DB.
// Usage: node --trace-deprecation v26/load-test.mjs [dir whose node_modules has Hero]   (default: ./build)
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(here, '..', 'build'));
const req = createRequire(path.join(root, 'package.json'));

const pkgs = [
  '@ulixee/commons/lib/utils',
  '@ulixee/net',
  '@ulixee/js-path',
  '@ulixee/unblocked-specification/agent/browser/IBrowser',
  '@ulixee/unblocked-agent-mitm-socket',
  '@ulixee/unblocked-agent-mitm',
  '@ulixee/unblocked-agent',
  '@ulixee/real-user-agents',
  '@ulixee/default-browser-emulator',
  '@ulixee/default-human-emulator',
  '@ulixee/hero-plugin-utils',
  '@ulixee/hero-timetravel',
  '@ulixee/execute-js-plugin',
  '@ulixee/hero',
  '@ulixee/hero-core',
  '@ulixee/hero-playground',
];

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
for (const p of ['@ulixee/hero', '@ulixee/hero-core']) {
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
