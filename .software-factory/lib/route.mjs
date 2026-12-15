import { ensure } from './io.mjs';

// Design rehearsal only. No credential lookup, state change, authorization or executor.
const operations = {
  check: ['sandbox'],
  merge: ['repository'],
  plan: ['preview', 'staging', 'production'],
  provision: ['preview', 'staging', 'production'],
  deploy: ['preview', 'staging', 'production'],
  rollback: ['preview', 'staging', 'production'],
  diagnose: ['preview', 'staging', 'production'],
  access: ['preview', 'staging', 'production'],
  repair: ['preview', 'staging', 'production']
};

export function route(operation, environment, risk) {
  ensure(Object.hasOwn(operations, operation) && operations[operation].includes(environment),
    'Unsupported operation or target. See PLATFORM.md.');
  ensure(['R0', 'R1', 'R2', 'R3'].includes(risk), 'Declare R0, R1, R2 or R3.');
  const prod = environment === 'production';
  let floor = 'R0';
  if ((operation === 'provision' && environment === 'staging') || (prod && operation === 'plan')) floor = 'R2';
  if (operation === 'access' || operation === 'repair' || (prod && operation === 'provision')) floor = 'R3';
  const effective = risk > floor ? risk : floor;
  const report = (pilot, owner, next, future) => ({
    advisoryOnly: true, grantsAccess: false, operation, environment,
    declaredRisk: risk, minimumRisk: floor, effectiveRisk: effective, pilot, owner, next, future
  });
  if (effective === 'R3') return report('operator-only', operation === 'repair' ? 'data owner' : 'platform owner',
    'Prepare a restricted impact summary. An authorized operator controls execution.',
    'Keep operator control. No automatic apply or data repair.');
  if (effective === 'R2') return report('specialist-review', 'service owner and specialist',
    'Stop routine work. Document the boundary change and recovery plan.',
    'Require separate review for this class.');
  if (operation === 'check') return report('offline-check', 'coordinator',
    'Use the configured check in an isolated container. No host fallback.',
    'Require independent checks before release.');
  if (operation === 'diagnose') return report('sanitized-evidence', 'on-call engineer',
    'Use approved redacted signals. Reproduce on synthetic data. No live access.',
    'Automate grouping and draft a fix. Keep incident ownership with on-call.');
  if (operation === 'merge') return report('human-review', 'code owner',
    'Submit the tested revision for protected review.',
    'Consider a protected merge service for catalog changes with current integration proof.');
  if (operation === 'rollback') return report('on-call', 'on-call engineer',
    'Confirm the last known good version and data compatibility before switching traffic.',
    'A separate watchdog may restore traffic under a rehearsed policy. Never reverse data automatically.');
  if (operation === 'plan') return report('platform-review', 'platform owner',
    'Draft desired parameters offline. A separate restricted worker generates and redacts a real plan.',
    'Automate approved module plans only, with isolated state and no apply credentials.');
  if (operation === 'provision') return report('platform-review', 'platform owner',
    'Submit a disposable resource request. No cloud provisioning in this starter.',
    'A preview controller may instantiate a pinned template with quotas and verified expiry.');
  return report('release-review', 'release owner',
    'Hand off the exact tested artifact. No deploy credentials in this starter.',
    prod ? 'Only a separately approved release service may promote eligible artifacts after a successful pilot.'
      : 'A preview or staging controller may deploy a verified artifact with bounded exposure.');
}
