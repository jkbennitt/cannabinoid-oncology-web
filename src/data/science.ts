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
  rcsb5xra: 'https://www.rcsb.org/structure/5XRA',
} as const;

export interface ReceptorOption {
  id: 'cb2' | 'cb1';
  label: string;
  pdb: string;
  uniprot: string;
  residues: string;
  drivers: string;
  note: string;
}

export const RECEPTORS: ReceptorOption[] = [
  {
    id: 'cb2',
    label: 'CB2 (CNR2)',
    pdb: '6PT0',
    uniprot: 'P34972',
    residues: '298 res · 2,807 atoms',
    drivers: 'I110 · L182 · V261',
    note: 'Target receptor (42.4% sequence identity vs CB1; peripheral & GBM target)',
  },
  {
    id: 'cb1',
    label: 'CB1 (CNR1)',
    pdb: '5XRA',
    uniprot: 'P21554',
    residues: '281 res · 2,222 atoms',
    drivers: 'L193 · I267 · L359',
    note: 'Counter-screen receptor (non-conserved pocket substitutions vs CB2)',
  },
];

export interface HeroLigand {
  id: 'bcp' | 'wi5' | 'vcan_05934' | 'am11542';
  receptors: Array<'cb2' | 'cb1'>;
  label: string;
  subtitle: string;
  metric: string;
  svgPath: string;
}

export const HERO_LIGANDS: HeroLigand[] = [
  {
    id: 'bcp',
    receptors: ['cb2'],
    label: 'β-Caryophyllene',
    subtitle: 'Known CB2 agonist (Gertsch et al. 2008, PNAS) · example_shard_0001',
    metric: '-7.841 kcal/mol (in_silico smoke test · single Vina 1.2.7 run, seed 42)',
    svgPath: '/images/chem/bcp.svg',
  },
  {
    id: 'wi5',
    receptors: ['cb2'],
    label: 'WIN 55,212-2',
    subtitle: 'Cryo-EM co-structure positive control (PDB 6PT0)',
    metric: '-11.72 kcal/mol · 1.908 Å redock RMSD · ipTM 0.990',
    svgPath: '/images/chem/wi5.svg',
  },
  {
    id: 'am11542',
    receptors: ['cb1'],
    label: 'AM11542',
    subtitle: 'Crystal co-structure positive control (PDB 5XRA)',
    metric: '-12.29 kcal/mol · 0.664 Å redock RMSD',
    svgPath: '/images/chem/am11542.svg',
  },
  {
    id: 'vcan_05934',
    receptors: ['cb2', 'cb1'],
    label: 'vcan_05934',
    subtitle: 'Gate 3 CNS virtual analogue (TCGA-GBM) · virtual, unsynthesized — no experimental activity measured',
    metric: '-11.69 kcal/mol CB2 vs -9.00 kcal/mol CB1 (ΔΔG -2.69)',
    svgPath: '/images/chem/vcan_05934.svg',
  },
];

export interface DissectionBeat {
  index: string;
  title: string;
  tag: string;
  body: string;
  detail: string;
}

export const DISSECTION_BEATS: DissectionBeat[] = [
  {
    index: '01',
    title: 'Human CB2 7-TM Architecture',
    tag: 'PDB 6PT0 · 298 residues',
    body: 'Compiled directly from vendored 6PT0.pdbqt coordinates in Rust/WASM using secondary-structure ribbon detection and per-atom 3D spatial ambient occlusion.',
    detail: 'Cryo-EM active-state agonist conformation (UniProt P34972)',
  },
  {
    index: '02',
    title: 'Live < 4.5 Å Orthosteric Contacts',
    tag: 'Real inter-atomic distances',
    body: 'Rust computes heavy-atom Euclidean distances between the docked ligand and pocket residues in real time, drawing dashed contact vectors inside the cavity.',
    detail: 'Separates genuine sub-micromolar pocket geometry from >10 µM membrane lysis',
  },
  {
    index: '03',
    title: 'CB2 vs. CB1 Selectivity Drivers',
    tag: 'I110 / L182 / V261 vs. L193 / I267 / L359',
    body: 'CB2 and CB1 share 42.4% sequence identity. Toggle CB2 (6PT0) and CB1 (5XRA) in the dock to inspect the three non-conserved pocket substitutions driving selectivity.',
    detail: '40 orthosteric pocket columns aligned across Clustal Omega & Foldseek',
  },
  {
    index: '04',
    title: 'Canonical 22 Å AutoDock Vina Box',
    tag: 'Center (98.38, 109.56, 123.80) · 22×22×22 Å',
    body: 'Every CPU volunteer shard runs identical deterministic coordinates and random seeds inside this search volume—using zero Python.',
    detail: 'Verify your own smoke shard in ~2 seconds directly below',
  },
];

export interface HardwareTarget {
  id: 'macos-arm64' | 'macos-x64' | 'linux-x64' | 'linux-arm64' | 'windows-x64' | 'colab-gpu';
  label: string;
  kind: 'cpu' | 'gpu';
  archive: string;
  verifyCmd: string;
  binary: string;
}

export const HARDWARE_TARGETS: HardwareTarget[] = [
  {
    id: 'macos-arm64',
    label: 'macOS Apple Silicon',
    kind: 'cpu',
    archive: 'cannabis-onc-launch-kit-2026-12-12-aarch64-apple-darwin.tar.gz',
    verifyCmd:
      'shasum -a 256 -c SHA-256SUMS --ignore-missing\ntar -xzf cannabis-onc-launch-kit-2026-12-12-aarch64-apple-darwin.tar.gz',
    binary: './cannabis-onc',
  },
  {
    id: 'macos-x64',
    label: 'macOS Intel',
    kind: 'cpu',
    archive: 'cannabis-onc-launch-kit-2026-12-12-x86_64-apple-darwin.tar.gz',
    verifyCmd:
      'shasum -a 256 -c SHA-256SUMS --ignore-missing\ntar -xzf cannabis-onc-launch-kit-2026-12-12-x86_64-apple-darwin.tar.gz',
    binary: './cannabis-onc',
  },
  {
    id: 'linux-x64',
    label: 'Linux x86_64 (musl)',
    kind: 'cpu',
    archive: 'cannabis-onc-launch-kit-2026-12-12-x86_64-unknown-linux-musl.tar.gz',
    verifyCmd:
      'sha256sum -c SHA-256SUMS --ignore-missing\ntar -xzf cannabis-onc-launch-kit-2026-12-12-x86_64-unknown-linux-musl.tar.gz',
    binary: './cannabis-onc',
  },
  {
    id: 'linux-arm64',
    label: 'Linux aarch64 (musl)',
    kind: 'cpu',
    archive: 'cannabis-onc-launch-kit-2026-12-12-aarch64-unknown-linux-musl.tar.gz',
    verifyCmd:
      'sha256sum -c SHA-256SUMS --ignore-missing\ntar -xzf cannabis-onc-launch-kit-2026-12-12-aarch64-unknown-linux-musl.tar.gz',
    binary: './cannabis-onc',
  },
  {
    id: 'windows-x64',
    label: 'Windows x86_64',
    kind: 'cpu',
    archive: 'cannabis-onc-launch-kit-2026-12-12-x86_64-pc-windows-msvc.zip',
    verifyCmd:
      '(Get-FileHash .\\cannabis-onc-launch-kit-2026-12-12-x86_64-pc-windows-msvc.zip -Algorithm SHA256).Hash.ToLower()\nExpand-Archive .\\cannabis-onc-launch-kit-2026-12-12-x86_64-pc-windows-msvc.zip -DestinationPath .\\cannabis-onc-bin',
    binary: '.\\cannabis-onc.exe',
  },
  {
    id: 'colab-gpu',
    label: 'Colab / Kaggle GPU',
    kind: 'gpu',
    archive: 'notebooks/colab/run_gpu_shard.ipynb',
    verifyCmd:
      'Open notebooks/colab/run_gpu_shard.ipynb in Google Colab (Runtime -> T4 / L4 / A100 GPU) or Kaggle.',
    binary: 'colab',
  },
];

export interface ShardManifestInfo {
  file: string;
  shardId: string;
  engine: 'auto_dock_vina' | 'boltz2_mit' | 'open_mm_sage';
  kind: 'cpu' | 'gpu';
  track: string;
  tasks: number;
  runtime: string;
}

export const SHARD_MANIFESTS: ShardManifestInfo[] = [
  {
    file: 'example_shard.json',
    shardId: 'example_shard_0001',
    engine: 'auto_dock_vina',
    kind: 'cpu',
    track: 'CPU Smoke Test (6PT0 + β-caryophyllene)',
    tasks: 1,
    runtime: '~2 sec',
  },
  {
    file: 'phase5_vina_CNR2_active_agonist.json',
    shardId: 'CNR2_active_agonist',
    engine: 'auto_dock_vina',
    kind: 'cpu',
    track: 'CPU Vina (CB2 Active, PDB 6PT0)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_CNR2_inactive_antagonist.json',
    shardId: 'CNR2_inactive_antagonist',
    engine: 'auto_dock_vina',
    kind: 'cpu',
    track: 'CPU Vina (CB2 Inactive, PDB 5ZTY)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_CNR1_active_agonist.json',
    shardId: 'CNR1_active_agonist',
    engine: 'auto_dock_vina',
    kind: 'cpu',
    track: 'CPU Vina (CB1 Active, PDB 5XRA)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_CNR1_inactive_antagonist.json',
    shardId: 'CNR1_inactive_antagonist',
    engine: 'auto_dock_vina',
    kind: 'cpu',
    track: 'CPU Vina (CB1 Inactive, PDB 5TGZ)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_vina_GPR55_active_agonist.json',
    shardId: 'GPR55_active_agonist',
    engine: 'auto_dock_vina',
    kind: 'cpu',
    track: 'CPU Vina (GPR55 Active, PDB 9GE2)',
    tasks: 60,
    runtime: '~1–15 min',
  },
  {
    file: 'phase5_boltz2_all46.json',
    shardId: 'phase5_boltz2_all46',
    engine: 'boltz2_mit',
    kind: 'gpu',
    track: 'GPU Co-Folding (Boltz-2 MIT)',
    tasks: 138,
    runtime: '~15–30 min',
  },
  {
    file: 'phase5_openmm_popc.json',
    shardId: 'phase5_openmm_popc',
    engine: 'open_mm_sage',
    kind: 'gpu',
    track: 'GPU Membrane MD (OpenMM + Sage)',
    tasks: 30,
    runtime: '~15–30 min',
  },
];

export interface ScatterPoint {
  id: string;
  label: string;
  kind: 'gate3_pick' | 'candidate' | 'control' | 'decoy';
  context: string;
  virtualNote?: string;
  cb2Dg: number;
  cb1Dg: number;
  ddg: number;
  strain: string;
  contacts: string;
  structuralScore: string;
  svgPath?: string;
}

export const SELECTIVITY_POINTS: ScatterPoint[] = [
  {
    id: 'vcan_05934',
    label: 'vcan_05934',
    kind: 'gate3_pick',
    context: 'Gate 3 CNS Pick (TCGA-GBM)',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -11.69,
    cb1Dg: -9.00,
    ddg: -2.69,
    strain: '0.08 kcal/mol (low_strain_pass)',
    contacts: 'ILE110, VAL261',
    structuralScore: '0.7454 · Gate 3 score 76.23',
    svgPath: '/images/chem-light/vcan_05934.svg',
  },
  {
    id: 'vcan_00845',
    label: 'vcan_00845',
    kind: 'gate3_pick',
    context: 'Gate 3 Peripheral Pick (PAAD + BRCA)',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -11.48,
    cb1Dg: -7.34,
    ddg: -4.14,
    strain: '4.33 kcal/mol (low_strain_pass)',
    contacts: 'LEU182, TYR25, VAL261',
    structuralScore: '0.7944 · Gate 3 score 73.82',
    svgPath: '/images/chem-light/vcan_00845.svg',
  },
  {
    id: 'vcan_01482',
    label: 'vcan_01482',
    kind: 'candidate',
    context: 'BRCA #1, PAAD #1 (Gate 3 C3 fail)',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -11.52,
    cb1Dg: -8.74,
    ddg: -2.78,
    strain: '4.91 kcal/mol (low_strain_pass)',
    contacts: 'ILE110, LEU182, TYR25, VAL261',
    structuralScore: '0.8137',
  },
  {
    id: 'vcan_01315',
    label: 'vcan_01315',
    kind: 'candidate',
    context: 'BRCA #3, PAAD #3',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -11.96,
    cb1Dg: -10.98,
    ddg: -0.98,
    strain: '3.59 kcal/mol (low_strain_pass)',
    contacts: 'GLU181, ILE110, LEU182, TYR25, VAL261',
    structuralScore: '0.7341',
  },
  {
    id: 'vcan_02677',
    label: 'vcan_02677',
    kind: 'candidate',
    context: 'BRCA #4, PAAD #4',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -11.36,
    cb1Dg: -9.27,
    ddg: -2.09,
    strain: '2.25 kcal/mol (low_strain_pass)',
    contacts: 'ILE110, LEU182, TYR25',
    structuralScore: '0.7272',
  },
  {
    id: 'vcan_02940',
    label: 'vcan_02940',
    kind: 'candidate',
    context: 'BRCA #5, PAAD #5',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -10.68,
    cb1Dg: -9.83,
    ddg: -0.85,
    strain: '0.00 kcal/mol (low_strain_pass)',
    contacts: 'ILE110, LEU182, TYR25, VAL261',
    structuralScore: '0.6534',
  },
  {
    id: 'vcan_04045',
    label: 'vcan_04045',
    kind: 'candidate',
    context: 'BRCA #6, PAAD #6',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -9.87,
    cb1Dg: -7.26,
    ddg: -2.61,
    strain: '4.83 kcal/mol (low_strain_pass)',
    contacts: 'No driver contact logged',
    structuralScore: '0.6187',
  },
  {
    id: 'vcan_05897',
    label: 'vcan_05897',
    kind: 'candidate',
    context: 'BRCA #7, PAAD #7',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -10.27,
    cb1Dg: -9.39,
    ddg: -0.88,
    strain: '4.07 kcal/mol (low_strain_pass)',
    contacts: 'ILE110, TYR25, VAL261',
    structuralScore: '0.6095',
  },
  {
    id: 'vcan_02660',
    label: 'vcan_02660',
    kind: 'candidate',
    context: 'GBM #2 (Gate 3 eligible #3)',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -10.20,
    cb1Dg: -10.12,
    ddg: -0.08,
    strain: '2.06 kcal/mol (low_strain_pass)',
    contacts: 'GLU181, ILE110, LEU182, TYR25',
    structuralScore: '0.5849 · Gate 3 score 71.00',
  },
  {
    id: 'vcan_00624',
    label: 'vcan_00624',
    kind: 'candidate',
    context: 'GBM #3',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -10.26,
    cb1Dg: -9.61,
    ddg: -0.66,
    strain: '1.43 kcal/mol (low_strain_pass)',
    contacts: 'ILE110, VAL261',
    structuralScore: '0.5603',
  },
  {
    id: 'vcan_01409',
    label: 'vcan_01409',
    kind: 'candidate',
    context: 'GBM #4',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -9.69,
    cb1Dg: -8.80,
    ddg: -0.88,
    strain: '0.00 kcal/mol (low_strain_pass)',
    contacts: 'ILE110, VAL261',
    structuralScore: '0.5588',
  },
  {
    id: 'vcan_05933',
    label: 'vcan_05933',
    kind: 'candidate',
    context: 'GBM #5',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    cb2Dg: -11.50,
    cb1Dg: -10.98,
    ddg: -0.52,
    strain: '0.88 kcal/mol (low_strain_pass)',
    contacts: 'ILE110',
    structuralScore: '0.5547',
  },
  {
    id: 'ctrl_6pt0_wi5',
    label: 'WIN 55,212-2 (6PT0)',
    kind: 'control',
    context: 'Native CB2 positive control',
    cb2Dg: -11.72,
    cb1Dg: -8.74,
    ddg: -2.98,
    strain: 'Crystal pose (1.908 Å CB2 redock)',
    contacts: '6PT0 native agonist pocket (5XRA CB1 docked -8.736 kcal/mol)',
    structuralScore: 'Boltz-2 ipTM 0.990 (0.844 Å)',
    svgPath: '/images/chem-light/wi5.svg',
  },
  {
    id: 'decoy_d_glucose',
    label: 'D-glucose (decoy)',
    kind: 'decoy',
    context: 'Negative specificity decoy',
    cb2Dg: -5.32,
    cb1Dg: -5.31,
    ddg: -0.01,
    strain: 'Negative control PASS',
    contacts: 'ΔΔG gap +6.40 kcal/mol vs native',
    structuralScore: 'Rejected baseline',
  },
  {
    id: 'decoy_urea',
    label: 'Urea (decoy)',
    kind: 'decoy',
    context: 'Negative specificity decoy',
    cb2Dg: -3.31,
    cb1Dg: -3.27,
    ddg: -0.04,
    strain: 'Negative control PASS',
    contacts: 'ΔΔG gap +8.41 kcal/mol vs native',
    structuralScore: 'Rejected baseline',
  },
];

export interface SpecimenPlate {
  id: string;
  name: string;
  tag: string;
  context: string;
  virtualNote?: string;
  metric: string;
  svgPath: string;
  alt: string;
}

export const SPECIMEN_PLATES: SpecimenPlate[] = [
  {
    id: 'bcp',
    name: '(E)-β-Caryophyllene',
    tag: 'In_Silico Smoke Test · example_shard_0001',
    context: 'Known dietary CB2 agonist (Gertsch et al. 2008, PNAS) · in_silico smoke test',
    metric: '-7.841 kcal/mol (in_silico smoke test, single Vina 1.2.7 run)',
    svgPath: '/images/chem-light/bcp.svg',
    alt: '2D chemical structure of (E)-beta-caryophyllene rendered with RDKit',
  },
  {
    id: 'wi5',
    name: 'WIN 55,212-2 (WI5)',
    tag: '6PT0 Positive Control · in_silico',
    context: 'Cryo-EM reference · 94.4% contact persistence (500 ps implicit-solvent MD)',
    metric: '-11.72 CB2 vs -8.74 CB1 kcal/mol · Boltz-2 0.844 Å',
    svgPath: '/images/chem-light/wi5.svg',
    alt: '2D chemical structure of WIN 55,212-2 rendered with RDKit',
  },
  {
    id: 'vcan_05934',
    name: 'vcan_05934',
    tag: 'Gate 3 CNS Pick · in_silico',
    context: 'TCGA-GBM · Score 76.23 · Strain 0.08',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    metric: '-11.69 CB2 vs -9.00 CB1 kcal/mol',
    svgPath: '/images/chem-light/vcan_05934.svg',
    alt: '2D chemical structure of virtual, unsynthesized Gate 3 CNS analogue vcan_05934 rendered with RDKit',
  },
  {
    id: 'vcan_00845',
    name: 'vcan_00845',
    tag: 'Gate 3 Peripheral Pick · in_silico',
    context: 'TCGA-PAAD / BRCA joint · Score 73.82',
    virtualNote: 'Virtual, unsynthesized — no experimental activity measured.',
    metric: '-11.48 CB2 vs -7.34 CB1 kcal/mol',
    svgPath: '/images/chem-light/vcan_00845.svg',
    alt: '2D chemical structure of virtual, unsynthesized Gate 3 peripheral analogue vcan_00845 rendered with RDKit',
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
    title: '17-Gene Target, GTEx/HPA & TCGA/DepMap Mapping',
    tier: 'in_silico / public omics',
    summary:
      'Quantified tumor vs. matched-normal expression and cell-line dependencies across 17 standardized targets (10 receptors/channels and 7 enzymes, transporters, and CYPs).',
    facts: [
      '10 receptors & channels: CNR1, CNR2, GPR55, GPR18, GPR119, TRPV1, TRPV2, TRPA1, TRPM8, PPARG',
      '7 enzymes, transporters & CYPs: FAAH, MGLL, ABCB1, ABCG2, CYP2C9, CYP2C19, CYP3A4',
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
      '2,113 paired ChEMBL CB2/CB1 compounds; separately 766 CB2-selective compounds (Ki <= 1 µM, >= 10× vs CB1) across 14 scaffolds (n >= 15)',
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
      '22 dossier references audited (21 exact metadata matches, 1 minor venue-label inconsistency; 48/96 claims SUPPORTED against OA PDFs, 48/96 NO_FULLTEXT — unchecked, not refuted)',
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
      'Boltz-2 controls: CB2 WIN 55,212-2 0.844 Å (ipTM 0.990); GPR55 kept at weight 0.0; 6/6 MD trajectories 0.88–1.70 Å RMSD (500 ps production in OBC2 implicit solvent)',
    ],
  },
  {
    kind: 'gate',
    code: 'Gate 3',
    title: 'In Silico Liability Flags, ICI Caution & Synthesizability',
    status: 'passed_maintainer_approved · 2026-12-11',
    tier: 'in_silico hypothesis selection',
    summary:
      'Combined structural stability, sigmoid-calibrated CYP/transporter-inhibition ML liability flags (21,095 ChEMBL rows; not measured safety), 25 PubMed/CrossRef-verified ICI citations, and 15/15 RDKit ReactionFromSmarts route validations to shortlist virtual leads for wet-lab assays.',
    facts: [
      '3/15 strictly eligible virtual analogues: CNS vcan_05934 (TCGA-GBM) & Peripheral vcan_00845 (TCGA-PAAD + TCGA-BRCA) — both virtual, unsynthesized, with no experimental activity measured',
      'Applicability-domain caveats: vcan_05934 has 2/5 endpoints out-of-domain; vcan_00845 has 3/5 out-of-domain plus high_ici_blunting_caution = 0.6964',
      'Mandatory Phase 6 entry gate: CB2 cAMP/β-arrestin2 polarity + recombinant CYP3A4/2C9/2C19 & MDR1/BCRP efflux before any biological/ICI arm',
    ],
  },
  {
    kind: 'phase',
    code: 'Phase 6',
    title: 'Citation-Audited Wet-Lab Dossiers & Open Benchmark Release',
    status: 'planned — not started',
    tier: 'preclinical collaboration (planned)',
    summary:
      'Planned — not started (no Phase 6 steps are executed in PROGRESS.json). Will publish concise Preclinical Validation Briefs specifying exact cell lines, matched non-malignant controls, antagonist/CRISPR-KO controls, commercial benchmarks (Sch-336, HU-308/JWH-133), and reusable SKILL.md workflows.',
    facts: [
      'Planned outputs remain preclinical hypotheses prioritizing wet-lab falsification',
      'Volunteer compute continues expanding Phase 5 docking, Boltz-2, and OpenMM POPC shards',
    ],
  },
];
