// Prints which Chrome Hero's default browser emulator will use (honours ULX_DEFAULT_BROWSER_ID).
// Usage: node v26/which-engine.cjs [dir whose node_modules has Hero]   (default: ./build)
const { createRequire } = require('node:module');
const path = require('node:path');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build'));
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
try {
  const { defaultBrowserEngine } = req(`${scope}/default-browser-emulator`);
  const v = defaultBrowserEngine.version || {};
  console.log(
    `${scope}: default engine: ${defaultBrowserEngine.id} (Chrome ${[v.major, v.minor, v.patch, v.build].join('.')})`,
  );
} catch (e) {
  console.log('ERROR:', e.message.split('\n').filter(Boolean).slice(0, 4).join(' | '));
  process.exit(1);
}
