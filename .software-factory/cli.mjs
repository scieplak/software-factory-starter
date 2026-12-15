import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { dirname } from 'node:path';
import { route } from './lib/route.mjs';
import { discover } from './lib/discover.mjs';
import { install } from './lib/install.mjs';
import { workflow } from './lib/workflow.mjs';
import { ensure } from './lib/io.mjs';

const source = dirname(fileURLToPath(import.meta.url));
const root = dirname(source);
const [op = 'help', ...args] = process.argv.slice(2);
const help = [
  'Software Factory Starter',
  'node .software-factory/cli.mjs install ../target [--apply]',
  'node .software-factory/cli.mjs inspect | status | handoff | history',
  'node .software-factory/cli.mjs setup | begin | finish      (JSON on stdin)',
  'node .software-factory/cli.mjs route OPERATION TARGET RISK    (advisory only)',
  'node .software-factory/cli.mjs check ID -- COMMAND [ARG...]',
  'node .software-factory/cli.mjs observe ID "observed result"',
  'node .software-factory/cli.mjs cancel "reason"',
  'Profiles, examples and recovery: .software-factory/OPERATIONS.md'
].join('\n');

function main() {
  if (op === 'install') {
    ensure(args.length === 1 || (args.length === 2 && args[1] === '--apply'), help);
    return install(source, args[0], args[1] === '--apply');
  }
  if (op === 'route') {
    ensure(args.length === 3, help);
    return route(...args);
  }
  if (op === 'inspect') return discover(root);
  ensure(['setup','begin','check','observe','cancel','status','handoff','history','finish'].includes(op), help);
  const input = ['setup','begin','finish'].includes(op);
  ensure(!input || !process.stdin.isTTY, 'Expected one JSON object on stdin. See OPERATIONS.md.');
  return workflow(root, op, args, input ? JSON.parse(fs.readFileSync(0, 'utf8')) : null);
}
try {
  if (op === 'help' || op === '--help') console.log(help);
  else console.log(JSON.stringify(main(), null, 2));
} catch (e) {
  console.error('Stopped: ' + e.message);
  process.exitCode = 1;
}
