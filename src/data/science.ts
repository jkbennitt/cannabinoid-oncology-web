export const LINKS = {
  repo: 'https://github.com/jkbennitt/cannabinoid-oncology-research',
  launchKit: 'https://github.com/jkbennitt/cannabinoid-oncology-research/releases/tag/launch-kit-2026-12-12',
  quickstart: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/docs/VOLUNTEER_QUICKSTART.md',
  contributing: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/CONTRIBUTING.md',
  researchPlan: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/docs/RESEARCH_PLAN.md',
  phase7Trust: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/docs/PHASE7_TRUST_MODEL.md',
  reproducibility: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/docs/RELEASE_REPRODUCIBILITY.md',
  colabNotebook: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/notebooks/colab/run_gpu_shard.ipynb',
  codeLicense: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/LICENSE',
  dataLicense: 'https://github.com/jkbennitt/cannabinoid-oncology-research/blob/main/DATA_LICENSE.md',
  rcsb6pt0: 'https://www.rcsb.org/structure/6PT0',
} as const;

export interface HeroLigand {
  id: 'bcp' | 'wi5' | 'vcan_05934';
  label: string;
  subtitle: string;
  role: string;
  metric: string;
  file: string;
  svgPath: string;
}

export const HERO_LIGANDS: HeroLigand[] = [
  {
    id: 'bcp',
    label: 'β-Caryophyllene',
    subtitle: 'Example smoke shard pose (cb2_bcp_001)',
    role: 'Natural CB2-selective terpene benchmark',
    metric: '-7.841 kcal/mol · AutoDock Vina 1.2.7 (seed 42)',
    file: 'cb2_bcp_001_out.pdbqt',
    svgPath: '/images/chem/bcp.svg',
  },
  {
    id: 'wi5',
    label: 'WIN 55,212-2',
    subtitle: 'Cryo-EM co-structure positive control (PDB 6PT0)',
    role: 'Orthosteric CB2 agonist reference',
    metric: '-11.72 kcal/mol · 1.908 Å redock RMSD · ipTM 0.990',
    file: '6PT0_WI5_ligand.pdb',
    svgPath: '/images/chem/wi5.svg',
  },
  {
    id: 'vcan_05934',
    label: 'vcan_05934',
    subtitle: 'Phase 5 docked pose · Gate 3 CNS pick (TCGA-GBM)',
    role: 'In silico CB2-over-CB1 selective hypothesis',
    metric: '-11.69 kcal/mol CB2 vs -9.00 CB1 · ipTM 0.951',
    file: 'vcan_05934_docked.pdb',
    svgPath: '/images/chem/vcan_05934.svg',
  },
];

export interface SpecimenPlate {
  id: string;
  name: string;
  tag: string;
  context: string;
  metric: string;
  svgPath: string;
  alt: string;
}

export const SPECIMEN_PLATES: SpecimenPlate[] = [
  {
    id: 'bcp',
    name: '(E)-β-Caryophyllene',
    tag: 'Smoke Shard Benchmark',
    context: 'Natural CB2 terpene · example_shard_0001',
    metric: '-7.841 kcal/mol (Vina 1.2.7)',
    svgPath: '/images/chem/bcp.svg',
    alt: '2D chemical structure of (E)-beta-caryophyllene rendered with RDKit',
  },
  {
    id: 'wi5',
    name: 'WIN 55,212-2 (WI5)',
    tag: '6PT0 Positive Control',
    context: 'Cryo-EM reference · MD contact persistence 94.4%',
    metric: '-11.72 kcal/mol · 0.844 Å Boltz-2',
    svgPath: '/images/chem/wi5.svg',
    alt: '2D chemical structure of WIN 55,212-2 rendered with RDKit',
  },
  {
    id: 'vcan_05934',
    name: 'vcan_05934',
    tag: 'Gate 3 CNS Pick · in_silico',
    context: 'TCGA-GBM · Score 76.23 · Strain 0.08 kcal/mol',
    metric: '-11.69 CB2 vs -9.00 CB1 kcal/mol',
    svgPath: '/images/chem/vcan_05934.svg',
    alt: '2D chemical structure of Gate 3 CNS candidate vcan_05934 rendered with RDKit',
  },
  {
    id: 'vcan_00845',
    name: 'vcan_00845',
    tag: 'Gate 3 Peripheral Pick · in_silico',
    context: 'TCGA-PAAD / BRCA joint · Score 73.82 · MD RMSD 1.659 Å',
    metric: '-11.48 CB2 vs -7.34 CB1 kcal/mol',
    svgPath: '/images/chem/vcan_00845.svg',
    alt: '2D chemical structure of Gate 3 peripheral candidate vcan_00845 rendered with RDKit',
  },
];

export interface PipelineStep {
  kind: 'phase' | 'gate';
  code: string;
  title: string;
  status?: string;
  tier: string;
  summary: string;
  facts: string[];
}

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    kind: 'phase',
    code: 'Phase 1',
    title: 'Pan-Cancer Clinical, Literature & DDI Audit',
    tier: 'in_silico / literature audit',
    summary:
      'Canonicalized tumor, tissue, and gene ontologies across ClinicalTrials.gov, PubMed, OpenAlex, EuropePMC, bioRxiv, and openFDA—strictly separating direct antitumor hypotheses from supportive-care endpoints and preclinical models from human clinical trials.',
    facts: [
      'Antitumor vs. supportive-care separation enforced upfront',
      'openFDA CYP2C9, CYP2C19, CYP3A4, UGT & P-gp/BCRP baseline',
    ],
  },
  {
    kind: 'phase',
    code: 'Phase 2',
    title: '16-Gene Target, GTEx/HPA & TCGA/DepMap Mapping',
    tier: 'in_silico / public omics',
    summary:
      'Quantified tumor vs. matched-normal expression and cell-line dependencies across 16 standardized cannabinoid receptors, channels, enzymes, and oncology DDI transporters/CYPs.',
    facts: [
      'Receptors & channels: CNR1, CNR2, GPR55, GPR18, GPR119, TRPV1, TRPV2, TRPA1, TRPM8, PPARG',
      'Enzymes, transporters & CYPs: FAAH, MGLL, ABCB1, ABCG2, CYP2C9, CYP2C19, CYP3A4',
    ],
  },
  {
    kind: 'gate',
    code: 'Gate 1',
    title: 'Lock Top Tumor Contexts (1 CNS + Peripheral Band)',
    status: 'passed_provisional · 2026-12-06',
    tier: 'in_silico prioritization',
    summary:
      'Locked TCGA-GBM (CNS) while leaving peripheral candidates TCGA-BRCA and TCGA-PAAD unlocked inside the sensitivity band.',
    facts: [
      'TCGA-GBM (hard CNS lock): 4-comp 86.0 / 5-comp 86.8',
      'TCGA-BRCA (66.3 / 64.8) & TCGA-PAAD (64.5 / 65.0) carried without forced lock',
    ],
  },
  {
    kind: 'phase',
    code: 'Phase 3',
    title: '4-Tier Chiral Library, Metabolites & Precedents',
    tier: 'in_silico cheminformatics',
    summary:
      'Curated stereochemically explicit SMILES and chiral InChIKeys across neutral phytocannabinoids, acidic precursors (THCA-A, CBDA, CBGA), active human Phase I metabolites (11-OH-Δ9-THC, 7-OH-CBD), terpenes, cannflavins, and ChEMBL CB2/CB1 congeneric series.',
    facts: [
      '31 named library compounds normalized to nM with pH 7.4 ionization',
      '2,113 paired ChEMBL CB2/CB1 compounds across 14 selective scaffolds',
    ],
  },
  {
    kind: 'gate',
    code: 'Gate 2',
    title: 'Specificity & Membrane-Lysis Artifact Filter',
    status: 'passed_within_band · 2026-12-06',
    tier: 'in_silico filter',
    summary:
      'Rejected non-specific >10–20 µM lipophilic membrane-lysis assays and enforced sub-/low-micromolar receptor potency (Ki/EC50 <= 1 µM) or antagonist-rescued cellular selectivity with zero PAINS alerts.',
    facts: [
      '6/6 curated tumor cellular IC50 assays (14.6–26.7 µM) rejected as high-µM artifacts',
      '14 named leads + 3 reference probes advance; 48/50 top ChEMBL series pass (18 with CNS MPO >= 4.0)',
      '22 dossier references audited (21 exact metadata matches; 48/96 claims verified against OA PDFs)',
    ],
  },
  {
    kind: 'phase',
    code: 'Phase 4',
    title: 'Chronological QSAR, MMPA & Rust SIMD Screening',
    tier: 'in_silico ML / SIMD',
    summary:
      'Trained nested-CV QSAR models with chronological splits and Matched Molecular Pair Analysis (MMPA), paired with rayon/SIMD Tanimoto & pharmacophore screening in Rust.',
    facts: [
      '4 validated QSAR models (digest e8dcb05c...792)',
      '46 shortlisted candidates advanced to 3D physics',
    ],
  },
  {
    kind: 'phase',
    code: 'Phase 5',
    title: 'Pocket Selectivity, Vina Docking, Boltz-2 & OpenMM MD',
    tier: 'in_silico 3D physics',
    summary:
      'Mapped 40 orthosteric pocket columns across CB2 (P34972), CB1 (P21554, 42.4% identity), and GPR55 (Q9Y2T6, 19.2% identity), then ran 300 AutoDock Vina 1.2.7 dockings, 14 Boltz-2 co-folds, and 6 OpenMM + OpenFF Sage MD trajectories.',
    facts: [
      '3 non-conserved CB2 pocket selectivity drivers: I110 (L193/L96), L182 (I267/N171), V261 (L359/V242)',
      '5/5 crystal redocking controls PASS (0.40–1.91 Å) & 10/10 negative decoys PASS (+5.59 to +9.02 kcal/mol)',
      'Boltz-2 controls: CB2 WIN 55,212-2 0.844 Å (ipTM 0.990); GPR55 kept at weight 0.0; 6/6 MD trajectories 0.88–1.70 Å RMSD',
    ],
  },
  {
    kind: 'gate',
    code: 'Gate 3',
    title: 'Oncology Safety, ICI Caution & Synthesizability',
    status: 'passed_maintainer_approved · 2026-12-11',
    tier: 'in_silico hypothesis selection',
    summary:
      'Combined structural stability, sigmoid-calibrated CYP/efflux ML (21,095 ChEMBL rows), 25 PubMed/CrossRef-verified ICI citations, and 15/15 RDKit ReactionFromSmarts route validations to shortlist candidates for wet-lab assays.',
    facts: [
      '3/15 strictly eligible: CNS vcan_05934 (TCGA-GBM) & Peripheral vcan_00845 (TCGA-PAAD + TCGA-BRCA jointly)',
      'Mandatory Phase 6 entry gate: CB2 cAMP/β-arrestin2 polarity + recombinant CYP3A4/2C9/2C19 & MDR1/BCRP efflux before any biological/ICI arm',
    ],
  },
  {
    kind: 'phase',
    code: 'Phase 6',
    title: 'Citation-Audited Wet-Lab Dossiers & Open Benchmark Release',
    tier: 'preclinical collaboration',
    summary:
      'Publishes concise Preclinical Validation Briefs specifying exact cell lines, matched non-malignant controls, antagonist/CRISPR-KO controls, commercial benchmarks (Sch-336, HU-308/JWH-133), and reusable SKILL.md workflows.',
    facts: [
      'All outputs remain preclinical hypotheses prioritizing wet-lab falsification',
      'Volunteer compute continues expanding Phase 5 docking, Boltz-2, and OpenMM POPC shards',
    ],
  },
];

export interface ShardManifestInfo {
  file: string;
  shardId: string;
  engine: 'auto_dock_vina' | 'boltz2_mit' | 'open_mm_sage';
  track: string;
  tasks: number;
  runtime: string;
}

export const SHARD_MANIFESTS: ShardManifestInfo[] = [
  {
    file: 'example_shard.json',
    shardId: 'example_shard_0001',
    engine: 'auto_dock_vina',
    track: 'CPU Smoke Test (6PT0 + β-caryophyllene)',
    tasks: 1,
    runtime: '~2 sec',
  },
  {
    file: 'phase5_vina_CNR2_active_agonist.json',
    shardId: 'CNR2_active_agonist',
    engine: 'auto_dock_vina',
    track: 'CPU Vina (CB2 Active, PDB 6PT0)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_CNR2_inactive_antagonist.json',
    shardId: 'CNR2_inactive_antagonist',
    engine: 'auto_dock_vina',
    track: 'CPU Vina (CB2 Inactive, PDB 5ZTY)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_CNR1_active_agonist.json',
    shardId: 'CNR1_active_agonist',
    engine: 'auto_dock_vina',
    track: 'CPU Vina (CB1 Active, PDB 5XRA)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_CNR1_inactive_antagonist.json',
    shardId: 'CNR1_inactive_antagonist',
    engine: 'auto_dock_vina',
    track: 'CPU Vina (CB1 Inactive, PDB 5TGZ)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_GPR55_active_agonist.json',
    shardId: 'GPR55_active_agonist',
    engine: 'auto_dock_vina',
    track: 'CPU Vina (GPR55 Active, PDB 9GE2)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_boltz2_all46.json',
    shardId: 'phase5_boltz2_all46',
    engine: 'boltz2_mit',
    track: 'GPU Co-Folding (Colab / Kaggle)',
    tasks: 138,
    runtime: '~15–30 min',
  },
  {
    file: 'phase5_openmm_popc.json',
    shardId: 'phase5_openmm_popc',
    engine: 'open_mm_sage',
    track: 'GPU Membrane MD (Colab / Kaggle)',
    tasks: 30,
    runtime: '~15–30 min',
  },
];

export const OS_COMMANDS = {
  macos: {
    label: 'macOS (Apple Silicon / Intel)',
    verify: `shasum -a 256 -c SHA-256SUMS --ignore-missing
tar -xzf cannabis-onc-launch-kit-2026-12-12-aarch64-apple-darwin.tar.gz`,
    run: `git clone --depth 1 https://github.com/jkbennitt/cannabinoid-oncology-research.git
cd cannabinoid-oncology-research
./cannabis-onc shard doctor
./cannabis-onc shard run \\
  --manifest data/manifests/shards/example_shard.json \\
  --output-dir data/submissions/shards/example_shard_0001/$(date -u +%Y%m%d)_YOURHANDLE_cpu`,
    submit: `./cannabis-onc verify-shard-results \\
  --bundle data/submissions/shards/example_shard_0001/$(date -u +%Y%m%d)_YOURHANDLE_cpu/result_bundle.json`,
  },
  linux: {
    label: 'Linux (Static musl x86_64 / aarch64)',
    verify: `sha256sum -c SHA-256SUMS --ignore-missing
tar -xzf cannabis-onc-launch-kit-2026-12-12-x86_64-unknown-linux-musl.tar.gz`,
    run: `git clone --depth 1 https://github.com/jkbennitt/cannabinoid-oncology-research.git
cd cannabinoid-oncology-research
./cannabis-onc shard doctor
./cannabis-onc shard run \\
  --manifest data/manifests/shards/example_shard.json \\
  --output-dir data/submissions/shards/example_shard_0001/$(date -u +%Y%m%d)_YOURHANDLE_cpu`,
    submit: `./cannabis-onc verify-shard-results \\
  --bundle data/submissions/shards/example_shard_0001/$(date -u +%Y%m%d)_YOURHANDLE_cpu/result_bundle.json`,
  },
  windows: {
    label: 'Windows (x86_64 PowerShell)',
    verify: `(Get-FileHash .\\cannabis-onc-launch-kit-2026-12-12-x86_64-pc-windows-msvc.zip -Algorithm SHA256).Hash.ToLower()
Expand-Archive .\\cannabis-onc-launch-kit-2026-12-12-x86_64-pc-windows-msvc.zip -DestinationPath .\\cannabis-onc-bin`,
    run: `git clone --depth 1 https://github.com/jkbennitt/cannabinoid-oncology-research.git
cd cannabinoid-oncology-research
.\\cannabis-onc.exe shard doctor
.\\cannabis-onc.exe shard run --manifest data\\manifests\\shards\\example_shard.json --output-dir data\\submissions\\shards\\example_shard_0001\\YOURDATE_YOURHANDLE_cpu`,
    submit: `.\\cannabis-onc.exe verify-shard-results --bundle data\\submissions\\shards\\example_shard_0001\\YOURDATE_YOURHANDLE_cpu\\result_bundle.json`,
  },
} as const;
