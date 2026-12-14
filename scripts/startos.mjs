#!/usr/bin/env node
// A deadhop StartOS package: bump, check and parity. The same file in every
// deadhop/*-startos repository; the package id in startos/manifest picks the
// app in scripts/release-lib.mjs (APPS).
//
//   node scripts/startos.mjs bump [--<image> TAG …] [--pre] [--revision --notes TEXT]
//   node scripts/startos.mjs check [--offline]
//   node scripts/startos.mjs parity [--report]
//
// The justfile names each one; RELEASING.md says when to use which.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {
  NoRelease,
  Problem,
  appOf,
  checkImage,
  differences,
  findRelease,
  followBranch,
  imageKinds,
  isFollowBranch,
  knownSettings,
  nextRelease,
  otherFile,
  platformVersion,
  readRelease,
  releaseNotes,
  settingNames,
  writeRelease,
} from './release-lib.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const rel = (...p) => path.join(ROOT, ...p);
const read = (...p) => fs.readFileSync(rel(...p), 'utf8');

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) out._.push(a);
    else if (['--pre', '--revision', '--offline', '--report'].includes(a)) out[a.slice(2)] = true;
    else out[a.slice(2)] = argv[++i];
  }
  return out;
}

/** The package id, as the build reads it: the first id: '…' in the manifest. */
function packageId() {
  const m = /id: '([a-z0-9-]+)'/.exec(read('startos/manifest/index.ts'));
  if (!m) throw new Problem("startos/manifest/index.ts: no id: '…'");
  return m[1];
}

// ---- bump ----

async function bump(o) {
  const id = packageId();
  const current = readRelease(rel('release.json'), id);
  let next;
  if (o.revision) {
    if (!o.notes) throw new Problem('--revision needs --notes: what changed in the packaging');
    next = { ...current, revision: current.revision + 1, notes: o.notes };
  } else {
    const found = {};
    try {
      for (const kind of imageKinds(id)) found[kind] = await findRelease(id, kind, { tag: o[kind] ?? null, pre: !!o.pre });
    } catch (e) {
      if (!(e instanceof NoRelease)) throw e;
      console.log(`nothing to follow: ${e.message}`);
      return;
    }
    next = nextRelease(id, current, found, o.notes ?? releaseNotes(id, found));
  }
  if (!next) {
    console.log(`up to date (${platformVersion(current, 'startos')})`);
    return;
  }
  // StartOS keeps every released version in the graph; the placeholder never was one.
  if (current.version !== '0.0.0') {
    const history = JSON.parse(read('startos/versions/history.json'));
    history.push({ version: platformVersion(current, 'startos'), notes: current.notes });
    fs.writeFileSync(rel('startos/versions/history.json'), JSON.stringify(history, null, 2) + '\n');
  }
  writeRelease(rel('release.json'), next);
  console.log(`${platformVersion(current, 'startos')} → ${platformVersion(next, 'startos')}`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `branch=${followBranch(id, next)}\nversion=${platformVersion(next, 'startos')}\n`);
}

// ---- check ----

async function check(o) {
  const problems = [];
  const fail = (where, text) => problems.push(`${where}: ${text}`);
  const id = packageId();
  if (!id.startsWith('deadhop-')) fail('startos/manifest/index.ts', 'package ids start with deadhop-');

  let release;
  try {
    release = readRelease(rel('release.json'), id);
  } catch (e) {
    fail('release.json', e.message);
  }
  if (release?.version === '0.0.0') fail('release.json', 'not released yet: run just bump');
  const history = JSON.parse(read('startos/versions/history.json'));
  const versions = history.map((h) => h.version);
  if (release && versions.includes(platformVersion(release, 'startos'))) fail('startos/versions/history.json', 'holds the current version');
  if (new Set(versions).size !== versions.length) fail('startos/versions/history.json', 'a version appears twice');

  const profile = JSON.parse(read('profile.json'));
  const main = read('startos/main.ts');
  for (const k of appOf(id).fixed) if (!main.includes(k)) fail('startos/main.ts', `sets ${k}`);

  if (release && !o.offline) {
    const used = settingNames(id, main);
    for (const s of profile.settings) used.add(s.name);
    try {
      const known = knownSettings(id, release, rel('.cache'));
      for (const k of [...used].sort()) if (!known.has(k)) fail(id, `${k} is not a setting of the released code`);
    } catch (e) {
      fail(id, `reading the released sources: ${e.message}`);
    }
    for (const k of imageKinds(id)) {
      try {
        await checkImage(release.images[k]);
      } catch (e) {
        fail(id, e.message);
      }
    }
  }

  try {
    execFileSync('npx', ['tsc', '--noEmit'], { cwd: ROOT, stdio: 'inherit' });
  } catch {
    fail('tsc', 'type errors above');
  }

  if (problems.length) {
    for (const p of problems) console.error(`✗ ${p}`);
    throw new Problem(`${problems.length} problem(s)`);
  }
  console.log(`✓ ${id} ${release ? platformVersion(release, 'startos') : ''}${o.offline ? ' (offline: images and setting names not checked)' : ''}`);
}

// ---- parity ----

function gitBranch() {
  if (process.env.GITHUB_HEAD_REF) return process.env.GITHUB_HEAD_REF;
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return 'main';
  }
}

async function parity(o) {
  const id = packageId();
  const branch = gitBranch();
  const repo = 'deadhop/umbrel';
  const files = await Promise.all([`releases/${id}.json`, `profile/${id}.json`, 'scripts/release-lib.mjs'].map((f) => otherFile(repo, f, branch, { wait: isFollowBranch(id, branch) ? 10 * 60_000 : 0 })));
  let out = [];
  if (files.some((f) => f === null)) {
    out = [`${repo} has no releases/${id}.json, profile/${id}.json or scripts/release-lib.mjs on ${branch} or main`];
  } else {
    const mine = { release: readRelease(rel('release.json'), id), profile: JSON.parse(read('profile.json')), lib: read('scripts', 'release-lib.mjs') };
    const theirs = { release: JSON.parse(files[0].text), profile: JSON.parse(files[1].text), lib: files[2].text };
    out = differences(id, mine, theirs).map((d) => `${id} vs ${repo}@${files[0].ref}: ${d}`);
    if (!out.length) console.log(`✓ ${id} matches ${repo}@${files[0].ref} (${platformVersion(mine.release, 'startos')})`);
  }
  if (!out.length) return;
  for (const line of out) console.error(o.report ? `::warning::${line}` : `✗ ${line}`);
  if (!o.report) throw new Problem('StartOS and Umbrel differ: bump the other one too (RELEASING.md)');
}

// ---- main ----

const o = args(process.argv.slice(2));
const commands = { bump, check, parity };
const command = commands[o._[0]];
if (!command) {
  console.error('usage: startos.mjs bump|check|parity [options] (see the top of this file)');
  process.exit(2);
}
try {
  await command(o);
} catch (e) {
  if (!(e instanceof Problem)) throw e;
  console.error(e.message);
  process.exit(1);
}
