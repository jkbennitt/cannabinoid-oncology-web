# Cannabinoid–Oncology Discovery — Volunteer Compute Landing Site

Static landing site and lazy-loaded Rust/WASM (`wgpu` / WebGL2) 3D structural viewer for the open-science **Cannabinoid & Oncology Discovery Platform** ([`jkbennitt/cannabinoid-oncology-research`](https://github.com/jkbennitt/cannabinoid-oncology-research)).

> **Research & Preclinical Hypothesis Generation Only (`evidence_tier: in_silico`):** Outputs and visuals represent computational hypotheses for preclinical prioritization—never medical advice, clinical efficacy claims, or treatment guidance. Volunteer compute results in v1 are CI-validated and maintainer-gated (`@jkbennitt`), **not yet independently reproduced** across machines (**Green CI ≠ independently reproduced**).

---

## Hybrid Architecture

- **TypeScript Shell (`src/`):** Astro 5 (`output: 'static'`) + Tailwind CSS v4 + Motion (`MIT`) + self-hosted Fontsource fonts (`Inter`, `Source Serif 4`, `IBM Plex Mono`) + RDKit ACS-1996 2D chemical SVGs + ray-traced PyMOL `6PT0` structural plate. Owns the dual-polarity Paper & Optical Chamber layout, interactive hardware/shard command builder, interactive Phase 5 CB2 vs CB1 selectivity scatter plot, accessibility, `prefers-reduced-motion`, and non-WebGL fallback.
- **Rust → WASM 3D Hero (`crates/cb2-viewer-wasm/`):** Parses vendored `6PT0.pdbqt` (CB2, 298 residues / 2,807 atoms) and `5XRA_receptor.pdb` (CB1, 281 residues / 2,222 atoms) plus docked ligands (`cb2_bcp_001_out.pdbqt`, `6PT0_WI5_ligand.pdb`, `5XRA_AM11542_ligand.pdb`, `vcan_05934_docked.pdb`, `vcan_05934_cb1_docked.pdb`) at build time via `include_str!`, detects α-helices to build sculpted cartoon ribbons with spatial-hash 3D ambient occlusion, computes live `< 4.5 Å` pocket contacts, highlights selectivity drivers (`I110/L182/V261` vs `L193/I267/L359`) and `22×22×22 Å` AutoDock Vina corner brackets, and renders via `wgpu` (WebGL2).
- **Clean Boundary:** `src/scripts/hero-viewer.ts` lazy-loads the WASM module after initial page load and passes only simple parameters (`structure`, `theme`, `reducedMotion`, `scrollProgress`, pointer orbit). Zero runtime fetches to `cannabinoid-oncology-research` or GitHub.

---

## Prerequisites

- **Rust:** `rustc` + `cargo` with `wasm32-unknown-unknown` target (`rustup target add wasm32-unknown-unknown`)
- **WASM tools:** `wasm-bindgen` (`0.2.130`, matching `Cargo.lock`) and `wasm-opt` (`binaryen`)
- **Node.js:** `v22+` and `npm`

---

## Build & Local Verification

Both lanes run inside **one single build command** (`npm run build` invokes `scripts/build-wasm.sh` followed by `astro build`) and emit a self-contained static `dist/` directory:

```bash
# 1. Install JS dependencies
npm ci

# 2. Run Rust parser & mesh unit tests
cargo test --workspace --locked

# 3. Build optimized .wasm (wasm32 release + wasm-bindgen + wasm-opt -Oz) and static Astro site into dist/
npm run build

# 4. Run Astro typecheck and scientific/security guardrail checks
npm run check

# 5. Preview the static dist/ bundle locally
npm run preview
```

To build only the Rust/WASM lane independently:

```bash
npm run build:wasm
```

---

## Deploying to Cloudflare Pages

Production builds live at **`https://cannabinoid-oncology-web.pages.dev`**.

### Automated CI/CD (Merge to `main`)

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `build-and-verify` on every PR and push to `main`, and automatically deploys `dist/` to Cloudflare Pages via `cloudflare/wrangler-action@v3` when a PR merges to `main` (or via manual `workflow_dispatch` on `main`), using repository secrets:

- `CLOUDFLARE_API_TOKEN` (scoped `Pages Write` token on the target Cloudflare account)
- `CLOUDFLARE_ACCOUNT_ID` (`047a155760a9dd882893193376f7548d`)

### Manual / Cloudflare Pages Build Settings

Zero backend or server runtime is required. Configure Cloudflare Pages with:

- **Framework preset:** `Astro` (or `None`)
- **Build command:** `npm run build`
- **Build output directory:** `dist`

Or deploy `dist/` directly via Wrangler CLI (uses `wrangler.toml` and `public/_headers` for `Content-Type: application/wasm`):

```bash
npm run build
npx wrangler pages deploy dist --project-name cannabinoid-oncology-web
```

---

## Licensing & Attribution

- **Website & Rust/WASM Viewer Code:** [Apache License 2.0](LICENSE)
- **Vendored Structure Inputs (`assets/structures/`):** See [assets/structures/ATTRIBUTION.md](assets/structures/ATTRIBUTION.md) (RCSB PDB `6PT0` CC0 1.0; prepared inputs & docked poses from `cannabinoid-oncology-research` CC-BY 4.0)
- **Third-Party Notices & Full Texts:** [NOTICE](NOTICE) and [LICENSES/](LICENSES/)
