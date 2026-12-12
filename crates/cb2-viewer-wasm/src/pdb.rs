use glam::Vec3;

pub const RECEPTOR_6PT0_PDBQT: &str = include_str!("../../../assets/structures/6PT0.pdbqt");
pub const LIGAND_BCP_PDBQT: &str =
    include_str!("../../../assets/structures/cb2_bcp_001_out.pdbqt");
pub const LIGAND_WI5_PDB: &str = include_str!("../../../assets/structures/6PT0_WI5_ligand.pdb");
pub const LIGAND_VCAN_05934_CB2_PDB: &str =
    include_str!("../../../assets/structures/vcan_05934_docked.pdb");

pub const RECEPTOR_5XRA_PDB: &str = include_str!("../../../assets/structures/5XRA_receptor.pdb");
pub const LIGAND_AM11542_PDB: &str =
    include_str!("../../../assets/structures/5XRA_AM11542_ligand.pdb");
pub const LIGAND_VCAN_05934_CB1_PDB: &str =
    include_str!("../../../assets/structures/vcan_05934_cb1_docked.pdb");

pub const CB2_DOCKING_BOX_CENTER: Vec3 = Vec3::new(98.379, 109.559, 123.801);
pub const DOCKING_BOX_SIZE: f32 = 22.0;
pub const CB2_DRIVER_RESIDUES: [i32; 3] = [110, 182, 261];
pub const CB1_DRIVER_RESIDUES: [i32; 3] = [193, 267, 359];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ReceptorChoice {
    Cb2,
    Cb1,
}

impl ReceptorChoice {
    pub fn from_str_id(id: &str) -> Option<Self> {
        match id {
            "cb2" | "6pt0" | "CNR2" => Some(Self::Cb2),
            "cb1" | "5xra" | "CNR1" => Some(Self::Cb1),
            _ => None,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Cb2 => "cb2",
            Self::Cb1 => "cb1",
        }
    }

    pub fn pdb_id(&self) -> &'static str {
        match self {
            Self::Cb2 => "6PT0",
            Self::Cb1 => "5XRA",
        }
    }

    pub fn driver_residues(&self) -> [i32; 3] {
        match self {
            Self::Cb2 => CB2_DRIVER_RESIDUES,
            Self::Cb1 => CB1_DRIVER_RESIDUES,
        }
    }

    pub fn driver_labels(&self) -> &'static str {
        match self {
            Self::Cb2 => "I110 / L182 / V261",
            Self::Cb1 => "L193 / I267 / L359",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LigandChoice {
    BetaCaryophyllene,
    Win552122,
    Am11542,
    Vcan05934,
}

impl LigandChoice {
    pub fn from_str_id(id: &str) -> Option<Self> {
        match id {
            "bcp" | "beta_caryophyllene" => Some(Self::BetaCaryophyllene),
            "wi5" | "win55212_2" => Some(Self::Win552122),
            "am11542" | "8d3" => Some(Self::Am11542),
            "vcan_05934" => Some(Self::Vcan05934),
            _ => None,
        }
    }

    pub fn normalize_for_receptor(self, receptor: ReceptorChoice) -> Self {
        match (receptor, self) {
            (ReceptorChoice::Cb2, Self::Am11542) => Self::BetaCaryophyllene,
            (ReceptorChoice::Cb1, Self::BetaCaryophyllene | Self::Win552122) => Self::Am11542,
            _ => self,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            Self::BetaCaryophyllene => "bcp",
            Self::Win552122 => "wi5",
            Self::Am11542 => "am11542",
            Self::Vcan05934 => "vcan_05934",
        }
    }

    pub fn raw_text(&self, receptor: ReceptorChoice) -> &'static str {
        match (receptor, self.normalize_for_receptor(receptor)) {
            (ReceptorChoice::Cb2, Self::BetaCaryophyllene) => LIGAND_BCP_PDBQT,
            (ReceptorChoice::Cb2, Self::Win552122) => LIGAND_WI5_PDB,
            (ReceptorChoice::Cb2, Self::Vcan05934) => LIGAND_VCAN_05934_CB2_PDB,
            (ReceptorChoice::Cb1, Self::Am11542) => LIGAND_AM11542_PDB,
            (ReceptorChoice::Cb1, Self::Vcan05934) => LIGAND_VCAN_05934_CB1_PDB,
            (ReceptorChoice::Cb2, Self::Am11542) => LIGAND_BCP_PDBQT,
            (ReceptorChoice::Cb1, Self::BetaCaryophyllene | Self::Win552122) => LIGAND_AM11542_PDB,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Element {
    C,
    N,
    O,
    S,
    F,
    Cl,
    Br,
    P,
    H,
    Other,
}

impl Element {
    pub fn from_pdb_or_pdbqt(atom_name: &str, suffix_token: &str) -> Self {
        let tok = suffix_token.trim().to_ascii_uppercase();
        if !tok.is_empty() {
            match tok.as_str() {
                "C" | "A" => return Self::C,
                "N" | "NA" | "NS" => return Self::N,
                "O" | "OA" | "OS" => return Self::O,
                "S" | "SA" => return Self::S,
                "F" => return Self::F,
                "CL" => return Self::Cl,
                "BR" => return Self::Br,
                "P" => return Self::P,
                "H" | "HD" | "HS" => return Self::H,
                _ => {}
            }
        }
        let clean = atom_name.trim().trim_start_matches(|c: char| c.is_ascii_digit());
        if clean.starts_with("CL") || clean.starts_with("Cl") {
            Self::Cl
        } else if clean.starts_with("BR") || clean.starts_with("Br") {
            Self::Br
        } else if clean.starts_with('C') {
            Self::C
        } else if clean.starts_with('N') {
            Self::N
        } else if clean.starts_with('O') {
            Self::O
        } else if clean.starts_with('S') {
            Self::S
        } else if clean.starts_with('F') {
            Self::F
        } else if clean.starts_with('P') {
            Self::P
        } else if clean.starts_with('H') {
            Self::H
        } else {
            Self::Other
        }
    }

    pub fn covalent_radius(&self) -> f32 {
        match self {
            Self::C => 0.76,
            Self::N => 0.71,
            Self::O => 0.66,
            Self::S => 1.05,
            Self::F => 0.57,
            Self::Cl => 1.02,
            Self::Br => 1.20,
            Self::P => 1.07,
            Self::H => 0.31,
            Self::Other => 0.80,
        }
    }

    pub fn is_hydrogen(&self) -> bool {
        matches!(self, Self::H)
    }
}

#[derive(Debug, Clone)]
pub struct Atom {
    pub name: String,
    pub res_name: String,
    pub res_seq: i32,
    pub pos: Vec3,
    pub element: Element,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Bond {
    pub a: usize,
    pub b: usize,
}

#[derive(Debug, Clone, Copy)]
pub struct PocketContact {
    pub lig_pos: Vec3,
    pub rec_pos: Vec3,
    pub dist_angstrom: f32,
    pub res_seq: i32,
    pub is_driver: bool,
}

pub fn parse_pdb_or_pdbqt(text: &str, keep_hydrogens: bool) -> Vec<Atom> {
    let mut atoms = Vec::new();
    for line in text.lines() {
        if line.starts_with("ENDMDL") && !atoms.is_empty() {
            break;
        }
        if !(line.starts_with("ATOM") || line.starts_with("HETATM")) || line.len() < 54 {
            continue;
        }
        let name = line.get(12..16).unwrap_or("").trim().to_string();
        let res_name = line.get(17..20).unwrap_or("").trim().to_string();
        let res_seq = line
            .get(22..26)
            .unwrap_or("0")
            .trim()
            .parse::<i32>()
            .unwrap_or(0);

        let Ok(x) = line[30..38].trim().parse::<f32>() else {
            continue;
        };
        let Ok(y) = line[38..46].trim().parse::<f32>() else {
            continue;
        };
        let Ok(z) = line[46..54].trim().parse::<f32>() else {
            continue;
        };

        let suffix = line.get(76..).unwrap_or("").split_whitespace().next().unwrap_or("");
        let element = Element::from_pdb_or_pdbqt(&name, suffix);
        if !keep_hydrogens && element.is_hydrogen() {
            continue;
        }
        atoms.push(Atom {
            name,
            res_name,
            res_seq,
            pos: Vec3::new(x, y, z),
            element,
        });
    }
    atoms
}

pub fn infer_bonds(atoms: &[Atom]) -> Vec<Bond> {
    let mut bonds = Vec::new();
    for i in 0..atoms.len() {
        for j in (i + 1)..atoms.len() {
            let d = atoms[i].pos.distance(atoms[j].pos);
            let max_d = atoms[i].element.covalent_radius() + atoms[j].element.covalent_radius() + 0.45;
            if d > 0.4 && d < max_d {
                bonds.push(Bond { a: i, b: j });
            }
        }
    }
    bonds
}

pub struct ParsedComplex {
    pub receptor_choice: ReceptorChoice,
    pub receptor_total_atoms: usize,
    pub receptor_heavy_positions: Vec<Vec3>,
    pub ca_positions: Vec<Vec3>,
    pub driver_atoms: Vec<Atom>,
    pub driver_bonds: Vec<Bond>,
    pub ligand_atoms: Vec<Atom>,
    pub ligand_bonds: Vec<Bond>,
    pub ligand_choice: LigandChoice,
    pub pocket_center: Vec3,
    pub contacts: Vec<PocketContact>,
}

pub fn load_complex(receptor: ReceptorChoice, ligand: LigandChoice) -> ParsedComplex {
    let ligand_choice = ligand.normalize_for_receptor(receptor);
    let receptor_text = match receptor {
        ReceptorChoice::Cb2 => RECEPTOR_6PT0_PDBQT,
        ReceptorChoice::Cb1 => RECEPTOR_5XRA_PDB,
    };

    let all_receptor_atoms = parse_pdb_or_pdbqt(receptor_text, true);
    let receptor_total_atoms = all_receptor_atoms.len();
    let driver_ids = receptor.driver_residues();

    let receptor_heavy: Vec<Atom> = all_receptor_atoms
        .iter()
        .filter(|a| !a.element.is_hydrogen())
        .cloned()
        .collect();

    let receptor_heavy_positions: Vec<Vec3> = receptor_heavy.iter().map(|a| a.pos).collect();

    let ca_positions: Vec<Vec3> = all_receptor_atoms
        .iter()
        .filter(|a| a.name == "CA")
        .map(|a| a.pos)
        .collect();

    let driver_atoms: Vec<Atom> = receptor_heavy
        .iter()
        .filter(|a| driver_ids.contains(&a.res_seq))
        .cloned()
        .collect();

    let mut driver_bonds = Vec::new();
    for res_id in driver_ids {
        let indices: Vec<usize> = driver_atoms
            .iter()
            .enumerate()
            .filter(|(_, a)| a.res_seq == res_id)
            .map(|(idx, _)| idx)
            .collect();
        for ii in 0..indices.len() {
            for jj in (ii + 1)..indices.len() {
                let i = indices[ii];
                let j = indices[jj];
                let d = driver_atoms[i].pos.distance(driver_atoms[j].pos);
                let max_d = driver_atoms[i].element.covalent_radius()
                    + driver_atoms[j].element.covalent_radius()
                    + 0.45;
                if d > 0.4 && d < max_d {
                    driver_bonds.push(Bond { a: i, b: j });
                }
            }
        }
    }

    let ligand_atoms = parse_pdb_or_pdbqt(ligand_choice.raw_text(receptor), false);
    let ligand_bonds = infer_bonds(&ligand_atoms);

    let pocket_center = match receptor {
        ReceptorChoice::Cb2 => CB2_DOCKING_BOX_CENTER,
        ReceptorChoice::Cb1 => {
            let am_atoms = parse_pdb_or_pdbqt(LIGAND_AM11542_PDB, false);
            if am_atoms.is_empty() {
                Vec3::ZERO
            } else {
                let sum: Vec3 = am_atoms.iter().map(|a| a.pos).sum();
                sum / (am_atoms.len() as f32)
            }
        }
    };

    let contacts = compute_pocket_contacts(&ligand_atoms, &receptor_heavy, &driver_ids);

    ParsedComplex {
        receptor_choice: receptor,
        receptor_total_atoms,
        receptor_heavy_positions,
        ca_positions,
        driver_atoms,
        driver_bonds,
        ligand_atoms,
        ligand_bonds,
        ligand_choice,
        pocket_center,
        contacts,
    }
}

fn compute_pocket_contacts(
    ligand_atoms: &[Atom],
    receptor_heavy: &[Atom],
    driver_ids: &[i32; 3],
) -> Vec<PocketContact> {
    let mut best_by_res: std::collections::BTreeMap<i32, PocketContact> =
        std::collections::BTreeMap::new();

    for rec in receptor_heavy {
        let is_driver = driver_ids.contains(&rec.res_seq);
        let cutoff = if is_driver { 5.2 } else { 4.2 };
        for lig in ligand_atoms {
            let d = lig.pos.distance(rec.pos);
            if d <= cutoff {
                let entry = best_by_res.entry(rec.res_seq);
                entry
                    .and_modify(|cur| {
                        if d < cur.dist_angstrom {
                            *cur = PocketContact {
                                lig_pos: lig.pos,
                                rec_pos: rec.pos,
                                dist_angstrom: d,
                                res_seq: rec.res_seq,
                                is_driver,
                            };
                        }
                    })
                    .or_insert(PocketContact {
                        lig_pos: lig.pos,
                        rec_pos: rec.pos,
                        dist_angstrom: d,
                        res_seq: rec.res_seq,
                        is_driver,
                    });
            }
        }
    }

    let mut contacts: Vec<PocketContact> = best_by_res.into_values().collect();
    contacts.sort_by(|a, b| {
        b.is_driver
            .cmp(&a.is_driver)
            .then_with(|| a.dist_angstrom.total_cmp(&b.dist_angstrom))
    });
    contacts.truncate(10);
    contacts
}
