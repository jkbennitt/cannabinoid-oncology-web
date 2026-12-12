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
    pub fn set_receptor(&mut self, receptor: &str) -> Result<(), JsValue> {
        self.inner.set_receptor(receptor)
    }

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

    pub fn set_dissection_progress(&mut self, progress: f32) {
        self.inner.set_dissection_progress(progress);
    }

    pub fn set_beat_index(&mut self, beat: u8) {
        self.inner.set_beat_index(beat);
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
    use super::pdb::{
        load_complex, LigandChoice, ReceptorChoice, CB2_DOCKING_BOX_CENTER, DOCKING_BOX_SIZE,
    };

    #[test]
    fn parses_real_6pt0_and_5xra_with_drivers() {
        let cb2 = load_complex(ReceptorChoice::Cb2, LigandChoice::BetaCaryophyllene);
        assert_eq!(cb2.receptor_total_atoms, 2807);
        assert_eq!(cb2.ca_positions.len(), 298);
        let cb2_drivers: std::collections::BTreeSet<i32> =
            cb2.driver_atoms.iter().map(|a| a.res_seq).collect();
        assert_eq!(cb2_drivers, [110, 182, 261].into_iter().collect());

        let cb1 = load_complex(ReceptorChoice::Cb1, LigandChoice::Am11542);
        assert_eq!(cb1.receptor_total_atoms, 2222);
        assert_eq!(cb1.ca_positions.len(), 281);
        let cb1_drivers: std::collections::BTreeSet<i32> =
            cb1.driver_atoms.iter().map(|a| a.res_seq).collect();
        assert_eq!(cb1_drivers, [193, 267, 359].into_iter().collect());
    }

    #[test]
    fn parses_all_ligands_and_detects_pocket_contacts() {
        let half = DOCKING_BOX_SIZE * 0.5 + 1.5;
        for choice in [
            LigandChoice::BetaCaryophyllene,
            LigandChoice::Win552122,
            LigandChoice::Vcan05934,
        ] {
            let complex = load_complex(ReceptorChoice::Cb2, choice);
            assert!(!complex.ligand_atoms.is_empty());
            assert!(!complex.ligand_bonds.is_empty());
            assert!(!complex.contacts.is_empty(), "expected <5A contacts for {:?}", choice);
            for atom in &complex.ligand_atoms {
                let d = (atom.pos - CB2_DOCKING_BOX_CENTER).abs();
                assert!(d.x <= half && d.y <= half && d.z <= half);
            }
        }

        for choice in [LigandChoice::Am11542, LigandChoice::Vcan05934] {
            let complex = load_complex(ReceptorChoice::Cb1, choice);
            assert!(!complex.ligand_atoms.is_empty());
            assert!(!complex.contacts.is_empty(), "expected CB1 contacts for {:?}", choice);
        }
    }

    #[test]
    fn builds_finite_non_empty_meshes_for_both_receptors() {
        let pairs = [
            (ReceptorChoice::Cb2, LigandChoice::BetaCaryophyllene),
            (ReceptorChoice::Cb2, LigandChoice::Win552122),
            (ReceptorChoice::Cb2, LigandChoice::Vcan05934),
            (ReceptorChoice::Cb1, LigandChoice::Am11542),
            (ReceptorChoice::Cb1, LigandChoice::Vcan05934),
        ];
        for (rec, lig) in pairs {
            let complex = load_complex(rec, lig);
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
