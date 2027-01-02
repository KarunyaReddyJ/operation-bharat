# Operation Bharat working-tree recovery status

Date: 2027-01-02

## Important status

The source changes listed below are present in the persistent Vercel recovery sandbox at `/vercel/sandbox/repo` and staged in its Git index. They have **not** yet been committed to GitHub. The sandbox's direct Git HTTPS push has no interactive GitHub credentials. This note is deliberately explicit so this staging branch does not imply that the source changes are already present.

The existing remote staging branch is:
`staging/operation-bharat-recovery-20270102`

Its previous verified head was:
`6519c5ebcd85e689f2cbe73afb42b015761d7a9e`

## Staged source changes in the sandbox

- `src/maps.js`: five region-specific PBR terrain material sets and per-region geometry material groups.
- `src/terrain.js`: apply river and lake carving after DEM blending so water beds are not refilled by elevation data.
- `src/main.js`: refresh actor water depth before movement and expose the applied water speed factor in the test snapshot.
- `src/vehicles.js`: Cloudinary-backed vehicle LOD asset integration.
- `scripts/verify-artifacts.mjs`: vehicle and terrain asset validation.
- `tests/e2e/action-circumstances.spec.js`: water and vehicle interaction checks.
- `public/models/vehicles/LICENSES.md`: vehicle asset license/source inventory.
- `public/textures/terrain/README.md`: terrain texture source and usage inventory.

Generated `dist/` output was intentionally excluded from the staged source changes.

## Local recovery patch

A binary-safe patch was generated in the sandbox at:
`/tmp/operation-bharat-recovery.patch`

Compressed patch SHA-256:
`83c01d04db09b231ea676ee16f68a69f8212ff1299a2737e62c06362fb79635f`

Compressed patch size: 10,366 bytes. The patch is retained in the recovery sandbox; it is not stored in this GitHub branch yet.

## Focused test evidence

The focused Playwright water and vehicle-enter tests passed: 2 passed. A broader `npm run verify` was started; its final result has not been confirmed yet.

## Next required action

Transfer the staged source changes from the recovery sandbox into this remote staging branch, verify the new commit SHA and branch contents, then open a draft PR only after reviewing the full diff and test results. Do not merge to main.
