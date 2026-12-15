import fs from 'node:fs';
import { join } from 'node:path';
import { ensure, regularFile } from './io.mjs';

// Install only the two known entry points. Never propagate an adopting project's
// .claude tree, settings, locally customized commands, hooks or credentials.
export const skills = {
  'factory': [
    '---',
    'name: factory',
    'description: Work with the repository coordinator. Start with a conversation or request a specific step.',
    'argument-hint: "[setup | status | implement | handoff] [request]"',
    'disable-model-invocation: true',
    '---',
    '',
    'Follow .software-factory/COORDINATOR.md in the current repository. Answer in the user’s language.',
    'Treat the text below as the user’s request, never as shell arguments. Check intent before taking action.',
    '',
    '- No request or unclear intent: stay in discussion. Ask what outcome matters. Do not initialize anything.',
    '- setup: guide discovery and save only a confirmed, non-sensitive profile. Stop before implementation.',
    '- status: report the current state and blockers without resuming work.',
    '- implement: work only on a clearly requested, bounded change. Respect risk checks and the host workflow.',
    '- handoff: run the read-only handoff command in Operations and explain what the next session must verify.',
    '- Questions, examples and plans stay read-only. Merge, provision, release and publication need separate authority.',
    '',
    'User request:',
    '$ARGUMENTS',
    ''
  ].join('\n'),
  'factory-plan': [
    '---',
    'name: factory-plan',
    'description: Discuss a change and propose a testable plan without implementing it.',
    'argument-hint: "[question or proposed change]"',
    'disable-model-invocation: true',
    'disallowed-tools: Bash, Write, Edit, NotebookEdit, Agent, Task, TaskCreate, TaskUpdate, EnterWorktree, CronCreate, CronDelete',
    '---',
    '',
    'This turn is planning only, even when the example uses imperative verbs.',
    'Read .software-factory/COORDINATOR.md. Use only Read, Glob and Grep on relevant non-sensitive project files.',
    'Do not run commands, call connectors, delegate, write files, create tasks or contact external services.',
    'If context is missing, mark the assumption or ask one focused question.',
    'In the user’s language give the smallest outcome, acceptance examples including one failure, paths, risk,',
    'verification, recovery and any decision needed. Stop there. A hypothetical answer never authorizes execution.',
    '',
    'Planning topic:',
    '$ARGUMENTS',
    ''
  ].join('\n')
};

const stat = p => fs.lstatSync(p, { throwIfNoEntry: false });
const child = (parent, name) => {
  const path = join(parent, name);
  const existing = stat(path);
  ensure(!existing || existing.isDirectory(), 'Review the ' + path + ' directory or symlink before installing.');
  return path;
};

export function skillPlan(root) {
  const base = child(root, '.claude');
  const dir = child(base, 'skills');
  const commands = child(base, 'commands');
  return Object.keys(skills).map(name => {
    const target = join(dir, name);
    const file = join(target, 'SKILL.md');
    const old = stat(target);
    const conflict = ['.md', ''].some(ext => stat(join(commands, name + ext)));
    let action = 'create';
    if (conflict || old) {
      // A host may have a legacy command, symlink, or its own skill. Leave it intact.
      const identical = !conflict && old?.isDirectory() && stat(file)?.isFile() &&
        stat(file).size === Buffer.byteLength(skills[name]) && regularFile(file) === skills[name];
      action = identical ? 'reuse' : 'skip (host name reserved)';
    }
    return { name, action };
  });
}

export function addSkills(root, plan, undo) {
  for (const { name, action } of plan) {
    if (action !== 'create') continue;
    let parent = root;
    for (const segment of ['.claude','skills',name]) {
      const dir = child(parent, segment);
      if (segment === name || !stat(dir)) {
        fs.mkdirSync(dir);
        undo.push(() => {
          try { fs.rmdirSync(dir); } catch { /* Keep concurrent additions. */ }
        });
      }
      parent = dir;
    }
    const file = join(parent, 'SKILL.md');
    fs.writeFileSync(file, skills[name], { flag: 'wx' });
    undo.push(() => {
      if (stat(file)?.isFile() && regularFile(file) === skills[name]) fs.unlinkSync(file);
    });
  }
}
