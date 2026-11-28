import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBuild, loadVariant, serializeBuild } from './lib/artifact-profile.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const variantName = process.env.ARTIFACT_VARIANT || 'web-production';
const input = {
  identity: process.env.DEPLOYMENT_IDENTITY || 'local-web-package',
  channel: process.env.DEPLOYMENT_CHANNEL || 'local',
  commit: process.env.GIT_COMMIT || 'uncommitted'
};
const { schemaVersion, variant } = await loadVariant(root, variantName);
const build = createBuild({ schemaVersion, variant, variantName, ...input });
const bytes = serializeBuild(build);
const generatedDir = path.join(root, 'build/generated/web');
const dist = path.join(root, 'dist');

await rm(dist, { recursive: true, force: true });
await mkdir(generatedDir, { recursive: true });
await mkdir(dist, { recursive: true });
await writeFile(path.join(generatedDir, 'build.json'), bytes);
await cp(path.join(root, 'web'), dist, { recursive: true });
await writeFile(path.join(dist, 'build.json'), bytes);
console.log(`Packaged ${input.identity} (${input.channel}) as ${variantName}`);
