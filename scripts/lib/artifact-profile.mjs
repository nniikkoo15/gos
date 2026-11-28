import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function sha256(value) {
  return `sha256:${createHash('sha256').update(value).digest('hex')}`;
}

export async function loadVariant(root, variantName) {
  const registryPath = path.join(root, 'config/artifact-profiles.json');
  const registry = JSON.parse(await readFile(registryPath, 'utf8'));
  const variant = registry.variants[variantName];
  if (!variant) throw new Error(`Unknown artifact variant: ${variantName}`);

  for (const marker of variant.productionMarkers) {
    const contents = await readFile(path.join(root, marker.path), 'utf8');
    if (!contents.includes(marker.contains)) {
      throw new Error(`Production marker missing from ${marker.path}: ${marker.contains}`);
    }
  }
  return { schemaVersion: registry.schemaVersion, variant };
}

export function createBuild({ schemaVersion, variant, variantName, identity, channel, commit }) {
  if (!identity || !channel || !commit) throw new Error('identity, channel, and commit are required');
  const profile = {
    schemaVersion,
    platform: variant.platform,
    resolvedVariant: variantName,
    capabilities: variant.capabilities
  };
  return {
    deployment: { identity, channel, commit },
    profile,
    profileHash: sha256(canonicalJson(profile))
  };
}

export function serializeBuild(build) {
  return `${canonicalJson(build)}\n`;
}

export function validateBuild(build, expected) {
  if (canonicalJson(build.profile) !== canonicalJson(expected.profile)) throw new Error('Embedded profile is stale or edited');
  if (build.profileHash !== expected.profileHash) throw new Error('Embedded profile hash does not match the canonical profile');
  if (canonicalJson(build.deployment) !== canonicalJson(expected.deployment)) throw new Error('Embedded deployment identity does not match build input');
}

export async function verifyPackagedBuild({ generatedPath, packagedPath, expected }) {
  const generatedBytes = await readFile(generatedPath, 'utf8');
  const packagedBytes = await readFile(packagedPath, 'utf8');
  if (packagedBytes !== generatedBytes) throw new Error('Packaged build.json is not byte-identical to generated output');
  if (packagedBytes !== serializeBuild(expected)) throw new Error('Generated build.json is stale or edited');
  validateBuild(JSON.parse(packagedBytes), expected);
  return packagedBytes;
}
