pub mod geometry;
pub mod pdb;

#[cfg(target_arch = "wasm32")]
mod renderer;

#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;
#[cfg(target_arch = "wasm32")]
use web_sys::HtmlCanvasElement;

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub struct Cb2Viewer {
    inner: renderer::WgpuRenderer,
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub async fn create_viewer(
    canvas: HtmlCanvasElement,
    structure: String,
    theme: String,
    reduced_motion: bool,
) -> Result<Cb2Viewer, JsValue> {
    console_error_panic_hook::set_once();
    let inner = renderer::WgpuRenderer::new(canvas, &structure, &theme, reduced_motion).await?;
    Ok(Cb2Viewer { inner })
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
impl Cb2Viewer {
    pub fn set_structure(&mut self, structure: &str) -> Result<(), JsValue> {
        self.inner.set_structure(structure)
    }

    pub fn set_theme(&mut self, theme: &str) {
        self.inner.set_theme(theme);
    }

    pub fn set_reduced_motion(&mut self, reduced: bool) {
        self.inner.set_reduced_motion(reduced);
    }

    pub fn set_scroll_progress(&mut self, progress: f32) {
        self.inner.set_scroll_progress(progress);
    }

    pub fn set_viewport_offset(&mut self, x_ndc: f32, y_ndc: f32) {
        self.inner.set_viewport_offset(x_ndc, y_ndc);
    }

    pub fn orbit_delta(&mut self, dx: f32, dy: f32) {
        self.inner.orbit_delta(dx, dy);
    }

    pub fn zoom_delta(&mut self, delta: f32) {
        self.inner.zoom_delta(delta);
    }

    pub fn reset_view(&mut self) {
        self.inner.reset_view();
    }

    pub fn resize(&mut self, width: u32, height: u32) {
        self.inner.resize(width, height);
    }

    pub fn render_frame(&mut self, dt_seconds: f32) {
        self.inner.render_frame(dt_seconds);
    }

    pub fn stats_json(&self) -> String {
        self.inner.stats_json()
    }
}

#[cfg(test)]
mod tests {
    use super::geometry::{build_complex_mesh, ThemeMode};
    use super::pdb::{load_complex, LigandChoice, DOCKING_BOX_CENTER, DOCKING_BOX_SIZE};

    #[test]
    fn parses_real_6pt0_and_selectivity_drivers() {
        let complex = load_complex(LigandChoice::BetaCaryophyllene);
        assert_eq!(complex.receptor_total_atoms, 2807);
        assert_eq!(complex.ca_positions.len(), 298);
        let driver_residues: std::collections::BTreeSet<i32> =
            complex.driver_atoms.iter().map(|a| a.res_seq).collect();
        assert_eq!(driver_residues, [110, 182, 261].into_iter().collect());
        assert!(!complex.driver_bonds.is_empty());
    }

    #[test]
    fn parses_all_three_ligands_inside_canonical_vina_box() {
        let half = DOCKING_BOX_SIZE * 0.5 + 1.5;
        let expected_counts = [
            (LigandChoice::BetaCaryophyllene, 14usize),
            (LigandChoice::Win552122, 32usize),
            (LigandChoice::Vcan05934, 30usize),
        ];
        for (choice, count) in expected_counts {
            let complex = load_complex(choice);
            assert_eq!(complex.ligand_atoms.len(), count);
            assert!(!complex.ligand_bonds.is_empty());
            for atom in &complex.ligand_atoms {
                let d = (atom.pos - DOCKING_BOX_CENTER).abs();
                assert!(d.x <= half && d.y <= half && d.z <= half);
            }
        }
    }

    #[test]
    fn builds_finite_non_empty_meshes() {
        for choice in [
            LigandChoice::BetaCaryophyllene,
            LigandChoice::Win552122,
            LigandChoice::Vcan05934,
        ] {
            let complex = load_complex(choice);
            let mesh = build_complex_mesh(&complex, ThemeMode::DarkScience);
            assert!(!mesh.vertices.is_empty());
            assert!(!mesh.indices.is_empty());
            for v in &mesh.vertices {
                assert!(v.pos.iter().all(|x| x.is_finite()));
                assert!(v.normal.iter().all(|x| x.is_finite()));
                assert!(v.color.iter().all(|x| x.is_finite() && *x >= 0.0 && *x <= 1.0));
            }
            for &idx in &mesh.indices {
                assert!((idx as usize) < mesh.vertices.len());
            }
        }
    }
}
