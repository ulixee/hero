# Hero on Node 26 + Chrome 143

The `node26-chrome143` branch of [Stag-Org/hero](https://github.com/Stag-Org/hero) (a fork of
[ulixee/hero](https://github.com/ulixee/hero)) makes the Hero monorepo build and run on Node.js 26 (Active LTS
since 2026-10-28), moves Hero's default browser from Chrome 139 to Chrome 143, and renames the published
packages from `@ulixee/*` to `@stag-org/*` for GitHub Packages. This folder holds the scripts used to check
that, plus a postinstall patch for people who use upstream's npm-published `@ulixee` `2.0.0-alpha.34` packages.

## What the branch changes

| File | Change | Why |
|---|---|---|
| `core/package.json` | `better-sqlite3` `^11.1.2` → `^12.10.0` | 11.x has no Node 26 binary and fails to compile against Node 26's V8 (`PropertyCallbackInfo::This`, `Object::GetPrototype`, `Context::GetIsolate` were removed). 12.10.0 added Node 26 prebuilds. |
| `agent/main/package.json` | `@ulixee/chrome-139-0` → `@ulixee/chrome-143-0` | 143 is the newest Chrome with Ulixee emulation data (`browser-emulator-builder/data` already has it; `real-user-agents/data` lists agents up to 148). |
| `package.json`, `agent/testing/package.json` | `engines.node` `>=18` → `>=20` | `better-sqlite3` 12 no longer supports Node 18. |
| `yarn.lock` | Chrome 143, `better-sqlite3` 12.11.1, `yargs` 17.7.2 → 17.7.3 | yargs 17.7.2 can't be loaded via `require('yargs/yargs')` on Node 26 (its extensionless CommonJS file sits in a `"type": "module"` package, which Node 26 now runs as ESM). 17.7.3 fixes that. Nothing else in the lockfile moved. |
| `double-agent-stacks/data/external/userAgentConfig.json` | `chrome-139-0, chrome-138-0` → `chrome-143-0, chrome-142-0` | What `syncLatestAgentIds.ts` writes for the new default browser. |
| `.github/workflows/lint-and-test.yml` | Test matrix runs Node 26 only (was 20 and 22), including the older-Chrome jobs; `PUPPETEER_SKIP_DOWNLOAD`; lint runs on the Ubuntu job again | Lint was tied to Node 18, which upstream had already dropped from the matrix, so it had stopped running. It passes on Node 26 (662 files, 0 errors). Puppeteer: see "Known Node 26 issues" below. |
| `.github/workflows/{js-branch,double-agent-probes,double-agent-rsync,emulator-data,profile-doms,new-profiles}.yml` | `node-version` `18`/`20` → `26`; `PUPPETEER_SKIP_DOWNLOAD` | None of these jobs runs DoubleAgent's puppeteer runner. |
| `.nvmrc` | `20` → `26` | |
| `tsconfig.json`, `tsconfig.dist.json` | exclude `v26` | Keeps this folder out of `build/`. |

### Stag-Org namespace

| What | Change |
|---|---|
| Package names | The 17 published packages are now `@stag-org/*`: `commons`, `net`, `js-path`, `hero`, `hero-core`, `hero-interfaces`, `hero-playground`, `hero-plugin-utils`, `hero-timetravel`, `real-user-agents`, `default-browser-emulator`, `default-human-emulator`, `execute-js-plugin`, `unblocked-agent`, `unblocked-agent-mitm`, `unblocked-agent-mitm-socket`, `unblocked-specification` (1,676 references in 485 files). `commons` and `net` count because `package.dist.json` publishes them. Unchanged: the private workspace packages (`@ulixee/hero-testing`, `@ulixee/double-agent-stacks`, …), Ulixee's own packages this repo depends on (`@ulixee/chrome-143-0`, `awaited-dom`, `chrome-app`, `repo-tools`), and the changelogs. |
| Publishing | Each published `package.json` has `publishConfig.registry` set to `https://npm.pkg.github.com`; the root `package.json`'s `repository` (copied into every published package) is `Stag-Org/hero`; `.npmrc` and `double-agent/.npmrc` map `@stag-org` to GitHub Packages, like other Stag-Org repos. |
| Data repos | `.gitmodules`, the data workflows, `browser-profiler/main/scripts/cloneData.ts` and `default-browser-emulator/bin/downloadData.ts` use the Stag-Org forks of `browser-profile-data`, `double-agent-probes` and `unblocked-emulator-data`. |
| Server | `collect-controller`'s `prod` script no longer hardcodes Ulixee's domains, `double-agent/.env.defaults` no longer names Ulixee's server, `browser-profiler/.env.defaults` points at `localhost`, and the workflows take the server from repository variables (below). `js-branch.yml` pushes its `-built-js` branch to this repo instead of `ulixee/hero`. |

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

## Running the data workflows on Stag-Org

The DA Probes, Emulator Data, Profiles, Profile:DOM and Rsync workflows refresh browser profiles and emulator data.
Upstream ran them with Ulixee's own credentials and server, which a fork can't use. To run them here:

**Repository secrets** (Settings → Secrets and variables → Actions):

| Secret | What |
|---|---|
| `PAT` | A token with write access to `Stag-Org/hero` and the three Stag-Org data repos (the workflows commit to them) |
| `BROWSERSTACK_USER`, `BROWSERSTACK_ACCESS_KEY` | A BrowserStack Automate account (Profiles, Profile:DOM) |
| `SSH_KEY`, `KNOWN_HOSTS` | A private key that can log in as root on your DoubleAgent server, and that server's host key (Rsync) |

**Repository variables:**

| Variable | Example | Used by |
|---|---|---|
| `DA_SERVER` | `203.0.113.10` | Rsync: where to copy and restart DoubleAgent |
| `DA_COLLECT_CONTROLLER_HOST` | `http://da.example.com:3000` | Profiles, Profile:DOM: the BrowserStack browsers get their test assignments from it |

**The DoubleAgent server** (the code is `double-agent/` in this repo; `yarn prod` runs `collect-controller`):

- A Linux machine with root (the TCP plugin captures packets) and ports 80, 443, 3000 and 3001–20000 open.
- Node 24 via nvm, plus Yarn 1, pm2 and `libpcap-dev`. Not Node 26: the `pcap` module doesn't compile on it.
- Four hostnames pointing at it: a main domain, `sub.` and `tls.` names under it, and one on a different
  registrable domain for the cross-site tests. Let's Encrypt certificates in `/etc/letsencrypt/live/<MAIN_DOMAIN>`
  (also covering the sub and cross-site names, since the HTTP servers use it for all three) and
  `/etc/letsencrypt/live/<TLS_DOMAIN>`.
- `~/double-agent/.env` with `MAIN_DOMAIN`, `SUB_DOMAIN`, `TLS_DOMAIN` and `CROSS_DOMAIN`. The build copies it next
  to the code and it overrides `.env.defaults`; Rsync doesn't overwrite it.
- `~/.npmrc` with a token that can read Stag-Org's packages (`//npm.pkg.github.com/:_authToken=…`). DoubleAgent
  installs `@stag-org/commons` and friends from GitHub Packages when it's built outside the monorepo, so
  **publish the packages first**. The Rsync workflow's own build step has the same need.

Scheduled workflows only run from the default branch (and GitHub may want them enabled in the Actions tab of a
fork), so these start running on their own only once this branch is merged into `main`. Until the secrets and
variables exist they will fail.

## Publishing to GitHub Packages

All 17 packages were published as `2.0.0-alpha.34` on 2026-12-03, under the `latest` tag as upstream did (npm 11
refuses a prerelease version without an explicit `--tag`). GitHub made them **internal**, like every other
`@stag-org` package: members of the organization can install them; nobody else can see them. They are linked to
this repo. The version matches upstream's so that `@stag-org/unblocked-agent-mitm-socket` can keep downloading its
prebuilt Go binary from ulixee/hero's `v2.0.0-alpha.34` release (the Go code is unchanged); GitHub Packages won't
accept the same version twice, so the next publish needs a version bump, and new binaries if the Go code changes.

How it was done:

```bash
node .yarn/releases/yarn-1.22.22.cjs build:dist    # build-dist/<package>/ with each final package.json
cd build-dist/<package> && npm publish --tag latest  # for each of the 17, with a write:packages token in ~/.npmrc
```

`build-dist/package.json` also has upstream's `dist` script (lerna-lite `publish from-package`), which publishes
whatever isn't on the registry yet; that wasn't used.

To use them in another project, add `@stag-org:registry=https://npm.pkg.github.com` and a token with
`read:packages` to its `.npmrc`, then `npm install @stag-org/hero-playground` (or `@stag-org/hero` +
`@stag-org/hero-core`). They already carry Chrome 143's emulation data, so they don't need
`npm-postinstall/`'s patch. npm 11.20 warns that `better-sqlite3`, `@stag-org/unblocked-agent-mitm-socket` and
`@ulixee/chrome-143-0` have install scripts not yet in an `allowScripts` list; it still runs them, but approving
them (`npm install-scripts approve <pkg>`) keeps that working if npm starts enforcing it.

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
| This branch's `build/` (`@ulixee` names) | 143.0.7499.193 | Chrome 143, macOS 12.1 | 10/10 |
| This branch's `build/` (`@stag-org` names, clean rebuild) | 143.0.7499.193 | Chrome 143, macOS 14.1 | 10/10 |
| `npm install @stag-org/hero-playground` from GitHub Packages | 143.0.7499.193 | Chrome 143, macOS 15.1 | 10/10 |

The emulated OS is picked at random per session. In every run the only Node warning was `DEP0194`, and the
only Hero log warnings were Chrome's own GPU messages on stderr. `load-test.mjs` loaded every package with no
deprecation warnings, under both names.

After the rename, on the rebuilt `build/`: lint passes, and six Jest files (`client` and `core` basics, `core`
resources, `execute-js`, browser detection, `BrowserProcess`) pass 60/60. In the first CI run with Node 26 only
(before the rename), all four Ubuntu jobs passed every suite except `dns.test.js` (below) and lint passed; the
Windows and macOS jobs were cancelled partway through when the repo moved to Stag-Org.

The full Jest suite on GitHub Actions (run [47161493026](https://github.com/ngault/hero/actions/runs/47161493026),
when the matrix still had Node 20, 22 and 26):

| Runner | Node 20 | Node 22 | Node 26 |
|---|---|---|---|
| Ubuntu 22.04, Chrome 143 | 644 passed, 1 failed | 644 passed, 1 failed | 644 passed, 1 failed |
| Ubuntu 22.04, Chrome 135 / 130 / 120 | 644 passed, 1 failed each | – | – |
| Windows | 643 passed, 1 failed | 643 passed, 1 failed | 643 passed, 1 failed |
| macOS | cancelled at the 30-minute job limit | cancelled | cancelled |

The one failure everywhere was `agent/mitm/test/dns.test.js` ("should cache and round robin results"): it looked
up `stateofscraping.org`, which no longer has DNS records. This branch now points that test at `ulixee.org` (which
the file's other tests already use) and accepts any domain with two or more addresses. Two other tests failed once
and passed when their jobs were re-run, so treat them as flaky: "should emulate in a shared worker"
(`detection.test.js`, Chrome 130 job) and "should override webrtc ip when mitm disabled" (`publicIp.test.js`,
Windows).

### Why the macOS job failed: GoogleUpdater replaced Hero's Chrome

The macOS jobs ran out of time on every Node version (in 28 minutes they got through 15 of the 88 test files). With
a 90-minute limit the job finished in 48 minutes but failed 214 of 657 tests, nearly all with
`Emulation.setLocaleOverride: Invalid locale name`. Upstream's macOS job has failed the same way since at least
May 2026.

The cause is Google's updater, not Hero or the runner:

1. A Google-branded Chrome registers itself with GoogleUpdater about 19 seconds after it starts
   (`chrome/browser/updater/scheduler.cc`). It registers under its bundle ID, `com.google.Chrome`, with its own app
   folder as the path to update. No command-line switch turns this off.
2. The Chrome that `@ulixee/chrome-143-0` downloads to `~/Library/Caches/ulixee/chrome/143.0.7499.193/` is Google's
   signed build with that same bundle ID. Its `KSUpdateURL=https://localhost/...` used to keep the old Keystone
   updater away, but the current GoogleUpdater ignores it.
3. So Hero's Chrome takes over the system Chrome's update registration, and GoogleUpdater updates it **in place**.
   On the macos-26 runner, a few minutes into the run, the folder named `143.0.7499.193` started Chrome
   158.0.8127.108.
4. Chrome 158 parses the locale as a strict BCP 47 tag (Chromium changed this in August 2026), so it rejects the
   `en-US,en` that Hero sends by default (`defaultLocale` in every `as-chrome-*/config.json`). It still accepts
   `en-US` or `fr-CH`. Each new page then fails to start. Chrome 143 only checks that ICU can find a language, so a
   fresh runner, Linux and Windows all pass.

Run on its own, a fresh Chrome 143 on the runner accepted every locale. The failure only appeared after a test file
that kept a browser open for minutes (`agent/main/test/navigation.test.js`). With the probe branch's logging, the
failing pages reported `Chrome/158.0.8127.108` while Hero had launched the 143 binary.

**CI fix:** the macOS job now makes Hero's Chrome folder root-owned before the tests
(`sudo chown -R root:wheel ~/Library/Caches/ulixee/chrome`). Chrome doesn't register a root-owned app (it would ask
an admin to set up a system-wide updater instead), and the user-level updater can't write to it. In a test run of
`navigation.test.js` followed by `proxyLeak.test.js`, all 81 tests passed and the folder still held 143.0.7499.193.
The macOS job keeps its 90-minute limit; the other jobs keep 30.

The full matrix with the fix (run [47415248344](https://github.com/Stag-Org/hero/actions/runs/47415248344)) had no
locale errors anywhere:

| Job | First attempt | Re-run of failed jobs |
|---|---|---|
| macOS | 640 passed, 3 failed (16 min) | 642 passed, 1 failed (21 min) |
| Ubuntu 22.04, Chrome 143 | 644 passed, 1 failed | 644 passed, 1 failed |
| Ubuntu 22.04, Chrome 135 / 130 / 120 | 645 passed each | – |
| Windows | 644 passed | – |

The failures left look flaky; none came back on re-run:

- macOS: `Worker.test.js` (two tests, "Target closed") and `DomStateGenerator.test.js` ("extracts common asserts
  only from the given time range", which depends on timing) failed on the first attempt only.
- macOS: `navigation.test.js` "can wait for another page" (without MITM) sometimes hangs until its 60-second
  timeout, and the file retries it 3 times, so it then takes about 5 minutes instead of 40 s. It failed the same
  way before the fix, and passed in 2 of the 3 runs with it.
- Ubuntu, Chrome 143: three runs in a row each had one test fail with `read ECONNRESET`, a different test each time
  (`interact.test.js` in the human emulator, then two different tests in `agent/main/test/Pool.test.js`). Worth
  watching.

**This affects any Mac with Google Chrome installed, not just CI.** On the Mac used for this branch, GoogleUpdater's
registration for `com.google.chrome` (in `~/Library/Application Support/Google/GoogleUpdater/prefs.json`) pointed
at Hero's 143 folder after a Hero run. That means:

- the next update check can silently replace Hero's Chrome 143 with the current Chrome, which then fails the same
  way (and no longer matches the 143 emulation data);
- the real Chrome in `/Applications` may stop updating until it is opened again, which re-registers it.

Fixing that for users means the downloaded Chrome must not register as `com.google.Chrome` (for example, a
different bundle ID, which needs re-signing), or Hero must detect the swap. Neither is done here.

Locally on macOS, `default-browser-emulator/test/polyfills.test.js` fails 5/5 (Chrome stops responding while the
DOM extractor walks `window`), with Chrome 139 too and on Node 24. It passes on GitHub's Linux and Windows runners.

Not tested: how well Chrome 143 avoids bot detection (DoubleAgent), and the data
workflows (they need the secrets, variables and server described above).
