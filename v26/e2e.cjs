// End-to-end Hero smoke test: local page (DOM, fetch, WebSocket), two real HTTPS sites, session DB.
// Usage: node v26/e2e.cjs [dir whose node_modules has Hero]   (default: ./build of this repo)
const { createRequire } = require('node:module');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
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
console.log('package scope:', scope);
// Keep test sessions out of the default Ulixee data folder unless one is given.
process.env.ULX_DATA_DIR ||= fs.mkdtempSync(path.join(os.tmpdir(), 'hero-e2e-'));

const warnings = [];
process.on('warning', w => warnings.push(`${w.name}${w.code ? ` [${w.code}]` : ''}: ${w.message}`));

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ->  ${detail}` : ''}`);
}

async function waitForText(hero, selector, timeoutMs = 15e3) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const text = await hero.querySelector(selector).textContent.catch(() => '');
    if (text) return text;
    await new Promise(r => setTimeout(r, 200));
  }
  return '';
}

async function main() {
  console.log(
    `node ${process.version} (ABI ${process.versions.modules}, V8 ${process.versions.v8}, OpenSSL ${process.versions.openssl})`,
  );
  console.log(`hero from ${root}; data in ${process.env.ULX_DATA_DIR}`);
  const { default: Hero, Core } = req(`${scope}/hero-playground`);
  const { WebSocketServer } = req('ws');

  // Local site: HTML + fetch() + WebSocket echo, all of which must pass through Hero's MITM proxy.
  const server = http.createServer((rq, rs) => {
    if (rq.url === '/api') {
      rs.setHeader('content-type', 'application/json');
      rs.end(JSON.stringify({ ok: true }));
      return;
    }
    rs.setHeader('content-type', 'text/html');
    rs.end(`<!doctype html><html><head><title>local test</title></head><body>
<h1 id="title">Hero local page</h1>
<ul id="list"><li class="item">one</li><li class="item">two</li><li class="item">three</li></ul>
<div id="api"></div><div id="ws"></div>
<script>
fetch('/api').then(r => r.json()).then(j => { document.querySelector('#api').textContent = 'api ok=' + j.ok; });
const ws = new WebSocket('ws://' + location.host + '/ws');
ws.onopen = () => ws.send('ping');
ws.onmessage = e => { document.querySelector('#ws').textContent = e.data; };
</script></body></html>`);
  });
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', sock => sock.on('message', m => sock.send(`pong:${m}`)));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;

  const hero = new Hero();
  let sessionId;
  try {
    sessionId = await hero.sessionId;
    const meta = await hero.meta;
    check(
      'Hero session started (Chrome + MITM up)',
      !!sessionId,
      `${meta.userAgentString?.slice(0, 80)}...`,
    );

    // 1. Local HTTP page through the MITM
    const local = await hero.goto(`http://localhost:${port}/`);
    await hero.waitForPaintingStable();
    check(
      'Local page via MITM: status 200',
      local.response.statusCode === 200,
      `status=${local.response.statusCode}`,
    );
    check(
      'DOM query: h1 text',
      (await hero.querySelector('#title').textContent) === 'Hero local page',
    );
    check(
      'DOM query: querySelectorAll length',
      (await hero.querySelectorAll('li.item').length) === 3,
    );
    check('fetch() from page through MITM', (await waitForText(hero, '#api')) === 'api ok=true');
    check(
      'WebSocket upgrade + echo through MITM',
      (await waitForText(hero, '#ws')) === 'pong:ping',
    );
    check('getJsValue (CDP evaluate)', (await hero.getJsValue('document.title')) === 'local test');

    // 2. Real HTTPS sites (TLS via the Go connect binary; HTTP/2 on the Node side)
    for (const url of ['https://example.com/', 'https://www.wikipedia.org/']) {
      try {
        const res = await hero.goto(url, { timeoutMs: 30e3 });
        await hero.waitForPaintingStable();
        const title = await hero.document.title;
        check(
          `HTTPS ${url}`,
          res.response.statusCode === 200 && !!title,
          `status=${res.response.statusCode} title="${title}"`,
        );
      } catch (err) {
        check(`HTTPS ${url}`, false, err.message.split('\n')[0]);
      }
    }
  } catch (err) {
    check('Unexpected error', false, err.stack);
  } finally {
    await hero.close().catch(err => check('hero.close()', false, err.message));
    await Core.shutdown().catch(err => check('Core.shutdown()', false, err.message));
    wss.close();
    server.close();
  }

  // 3. Session database written by better-sqlite3
  const dbPath = path.join(process.env.ULX_DATA_DIR, 'hero-sessions', `${sessionId}.db`);
  if (sessionId && fs.existsSync(dbPath)) {
    const Database = req('better-sqlite3');
    const db = new Database(dbPath, { readonly: true });
    const tables = db
      .prepare(`select name from sqlite_master where type='table'`)
      .all()
      .map(x => x.name);
    const count = t =>
      tables.includes(t) ? db.prepare(`select count(*) c from ${t}`).get().c : 'n/a';
    const cols = tables.includes('Resources')
      ? db
          .prepare(`pragma table_info(Resources)`)
          .all()
          .map(c => c.name)
      : [];
    const protocols = cols.includes('protocol')
      ? db
          .prepare(`select protocol, count(*) c from Resources group by protocol`)
          .all()
          .map(r => `${r.protocol}:${r.c}`)
          .join(', ')
      : 'n/a';
    check(
      'Session DB readable',
      tables.length > 0,
      `Commands=${count('Commands')} Resources=${count('Resources')} Websocket msgs=${count('WebsocketMessages')} protocols={${protocols}}`,
    );
    const s = db
      .prepare(
        'select renderingEngineVersion, browserFullVersion, operatingSystemName, operatingSystemVersion, userAgentString from Session',
      )
      .get();
    console.log(
      `      session: engine=${s.renderingEngineVersion} emulating=chrome ${s.browserFullVersion} on ${s.operatingSystemName} ${s.operatingSystemVersion}`,
    );
    console.log(`      UA: ${s.userAgentString}`);
    db.close();
  } else {
    check('Session DB exists', false, dbPath);
  }

  console.log(`\nwarnings (${warnings.length}):`);
  for (const w of [...new Set(warnings)]) console.log(`  ${w}`);
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
