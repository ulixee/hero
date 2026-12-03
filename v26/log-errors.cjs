// Summarises Hero's own warnings/errors and page console errors for every session DB in a folder.
// Chrome's stderr lines are counted but not listed (they are mostly GPU noise).
// Usage: node v26/log-errors.cjs <hero-sessions dir> [dir whose node_modules has Hero]   (default: ./build)
const { createRequire } = require('node:module');
const path = require('node:path');
const fs = require('node:fs');

const sessionsDir = process.argv[2];
if (!sessionsDir) {
  console.error('usage: node v26/log-errors.cjs <ULX_DATA_DIR>/hero-sessions [hero dir]');
  process.exit(2);
}
const root = path.resolve(process.argv[3] || path.join(__dirname, '..', 'build'));
const Database = createRequire(path.join(root, 'package.json'))('better-sqlite3');

for (const f of fs.readdirSync(sessionsDir).filter(x => x.endsWith('.db'))) {
  const db = new Database(path.join(sessionsDir, f), { readonly: true });
  const engine = db.prepare('select renderingEngineVersion v from Session').get()?.v;
  const levels = db
    .prepare('select level, count(*) c from SessionLogs group by level')
    .all()
    .map(r => `${r.level}:${r.c}`)
    .join(' ');
  const stderr = db
    .prepare("select count(*) c from SessionLogs where action = 'chrome.stderr'")
    .get().c;
  console.log(`${f}  Chrome ${engine}: SessionLogs {${levels}}; chrome.stderr=${stderr}`);
  for (const r of db
    .prepare(
      "select action, data from SessionLogs where level in ('error','warn') and action != 'chrome.stderr' limit 20",
    )
    .all()) {
    console.log(`   ${r.action}  ${String(r.data).slice(0, 220)}`);
  }
  for (const r of db
    .prepare("select type, message from PageLogs where type in ('error','warning') limit 8")
    .all()) {
    console.log(`   page ${r.type}: ${String(r.message).slice(0, 200)}`);
  }
  db.close();
}
