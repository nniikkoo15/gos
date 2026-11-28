# Web artifact binding

The web package exposes its generated artifact identity at the public `/build.json` path. This is a mechanical package/readback contract, not evidence that an artifact was deployed, observed, or accepted.

## Build and verify

Supply immutable deployment inputs when packaging:

```sh
DEPLOYMENT_IDENTITY=web-2026-11-28 \
DEPLOYMENT_CHANNEL=production \
GIT_COMMIT="$(git rev-parse HEAD)" \
npm run build
npm run verify:web
```

The build validates reviewed production markers in `config/artifact-profiles.json`, creates canonical `build/generated/web/build.json`, and copies those exact bytes to `dist/build.json`. The manifest includes deployment identity, channel, commit, resolved variant, capability claims, and the SHA-256 hash of the canonical profile.

Serve `dist` as the deployment root. Consumers can read `/build.json`; `npm run verify:web` proves that local packaged readback is byte-identical to generation output and still agrees with its deployment inputs and production markers.

Do not edit generated or packaged manifests. Change the reviewed registry or implementation and rebuild instead.
