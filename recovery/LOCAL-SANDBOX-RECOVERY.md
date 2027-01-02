# Local sandbox recovery — 2027-01-02

Recovered the previous Operation Bharat Vercel sandbox snapshot and found local commit `b72930e` on `qa/gameplay-qa-graphics`.

That local commit added five landscape candidate GLBs under `public/assets/` and a composition preview. The remote QA branch independently contains the newer Cloudinary-hosted preview in commit `2bb67c9`, so this staging recovery preserves the candidate asset inventory and checksums without reverting the newer preview.

The original binary files are retained in the persistent Vercel sandbox `operation-bharat-recovery`. Their Cloudinary source URLs and SHA-256 checksums are recorded in `recovery/landscape-assets-manifest.json`.

Do not delete the recovery sandbox until the asset integration/validation sequence is complete.
