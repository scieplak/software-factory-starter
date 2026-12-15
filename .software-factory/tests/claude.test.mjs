import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { install } from '../lib/install.mjs';
import { skills } from '../lib/claude.mjs';
import { folder } from '../lib/io.mjs';
import { workflow } from '../lib/workflow.mjs';

const pack = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(pack, '..');
const read = file => fs.readFileSync(file, 'utf8');
const profile = {
  name: 'Private project', purpose: 'Private purpose', audience: 'Private audience',
  firstOutcome: 'Private objective', constraints: [],
  checks: [{ id: 'check-heading', observe: 'Private note' }]
};
const order = {
  goal: 'Private goal', risk: 'R1', paths: ['private.md'], acceptance: ['Private example']
};
function host(t) {
  const path = fs.mkdtempSync(join(tmpdir(), 'factory claude '));
  t.after(() => fs.rmSync(path, { recursive: true, force: true }));
  execFileSync('git', ['init','-q',path]);
  return path;
}
const run = (p, action, input, ...args) => workflow(p, action, args, input);
const invoke = (p, command) => JSON.parse(execFileSync(process.execPath, [join(p, folder,'cli.mjs'), command],
  {cwd:p,encoding:'utf8'}));

test('Claude entry points are consistent and user-invoked with no tool grants', t => {
  const p = host(t);
  const plan = install(pack, p, false);
  assert.deepEqual(plan.skills.map(x => x.action), ['create','create']);
  assert(!fs.existsSync(join(p,'.claude')));
  install(pack,p,true);
  for (const [name, body] of Object.entries(skills)) {
    const file = '.claude/skills/' + name + '/SKILL.md';
    assert.equal(read(join(p,file)),body);
    assert.equal(read(join(root,file)),body);
    assert.match(body,/^disable-model-invocation: true$/m);
    assert.doesNotMatch(body,/^allowed-tools:|^!`/m);
    assert.match(body,/\$ARGUMENTS/);
  }
  assert.match(skills['factory-plan'],/^disallowed-tools: .*Bash.*Write.*Edit.*Agent/m);
  assert.match(read(join(p,'AGENTS.md')),/^@\.software-factory\/COORDINATOR.md$/m);
  assert.equal(install(pack,p,true).status,'already-installed');
  assert(!fs.existsSync(join(p,'.claude/settings.json')));
  for (const name of ['CLAUDE_CODE.md','CLAUDE_PROJECT.md']) {
    assert.equal(read(join(p,folder,name)),read(join(pack,name)));
  }
});

test('host skills and legacy commands are preserved without propagation', t => {
  const p = host(t), child = host(t);
  const projectSkill=join(p,'.claude/skills/factory/SKILL.md');
  const legacy=join(p,'.claude/commands/factory-plan.md');
  fs.mkdirSync(join(p,'.claude/skills/factory'),{recursive:true});
  fs.mkdirSync(join(p,'.claude/commands'),{recursive:true});
  for (const file of [projectSkill,legacy]) fs.writeFileSync(file,'Host owned.');
  const result=install(pack,p,true);
  assert(result.skills.every(x=>x.action.startsWith('skip')));
  for (const file of [projectSkill,legacy]) assert.equal(read(file),'Host owned.');
  assert(!fs.existsSync(join(p,'.claude/skills/factory-plan')));
  install(join(p,folder),child,true);
  assert.equal(read(join(child,'.claude/skills/factory/SKILL.md')),skills.factory);
});

test('installer does not follow a link to another Claude configuration', t => {
  for (const segment of ['.claude','.claude/skills','.claude/commands']) {
    const p = host(t), other=host(t);
    if (segment!=='.claude') fs.mkdirSync(join(p,'.claude'));
    fs.symlinkSync(other,join(p,segment));
    assert.throws(()=>install(pack,p,true),/symlink|\.claude/);
    assert(!fs.existsSync(join(p,folder)));
    assert.deepEqual(fs.readdirSync(other),['.git']);
  }
});

test('status and handoff do not initialize or write to a fresh checkout', t => {
  const p = host(t);
  install(pack,p,true);
  assert.equal(invoke(p,'handoff').phase,'needs-setup');
  fs.writeFileSync(join(p,folder,'project.json'),JSON.stringify(profile));
  assert.equal(invoke(p,'status').phase,'ready');
  assert.equal(invoke(p,'handoff').active,false);
  assert(!fs.existsSync(join(p,folder,'local')));
});

test('handoff excludes free text, shows stale checks and preserves the active order', t => {
  const p = host(t);
  install(pack,p,true);
  run(p,'setup',profile);
  const active = run(p,'begin',order);
  fs.writeFileSync(join(p,'private.md'),'Private content');
  run(p,'observe',null,'check-heading','Private proof.');
  const state = join(p,folder,'local/state.json');
  const before = read(state);
  const first = invoke(p,'handoff');
  assert.equal(first.phase,'verified');
  assert.equal(first.id,active.card.id);
  assert.equal(first.head,null);
  assert.equal(first.changedCount,1);
  assert.equal(read(state),before);
  assert.doesNotMatch(JSON.stringify(first),/private/i);
  fs.appendFileSync(join(p,'private.md'),'changed');
  const next=invoke(p,'handoff');
  assert.notEqual(first.digest,next.digest);
  assert.deepEqual(next.pending,['check-heading']);
  fs.writeFileSync(join(p,'unplanned.txt'),'oops');
  assert.equal(invoke(p,'handoff').phase,'blocked');
  assert.equal(read(state),before);
  fs.mkdirSync(join(p,folder,'local/lock'));
  assert.throws(()=>run(p,'handoff'),/busy/);
});

test('missing profile cannot silently reset an active order', t => {
  const p = host(t);
  install(pack,p,true);
  run(p,'setup',profile);
  run(p,'begin',order);
  fs.renameSync(join(p,folder,'project.json'),join(p,folder,'local/profile.backup'));
  for (const action of ['status','handoff','setup']) {
    assert.throws(()=>run(p,action,profile),/lost its profile/);
  }
  assert(!fs.existsSync(join(p,folder,'project.json')));
});
