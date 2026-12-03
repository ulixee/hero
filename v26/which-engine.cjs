// Prints which Chrome Hero's default browser emulator will use (honours ULX_DEFAULT_BROWSER_ID).
// Usage: node v26/which-engine.cjs [dir whose node_modules has Hero]   (default: ./build)
const { createRequire } = require('node:module');
const path = require('node:path');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build'));
const req = createRequire(path.join(root, 'package.json'));
try {
  const { defaultBrowserEngine } = req('@ulixee/default-browser-emulator');
  const v = defaultBrowserEngine.version || {};
  console.log(`default engine: ${defaultBrowserEngine.id} (Chrome ${[v.major, v.minor, v.patch, v.build].join('.')})`);
} catch (e) {
  console.log('ERROR:', e.message.split('\n').filter(Boolean).slice(0, 4).join(' | '));
  process.exit(1);
}
