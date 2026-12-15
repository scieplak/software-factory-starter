import fs from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { ensure, sha } from './io.mjs';

export const runnerVersion = 'docker-offline-v1';
const digestRef = /^[a-z0-9][a-z0-9._/-]*(?::[0-9]+\/[a-z0-9._/-]+)?@sha256:[a-f0-9]{64}$/;
const sensitiveName = /(^|[._-])(secrets?|credentials?|token|password|passwd|kubeconfig|id_rsa|id_ed25519|auth|private[-_]?key|service[-_]?account|terraform\.tfstate)([._-]|$)|\.(key|pem|pfx|p12|tfvars|tfstate|tfplan|jks|kdbx|sqlite|db)$/i;

export function sandboxSpec(value) {
  ensure(value && typeof value.image === 'string' && digestRef.test(value.image),
    'A reviewed local image pinned by repository@sha256 digest is required. No host fallback.');
  ensure(Object.keys(value).every(key => ['image', 'inputs'].includes(key)),
    'Sandbox options are restricted to image and inputs.');
  const { image, inputs } = value;
  ensure(Array.isArray(inputs) && inputs.length > 0 && inputs.length <= 512,
    'List 1–512 exact input file paths.');
  const names = new Set();
  for (const path of inputs) {
    ensure(typeof path === 'string' && path.length <= 512 &&
      path.split('/').every(part => /^[a-zA-Z0-9_][a-zA-Z0-9_. +@-]*$/.test(part)
        && !sensitiveName.test(part) && !['node_modules','AGENTS.md','CLAUDE.md'].includes(part)),
      'Input denied. Use explicit ordinary source paths without hidden files or secret-like names.');
    ensure(!names.has(path.toLowerCase()), 'Duplicate input name.');
    names.add(path.toLowerCase());
  }
  return { image, inputs };
}

// No tree mount. Copy only files from the exact worktree snapshot being verified.
export function stageInputs(root, dest, spec, snapshot) {
  const { inputs } = sandboxSpec(spec);
  let size = 0;
  for (const path of inputs) {
    const expected = snapshot[path];
    ensure(typeof expected === 'string' && !expected.startsWith('link:'), 'Input missing, ignored or linked: ' + path);
    let parent = root;
    for (const part of path.split('/').slice(0, -1)) {
      parent = join(parent, part);
      ensure(fs.lstatSync(parent).isDirectory(), 'Input directory is not a regular directory.');
    }
    const source = join(root, path);
    const stat = fs.lstatSync(source);
    ensure(stat.isFile() && stat.nlink === 1, 'Expected one regular, unlinked input.');
    size += stat.size;
    ensure(size <= 32 * 1024 * 1024, 'Sandbox inputs exceed 32 MiB.');
    const data = fs.readFileSync(source);
    ensure(expected === (stat.mode & 0o111) + ':' + sha(data), 'Input changed during staging.');
    const copy = join(dest, path);
    fs.mkdirSync(dirname(copy), { recursive: true, mode: 0o755 });
    fs.writeFileSync(copy, data, { flag: 'wx', mode: stat.mode & 0o111 ? 0o555 : 0o444 });
  }
}

function localEngine() {
  const endpoints = ['/var/run/docker.sock', join(homedir(), '.docker/run/docker.sock')];
  const endpoint = endpoints.find(p => fs.statSync(p, { throwIfNoEntry: false })?.isSocket());
  ensure(endpoint, 'No supported local Docker socket. Host execution disabled.');
  ensure(!process.env.DOCKER_HOST || process.env.DOCKER_HOST === 'unix://' + endpoint,
    'Conflicting DOCKER_HOST. Review the local engine before testing.');
  ensure(!process.env.DOCKER_CONTEXT || ['default','desktop-linux'].includes(process.env.DOCKER_CONTEXT),
    'Custom Docker context is unsupported.');
  return 'unix://' + endpoint;
}

function dockerClient(directory) {
  const engine = localEngine();
  const path = '/usr/bin:/usr/local/bin:/opt/homebrew/bin:/bin';
  const docker = path.split(':').map(p => join(p, 'docker')).find(p => fs.statSync(p, { throwIfNoEntry: false })?.isFile());
  ensure(docker, 'Install a trusted Docker CLI outside the project.');
  return (args, attached = false) => {
    const result = spawnSync(docker, ['--config', directory, '--host', engine, ...args], {
      env: { PATH: path, HOME: directory }, shell: false, cwd: directory,
      timeout: attached ? 120000 : 15000, killSignal: 'SIGKILL',
      stdio: ['ignore', attached ? 'ignore' : 'pipe', 'ignore'], encoding: 'utf8', maxBuffer: 128 * 1024
    });
    ensure(!result.error, 'Docker ' + args[0] + ' failed or timed out.');
    ensure(result.status === 0 || (attached && result.status !== null), 'Docker ' + args[0] + ' failed. Check the local engine and reviewed image.');
    return result.stdout?.trim();
  };
}

export function createArgs(name, work, image, command) {
  ensure(!work.includes(',') && !work.includes('"'), 'Unsupported staging directory name.');
  ensure(Array.isArray(command) && command.length && /^[a-zA-Z0-9_/.+-]+$/.test(command[0]) &&
    !command[0].startsWith('-'), 'Provide a program inside the image.');
  return ['create', '--name', name, '--pull=never', '--network=none', '--read-only',
    '--cap-drop=ALL', '--security-opt=no-new-privileges=true', '--user=65532:65532',
    '--memory=512m', '--memory-swap=512m', '--pids-limit=128', '--cpus=1',
    '--no-healthcheck', '--log-driver=none', '--workdir=/workspace',
    '--env=HOME=/tmp', '--env=TMPDIR=/tmp',
    '--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=64m,mode=1777',
    '--mount', 'type=bind,src=' + work + ',dst=/workspace,readonly,bind-recursive=disabled',
    '--entrypoint=' + command[0], image, ...command.slice(1)];
}

export const checkRunner = {
  run(root, check, before) {
    const spec = sandboxSpec(check.sandbox);
    const temp = fs.mkdtempSync(join(fs.realpathSync(tmpdir()), 'factory-check-'));
    const name = 'factory-check-' + randomUUID();
    let cid, docker;
    try {
      const files = join(temp, 'files');
      fs.mkdirSync(files, { mode: 0o755 });
      stageInputs(root, files, spec, before);
      docker = dockerClient(temp);
      const volumes = JSON.parse(docker(['image','inspect','--format','{{json .Config.Volumes}}',spec.image]));
      ensure(volumes === null || !Object.keys(volumes).length, 'Images declaring writable volumes are not supported.');
      cid = docker(createArgs(name, files, spec.image, check.command));
      ensure(/^[a-f0-9]{64}$/.test(cid), 'Missing container identifier. Check ' + name);
      docker(['start','--attach',cid], true);
      const state = JSON.parse(docker(['inspect','--format','{{json .State}}',cid]));
      ensure(state.Status === 'exited' && state.ExitCode === 0 && !state.OOMKilled && !state.Error,
        'Check failed in the offline container. Exit code ' + state.ExitCode + '.');
      return { runner: runnerVersion, image: spec.image, inputs: spec.inputs.length };
    } finally {
      try {
        if (cid && /^[a-f0-9]{64}$/.test(cid)) {
          try { docker(['rm','--force','--volumes',cid]); }
          catch { throw new Error('Container cleanup needs operator review: ' + name); }
        }
      } finally { fs.rmSync(temp, { recursive: true, force: true }); }
    }
  }
};
