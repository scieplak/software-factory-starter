import fs from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';

export const folder = '.software-factory';
export const sha = value => createHash('sha256').update(value).digest('hex');
export function ensure(condition, message) {
  if (!condition) throw new Error(message);
}
export function regularFile(path) {
  const stat = fs.lstatSync(path);
  ensure(stat.isFile() && stat.size <= 10_000_000, 'Expected a regular file under 10 MB: ' + path);
  return fs.readFileSync(path, 'utf8');
}
export function atomicJSON(path, value) {
  const tmp = path + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  fs.renameSync(tmp, path);
}
export function validateRoot(root) {
  const git = fs.lstatSync(join(root, '.git'), { throwIfNoEntry: false });
  ensure(git?.isDirectory() || git?.isFile(), 'Select a Git working tree root with its own .git entry.');
}
export function trackedAndNew(root) {
  validateRoot(root);
  return [...new Set(execFileSync('git',
    ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { maxBuffer: 32e6, encoding: 'utf8', env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } })
    .split('\0').filter(path => path && !path.startsWith(folder + '/local/')))].sort();
}

function fileHash(path) {
  const stat = fs.lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return null;
  if (stat.isSymbolicLink()) return 'link:' + sha(fs.readlinkSync(path));
  ensure(stat.isFile(), 'Cannot fingerprint a nested repository or special file: ' + path);
  const fd = fs.openSync(path, 'r');
  const hash = createHash('sha256');
  const buffer = Buffer.allocUnsafe(65536);
  try {
    let count;
    while ((count = fs.readSync(fd, buffer)) > 0) hash.update(buffer.subarray(0, count));
    return (stat.mode & 0o111) + ':' + hash.digest('hex');
  } finally { fs.closeSync(fd); }
}

export function snapshot(root) {
  const paths = trackedAndNew(root);
  return Object.fromEntries(paths.map(path => [path, fileHash(join(root, path))]).filter(([, hash]) => hash));
}
function loadState(file) {
  const state = fs.lstatSync(file, { throwIfNoEntry: false }) ? JSON.parse(regularFile(file)) :
    { version: 1, active: null, history: [] };
  ensure(state.version === 1 && Array.isArray(state.history), 'Unsupported state. Preserve it for review.');
  return state;
}

// Atomic saves let read-only clients inspect a snapshot without creating local
// files in a clean clone. Reject a known in-progress writer.
export function readState(workspace) {
  const local = join(workspace, 'local');
  const current = fs.lstatSync(local, { throwIfNoEntry: false });
  ensure(!current || current.isDirectory(), 'Expected a local directory, not a symlink.');
  ensure(!fs.lstatSync(join(local, 'lock'), { throwIfNoEntry: false }),
    'Coordinator busy. See OPERATIONS.md before recovering a stale lock.');
  return loadState(join(local, 'state.json'));
}

export function serialized(workspace, action) {
  const local = join(workspace, 'local');
  if (!fs.existsSync(local)) fs.mkdirSync(local, { mode: 0o700 });
  ensure(fs.lstatSync(local).isDirectory(), 'Expected a local directory, not a symlink.');
  const lock = join(local, 'lock');
  try { fs.mkdirSync(lock); } catch (e) {
    if (e.code === 'EEXIST') throw new Error('Coordinator busy. See OPERATIONS.md before recovering a stale lock.');
    throw e;
  }
  try {
    const file = join(local, 'state.json');
    const state = loadState(file);
    return action(state, () => atomicJSON(file, state));
  } finally { fs.rmdirSync(lock); }
}
