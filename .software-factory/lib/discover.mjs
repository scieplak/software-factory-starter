import { join, basename } from 'node:path';
import { trackedAndNew, regularFile, folder } from './io.mjs';

const signals = new Set([
  'AGENTS.md','CONTRIBUTING.md','README.md','CODEOWNERS','package.json','pnpm-lock.yaml',
  'package-lock.json','bun.lock','yarn.lock','pyproject.toml','uv.lock','requirements.txt',
  'Pipfile','setup.py','go.mod','Cargo.toml','build.gradle','build.gradle.kts','pom.xml',
  'Gemfile','composer.json','Package.swift','mix.exs','Makefile','Justfile','Taskfile.yml',
  'Dockerfile','docker-compose.yml','compose.yaml','.gitlab-ci.yml','Jenkinsfile',
  'WORKSPACE','main.tf','dbt_project.yml','CMakeLists.txt','deno.json'
]);

export function discover(root) {
  const files = trackedAndNew(root).filter(path => !path.startsWith(folder + '/'));
  const all = files.filter(p => signals.has(basename(p)) || p.startsWith('.github/workflows/') ||
    /\.(sln|csproj|tf|xcodeproj)$/.test(p));
  const result = {
    signals: all.slice(0, 60), omitted: Math.max(0, all.length - 60),
    note: 'Hints only. Read repository guidance. No dependency installation, setup scripts or network calls.'
  };
  if (all.includes('package.json')) {
    try { result.scriptNames = Object.keys(JSON.parse(regularFile(join(root, 'package.json'))).scripts ?? {}); }
    catch { result.warning = 'Cannot read package.json. Confirm checks independently.'; }
  }
  return result;
}
