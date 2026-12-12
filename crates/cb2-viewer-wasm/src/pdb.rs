use glam::Vec3;

pub const RECEPTOR_6PT0_PDBQT: &str = include_str!("../../../assets/structures/6PT0.pdbqt");
pub const LIGAND_BCP_PDBQT: &str =
    include_str!("../../../assets/structures/cb2_bcp_001_out.pdbqt");
pub const LIGAND_WI5_PDB: &str = include_str!("../../../assets/structures/6PT0_WI5_ligand.pdb");
pub const LIGAND_VCAN_05934_PDB: &str =
    include_str!("../../../assets/structures/vcan_05934_docked.pdb");

pub const DOCKING_BOX_CENTER: Vec3 = Vec3::new(98.379, 109.559, 123.801);
pub const DOCKING_BOX_SIZE: f32 = 22.0;
pub const SELECTIVITY_DRIVER_RESIDUES: [i32; 3] = [110, 182, 261];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LigandChoice {
    BetaCaryophyllene,
    Win552122,
    Vcan05934,
}

impl LigandChoice {
    pub fn from_str_id(id: &str) -> Option<Self> {
        match id {
            "bcp" | "beta_caryophyllene" => Some(Self::BetaCaryophyllene),
            "wi5" | "win55212_2" => Some(Self::Win552122),
            "vcan_05934" => Some(Self::Vcan05934),
            _ => None,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            Self::BetaCaryophyllene => "bcp",
            Self::Win552122 => "wi5",
            Self::Vcan05934 => "vcan_05934",
        }
    }

    pub fn raw_text(&self) -> &'static str {
        match self {
            Self::BetaCaryophyllene => LIGAND_BCP_PDBQT,
            Self::Win552122 => LIGAND_WI5_PDB,
            Self::Vcan05934 => LIGAND_VCAN_05934_PDB,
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
    pub receptor_total_atoms: usize,
    pub receptor_heavy_positions: Vec<Vec3>,
    pub ca_positions: Vec<Vec3>,
    pub driver_atoms: Vec<Atom>,
    pub driver_bonds: Vec<Bond>,
    pub ligand_atoms: Vec<Atom>,
    pub ligand_bonds: Vec<Bond>,
    pub ligand_choice: LigandChoice,
}

pub fn load_complex(choice: LigandChoice) -> ParsedComplex {
    let all_receptor_atoms = parse_pdb_or_pdbqt(RECEPTOR_6PT0_PDBQT, true);
    let receptor_total_atoms = all_receptor_atoms.len();

    let receptor_heavy_positions: Vec<Vec3> = all_receptor_atoms
        .iter()
        .filter(|a| !a.element.is_hydrogen())
        .map(|a| a.pos)
        .collect();

    let ca_positions: Vec<Vec3> = all_receptor_atoms
        .iter()
        .filter(|a| a.name == "CA")
        .map(|a| a.pos)
        .collect();

    let driver_atoms: Vec<Atom> = all_receptor_atoms
        .into_iter()
        .filter(|a| !a.element.is_hydrogen() && SELECTIVITY_DRIVER_RESIDUES.contains(&a.res_seq))
        .collect();

    let mut driver_bonds = Vec::new();
    for res_id in SELECTIVITY_DRIVER_RESIDUES {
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

    let ligand_atoms = parse_pdb_or_pdbqt(choice.raw_text(), false);
    let ligand_bonds = infer_bonds(&ligand_atoms);

    ParsedComplex {
        receptor_total_atoms,
        receptor_heavy_positions,
        ca_positions,
        driver_atoms,
        driver_bonds,
        ligand_atoms,
        ligand_bonds,
        ligand_choice: choice,
    }
}
