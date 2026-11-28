import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBuild, loadVariant, verifyPackagedBuild } from './lib/artifact-profile.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const variantName = process.env.ARTIFACT_VARIANT || 'web-production';
const identity = process.env.DEPLOYMENT_IDENTITY || 'local-web-package';
const channel = process.env.DEPLOYMENT_CHANNEL || 'local';
const commit = process.env.GIT_COMMIT || 'uncommitted';
const { schemaVersion, variant } = await loadVariant(root, variantName);
const expected = createBuild({ schemaVersion, variant, variantName, identity, channel, commit });
await verifyPackagedBuild({
  generatedPath: path.join(root, 'build/generated/web/build.json'),
  packagedPath: path.join(root, 'dist/build.json'),
  expected
});
console.log(`Verified byte-identical packaged readback: /build.json (${expected.profileHash})`);
