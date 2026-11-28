import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createBuild, loadVariant, serializeBuild, validateBuild, verifyPackagedBuild } from '../scripts/lib/artifact-profile.mjs';

const root = path.resolve(import.meta.dirname, '..');

test('canonical output is deterministic and validates its hash', async () => {
  const { schemaVersion, variant } = await loadVariant(root, 'web-production');
  const args = { schemaVersion, variant, variantName: 'web-production', identity: 'deploy-42', channel: 'production', commit: 'abc123' };
  const first = createBuild(args);
  const second = createBuild(args);
  assert.equal(serializeBuild(first), serializeBuild(second));
  validateBuild(first, second);
  assert.match(first.profileHash, /^sha256:[a-f0-9]{64}$/);
});

test('validation rejects edited profile, hash, and deployment inputs', async () => {
  const { schemaVersion, variant } = await loadVariant(root, 'web-production');
  const expected = createBuild({ schemaVersion, variant, variantName: 'web-production', identity: 'deploy-42', channel: 'production', commit: 'abc123' });
  for (const edit of [
    (value) => { value.profile.capabilities = []; },
    (value) => { value.profileHash = 'sha256:edited'; },
    (value) => { value.deployment.commit = 'stale'; }
  ]) {
    const changed = structuredClone(expected);
    edit(changed);
    assert.throws(() => validateBuild(changed, expected));
  }
});

test('generation fails when a reviewed production marker disagrees', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'artifact-profile-'));
  await mkdir(path.join(temp, 'config'));
  await mkdir(path.join(temp, 'web'));
  await writeFile(path.join(temp, 'config/artifact-profiles.json'), await readFile(path.join(root, 'config/artifact-profiles.json')));
  await writeFile(path.join(temp, 'web/index.html'), '<main>marker removed</main>');
  await writeFile(path.join(temp, 'web/app.js'), "fetch('/build.json')");
  await assert.rejects(loadVariant(temp, 'web-production'), /Production marker missing/);
});

test('packaged verification rejects an omitted or non-identical manifest', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'web-package-'));
  const { schemaVersion, variant } = await loadVariant(root, 'web-production');
  const expected = createBuild({ schemaVersion, variant, variantName: 'web-production', identity: 'deploy-42', channel: 'production', commit: 'abc123' });
  const generatedPath = path.join(temp, 'generated.json');
  const packagedPath = path.join(temp, 'build.json');
  await writeFile(generatedPath, serializeBuild(expected));

  await assert.rejects(verifyPackagedBuild({ generatedPath, packagedPath, expected }), /ENOENT/);
  await writeFile(packagedPath, `${serializeBuild(expected)} `);
  await assert.rejects(verifyPackagedBuild({ generatedPath, packagedPath, expected }), /not byte-identical/);
});
