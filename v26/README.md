# Hero on Node 26 + Chrome 143

This fork's `node26-chrome143` branch makes the Hero monorepo build and run on Node.js 26 (Active LTS since
2026-10-28), and moves Hero's default browser from Chrome 139 to Chrome 143. This folder holds the scripts
used to check that, plus a postinstall patch for people who use the npm-published `2.0.0-alpha.34` packages.

## What the branch changes

| File | Change | Why |
|---|---|---|
| `core/package.json` | `better-sqlite3` `^11.1.2` → `^12.10.0` | 11.x has no Node 26 binary and fails to compile against Node 26's V8 (`PropertyCallbackInfo::This`, `Object::GetPrototype`, `Context::GetIsolate` were removed). 12.10.0 added Node 26 prebuilds. |
| `agent/main/package.json` | `@ulixee/chrome-139-0` → `@ulixee/chrome-143-0` | 143 is the newest Chrome with Ulixee emulation data (`browser-emulator-builder/data` already has it; `real-user-agents/data` lists agents up to 148). |
| `package.json`, `agent/testing/package.json` | `engines.node` `>=18` → `>=20` | `better-sqlite3` 12 no longer supports Node 18. |
| `yarn.lock` | Chrome 143, `better-sqlite3` 12.11.1, `yargs` 17.7.2 → 17.7.3 | yargs 17.7.2 can't be loaded via `require('yargs/yargs')` on Node 26 (its extensionless CommonJS file sits in a `"type": "module"` package, which Node 26 now runs as ESM). 17.7.3 fixes that. Nothing else in the lockfile moved. |
| `double-agent-stacks/data/external/userAgentConfig.json` | `chrome-139-0, chrome-138-0` → `chrome-143-0, chrome-142-0` | What `syncLatestAgentIds.ts` writes for the new default browser. |
| `.github/workflows/lint-and-test.yml` | Test matrix runs Node 26 only (was 20 and 22), including the older-Chrome jobs; `PUPPETEER_SKIP_DOWNLOAD`; lint runs on the Ubuntu job again | Lint was tied to Node 18, which upstream had already dropped from the matrix, so it had stopped running. It passes on Node 26 (662 files, 0 errors). Puppeteer: see "Known Node 26 issues" below. |
| `.github/workflows/{js-branch,double-agent-probes,double-agent-rsync,emulator-data,profile-doms,new-profiles}.yml` | `node-version` `18`/`20` → `26`; `PUPPETEER_SKIP_DOWNLOAD` | None of these jobs runs DoubleAgent's puppeteer runner. The data workflows need Ulixee's secrets and servers, so they can't run on a fork; `emulator-data` and `new-profiles` also build `main`, not this branch. |
| `.nvmrc` | `20` → `26` | |
| `tsconfig.json`, `tsconfig.dist.json` | exclude `v26` | Keeps this folder out of `build/`. |

## Known Node 26 issues this branch does not fix

- **DoubleAgent's puppeteer (23.x) can't install its browser on Node 26.** Its unzip step (`extract-zip` 2.0.1 /
  `yauzl` 2.10) stalls partway through Chrome's archive and the process exits silently, leaving a broken
  `~/.cache/puppeteer`. It works on Node 24. Puppeteer only dropped `extract-zip` in v25, so the fix would be a
  three-major upgrade of `double-agent-stacks`. Build with `PUPPETEER_SKIP_DOWNLOAD=1` on Node 26; Hero and its
  Jest tests don't use puppeteer.
- **`pcap` (optional, DoubleAgent's TCP plugin) doesn't compile** against Node 26's V8 (old NAN bindings). Yarn
  skips it because it's optional.
- **Warnings, not errors:** Node prints `DEP0194` (HTTP/2 priority signaling was removed in Node 24.2 / 22.23, so
  the priority Hero forwards from Chrome is now ignored) and `DEP0169` (`url.parse()` in `lookupPublicIp.ts`).

## Building on Node 26

Node 26 doesn't ship Corepack, so use the repo's own Yarn release (or install Yarn 1 globally):

```bash
git submodule update --init --depth 1 browser-emulator-builder/data
PUPPETEER_SKIP_DOWNLOAD=1 node .yarn/releases/yarn-1.22.22.cjs install
node .yarn/releases/yarn-1.22.22.cjs tsc
cd build && PUPPETEER_SKIP_DOWNLOAD=1 node ../.yarn/releases/yarn-1.22.22.cjs install
```

`yarn build` does the same but also rebuilds the MITM socket from source, which needs Go 1.24.

## The scripts

All of them default to this repo's `build/` folder; pass another folder (any directory whose `node_modules`
contains Hero) as the argument to test an npm install instead. Set `BROWSERS_DIR` if Chrome was installed
somewhere other than Ulixee's default cache.

| Script | What it checks |
|---|---|
| `which-engine.cjs` | Which Chrome Hero's default browser emulator will use (honours `ULX_DEFAULT_BROWSER_ID`). |
| `load-test.mjs` | Loads all 16 published Hero packages as CommonJS, `@ulixee/hero` and `@ulixee/hero-core` as ESM, and opens an in-memory SQLite database. Run with `--trace-deprecation`. |
| `e2e.cjs` | 10 checks: starts Hero; loads a local page through the MITM proxy (status, DOM text, `querySelectorAll`, `fetch()`, WebSocket echo, `getJsValue`); loads https://example.com and https://www.wikipedia.org; reads the session database. Prints the Chrome version, the emulated browser/OS and any Node warnings. Uses a temp `ULX_DATA_DIR` unless one is set. |
| `log-errors.cjs` | Lists Hero's own warnings/errors and page console errors from a folder of session databases (`<ULX_DATA_DIR>/hero-sessions`). Chrome's stderr lines are counted, not listed. |

```bash
node v26/which-engine.cjs
node --trace-deprecation v26/load-test.mjs
ULX_DATA_DIR=/tmp/hero-e2e node v26/e2e.cjs
node v26/log-errors.cjs /tmp/hero-e2e/hero-sessions
```

### Using the npm-published packages instead (`npm-postinstall/`)

The npm release (`2.0.0-alpha.34`, Sept 2025) predates all of this. `npm-postinstall/` is an example project that
uses it on Node 26 with Chrome 143: it overrides `better-sqlite3` to `^12.10.0` and runs
`scripts/patch-hero-chrome.cjs` after every install. That script downloads Ulixee's emulation data and
user-agent lists from GitHub (pinned to the 2026-05-16 commits), puts them where the installed packages read
them, and fails the install if Hero couldn't use Chrome 143.

## Results (2026-12-03, macOS on Apple silicon, Node 26.13.0)

| Run | Chrome | Presented to sites as | `e2e.cjs` |
|---|---|---|---|
| npm `alpha.34` + `better-sqlite3` override | 139.0.7258.155 | Chrome 139, macOS 14.1 | 10/10 |
| npm `alpha.34` + data patched by hand | 143.0.7499.193 | Chrome 143, macOS 15.1 | 10/10 |
| npm `alpha.34` + `npm-postinstall/` | 143.0.7499.193 | Chrome 143, macOS 26.1 | 10/10 |
| This branch's `build/` | 143.0.7499.193 | Chrome 143, macOS 12.1 | 10/10 |

The emulated OS is picked at random per session. In every run the only Node warning was `DEP0194`, and the
only Hero log warnings were Chrome's own GPU messages on stderr. `load-test.mjs` loaded every package with no
deprecation warnings.

The full Jest suite on GitHub Actions (run [47161493026](https://github.com/ngault/hero/actions/runs/47161493026),
when the matrix still had Node 20, 22 and 26):

| Runner | Node 20 | Node 22 | Node 26 |
|---|---|---|---|
| Ubuntu 22.04, Chrome 143 | 644 passed, 1 failed | 644 passed, 1 failed | 644 passed, 1 failed |
| Ubuntu 22.04, Chrome 135 / 130 / 120 | 644 passed, 1 failed each | – | – |
| Windows | 643 passed, 1 failed | 643 passed, 1 failed | 643 passed, 1 failed |
| macOS | cancelled at the 30-minute job limit | cancelled | cancelled |

The one failure everywhere is `agent/mitm/test/dns.test.js` ("should cache and round robin results"): it looks up
`stateofscraping.org`, which no longer has DNS records. The macOS jobs run out of time on every Node version.

Locally on macOS, `default-browser-emulator/test/polyfills.test.js` fails 5/5 (Chrome stops responding while the
DOM extractor walks `window`), with Chrome 139 too and on Node 24. It passes on GitHub's Linux and Windows runners.

Not tested: how well Chrome 143 avoids bot detection (DoubleAgent), and the data workflows (they need Ulixee's
secrets).
