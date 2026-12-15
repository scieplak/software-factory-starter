import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { install } from '../lib/install.mjs';
import { workflow } from '../lib/workflow.mjs';
import { sandboxSpec, runnerVersion } from '../lib/sandbox.mjs';

const image = process.argv[2];
const spec = sandboxSpec({ image, inputs: ['probe.cjs'] });
const pack = fileURLToPath(new URL('../', import.meta.url));
const root = fs.mkdtempSync(join(tmpdir(), 'factory-smoke-'));
const profile = {
  name: 'Offline probe', audience: 'Platform', purpose: 'Validate the local check boundary',
  firstOutcome: 'Observe only the staged input', constraints: ['synthetic'],
  checks: [{ id: 'test', command: ['node', 'probe.cjs'], sandbox: spec }]
};
const run = (action, input, ...args) => workflow(root, action, args, input);
const check = () => run('check', null, 'test', '--', 'node', 'probe.cjs');
const source = join(root, 'probe.cjs');
process.env.FACTORY_SYNTHETIC_PROBE = 'only-a-marker';
try {
  execFileSync('git', ['init', '-q', root]);
  install(pack, root, true);
  fs.writeFileSync(join(root, '.gitignore'), '.env\n');
  fs.writeFileSync(join(root, '.env'), 'SYNTHETIC=marker\n');
  fs.writeFileSync(join(root, 'private.txt'), 'not part of the inputs\n');
  fs.writeFileSync(source, 'process.exit(19)');
  run('setup', profile);
  run('begin', { goal: 'Confirm isolation', paths: ['probe.cjs'], risk: 'R1',
    acceptance: ['Reject an intentional failure and pass the boundary checks.'] });
  assert.throws(check, /Exit code 19/);
  assert.throws(() => run('finish', { results: ['Should fail'] }), /Missing or stale/);
  fs.writeFileSync(source, [
    "const fs = require('fs');",
    "const expect = (ok,n) => { if (!ok) process.exit(n); };",
    "expect(process.getuid() === 65532, 21);",
    "expect(!process.env.FACTORY_SYNTHETIC_PROBE, 22);",
    "expect(fs.readdirSync('/workspace').join(',') === 'probe.cjs', 23);",
    "expect(Object.keys(require('os').networkInterfaces()).join(',') === 'lo', 24);",
    "expect(fs.readFileSync('/proc/net/route','utf8').trim().split('\\n').length === 1, 30);",
    "expect(!fs.existsSync('/var/run/docker.sock'), 25);",
    "const status = fs.readFileSync('/proc/self/status','utf8');",
    "expect(/NoNewPrivs:\\s+1/.test(status) && /CapEff:\\s+0+\\n/.test(status), 26);",
    "try { fs.writeFileSync('probe.cjs','changed'); process.exit(27); } catch (e) { expect(['EROFS','EACCES'].includes(e.code),28); }",
    "fs.writeFileSync('/tmp/ok','temporary');",
    "expect(fs.readFileSync('/proc/mounts','utf8').split('\\n').some(x => x.split(' ')[1]==='/' && x.split(' ')[3].split(',').includes('ro')), 29);"
  ].join('\n'));
  const verified = check();
  assert.equal(verified.phase, 'verified');
  assert.equal(verified.card.proof.test.runner, runnerVersion);
  assert.equal(run('finish', { results: ['Boundary checks passed.'] }).outcome, 'local-only');
  console.log('PASS negative exit, stale evidence, UID, environment, staged files, loopback only, no Docker socket, capabilities, no new privileges, read-only root and inputs, temporary scratch, local completion.');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
