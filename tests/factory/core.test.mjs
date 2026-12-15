// Checks the factory core: plugin layout, risk rules, policy alignment and profile manifests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { globToRegExp, loadRules, classify } from '../../plugin/bin/factory-risk';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = p => readFileSync(join(root, p), 'utf8');
const json = p => JSON.parse(read(p));
const frontmatter = text => {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, 'missing frontmatter');
  return Object.fromEntries(m[1].split('\n').filter(l => /^[A-Za-z-]+:/.test(l))
    .map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
};

test('marketplace lists the plugin under its own name and an existing source', () => {
  const market = json('.claude-plugin/marketplace.json');
  const plugin = json('plugin/.claude-plugin/plugin.json');
  const entry = market.plugins.find(p => p.name === plugin.name);
  assert.ok(entry, 'plugin missing from marketplace');
  assert.match(entry.source, /^\.\/[^.]/);
  assert.ok(existsSync(join(root, entry.source, '.claude-plugin', 'plugin.json')));
});

test('every agent declares a name matching its file and a description', () => {
  const dir = join(root, 'plugin', 'agents');
  const files = readdirSync(dir).filter(f => f.endsWith('.md'));
  assert.ok(files.length >= 10);
  for (const f of files) {
    const fm = frontmatter(readFileSync(join(dir, f), 'utf8'));
    assert.equal(fm.name, f.replace(/\.md$/, ''), f);
    assert.ok(fm.description && fm.description.length > 40, f + ' needs a useful description');
    assert.ok(!('permissionMode' in fm) && !('hooks' in fm), f + ' uses a field plugin agents ignore');
  }
});

test('read-only roles cannot write files', () => {
  for (const role of ['analyst', 'verifier', 'security-reviewer', 'retro']) {
    const fm = frontmatter(read(`plugin/agents/${role}.md`));
    assert.match(fm.disallowedTools || '', /Write/, role);
    assert.match(fm.disallowedTools || '', /Edit/, role);
  }
});

test('every skill has a SKILL.md whose name matches its folder', () => {
  const dir = join(root, 'plugin', 'skills');
  for (const name of readdirSync(dir)) {
    const fm = frontmatter(readFileSync(join(dir, name, 'SKILL.md'), 'utf8'));
    assert.equal(fm.name, name);
    assert.ok(fm.description.length > 40);
  }
  assert.equal(frontmatter(read('plugin/skills/deliver/SKILL.md'))['disable-model-invocation'], 'true',
    'delivery must start only when a person asks');
});

test('globs match the way the risk rules expect', () => {
  assert.ok(globToRegExp('**/migrations/**').test('apps/api/migrations/0001.sql'));
  assert.ok(globToRegExp('**/migrations/**').test('migrations/0001.sql'));
  assert.ok(globToRegExp('docs/**').test('docs/adr/x.md'));
  assert.ok(!globToRegExp('docs/**').test('src/docs.rs'));
  assert.ok(globToRegExp('**/*.md').test('README.md'));
  assert.ok(!globToRegExp('*.md').test('docs/x.md'));
  assert.ok(globToRegExp('**/Dockerfile.*').test('apps/web/Dockerfile.dev'));
});

test('a change takes the highest class of its paths', () => {
  const rules = loadRules(join(root, 'no-such-repo'));
  assert.equal(classify(['docs/a.md'], rules).class, 'R0');
  assert.equal(classify(['apps/web/src/menu.ts'], rules).class, 'R1');
  assert.equal(classify(['README.md', 'apps/api/src/payments/intent.rs'], rules).class, 'R2');
  assert.equal(classify(['apps/api/src/main.rs', 'infra/gcp/prod/run.tf'], rules).class, 'R3');
  assert.equal(classify(['.claude/approvals.yml'], rules).files[0].class, 'R2', 'guardrails beat the markdown rule');
  assert.equal(classify(['docs/x.md', '.github/workflows/ci.yml'], rules).class, 'R2');
});

test('a malformed risk file is refused, not silently defaulted', () => {
  const repo = mkdtempSync(join(tmpdir(), 'risk-'));
  mkdirSync(join(repo, '.factory'));
  writeFileSync(join(repo, '.factory', 'risk.json'), JSON.stringify({ version: 1, default: 'R9', rules: [] }));
  assert.throws(() => loadRules(repo), /Unsupported risk rules/);
  writeFileSync(join(repo, '.factory', 'risk.json'), JSON.stringify({ version: 1, default: 'R1', rules: [{ class: 'R2', paths: [] }] }));
  assert.throws(() => loadRules(repo), /Invalid rule/);
});

test('every R2 and R3 path is owned by a human and named in the approvals policy', () => {
  const owners = read('policies/CODEOWNERS');
  const approvals = read('policies/approvals.yml');
  const risk = json('plugin/risk/default.json');
  const key = p => p.split('/').find(s => s && s !== '**' && !s.includes('*')) || p.replace(/^\*\*\//, '');
  for (const rule of risk.rules.filter(r => r.class === 'R2' || r.class === 'R3')) {
    for (const path of rule.paths) {
      const k = key(path);
      assert.ok(owners.includes(k), `CODEOWNERS misses ${k} (${path})`);
      assert.ok(approvals.includes(k), `approvals.yml misses ${k} (${path})`);
    }
  }
  assert.match(approvals, /^mode: observe$/m, 'the template must start in observe mode');
});

test('rulesets protect the default branch and guardrail paths', () => {
  const main = json('policies/rulesets/main-branch.json');
  const types = main.rules.map(r => r.type);
  for (const t of ['deletion', 'non_fast_forward', 'pull_request', 'required_status_checks']) assert.ok(types.includes(t), t);
  assert.equal(main.rules.find(r => r.type === 'pull_request').parameters.require_code_owner_review, true);
  const push = json('policies/rulesets/guardrail-paths.json');
  assert.equal(push.target, 'push');
  const restricted = push.rules[0].parameters.restricted_file_paths;
  for (const p of ['.github/**', '.claude/**', '.factory/**']) assert.ok(restricted.includes(p), p);
});

function validate(schema, value, path = '$') {
  const errors = [];
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path} not in ${schema.enum}`);
  if (schema.type === 'object') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return [`${path} is not an object`];
    for (const k of schema.required || []) if (!(k in value)) errors.push(`${path}.${k} missing`);
    for (const [k, v] of Object.entries(value)) {
      const sub = schema.properties?.[k] ??
        Object.entries(schema.patternProperties || {}).find(([re]) => new RegExp(re).test(k))?.[1];
      if (!sub) { if (schema.additionalProperties === false) errors.push(`${path}.${k} not allowed`); continue; }
      errors.push(...validate(sub, v, `${path}.${k}`));
    }
  }
  if (schema.type === 'array') {
    if (!Array.isArray(value)) return [`${path} is not an array`];
    if (schema.minItems && value.length < schema.minItems) errors.push(`${path} too short`);
    value.forEach((v, i) => errors.push(...validate(schema.items || {}, v, `${path}[${i}]`)));
  }
  if (schema.type === 'string') {
    if (typeof value !== 'string') return [`${path} is not a string`];
    if (schema.minLength && value.length < schema.minLength) errors.push(`${path} too short`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path} bad format`);
  }
  if (schema.type === 'boolean' && typeof value !== 'boolean') errors.push(`${path} is not a boolean`);
  return errors;
}

test('every profile manifest satisfies the contract', () => {
  const schema = json('profiles/contract.schema.json');
  const dirs = readdirSync(join(root, 'profiles'), { withFileTypes: true }).filter(d => d.isDirectory());
  assert.ok(dirs.length >= 1);
  for (const d of dirs) {
    const profile = json(`profiles/${d.name}/profile.json`);
    assert.deepEqual(validate(schema, profile), [], d.name);
    assert.equal(profile.name, d.name);
    for (const doc of profile.decisions) assert.ok(existsSync(join(root, doc)), doc);
    const rollback = profile.capabilities.rollback;
    assert.equal(rollback.needs_model, false, 'rollback must work without a model');
    assert.equal(rollback.needs_github, false, 'rollback must work without GitHub');
  }
});

test('the contract validator rejects a profile missing a capability', () => {
  const schema = json('profiles/contract.schema.json');
  const profile = json('profiles/gcp-rust-ts/profile.json');
  delete profile.capabilities.rollback;
  assert.ok(validate(schema, profile).some(e => e.includes('rollback missing')));
});
