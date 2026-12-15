import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { install } from '../lib/install.mjs';

const pack = fileURLToPath(new URL('../', import.meta.url));
const temp = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'factory-claude-')));
try {
  const env = {
    PATH: process.env.PATH,
    HOME: temp,
    CLAUDE_CONFIG_DIR: join(temp, 'config'),
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    ANTHROPIC_BASE_URL: 'http://127.0.0.1:1',
    DISABLE_AUTOUPDATER: '1',
    NO_COLOR: '1',
    TERM: 'dumb'
  };
  for (const hostEntry of [null, 'CLAUDE.md', '.claude/CLAUDE.md']) {
    const cwd = join(temp, hostEntry ? (hostEntry.startsWith('.') ? 'nested' : 'separate') : 'fresh');
    execFileSync('git',['init','-q',cwd]);
    if (hostEntry) {
      fs.mkdirSync(join(cwd,'.claude'));
      fs.writeFileSync(join(cwd,hostEntry),'Use the host review procedure.\n');
    }
    install(pack,cwd,true);
    const lines = execFileSync('claude',[
      '--setting-sources','project','--strict-mcp-config','--no-session-persistence',
      '--tools','','--no-chrome','--verbose','--output-format','stream-json','-p','/context all'
    ], { cwd, env, encoding: 'utf8', timeout: 20000, stdio: ['ignore','pipe','pipe'] });
    const events = lines.trim().split('\n').map(line=>JSON.parse(line));
    const init = events.find(e=>e.type === 'system' && e.subtype === 'init');
    const result = events.find(e=>e.type === 'result' && e.subtype === 'success');
    for (const name of ['factory','factory-plan']) {
      assert(init?.slash_commands?.includes(name), 'Missing Claude command ' + name);
    }
    assert(result?.result?.includes(join(cwd,hostEntry || 'CLAUDE.md')), 'Missing Claude entry');
    assert(result.result.includes(join(cwd,'.software-factory/COORDINATOR.md')), 'Missing coordinator import');
    assert(!fs.existsSync(join(cwd,'.software-factory/project.json')));
    console.log('PASS', hostEntry || 'fresh clone layout', 'coordinator and both Claude commands loaded');
  }
} finally {
  fs.rmSync(temp,{recursive:true,force:true});
}
