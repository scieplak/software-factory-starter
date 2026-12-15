import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { snapshot } from '../lib/io.mjs';
import { install } from '../lib/install.mjs';
import { createArgs, sandboxSpec, stageInputs } from '../lib/sandbox.mjs';
import { workflow } from '../lib/workflow.mjs';
import { route } from '../lib/route.mjs';

const image = 'registry.example/team/runtime@sha256:' + 'b'.repeat(64);
const spec = { image, inputs: ['src/build.js'] };
const pack = fileURLToPath(new URL('../', import.meta.url));

function fixture(t) {
  const parent = fs.mkdtempSync(join(tmpdir(), 'platform-test-'));
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
  const root = join(parent, 'repo');
  const stage = join(parent, 'stage');
  execFileSync('git', ['init','-q',root]);
  fs.mkdirSync(stage);
  fs.mkdirSync(join(root, 'src'));
  fs.writeFileSync(join(root, 'src/build.js'), 'example');
  return { root, stage };
}

test('sandbox requires a digest and an exact list of ordinary input paths', () => {
  for (const bad of [null, {}, { ...spec, image: 'node:latest' }, { ...spec, mount: '/' },
    { ...spec, inputs: [] }, { ...spec, inputs: ['a','A'] }])
    assert.throws(() => sandboxSpec(bad));
  for (const bad of ['.env', 'src/.env.dev', '../key','a/../../other','x//y', 'src/*',
    '/etc/hosts','src/.git/config','src/tls.key','src/token.json','id_rsa','infra/plan.tfplan',
    'creds/credentials.json', 'terraform.tfstate.backup', 'src/../file', 'file\\name'])
    assert.throws(() => sandboxSpec({ image, inputs: [bad] }), bad);
});

test('scoped copy excludes other files and refuses ignored, changed, linked and missing files', t => {
  const { root, stage } = fixture(t);
  fs.writeFileSync(join(root, '.gitignore'), 'ignored.txt\n');
  fs.writeFileSync(join(root, 'ignored.txt'), 'ignored');
  fs.writeFileSync(join(root, 'other.txt'), 'other');
  fs.symlinkSync('other.txt', join(root, 'alias.txt'));
  fs.symlinkSync('src', join(root, 'via'));
  const before = snapshot(root);
  stageInputs(root, stage, spec, before);
  assert.deepEqual(fs.readdirSync(stage), ['src']);
  assert.deepEqual(fs.readdirSync(join(stage, 'src')), ['build.js']);
  fs.writeFileSync(join(root, 'src/build.js'), 'changed');
  assert.throws(() => stageInputs(root, stage, spec, before), /changed/);
  for (const path of ['missing.txt','ignored.txt','alias.txt','via/build.js'])
    assert.throws(() => stageInputs(root, stage, { image, inputs: [path] }, before));
  fs.linkSync(join(root, 'other.txt'), join(root, 'linked.txt'));
  assert.throws(() => stageInputs(root, stage, { image, inputs: ['linked.txt'] }, snapshot(root)), /unlinked/);
});

test('Docker flags are fixed by the runner, arguments follow the pinned image', () => {
  const args = createArgs('test', '/staging', image, ['node', 'test.js', '--network=host']);
  const flags = args.slice(0, args.indexOf(image));
  for (const value of ['--read-only','--network=none','--pull=never','--cap-drop=ALL',
    '--security-opt=no-new-privileges=true','--user=65532:65532','--memory=512m','--pids-limit=128',
    '--cpus=1','--no-healthcheck','--log-driver=none','--entrypoint=node']) assert(flags.includes(value));
  assert(!flags.includes('--network=host'));
  assert.equal(flags.filter(a => a.startsWith('type=bind,')).length, 1);
  assert(flags.includes('type=bind,src=/staging,dst=/workspace,readonly,bind-recursive=disabled'));
  assert.throws(() => createArgs('test', '/staging', image, ['--privileged']));
});

test('legacy host commands stop before execution and routine work cannot edit infrastructure', t => {
  const { root } = fixture(t);
  const target = join(root, 'host-marker');
  install(pack, root, true);
  const command = [process.execPath, '-e', 'require("fs").writeFileSync(' + JSON.stringify(target) + ',"test")'];
  const profile = { name:'Example', purpose:'QA', audience:'Team', firstOutcome:'Smoke',
    constraints:[], checks:[{ id:'qa', command }] };
  assert.throws(() => workflow(root,'setup',[],profile), /No host fallback/);
  assert(!fs.existsSync(target));
  workflow(root,'setup',[],{ ...profile, checks:[{ id:'observe', observe:'Read' }] });
  for (const file of ['infra/main.tf','cloud/main.tf.json','deploy/release.sh',
    'environments/prod/readme.md','terraform.tfstate','k8s/cluster.yaml','cloudbuild.yaml', 'ops/Dockerfile', '.aws/credentials','prod/key.pem']) {
    const order = { goal:'Test', risk:'R0', acceptance:['Handoff'], paths:[file] };
    assert.equal(workflow(root,'begin',[],order).phase, 'blocked');
    workflow(root,'cancel',['Hand off']);
  }
});

test('routing is advisory and never grants deployment or credentials', () => {
  for (const risk of ['R0','R1','R2','R3']) {
    for (const target of ['preview','staging','production']) {
      for (const op of ['plan','provision','deploy','rollback','diagnose','access','repair']) {
        const r = route(op,target,risk);
        assert.equal(r.grantsAccess,false);
        assert.equal(r.advisoryOnly,true);
        assert(r.effectiveRisk >= risk);
        if (['access','repair'].includes(op) || (op === 'provision' && target === 'production'))
          assert.equal(r.pilot,'operator-only');
      }
    }
  }
  assert.equal(route('deploy','production','R1').pilot,'release-review');
  assert.equal(route('rollback','production','R1').pilot,'on-call');
  assert.equal(route('provision','preview','R1').pilot,'platform-review');
  assert.equal(route('check','sandbox','R1').pilot,'offline-check');
  assert.equal(route('merge','repository','R1').pilot,'human-review');
  assert.throws(() => route('check','production','R1'));
  assert.throws(() => route('provision','preview','unknown'));
  assert.throws(() => route('unknown','production','R1'));
});
