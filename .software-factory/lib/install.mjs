import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { ensure, folder, regularFile, validateRoot } from './io.mjs';

export const hook = [
  '<!-- software-factory-starter:start -->',
  '## Software Factory Coordinator',
  '',
  'Use .software-factory/COORDINATOR.md as the delivery playbook. Read it at the start of each session.',
  'Speak the user’s language. The coordinator is the sole interface for product work.',
  'If the project has no profile, inspect the repository and guide setup in conversation.',
  'Respect existing project instructions and required reviews. Never weaken them.',
  'Direct questions can be answered without starting a work order.',
  '<!-- software-factory-starter:end -->'
].join('\n');

const files = [
  '.gitignore', 'COORDINATOR.md', 'DELIVERY.md', 'OPERATIONS.md', 'cli.mjs',
  'RESEARCH_TEMPLATE.md', 'ADR_TEMPLATE.md',
  'lib/io.mjs', 'lib/discover.mjs', 'lib/install.mjs', 'lib/workflow.mjs'
];

export function install(source, destination, apply) {
  ensure(destination, 'Provide the target Git repository path.');
  const root = fs.realpathSync(resolve(destination));
  validateRoot(root);
  const target = join(root, folder);
  const entry = join(root, 'AGENTS.md');
  const existing = fs.lstatSync(entry, { throwIfNoEntry: false });
  const original = existing ? regularFile(entry) : '';
  ensure(!original.includes('\u0000') && Buffer.from(original).length === (existing?.size ?? 0),
    'AGENTS.md must be UTF-8 text.');
  const assets = files.map(file => [file, regularFile(join(source, file))]);
  const stat = fs.lstatSync(target, { throwIfNoEntry: false });
  if (stat) {
    ensure(stat.isDirectory() && fs.lstatSync(join(target,'lib'))?.isDirectory() &&
      original.includes(hook) && assets.every(([file, body]) => regularFile(join(target, file)) === body),
      'Existing .software-factory/ differs. Nothing overwritten. Compare the files manually.');
    return { status: 'already-installed', root };
  }
  ensure(!original.includes('<!-- software-factory-starter:'),
    'An existing hook needs review. No files written.');
  const plan = { root, create: folder + '/', instructions: existing ? 'append to AGENTS.md' : 'create AGENTS.md' };
  if (!apply) return { status: 'dry-run', ...plan };

  // Create only new files. A late conflict leaves the host instructions unchanged.
  const created = [];
  fs.mkdirSync(target);
  try {
    fs.mkdirSync(join(target, 'lib'));
    for (const [file, body] of assets) {
      const out = join(target, file);
      fs.writeFileSync(out, body, { flag: 'wx' });
      created.push(out);
    }
    const addition = (original ? (original.endsWith('\n') ? '\n' : '\n\n') : '') + hook + '\n';
    if (existing) ensure(regularFile(entry) === original, 'AGENTS.md changed during installation.');
    fs.writeFileSync(entry, addition, { flag: existing ? 'a' : 'wx' });
    return { status: 'installed', ...plan };
  } catch (e) {
    for (const path of created) fs.unlinkSync(path);
    for (const path of [join(target,'lib'), target]) {
      try { fs.rmdirSync(path); } catch { /* Leave unrelated concurrent changes alone. */ }
    }
    throw e;
  }
}
