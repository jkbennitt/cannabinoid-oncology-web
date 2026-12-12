use std::collections::HashMap;

use bytemuck::{Pod, Zeroable};
use glam::{Quat, Vec3};

use crate::pdb::{Element, ParsedComplex, DOCKING_BOX_CENTER, DOCKING_BOX_SIZE};

#[repr(C)]
#[derive(Copy, Clone, Debug, Pod, Zeroable)]
pub struct Vertex {
    pub pos: [f32; 3],
    pub normal: [f32; 3],
    pub color: [f32; 3],
    pub material: f32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ThemeMode {
    DarkScience,
    HighContrast,
}

impl ThemeMode {
    pub fn from_str_id(id: &str) -> Self {
        match id {
            "high-contrast" => Self::HighContrast,
            _ => Self::DarkScience,
        }
    }

    pub fn bg_rgba(&self) -> [f32; 4] {
        match self {
            Self::DarkScience => [0.027, 0.027, 0.035, 1.0],
            Self::HighContrast => [0.016, 0.016, 0.024, 1.0],
        }
    }
}

pub struct MeshData {
    pub vertices: Vec<Vertex>,
    pub indices: Vec<u32>,
    pub pocket_local: Vec3,
}

struct SpatialAoGrid {
    inv_cell: f32,
    cells: HashMap<(i32, i32, i32), Vec<Vec3>>,
    radius: f32,
    min_dist: f32,
}

impl SpatialAoGrid {
    fn new(points: &[Vec3], radius: f32, min_dist: f32) -> Self {
        let inv_cell = 1.0 / radius;
        let mut cells: HashMap<(i32, i32, i32), Vec<Vec3>> = HashMap::new();
        for &p in points {
            let key = Self::cell_key(p, inv_cell);
            cells.entry(key).or_default().push(p);
        }
        Self {
            inv_cell,
            cells,
            radius,
            min_dist,
        }
    }

    fn cell_key(p: Vec3, inv_cell: f32) -> (i32, i32, i32) {
        (
            (p.x * inv_cell).floor() as i32,
            (p.y * inv_cell).floor() as i32,
            (p.z * inv_cell).floor() as i32,
        )
    }

    fn occlusion(&self, pos: Vec3, normal: Vec3) -> f32 {
        let (cx, cy, cz) = Self::cell_key(pos, self.inv_cell);
        let r2 = self.radius * self.radius;
        let min2 = self.min_dist * self.min_dist;
        let mut weight = 0.0_f32;

        for dx in -1..=1 {
            for dy in -1..=1 {
                for dz in -1..=1 {
                    if let Some(bucket) = self.cells.get(&(cx + dx, cy + dy, cz + dz)) {
                        for &other in bucket {
                            let delta = other - pos;
                            let d2 = delta.length_squared();
                            if d2 > min2 && d2 < r2 {
                                let d = d2.sqrt();
                                let hemi = delta.dot(normal) / d;
                                if hemi > -0.15 {
                                    let falloff = 1.0 - (d / self.radius);
                                    weight += falloff * (0.35 + 0.65 * hemi.max(0.0));
                                }
                            }
                        }
                    }
                }
            }
        }
        (1.0 - weight * 0.032).clamp(0.32, 1.0)
    }
}

pub fn build_complex_mesh(complex: &ParsedComplex, theme: ThemeMode) -> MeshData {
    let mut vertices = Vec::with_capacity(36_000);
    let mut indices = Vec::with_capacity(80_000);

    let receptor_center = if complex.ca_positions.is_empty() {
        DOCKING_BOX_CENTER
    } else {
        let sum: Vec3 = complex.ca_positions.iter().copied().sum();
        sum / (complex.ca_positions.len() as f32)
    };
    let anchor = receptor_center.lerp(DOCKING_BOX_CENTER, 0.52);
    let world_scale = 1.0 / 28.0;
    let to_world = |p: Vec3| (p - anchor) * world_scale;

    let heavy_world: Vec<Vec3> = complex
        .receptor_heavy_positions
        .iter()
        .map(|&p| to_world(p))
        .collect();
    let ao_grid = SpatialAoGrid::new(&heavy_world, 7.2 * world_scale, 2.2 * world_scale);

    build_receptor_cartoon(
        &complex.ca_positions,
        theme,
        &to_world,
        world_scale,
        &ao_grid,
        &mut vertices,
        &mut indices,
    );

    let driver_color = match theme {
        ThemeMode::DarkScience => [0.92, 0.56, 0.24],
        ThemeMode::HighContrast => [0.98, 0.68, 0.30],
    };
    for atom in &complex.driver_atoms {
        add_sphere(
            to_world(atom.pos),
            0.35 * world_scale,
            driver_color,
            0.88,
            1,
            &mut vertices,
            &mut indices,
        );
    }
    for bond in &complex.driver_bonds {
        add_cylinder(
            to_world(complex.driver_atoms[bond.a].pos),
            to_world(complex.driver_atoms[bond.b].pos),
            0.17 * world_scale,
            driver_color,
            0.88,
            7,
            &mut vertices,
            &mut indices,
        );
    }

    for atom in &complex.ligand_atoms {
        let color = element_color(atom.element, theme);
        let r = match atom.element {
            Element::S | Element::Cl | Element::Br => 0.48,
            Element::C => 0.38,
            _ => 0.42,
        } * world_scale;
        add_sphere(
            to_world(atom.pos),
            r,
            color,
            1.0,
            2,
            &mut vertices,
            &mut indices,
        );
    }
    for bond in &complex.ligand_bonds {
        let pa = to_world(complex.ligand_atoms[bond.a].pos);
        let pb = to_world(complex.ligand_atoms[bond.b].pos);
        let mid = pa.lerp(pb, 0.5);
        let ca = element_color(complex.ligand_atoms[bond.a].element, theme);
        let cb = element_color(complex.ligand_atoms[bond.b].element, theme);
        add_cylinder(pa, mid, 0.17 * world_scale, ca, 1.0, 8, &mut vertices, &mut indices);
        add_cylinder(mid, pb, 0.17 * world_scale, cb, 1.0, 8, &mut vertices, &mut indices);
    }

    build_docking_corner_brackets(theme, &to_world, world_scale, &mut vertices, &mut indices);

    MeshData {
        vertices,
        indices,
        pocket_local: to_world(DOCKING_BOX_CENTER),
    }
}

fn element_color(el: Element, theme: ThemeMode) -> [f32; 3] {
    match (el, theme) {
        (Element::C, ThemeMode::DarkScience) => [0.96, 0.94, 0.90],
        (Element::C, ThemeMode::HighContrast) => [1.0, 1.0, 1.0],
        (Element::N, _) => [0.44, 0.64, 0.96],
        (Element::O, _) => [0.92, 0.44, 0.28],
        (Element::S, _) => [0.94, 0.76, 0.28],
        (Element::F | Element::Cl | Element::Br, _) => [0.32, 0.80, 0.62],
        (Element::P, _) => [0.94, 0.56, 0.24],
        _ => [0.78, 0.78, 0.76],
    }
}

fn platinum_palette(t: f32, near_pocket: f32, theme: ThemeMode) -> [f32; 3] {
    let stops: [[f32; 3]; 3] = match theme {
        ThemeMode::DarkScience => [
            [0.82, 0.84, 0.88],
            [0.64, 0.68, 0.74],
            [0.48, 0.52, 0.60],
        ],
        ThemeMode::HighContrast => [
            [0.92, 0.93, 0.96],
            [0.78, 0.82, 0.88],
            [0.64, 0.68, 0.76],
        ],
    };
    let scaled = t.clamp(0.0, 1.0) * 2.0;
    let idx = (scaled.floor() as usize).min(1);
    let frac = scaled - (idx as f32);
    let a = stops[idx];
    let b = stops[idx + 1];
    let base = [
        a[0] + (b[0] - a[0]) * frac,
        a[1] + (b[1] - a[1]) * frac,
        a[2] + (b[2] - a[2]) * frac,
    ];
    let warm = [0.90, 0.76, 0.62];
    let mix_p = near_pocket * 0.35;
    [
        base[0] * (1.0 - mix_p) + warm[0] * mix_p,
        base[1] * (1.0 - mix_p) + warm[1] * mix_p,
        base[2] * (1.0 - mix_p) + warm[2] * mix_p,
    ]
}

fn build_receptor_cartoon(
    ca_positions: &[Vec3],
    theme: ThemeMode,
    to_world: &dyn Fn(Vec3) -> Vec3,
    world_scale: f32,
    ao_grid: &SpatialAoGrid,
    vertices: &mut Vec<Vertex>,
    indices: &mut Vec<u32>,
) {
    if ca_positions.len() < 4 {
        return;
    }

    let mut segments: Vec<Vec<usize>> = Vec::new();
    let mut current = vec![0usize];
    for i in 1..ca_positions.len() {
        if ca_positions[i].distance(ca_positions[i - 1]) > 4.8 {
            if current.len() >= 2 {
                segments.push(current);
            }
            current = vec![i];
        } else {
            current.push(i);
        }
    }
    if current.len() >= 2 {
        segments.push(current);
    }

    let mut raw_helix = vec![0.0_f32; ca_positions.len()];
    for seg in &segments {
        for pos in 0..seg.len() {
            let mut hits = 0u8;
            if pos + 3 < seg.len() {
                let d13 = ca_positions[seg[pos]].distance(ca_positions[seg[pos + 3]]);
                if (4.3..=6.4).contains(&d13) {
                    hits += 1;
                }
            }
            if pos >= 3 {
                let d31 = ca_positions[seg[pos]].distance(ca_positions[seg[pos - 3]]);
                if (4.3..=6.4).contains(&d31) {
                    hits += 1;
                }
            }
            if pos + 4 < seg.len() {
                let d14 = ca_positions[seg[pos]].distance(ca_positions[seg[pos + 4]]);
                if (5.2..=7.1).contains(&d14) {
                    hits += 1;
                }
            }
            if hits >= 1 {
                raw_helix[seg[pos]] = 1.0;
            }
        }
    }

    let mut helix_strength = vec![0.0_f32; ca_positions.len()];
    for seg in &segments {
        for pos in 0..seg.len() {
            let start = pos.saturating_sub(2);
            let end = (pos + 2).min(seg.len() - 1);
            let mut sum = 0.0;
            let mut count = 0.0;
            for k in start..=end {
                sum += raw_helix[seg[k]];
                count += 1.0;
            }
            helix_strength[seg[pos]] = if sum / count >= 0.45 { 1.0 } else { 0.0 };
        }
    }

    let total_res = (ca_positions.len() - 1).max(1) as f32;
    let sides = 10usize;
    let subdivisions = 4usize;

    for seg in segments {
        let mut pts = Vec::with_capacity(seg.len() * subdivisions);
        let mut cols = Vec::with_capacity(seg.len() * subdivisions);
        let mut widths = Vec::with_capacity(seg.len() * subdivisions);
        let mut thicks = Vec::with_capacity(seg.len() * subdivisions);

        for k in 0..(seg.len() - 1) {
            let p0 = ca_positions[seg[k.saturating_sub(1)]];
            let p1 = ca_positions[seg[k]];
            let p2 = ca_positions[seg[k + 1]];
            let p3 = ca_positions[seg[(k + 2).min(seg.len() - 1)]];
            let t0 = (seg[k] as f32) / total_res;
            let t1 = (seg[k + 1] as f32) / total_res;
            let h0 = helix_strength[seg[k]];
            let h1 = helix_strength[seg[k + 1]];

            let steps = if k == seg.len() - 2 {
                subdivisions + 1
            } else {
                subdivisions
            };
            for s in 0..steps {
                let u = (s as f32) / (subdivisions as f32);
                let pos = catmull_rom(p0, p1, p2, p3, u);
                let t = t0 + (t1 - t0) * u;
                let h = h0 + (h1 - h0) * u;
                let h_smooth = h * h * (3.0 - 2.0 * h);

                let d_pocket = pos.distance(DOCKING_BOX_CENTER);
                let near_pocket = (1.0 - (d_pocket - 6.0) / 10.0).clamp(0.0, 1.0);
                pts.push(to_world(pos));
                cols.push(platinum_palette(t, near_pocket, theme));
                widths.push((0.23 + 0.82 * h_smooth) * world_scale);
                thicks.push((0.23 + 0.04 * h_smooth) * world_scale);
            }
        }

        if pts.len() < 3 {
            continue;
        }

        let mut tangent = (pts[1] - pts[0]).normalize_or_zero();
        if tangent.length_squared() < 1e-6 {
            tangent = Vec3::Y;
        }
        let seed_up = if tangent.y.abs() < 0.9 { Vec3::Y } else { Vec3::X };
        let mut normal = tangent.cross(seed_up).normalize();
        let mut binormal: Vec3;

        let base_vertex = vertices.len() as u32;
        for i in 0..pts.len() {
            let next_t = if i + 1 < pts.len() {
                (pts[i + 1] - pts[i]).normalize_or_zero()
            } else {
                (pts[i] - pts[i - 1]).normalize_or_zero()
            };
            if next_t.length_squared() > 1e-6 {
                let rot = Quat::from_rotation_arc(tangent, next_t);
                normal = (rot * normal).normalize();
                tangent = next_t;
            }
            if i > 0 && i + 1 < pts.len() {
                let curv = (pts[i - 1] + pts[i + 1]) * 0.5 - pts[i];
                let proj = curv - tangent * curv.dot(tangent);
                if proj.length_squared() > 1e-10 {
                    let target_n = proj.normalize();
                    let aligned = if target_n.dot(normal) < 0.0 {
                        -target_n
                    } else {
                        target_n
                    };
                    normal = normal.lerp(aligned, 0.25).normalize();
                }
            }
            binormal = tangent.cross(normal).normalize();

            let rx = widths[i];
            let ry = thicks[i];
            let base_col = cols[i];

            for side in 0..sides {
                let angle = (side as f32) * std::f32::consts::TAU / (sides as f32);
                let ca = angle.cos();
                let sa = angle.sin();
                let offset = normal * (ca * rx) + binormal * (sa * ry);
                let vpos = pts[i] + offset;
                let vnorm = (normal * (ca / rx) + binormal * (sa / ry)).normalize_or_zero();
                let ao = ao_grid.occlusion(vpos, vnorm);
                vertices.push(Vertex {
                    pos: vpos.to_array(),
                    normal: vnorm.to_array(),
                    color: [base_col[0] * ao, base_col[1] * ao, base_col[2] * ao],
                    material: 0.20,
                });
            }
        }

        for ring in 0..(pts.len() - 1) {
            let r0 = base_vertex + (ring * sides) as u32;
            let r1 = base_vertex + ((ring + 1) * sides) as u32;
            for side in 0..sides {
                let s0 = side as u32;
                let s1 = ((side + 1) % sides) as u32;
                indices.extend_from_slice(&[r0 + s0, r1 + s0, r1 + s1]);
                indices.extend_from_slice(&[r0 + s0, r1 + s1, r0 + s1]);
            }
        }
    }
}

fn build_docking_corner_brackets(
    theme: ThemeMode,
    to_world: &dyn Fn(Vec3) -> Vec3,
    world_scale: f32,
    vertices: &mut Vec<Vertex>,
    indices: &mut Vec<u32>,
) {
    let half = DOCKING_BOX_SIZE * 0.5;
    let arm = 3.2;
    let c = DOCKING_BOX_CENTER;
    let color = match theme {
        ThemeMode::DarkScience => [0.56, 0.55, 0.52],
        ThemeMode::HighContrast => [0.78, 0.77, 0.72],
    };
    let radius = 0.065 * world_scale;

    for sx in [-1.0_f32, 1.0] {
        for sy in [-1.0_f32, 1.0] {
            for sz in [-1.0_f32, 1.0] {
                let corner_ang = c + Vec3::new(sx * half, sy * half, sz * half);
                let corner_w = to_world(corner_ang);
                let arm_x = to_world(corner_ang - Vec3::new(sx * arm, 0.0, 0.0));
                let arm_y = to_world(corner_ang - Vec3::new(0.0, sy * arm, 0.0));
                let arm_z = to_world(corner_ang - Vec3::new(0.0, 0.0, sz * arm));

                add_cylinder(corner_w, arm_x, radius, color, 0.55, 5, vertices, indices);
                add_cylinder(corner_w, arm_y, radius, color, 0.55, 5, vertices, indices);
                add_cylinder(corner_w, arm_z, radius, color, 0.55, 5, vertices, indices);
                add_sphere(corner_w, radius * 1.35, color, 0.55, 0, vertices, indices);
            }
        }
    }
}

fn catmull_rom(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: f32) -> Vec3 {
    let t2 = t * t;
    let t3 = t2 * t;
    0.5 * ((2.0 * p1)
        + (-p0 + p2) * t
        + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
        + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3)
}

fn add_cylinder(
    a: Vec3,
    b: Vec3,
    radius: f32,
    color: [f32; 3],
    material: f32,
    sides: usize,
    vertices: &mut Vec<Vertex>,
    indices: &mut Vec<u32>,
) {
    let dir = b - a;
    let len = dir.length();
    if len < 1e-6 {
        return;
    }
    let axis = dir / len;
    let up = if axis.y.abs() < 0.9 { Vec3::Y } else { Vec3::X };
    let u = axis.cross(up).normalize();
    let v = axis.cross(u).normalize();

    let base = vertices.len() as u32;
    for i in 0..sides {
        let angle = (i as f32) * std::f32::consts::TAU / (sides as f32);
        let n = (u * angle.cos() + v * angle.sin()).normalize();
        let offset = n * radius;
        vertices.push(Vertex {
            pos: (a + offset).to_array(),
            normal: n.to_array(),
            color,
            material,
        });
        vertices.push(Vertex {
            pos: (b + offset).to_array(),
            normal: n.to_array(),
            color,
            material,
        });
    }
    for i in 0..sides {
        let i0 = (i * 2) as u32;
        let i1 = (((i + 1) % sides) * 2) as u32;
        indices.extend_from_slice(&[base + i0, base + i1, base + i0 + 1]);
        indices.extend_from_slice(&[base + i1, base + i1 + 1, base + i0 + 1]);
    }
}

fn add_sphere(
    center: Vec3,
    radius: f32,
    color: [f32; 3],
    material: f32,
    subdivisions: u8,
    vertices: &mut Vec<Vertex>,
    indices: &mut Vec<u32>,
) {
    let t = (1.0 + 5.0_f32.sqrt()) * 0.5;
    let mut dirs = vec![
        Vec3::new(-1.0, t, 0.0).normalize(),
        Vec3::new(1.0, t, 0.0).normalize(),
        Vec3::new(-1.0, -t, 0.0).normalize(),
        Vec3::new(1.0, -t, 0.0).normalize(),
        Vec3::new(0.0, -1.0, t).normalize(),
        Vec3::new(0.0, 1.0, t).normalize(),
        Vec3::new(0.0, -1.0, -t).normalize(),
        Vec3::new(0.0, 1.0, -t).normalize(),
        Vec3::new(t, 0.0, -1.0).normalize(),
        Vec3::new(t, 0.0, 1.0).normalize(),
        Vec3::new(-t, 0.0, -1.0).normalize(),
        Vec3::new(-t, 0.0, 1.0).normalize(),
    ];
    let mut tris: Vec<[u32; 3]> = vec![
        [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
        [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
        [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
        [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];

    for _ in 0..subdivisions {
        let mut next_tris = Vec::with_capacity(tris.len() * 4);
        let mut cache = HashMap::<(u32, u32), u32>::new();
        let mut midpoint = |a: u32, b: u32| -> u32 {
            let key = if a < b { (a, b) } else { (b, a) };
            if let Some(&idx) = cache.get(&key) {
                return idx;
            }
            let mid = (dirs[a as usize] + dirs[b as usize]).normalize();
            let idx = dirs.len() as u32;
            dirs.push(mid);
            cache.insert(key, idx);
            idx
        };
        for [a, b, c] in tris {
            let ab = midpoint(a, b);
            let bc = midpoint(b, c);
            let ca = midpoint(c, a);
            next_tris.push([a, ab, ca]);
            next_tris.push([b, bc, ab]);
            next_tris.push([c, ca, bc]);
            next_tris.push([ab, bc, ca]);
        }
        tris = next_tris;
    }

    let base = vertices.len() as u32;
    for d in dirs {
        vertices.push(Vertex {
            pos: (center + d * radius).to_array(),
            normal: d.to_array(),
            color,
            material,
        });
    }
    for [a, b, c] in tris {
        indices.extend_from_slice(&[base + a, base + b, base + c]);
    }
}
