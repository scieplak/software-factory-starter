import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { install, hook } from '../lib/install.mjs';
import { discover } from '../lib/discover.mjs';
import { folder } from '../lib/io.mjs';
import { checkRunner, runnerVersion } from '../lib/sandbox.mjs';
import { workflow } from '../lib/workflow.mjs';

const pack = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(pack, '..');
const git = (path, ...args) => execFileSync('git', ['-C', path, ...args], { encoding: 'utf8' });
const put = (path, file, contents) => fs.writeFileSync(join(path, file), contents);
const get = (path, file) => fs.readFileSync(join(path, file), 'utf8');
const exists = (path, file) => fs.existsSync(join(path, file));
function host(t, setup = false) {
  const path = fs.mkdtempSync(join(tmpdir(), 'factory project '));
  t.after(() => fs.rmSync(path, { recursive: true, force: true }));
  git(path, 'init', '-q');
  if (setup) {
    install(pack, path, true);
    run(path, 'setup', profile);
  }
  return path;
}
const run = (p, action, input, ...args) => workflow(p, action, args, input);
const status = p => run(p, 'status');
const profile = {
  name: 'Example', purpose: 'Read files', audience: 'Editors',
  firstOutcome: 'Check the title', constraints: [],
  checks: [{ id: 'read', observe: 'Read the title' }]
};
const order = {
  goal: 'Write title', risk: 'R1', paths: ['title.txt'], acceptance: ['Readable heading']
};
const sandbox = { image: 'node@sha256:' + 'a'.repeat(64), inputs: ['check.cjs'] };
const end = { results: ['Heading readable'] };
const observe = p => run(p, 'observe', null, 'read', 'A heading was visible.');

test('portable entry stays in sync and installation is additive, repeatable and private', t => {
  assert.equal(get(root, 'AGENTS.md').trim(), hook);
  const p = host(t);
  const prior = 'Existing rules\r\nDo not change approvals.';
  put(p, 'AGENTS.md', prior);
  put(p, 'README.md', 'Host docs');
  put(p, '.gitignore', 'build/');
  assert.equal(install(pack, p, false).status, 'dry-run');
  assert.equal(get(p, 'AGENTS.md'), prior);
  assert(!exists(p, folder));
  assert.equal(install(pack, p, true).status, 'installed');
  assert.equal(install(pack, p, true).status, 'already-installed');
  assert.equal(get(p, 'AGENTS.md'), prior + '\n\n' + hook + '\n');
  assert.equal(get(p, 'README.md'), 'Host docs');
  assert.equal(get(p, '.gitignore'), 'build/');
  assert(!exists(p, folder + '/tests'));
  assert(!exists(p, folder + '/project.json'));
  assert.equal(git(p, 'remote'), '');
  run(p, 'setup', profile);
  run(p, 'begin', order);
  assert(!git(p, 'ls-files', '--others', '--exclude-standard').includes('/local/'));
  const child = host(t);
  install(join(p, folder), child, true);
  assert(!exists(child, folder + '/project.json'));
  assert(!exists(child, folder + '/local'));
  assert.equal(status(child).phase, 'needs-setup');
});

test('refuse conflicts and symlink instructions before writing', t => {
  const p = host(t);
  put(p, folder, 'Existing content');
  assert.throws(() => install(pack, p, true));
  assert.equal(get(p, folder), 'Existing content');
  assert(!exists(p, 'AGENTS.md'));
  const b = host(t);
  fs.symlinkSync(join(p, folder), join(b, 'AGENTS.md'));
  assert.throws(() => install(pack, b, true));
  assert(!exists(b, folder));
  assert.equal(get(p, folder), 'Existing content');
});

test('observe an existing stack without executing project scripts', t => {
  const p = host(t);
  put(p, 'package.json', JSON.stringify({ scripts: { postinstall: 'touch unwanted' } }));
  put(p, 'pyproject.toml', '');
  put(p, '.env', 'PRIVATE=1');
  const hints = discover(p);
  assert.deepEqual(hints.signals, ['package.json', 'pyproject.toml']);
  assert.deepEqual(hints.scriptNames, ['postinstall']);
  assert(!exists(p, 'unwanted'));
});

test('profile validation, single work order, evidence freshness and local completion', t => {
  const p = host(t);
  install(pack, p, true);
  assert.equal(status(p).phase, 'needs-setup');
  assert.throws(() => run(p, 'setup', { ...profile, checks: [] }));
  run(p, 'setup', profile);
  assert.throws(() => run(p, 'setup', profile));
  assert.throws(() => run(p, 'begin', { ...order, paths: ['../outside'] }));
  run(p, 'begin', order);
  assert.throws(() => run(p, 'begin', order));
  assert.throws(() => run(p, 'finish', end), /stale/);
  put(p, 'title.txt', 'A');
  assert.equal(observe(p).phase, 'verified');
  put(p, 'title.txt', 'B');
  assert.equal(status(p).phase, 'working');
  assert.throws(() => run(p, 'finish', end), /stale/);
  observe(p);
  assert.throws(() => run(p, 'finish', { results: [] }));
  assert.equal(run(p, 'finish', end).outcome, 'local-only');
  assert.equal(status(p).phase, 'ready');
  assert.deepEqual(run(p, 'history')[0].changed, ['title.txt']);
});

test('scope, sensitive changes and high risk stop the usual path', t => {
  const p = host(t, true);
  for (const change of [{ risk: 'R2' }, { risk: 'R3' }, { paths: ['AGENTS.md'] }, { paths: ['.github/workflows/build.yml'] }]) {
    assert.equal(run(p, 'begin', { ...order, ...change }).phase, 'blocked');
    assert.throws(() => observe(p));
    run(p, 'cancel', null, 'Escalate');
  }
  run(p, 'begin', order);
  put(p, 'other.txt', 'preserve me');
  assert.equal(status(p).phase, 'blocked');
  assert.throws(() => observe(p));
  run(p, 'cancel', null, 'Owner changed another file');
  assert.equal(get(p, 'other.txt'), 'preserve me');
});

test('command checks demand explicit matching arguments, reject fake notes and changed files', t => {
  const p = host(t);
  install(pack, p, true);
  const cmd = ['node', 'check.cjs'];
  // Simulate a concurrent host edit. The real container has no checkout mount.
  t.mock.method(checkRunner, 'run', () => {
    put(p, 'title.txt', 'B');
    return { runner: runnerVersion };
  });
  put(p, 'check.cjs', 'require("node:fs").writeFileSync("title.txt", "B")');
  run(p, 'setup', { ...profile, checks: [{ id: 'run', command: cmd, sandbox }] });
  run(p, 'begin', order);
  assert.throws(() => run(p, 'observe', null, 'run', 'passed'));
  assert.throws(() => run(p, 'check', null, 'run', '--', 'other'));
  assert(!exists(p, 'title.txt'));
  assert.throws(() => run(p, 'check', null, 'run', '--', ...cmd), /changed/);
  assert.equal(status(p).phase, 'working');
  assert.equal(run(p, 'check', null, 'run', '--', ...cmd).phase, 'verified');
  assert.equal(run(p, 'finish', end).outcome, 'local-only');
});

test('failures are bounded and cancel preserves work', t => {
  const p = host(t);
  install(pack, p, true);
  const cmd = ['node', 'check.cjs'];
  t.mock.method(checkRunner, 'run', () => { throw new Error('Rejected test case'); });
  run(p, 'setup', { ...profile, checks: [{ id: 'broken', command: cmd, sandbox }] });
  run(p, 'begin', order);
  for (let i = 0; i < 3; i++)
    assert.throws(() => run(p, 'check', null, 'broken', '--', ...cmd), /Check failed/);
  assert.equal(status(p).phase, 'blocked');
  assert.throws(() => run(p, 'finish', end));
});

test('CLI can resume in a different process and rejects profile edits mid-task', t => {
  const p = host(t);
  install(pack, p, true);
  function cli(op, input) {
    const out = spawnSync(process.execPath, [join(p, folder, 'cli.mjs'), op],
      { cwd: p, encoding: 'utf8', input: JSON.stringify(input) });
    assert.equal(out.status, 0, out.stderr);
    return JSON.parse(out.stdout);
  }
  assert.equal(cli('setup', profile).phase, 'ready');
  const first = cli('begin', order);
  assert.equal(cli('status').card.id, first.card.id);
  put(p, folder + '/project.json', JSON.stringify({ ...profile, name: 'Changed' }));
  assert.equal(cli('status').phase, 'blocked');
});

test('adoption carries blank templates, preserves host records and discovers component conventions', t => {
  const p = host(t);
  const existing = [
    'packages/store/docs/architecture/decisions/0001-storage.md',
    'packages/store/docs/architecture/decisions/0002-cache.adoc',
    'docs/Research/archive/measurement.rst', 'ADRs/previous.mdx',
    'src/decisions/readme.md', 'research/fetch.py'
  ];
  for (const path of existing) {
    fs.mkdirSync(join(p, path, '..'), { recursive: true });
    put(p, path, 'Host content');
  }
  install(pack, p, true);
  assert.deepEqual(discover(p).recordLocations, {
    research: ['docs/Research'],
    decisions: ['ADRs', 'packages/store/docs/architecture/decisions']
  });
  for (const path of existing) assert.equal(get(p, path), 'Host content');
  for (const name of ['ADR_TEMPLATE.md', 'RESEARCH_TEMPLATE.md']) {
    assert.equal(get(p, join(folder, name)), get(pack, name));
  }
  assert(!exists(p, 'docs/adr'));
  const child = host(t);
  install(join(p, folder), child, true);
  assert(!exists(child, 'docs'));
  assert.deepEqual(discover(child).recordLocations, { research: [], decisions: [] });
});

test('scoped records can change during an order and editing them invalidates old checks', t => {
  const p = host(t, true);
  const paths = ['docs/adr/0001-ownership.md', 'docs/research/2026-12-15-options.md'];
  run(p, 'begin', { ...order, paths, goal: 'Draft a decision with evidence', acceptance: ['Sources linked'] });
  for (const path of paths) {
    fs.mkdirSync(join(p, path, '..'), { recursive: true });
    put(p, path, 'Draft');
  }
  assert.equal(observe(p).phase, 'verified');
  put(p, paths[0], 'Proposed. See [evidence](../research/2026-12-15-options.md).');
  assert.throws(() => run(p, 'finish', { results: ['Sources linked'] }), /stale/);
  observe(p);
  assert.equal(run(p, 'finish', { results: ['Sources linked'] }).outcome, 'local-only');
});

test('new projects use the same AGENTS.md entry in Claude Code and Codex', t => {
  const p = host(t);
  assert.equal(install(pack, p, false).claude, 'create CLAUDE.md');
  assert(!exists(p, 'CLAUDE.md'));
  install(pack, p, true);
  assert.equal(get(p, 'CLAUDE.md'), get(root, 'CLAUDE.md'));
  assert.match(get(p, 'CLAUDE.md'), /^@AGENTS\.md$/m);
  assert.match(get(p, 'AGENTS.md'), /\.software-factory\/COORDINATOR\.md/);
  assert(discover(p).signals.includes('CLAUDE.md'));
  assert.equal(install(pack, p, true).status, 'already-installed');
});

test('Claude instructions keep their own rules and share only the coordinator', t => {
  for (const hidden of [false, true]) {
    const p = host(t);
    const file = hidden ? '.claude/CLAUDE.md' : 'CLAUDE.md';
    const prefix = hidden ? '../' : '';
    if (hidden) fs.mkdirSync(join(p, '.claude'));
    const original = 'Keep host policy.\n```\n@' + prefix + 'AGENTS.md\n```\n';
    put(p, file, original);
    put(p, 'AGENTS.md', 'Host-specific Codex policy.');
    assert.equal(install(pack, p, false).claude, 'append to ' + file);
    assert.equal(get(p, file), original);
    install(pack, p, true);
    const body = get(p, file);
    assert(body.startsWith(original));
    assert(body.split('\n').includes('@' + prefix + folder + '/COORDINATOR.md'));
    if (hidden) assert(!exists(p, 'CLAUDE.md'));
    assert.equal(install(pack, p, true).status, 'already-installed');
    assert.equal(get(p, file), body);
  }
});

test('existing imports and internal Claude symlinks are reused, unrelated symlinks refused', t => {
  const p = host(t);
  const original = '@./AGENTS.md\n\nMy instructions';
  put(p, 'CLAUDE.md', original);
  assert.equal(install(pack, p, true).claude, 'reuse CLAUDE.md');
  assert.equal(get(p, 'CLAUDE.md'), original);
  const b = host(t);
  put(b, 'AGENTS.md', 'Shared policy');
  fs.symlinkSync('AGENTS.md', join(b, 'CLAUDE.md'));
  assert.equal(install(pack, b, true).claude, 'reuse CLAUDE.md');
  assert.equal(get(b, 'CLAUDE.md'), get(b, 'AGENTS.md'));
  const other = host(t);
  fs.symlinkSync(join(p, 'CLAUDE.md'), join(other, 'CLAUDE.md'));
  assert.throws(() => install(pack, other, true), /symlink/);
  assert(!exists(other, folder));
  assert(!exists(other, 'AGENTS.md'));
  assert.equal(get(p, 'CLAUDE.md'), original);
});

test('assistant configuration cannot be a routine implementation target', t => {
  const p = host(t, true);
  for (const file of ['CLAUDE.md','.claude/settings.json','CLAUDE.local.md',
      'src/CLAUDE.md','AGENTS.override.md','.codex/config.toml','.mcp.json']) {
    assert.equal(run(p, 'begin', { ...order, paths: [file] }).phase, 'blocked');
    run(p, 'cancel', null, 'Review assistant policy');
  }
});
