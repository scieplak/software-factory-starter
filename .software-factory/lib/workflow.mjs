import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { checkRunner, sandboxSpec, runnerVersion } from './sandbox.mjs';
import { regularFile, ensure, sha, snapshot, folder, atomicJSON, serialized, readState, validateRoot } from './io.mjs';

const line = x => typeof x === 'string' && x.trim() && x.length <= 2000;
const lines = a => Array.isArray(a) && a.length && a.every(line);
const time = () => new Date().toISOString();
const id = x => typeof x === 'string' && /^[a-z][a-z0-9-]{0,40}$/.test(x);
function validProfile(input) {
  const { name, purpose, audience, firstOutcome, constraints, checks } = input;
  ensure([name, purpose, audience, firstOutcome].every(line), 'Provide name, purpose, audience and firstOutcome.');
  ensure(Array.isArray(constraints) && constraints.every(line), 'Use a list of constraints.');
  ensure(Array.isArray(checks) && checks.length && new Set(checks.map(c => c.id)).size === checks.length,
    'At least one check is required. IDs must be unique.');
  const normalized = checks.map(c => {
    ensure(id(c.id) && (('command' in c) !== ('observe' in c)), 'Use a check id and exactly one of command or observe.');
    if ('observe' in c) {
      ensure(line(c.observe), 'State what to observe.');
      return { id: c.id, observe: c.observe };
    }
    ensure(lines(c.command), 'Use a nonempty argument array for the command.');
    return { id: c.id, command: c.command, sandbox: sandboxSpec(c.sandbox) };
  });
  return { name, purpose, audience, firstOutcome, constraints, checks: normalized };
}

function allowed(path, paths) {
  if (/(^|\/)(\.aws|\.azure|\.kube|\.docker|\.terraform|\.npmrc|\.github\/actions|Dockerfile(?:\..*)?)(\/|$)|\.(pem|key|p12|pfx|plan)$/i.test(path)) return false;
  if (/(^|\/)(infra|infrastructure|deploy|terraform|k8s|helm|environments|cloudbuild\.ya?ml)(\/|$)|\.(tf|tfvars|tfstate|tfplan|hcl)(\..*)?$/i.test(path)) return false;
  if (/(^|\/)(\.git|\.software-factory|AGENTS(?:\.override)?\.md|CLAUDE(?:\.local)?\.md|\.claude|\.codex|\.mcp\.json|\.env(?:\..*)?|\.gitlab-ci\.yml|\.github\/workflows)(\/|$)/i.test(path)) return false;
  return paths.some(scope => path === scope || path.startsWith(scope + '/'));
}
function order(input, root, profileHash) {
  const { goal, risk, acceptance, paths } = input;
  ensure(line(goal) && lines(acceptance) && lines(paths), 'Provide a goal, acceptance criteria and planned paths.');
  ensure(paths.every(p => !/[\\*?\[\]{}\x00]/.test(p) && !p.split('/').some(s => !s || s === '.' || s === '..')),
    'Use relative file or directory paths without wildcards or trailing slashes.');
  ensure(['R0', 'R1', 'R2', 'R3'].includes(risk), 'Choose a risk level from R0 through R3.');
  const blocked = risk === 'R2' || risk === 'R3' || !paths.every(p => allowed(p, paths));
  return { id: randomUUID(), goal, risk, acceptance, paths, profileHash, opened: time(),
    blocked: blocked ? 'Specialist review required.' : null,
    base: snapshot(root), failures: 0, proof: {} };
}

function assess(root, task, profile) {
  const now = snapshot(root);
  const changed = [...new Set([...Object.keys(task.base), ...Object.keys(now)])]
    .filter(p => task.base[p] !== now[p]);
  const outside = changed.filter(path => !allowed(path, task.paths));
  const digest = sha(JSON.stringify(now));
  const pending = profile.checks.filter(c => task.proof[c.id]?.digest !== digest ||
    (c.command && task.proof[c.id]?.runner !== runnerVersion)).map(c => c.id);
  return { digest, changed, outside, pending };
}

function summarize(root, state, profile, profileHash) {
  const task = state.active;
  const last = state.history.at(-1) ?? null;
  if (!task) return { phase: 'ready', profile, last };
  const { base, ...card } = task;
  const view = assess(root, task, profile);
  const blocked = task.blocked || (task.profileHash !== profileHash && 'Project profile changed.') ||
    (view.outside.length && 'Changes outside approved scope.') || null;
  const phase = blocked ? 'blocked' : view.pending.length ? 'working' : 'verified';
  return { phase, profile, card, ...view, blocked };
}

function handoff(root, status) {
  const head = spawnSync('git', ['-C', root, 'rev-parse', '--verify', '--quiet', 'HEAD'],
    { encoding: 'utf8', env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
  ensure(head.status === 0 || head.status === 1, 'Cannot inspect the current Git revision.');
  const result = {
    phase: status.phase,
    head: head.status === 0 ? head.stdout.trim() : null,
    authority: 'Context only. No approval or proof transfers. Verify the candidate again.'
  };
  if (!status.card) return { ...result, active: false };
  // No free text, logs, file names, commands, environment values or proof notes.
  const { id, risk, acceptance, paths } = status.card;
  return { ...result, active: true, id, risk, digest: status.digest,
    criteriaCount: acceptance.length, scopeCount: paths.length,
    changedCount: status.changed.length, outsideCount: status.outside.length,
    pending: status.pending, blocked: status.blocked };
}

export function workflow(root, action, args, data) {
  validateRoot(root);
  const workspace = join(root, folder);
  const path = join(workspace, 'project.json');
  if (action === 'status' || action === 'handoff') {
    ensure(args.length === 0, 'This command takes no arguments.');
    const state = readState(workspace);
    let status;
    if (fs.lstatSync(path, { throwIfNoEntry: false })) {
      const raw = regularFile(path);
      status = summarize(root, state, validProfile(JSON.parse(raw)), sha(raw));
    } else {
      ensure(!state.active, 'Active work order has lost its profile. Recover it before continuing.');
      status = { phase: 'needs-setup', next: 'Inspect the repository and ask the owner about the first outcome.' };
    }
    return action === 'handoff' ? handoff(root, status) : status;
  }

  return serialized(workspace, (state, save) => {
    if (action === 'setup') {
      ensure(!fs.lstatSync(path, { throwIfNoEntry: false }), 'A project profile already exists. Review it before editing.');
      ensure(!state.active, 'Active work order has lost its profile. Recover it before continuing.');
      const profile = validProfile(data);
      atomicJSON(path, profile);
      return { phase: 'ready', profile };
    }
    if (action === 'history') return state.history;
    if (action === 'cancel') {
      ensure(state.active && line(args[0]), 'Provide a cancellation reason for the active order.');
      const { base, ...card } = state.active;
      state.history.push({ ...card, closed: time(), outcome: 'cancelled', reason: args[0] });
      state.active = null;
      save();
      return { phase: 'cancelled', files: 'unchanged' };
    }
    ensure(fs.existsSync(path), 'Setup required. See COORDINATOR.md.');
    const raw = regularFile(path);
    const profile = validProfile(JSON.parse(raw));
    const hash = sha(raw);
    const status = () => summarize(root, state, profile, hash);
    if (action === 'begin') {
      ensure(!state.active, 'An order is already open. Resume or explicitly cancel it.');
      state.active = order(data, root, hash);
      save();
      return status();
    }
    const task = state.active;
    ensure(task, 'No active work order.');
    const before = status();
    ensure(!before.blocked, before.blocked);
    if (action === 'finish') {
      ensure(before.phase === 'verified', 'Missing or stale checks: ' + before.pending.join(', '));
      ensure(lines(data.results) && data.results.length === task.acceptance.length,
        'Provide one result per acceptance criterion, in order.');
      ensure(data.minutes === undefined || (Number.isFinite(data.minutes) && data.minutes >= 0),
        'Human minutes must be a nonnegative number if known.');
      const { base, ...card } = task;
      const record = { ...card, closed: time(), outcome: 'local-only', results: data.results,
        minutes: data.minutes, lesson: line(data.lesson) ? data.lesson : undefined,
        changed: before.changed, digest: before.digest };
      state.history.push(record);
      state.active = null;
      save();
      return record;
    }
    ensure(action === 'check' || action === 'observe', 'Unknown operation.');
    const [key, ...rest] = args;
    const check = profile.checks.find(c => c.id === key);
    ensure(check, 'Unknown check ID.');
    let note;
    if (action === 'observe') {
      ensure(check.observe && line(rest[0]) && rest.length === 1,
        'Only observation checks accept a short evidence note.');
      note = rest[0];
    } else {
      ensure(check.command && rest[0] === '--' &&
        JSON.stringify(rest.slice(1)) === JSON.stringify(check.command),
        'Pass the reviewed command explicitly after --. It must match the configured argument array.');
    }

    // Re-running a check invalidates the old proof, even if the process is interrupted.
    delete task.proof[key];
    save();
    let execution;
    if (action === 'check') {
      try {
        const files = snapshot(root);
        ensure(sha(JSON.stringify(files)) === before.digest, 'Files changed before the sandbox check.');
        execution = checkRunner.run(root, check, files);
        ensure(execution.runner === runnerVersion, 'Missing sandbox receipt.');
      } catch (error) {
        task.failures++;
        if (task.failures >= 3) task.blocked = 'Three failed checks. Review the cause before starting a new order.';
        save();
        throw new Error('Check failed: ' + key + '. ' + error.message);
      }
    }
    const after = status();
    ensure(!after.blocked && before.digest === after.digest,
      'Files changed during verification. Review the worktree and repeat the check.');
    task.proof[key] = { at: time(), digest: after.digest, kind: action, note, ...execution };
    save();
    return status();
  });
}
