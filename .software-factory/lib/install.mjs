import fs from 'node:fs';
import { addSkills, skillPlan } from './claude.mjs';
import { join, resolve } from 'node:path';
import { ensure, folder, regularFile, validateRoot } from './io.mjs';

export const hook = [
  '<!-- software-factory-starter:start -->',
  '## Software Factory Coordinator',
  '',
  'Read .software-factory/COORDINATOR.md at the start of each session.',
  '@.software-factory/COORDINATOR.md',
  'Speak the user’s language. The coordinator is the sole interface for product work.',
  'Keep discussions, hypothetical examples and planning read-only. Setup does not authorize implementation.',
  'Respect existing project instructions and required reviews. Never weaken them.',
  'For an authorized new project, inspect the repository and guide setup in conversation.',
  '<!-- software-factory-starter:end -->'
].join('\n');

const files = [
  '.gitignore', 'COORDINATOR.md', 'DELIVERY.md', 'OPERATIONS.md', 'cli.mjs',
  'RESEARCH_TEMPLATE.md', 'ADR_TEMPLATE.md',
  'PLATFORM.md', 'CLAUDE_PROJECT.md', 'CLAUDE_CODE.md', 'lib/claude.mjs', 'lib/route.mjs', 'lib/sandbox.mjs', 'lib/io.mjs', 'lib/discover.mjs', 'lib/install.mjs', 'lib/workflow.mjs'
];

const stat = path => fs.lstatSync(path, { throwIfNoEntry: false });

function instruction(root, file) {
  const path = join(root, file);
  const existing = stat(path);
  const original = existing ? regularFile(path) : '';
  ensure(!original.includes('\u0000') && Buffer.from(original).length === (existing?.size ?? 0),
    file + ' must be UTF-8 text.');
  return { path, file, existing, original };
}

// A fenced example or an inline code span does not load instructions.
function hasImport(markdown, prefix) {
  let fence = '';
  for (const line of markdown.replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
    const marker = line.trimStart().match(/^(`{3,}|~{3,})/)?.[0];
    if (marker && !fence) { fence = marker; continue; }
    if (fence) {
      if (marker?.startsWith(fence)) fence = '';
      continue;
    }
    const words = line.replace(/(`+).*?\1/g, '').split(/\s+/);
    if (words.some(word => [prefix, './' + prefix].some(p =>
      word === '@' + p + 'AGENTS.md' || word === '@' + p + folder + '/COORDINATOR.md'))) return true;
  }
  return false;
}

function claudeEntry(root, agents) {
  let file = 'CLAUDE.md';
  let prefix = '';
  if (!stat(join(root, file))) {
    const hidden = join(root, '.claude');
    ensure(!stat(hidden) || stat(hidden).isDirectory(), 'Review the .claude path before installing.');
    if (stat(join(hidden, file))) {
      file = '.claude/CLAUDE.md';
      prefix = '../';
    }
  }
  const path = join(root, file);
  if (stat(path)?.isSymbolicLink()) {
    ensure(agents.existing && fs.realpathSync(path) === agents.path,
      'Review the CLAUDE.md symlink before installing.');
    return { file, path, reuse: true };
  }
  const entry = instruction(root, file);
  if (hasImport(entry.original, prefix)) return { ...entry, reuse: true };
  ensure(!entry.original.includes('<!-- software-factory-claude:'),
    'An existing Claude Code hook needs review.');
  // New checkouts share AGENTS.md. Keep existing Claude-specific instructions
  // separate from unrelated content the host may already have in AGENTS.md.
  const shared = entry.existing || /@(?:\.\/)?CLAUDE\.md/.test(agents.original)
    ? folder + '/COORDINATOR.md' : 'AGENTS.md';
  entry.block = ['<!-- software-factory-claude:start -->', '@' + prefix + shared,
    '<!-- software-factory-claude:end -->'].join('\n');
  return entry;
}

function appendEntry(entry) {
  const { existing, original, path, file, block } = entry;
  if (existing) ensure(regularFile(path) === original, file + ' changed during installation.');
  const gap = original ? (original.endsWith('\n') ? '\n' : '\n\n') : '';
  const added = gap + block + '\n';
  fs.writeFileSync(path, added, { flag: existing ? 'a' : 'wx' });
  return () => {
    if (regularFile(path) !== original + added) return;
    if (existing) fs.truncateSync(path, existing.size);
    else fs.unlinkSync(path);
  };
}

export function install(source, destination, apply) {
  ensure(destination, 'Provide the target Git repository path.');
  const root = fs.realpathSync(resolve(destination));
  validateRoot(root);
  const target = join(root, folder);
  const agents = { ...instruction(root, 'AGENTS.md'), block: hook };
  const claude = claudeEntry(root, agents);
  const skills = skillPlan(root);
  const assets = files.map(file => [file, regularFile(join(source, file))]);
  const current = stat(target);
  if (current) {
    ensure(current.isDirectory() && stat(join(target, 'lib'))?.isDirectory() &&
      agents.original.includes(hook) && claude.reuse &&
      assets.every(([file, body]) => regularFile(join(target, file)) === body),
      'Existing .software-factory/ differs. Nothing overwritten. Compare the files manually.');
    ensure(!skills.some(s => s.action === 'create'), 'Missing Claude skill. Compare the starter before restoring it.');
    return { status: 'already-installed', root, skills };
  }
  ensure(!agents.original.includes('<!-- software-factory-starter:'),
    'An existing hook needs review. No files written.');
  const describe = e => (e.reuse ? 'reuse ' : e.existing ? 'append to ' : 'create ') + e.file;
  const plan = { root, create: folder + '/', instructions: describe(agents), claude: describe(claude), skills };
  if (!apply) return { status: 'dry-run', ...plan };

  const created = [];
  const undo = [];
  fs.mkdirSync(target);
  try {
    fs.mkdirSync(join(target, 'lib'));
    for (const [file, body] of assets) {
      const out = join(target, file);
      fs.writeFileSync(out, body, { flag: 'wx' });
      created.push(out);
    }
    addSkills(root, skills, undo);
    undo.push(appendEntry(agents));
    if (!claude.reuse) undo.push(appendEntry(claude));
    return { status: 'installed', ...plan };
  } catch (e) {
    for (const restore of undo.reverse()) restore();
    for (const path of created) fs.unlinkSync(path);
    for (const path of [join(target,'lib'), target]) {
      try { fs.rmdirSync(path); } catch { /* Leave unrelated concurrent changes alone. */ }
    }
    throw e;
  }
}
