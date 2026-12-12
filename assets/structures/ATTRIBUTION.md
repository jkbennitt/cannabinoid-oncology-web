# Vendored Structural Biology Inputs

All 3D structural data files in this directory are vendored locally for offline build-time embedding (`include_str!`) into the Rust/WASM viewer (`crates/cb2-viewer-wasm`). This site never fetches structure files or data from `cannabinoid-oncology-research` or GitHub at runtime.

| File | Description | SHA-256 | Upstream Source & License |
| --- | --- | --- | --- |
| `6PT0.pdbqt` | Human CB2 receptor (`CNR2`, UniProt `P34972`, 298 residues / 2,807 atoms) prepared from RCSB PDB `6PT0` | `d7ea4b19c103b81bfec9ce8ff4f20b7113e159c08a00c93cd1db2ff041531c83` | RCSB PDB `6PT0` (CC0 1.0) / prepared manifest input in `cannabinoid-oncology-research` (CC-BY 4.0) |
| `beta_caryophyllene_input.pdbqt` | Prepared input conformer of $(E)$-$\beta$-caryophyllene (`ZUHGCSWLZMRWFQ-MCNOCZSGSA-N`) | `5096e3408ecb91d5449419220da5d4c0d9f65cc4e65674272dc3dcc07dc5c7c7` | `cannabinoid-oncology-research` `data/manifests/inputs/ligands/beta_caryophyllene.pdbqt` (CC-BY 4.0) |
| `cb2_bcp_001_out.pdbqt` | AutoDock Vina `1.2.7` smoke-shard output pose (`example_shard_0001`, Model 1: `-7.841 kcal/mol`, `in_silico`) | `f20f9b9cf75bb315a5f97ac6a60f025255c0b49cd89ebb3b69fe8f542e61919d` | `cannabinoid-oncology-research` `data/submissions/shards/example_shard_0001/sample_smoke_vina_1_2_7/poses/cb2_bcp_001_out.pdbqt` (CC-BY 4.0) |
| `6PT0_WI5_ligand.pdb` | Co-crystallized / cryo-EM agonist WIN 55,212-2 (`WI5`) coordinates in `6PT0` | `5cbee94a53a6b98f02db794aee9b17976b604e8d01d9a02fd2f0453f8a75020a` | RCSB PDB `6PT0` (CC0 1.0) / `cannabinoid-oncology-research` `data/curated/phase5_structures/6PT0_CNR2_active_agonist_ligand.pdb` (CC-BY 4.0) |
| `vcan_05934_docked.pdb` | Phase 5 docked pose of Gate 3 CNS lead `vcan_05934` in `CNR2` active pocket (`6PT0`, `in_silico`) | `6f12cbaf35c643adbe34c89b732f6be2894e3ea9ae1871a71a230b75c039dd2f` | `cannabinoid-oncology-research` `data/curated/phase5_structures/docked_lig_CNR2_active_agonist__vcan_05934.pdb` (CC-BY 4.0) |
