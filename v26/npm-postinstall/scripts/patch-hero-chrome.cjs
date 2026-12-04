#!/usr/bin/env node
/**
 * Lets Ulixee Hero 2.0.0-alpha.34 run on a newer Chrome (default: 143).
 *
 * Hero's published packages only carry browser-emulation data and user-agent lists up to
 * Chrome 139/140, so Hero ignores (or refuses) newer @ulixee/chrome-* packages. This script
 * refreshes that data from Ulixee's own GitHub repositories, pinned to known commits:
 *
 *   1. @ulixee/default-browser-emulator/data  <- ulixee/unblocked-emulator-data
 *      (the as-chrome-* folders plus browserEngineOptions.json)
 *   2. @ulixee/real-user-agents/data          <- ulixee/hero, real-user-agents/data/*.json
 *
 * It only edits files inside node_modules, so run it after every install ("postinstall").
 * The project must also depend on the matching browser package, e.g. @ulixee/chrome-143-0.
 *
 * Environment variables (all optional):
 *   HERO_CHROME_MAJOR       Chrome major version to check for (default 143)
 *   HERO_EMULATOR_DATA_REF  commit of ulixee/unblocked-emulator-data to download
 *   HERO_REPO_REF           commit of ulixee/hero to take the user-agent data from
 *   HERO_CHROME_PATCH_SKIP  set to 1 to skip this script
 *   NODE_USE_ENV_PROXY      set to 1 to make Node's fetch use HTTP(S)_PROXY
 *
 * Usage: node patch-hero-chrome.cjs [projectDir]   (projectDir defaults to the current directory)
 */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { createRequire } = require('node:module');

const CHROME_MAJOR = Number(process.env.HERO_CHROME_MAJOR || 143);
// ulixee/unblocked-emulator-data main as of 2026-05-16 (has emulation data up to Chrome 143)
const EMULATOR_DATA_REF = process.env.HERO_EMULATOR_DATA_REF || '2de194124c403e8929943613716e3353ce2af33e';
// ulixee/hero main as of 2026-05-16 (has user agents up to Chrome 148)
const HERO_REF = process.env.HERO_REPO_REF || '9f89f92c1f7ff2a10537e8a5ca03454d1c0f6689';
const USER_AGENT_FILES = [
  'browsersById.json',
  'marketshare.json',
  'operatingSystemsById.json',
  'stableChromeVersions.json',
  'userAgentsById.json',
];
const MARKER = '.hero-chrome-patch.json';

const log = msg => console.log(`[patch-hero-chrome] ${msg}`);

/** Finds an installed package's folder, resolving from `fromDir` like Node would. */
function packageDir(name, fromDir) {
  try {
    return path.dirname(createRequire(path.join(fromDir, 'package.json')).resolve(`${name}/package.json`));
  } catch {
    return null;
  }
}

/** Mirrors how both Ulixee packages locate their data folder (paths.json + optional paths.local.json). */
function dataDirOf(pkgDir, key) {
  const read = file => {
    try {
      return JSON.parse(fs.readFileSync(path.join(pkgDir, file), 'utf8'));
    } catch {
      return {};
    }
  };
  const paths = { ...read('paths.json'), ...read('paths.local.json') };
  return path.resolve(pkgDir, paths[key] || './data');
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function markerMatches(dir, expected) {
  try {
    return JSON.stringify(readJson(path.join(dir, MARKER))) === JSON.stringify(expected);
  } catch {
    return false;
  }
}

async function get(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`GET ${url} failed with HTTP ${res.status}`);
  return res;
}

async function updateEmulatorData(emulatorDir, dataDir) {
  const expected = { source: 'ulixee/unblocked-emulator-data', ref: EMULATOR_DATA_REF };
  if (markerMatches(dataDir, expected)) {
    log(`emulator data already at ${EMULATOR_DATA_REF.slice(0, 7)}`);
    return;
  }
  const url = `https://github.com/ulixee/unblocked-emulator-data/archive/${EMULATOR_DATA_REF}.tar.gz`;
  log(`downloading emulator data (${EMULATOR_DATA_REF.slice(0, 7)})`);
  // Use the tar library that @ulixee/default-browser-emulator itself depends on.
  const tar = createRequire(path.join(emulatorDir, 'package.json'))('tar');
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-emulator-data-'));
  try {
    const res = await get(url);
    await pipeline(Readable.fromWeb(res.body), zlib.createGunzip(), tar.x({ cwd: staging, strip: 1 }));
    const entries = fs.readdirSync(staging).filter(x => x.startsWith('as-') || x === 'browserEngineOptions.json');
    if (!entries.includes('browserEngineOptions.json')) throw new Error('downloaded archive has no browserEngineOptions.json');
    // Only touch the real data folder once the whole download has unpacked.
    for (const entry of entries) {
      fs.cpSync(path.join(staging, entry), path.join(dataDir, entry), { recursive: true, force: true });
    }
    fs.writeFileSync(path.join(dataDir, MARKER), JSON.stringify(expected));
    log(`emulator data updated (${entries.length - 1} browser folders)`);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

async function updateUserAgents(dataDir) {
  const expected = { source: 'ulixee/hero real-user-agents/data', ref: HERO_REF };
  if (markerMatches(dataDir, expected)) {
    log(`user-agent data already at ${HERO_REF.slice(0, 7)}`);
    return;
  }
  log(`downloading user-agent data (${HERO_REF.slice(0, 7)})`);
  const files = {};
  for (const file of USER_AGENT_FILES) {
    const res = await get(`https://raw.githubusercontent.com/ulixee/hero/${HERO_REF}/real-user-agents/data/${file}`);
    const text = await res.text();
    JSON.parse(text); // refuse anything that isn't valid JSON
    files[file] = text;
  }
  for (const [file, text] of Object.entries(files)) {
    const target = path.join(dataDir, file);
    fs.writeFileSync(`${target}.tmp`, text);
    fs.renameSync(`${target}.tmp`, target);
  }
  fs.writeFileSync(path.join(dataDir, MARKER), JSON.stringify(expected));
  log(`user-agent data updated (${USER_AGENT_FILES.length} files)`);
}

/** Repeats Hero's own choice: the highest listed Chrome whose package is installed and has emulation data. */
function predictHeroChrome(emulatorDir, emulatorData) {
  const engines = readJson(path.join(emulatorData, 'browserEngineOptions.json'));
  const usable = engines.filter(
    e => packageDir(`@ulixee/${e.id}`, emulatorDir) && fs.existsSync(path.join(emulatorData, `as-${e.id}`)),
  );
  usable.sort((a, b) => Number(b.majorVersion) - Number(a.majorVersion));
  return usable[0]?.id;
}

async function main() {
  if (process.env.HERO_CHROME_PATCH_SKIP === '1') {
    log('skipped (HERO_CHROME_PATCH_SKIP=1)');
    return;
  }
  const projectDir = path.resolve(process.argv[2] || process.cwd());
  const chromeId = `chrome-${CHROME_MAJOR}-0`;

  // Follow Hero's own dependency chain, so this also works when packages are nested (e.g. pnpm).
  const heroCoreDir =
    packageDir('@ulixee/hero-core', projectDir) ??
    packageDir('@ulixee/hero-core', packageDir('@ulixee/hero-playground', projectDir) ?? projectDir);
  if (!heroCoreDir) throw new Error('could not find @ulixee/hero-core (or @ulixee/hero-playground) in this project');
  const emulatorDir = packageDir('@ulixee/default-browser-emulator', heroCoreDir);
  const userAgentsDir = emulatorDir && packageDir('@ulixee/real-user-agents', emulatorDir);
  if (!emulatorDir || !userAgentsDir) throw new Error('could not find Hero\'s browser-emulator packages');

  const emulatorData = dataDirOf(emulatorDir, 'emulator-data');
  const userAgentData = dataDirOf(userAgentsDir, 'data');

  await updateEmulatorData(emulatorDir, emulatorData);
  await updateUserAgents(userAgentData);

  // Check the result the same way Hero will.
  const problems = [];
  if (!packageDir(`@ulixee/${chromeId}`, emulatorDir)) {
    problems.push(`@ulixee/${chromeId} is not installed where Hero can load it (add it to your dependencies)`);
  }
  if (!fs.existsSync(path.join(emulatorData, `as-${chromeId}`))) problems.push(`no emulation data for ${chromeId}`);
  if (!readJson(path.join(emulatorData, 'browserEngineOptions.json')).some(e => e.id === chromeId)) {
    problems.push(`${chromeId} is missing from browserEngineOptions.json`);
  }
  if (!Object.values(readJson(path.join(userAgentData, 'userAgentsById.json'))).some(ua => ua.browserId === chromeId)) {
    problems.push(`no user agents listed for ${chromeId}`);
  }
  if (problems.length) throw new Error(problems.join('; '));

  const chosen = predictHeroChrome(emulatorDir, emulatorData);
  if (process.env.ULX_DEFAULT_BROWSER_ID) {
    log(`ready: ULX_DEFAULT_BROWSER_ID=${process.env.ULX_DEFAULT_BROWSER_ID} is set and will decide the browser`);
  } else if (chosen !== chromeId) {
    log(`warning: Hero will pick ${chosen} over ${chromeId}; set ULX_DEFAULT_BROWSER_ID=${chromeId} to force it`);
  } else {
    log(`ready: Hero will use ${chromeId}`);
  }
}

main().catch(err => {
  console.error(`[patch-hero-chrome] failed: ${err.message}`);
  console.error('[patch-hero-chrome] Hero would fall back to Chrome 139 (or fail to start). Set HERO_CHROME_PATCH_SKIP=1 to install without this step.');
  process.exit(1);
});
