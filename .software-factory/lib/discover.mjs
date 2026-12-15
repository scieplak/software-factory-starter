import { join, basename } from 'node:path';
import { trackedAndNew, regularFile, folder } from './io.mjs';

const signals = new Set([
  'AGENTS.md','CLAUDE.md','CONTRIBUTING.md','README.md','CODEOWNERS','package.json','pnpm-lock.yaml',
  'package-lock.json','bun.lock','yarn.lock','pyproject.toml','uv.lock','requirements.txt',
  'Pipfile','setup.py','go.mod','Cargo.toml','build.gradle','build.gradle.kts','pom.xml',
  'Gemfile','composer.json','Package.swift','mix.exs','Makefile','Justfile','Taskfile.yml',
  'Dockerfile','docker-compose.yml','compose.yaml','.gitlab-ci.yml','Jenkinsfile',
  'WORKSPACE','main.tf','dbt_project.yml','CMakeLists.txt','deno.json'
]);

// Return candidate locations only. A path says nothing about approval or relevance.
function recordLocations(files) {
  const research = new Set();
  const decisions = new Set();
  for (const file of files) {
    if (!/\.(md|mdx|adoc|rst)$/i.test(file)) continue;
    const parts = file.split('/').slice(0, -1);
    let inDocs = false;
    for (const [i, segment] of parts.entries()) {
      if (/^docs?$/i.test(segment)) inDocs = true;
      if (i > 0 && !inDocs) continue;
      const isResearch = /^research$/i.test(segment);
      if (!isResearch && !/^(adrs?|decisions|architecture-decisions)$/i.test(segment)) continue;
      const group = isResearch ? research : decisions;
      group.add(parts.slice(0, i + 1).join('/'));
      break;
    }
  }
  return { research: [...research], decisions: [...decisions] };
}

export function discover(root) {
  const files = trackedAndNew(root).filter(path => !path.startsWith(folder + '/'));
  const all = files.filter(p => signals.has(basename(p)) || p.startsWith('.github/workflows/') ||
    /\.(sln|csproj|tf|xcodeproj)$/.test(p));
  const result = {
    recordLocations: recordLocations(files),
    signals: all.slice(0, 60), omitted: Math.max(0, all.length - 60),
    note: 'Hints only. Read repository guidance. No dependency installation, setup scripts or network calls.'
  };
  if (all.includes('package.json')) {
    try { result.scriptNames = Object.keys(JSON.parse(regularFile(join(root, 'package.json'))).scripts ?? {}); }
    catch { result.warning = 'Cannot read package.json. Confirm checks independently.'; }
  }
  return result;
}
