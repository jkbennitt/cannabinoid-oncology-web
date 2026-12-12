use bytemuck::{Pod, Zeroable};
use glam::{Mat4, Vec3, Vec4};
use wasm_bindgen::prelude::*;
use web_sys::HtmlCanvasElement;
use wgpu::util::DeviceExt;

use crate::geometry::{build_complex_mesh, ThemeMode, Vertex};
use crate::pdb::{load_complex, LigandChoice, ParsedComplex, ReceptorChoice};

#[repr(C)]
#[derive(Copy, Clone, Pod, Zeroable)]
struct Uniforms {
    view_proj: [[f32; 4]; 4],
    model: [[f32; 4]; 4],
    camera_pos: [f32; 4],
    bg_color: [f32; 4],
    pocket_world: [f32; 4],
    pocket_tint: [f32; 4],
    params: [f32; 4],
}

const BEAT_POSES: [(f32, f32, f32); 4] = [
    (0.54, 0.20, 2.68),
    (1.26, 0.34, 1.62),
    (2.08, 0.18, 1.78),
    (2.74, 0.28, 2.55),
];

pub struct WgpuRenderer {
    surface: wgpu::Surface<'static>,
    device: wgpu::Device,
    queue: wgpu::Queue,
    config: wgpu::SurfaceConfiguration,
    pipeline: wgpu::RenderPipeline,
    uniform_buffer: wgpu::Buffer,
    bind_group: wgpu::BindGroup,
    vertex_buffer: wgpu::Buffer,
    index_buffer: wgpu::Buffer,
    index_count: u32,
    pocket_local: Vec3,
    complex: ParsedComplex,
    theme: ThemeMode,
    reduced_motion: bool,
    yaw: f32,
    pitch: f32,
    distance: f32,
    user_yaw: f32,
    target_user_yaw: f32,
    user_pitch: f32,
    target_user_pitch: f32,
    user_zoom: f32,
    target_user_zoom: f32,
    dissection_progress: f32,
    target_dissection: f32,
    viewport_offset: [f32; 2],
    elapsed: f32,
    depth_view: wgpu::TextureView,
}

impl WgpuRenderer {
    pub async fn new(
        canvas: HtmlCanvasElement,
        structure: &str,
        theme_str: &str,
        reduced_motion: bool,
    ) -> Result<Self, JsValue> {
        let width = canvas.width().max(1);
        let height = canvas.height().max(1);

        let instance = wgpu::Instance::new(&wgpu::InstanceDescriptor {
            backends: wgpu::Backends::GL,
            ..Default::default()
        });

        let surface = instance
            .create_surface(wgpu::SurfaceTarget::Canvas(canvas))
            .map_err(|e| JsValue::from_str(&format!("surface error: {e}")))?;

        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptions {
                power_preference: wgpu::PowerPreference::HighPerformance,
                compatible_surface: Some(&surface),
                force_fallback_adapter: false,
            })
            .await
            .ok_or_else(|| JsValue::from_str("no compatible WebGL2 adapter"))?;

        let limits = wgpu::Limits::downlevel_webgl2_defaults().using_resolution(adapter.limits());
        let (device, queue) = adapter
            .request_device(
                &wgpu::DeviceDescriptor {
                    label: Some("cb2-viewer-device"),
                    required_features: wgpu::Features::empty(),
                    required_limits: limits,
                    memory_hints: wgpu::MemoryHints::Performance,
                },
                None,
            )
            .await
            .map_err(|e| JsValue::from_str(&format!("device error: {e}")))?;

        let caps = surface.get_capabilities(&adapter);
        let format = caps
            .formats
            .first()
            .copied()
            .ok_or_else(|| JsValue::from_str("no surface formats available"))?;
        let alpha_mode = caps
            .alpha_modes
            .first()
            .copied()
            .unwrap_or(wgpu::CompositeAlphaMode::Opaque);

        let config = wgpu::SurfaceConfiguration {
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            format,
            width,
            height,
            present_mode: wgpu::PresentMode::Fifo,
            alpha_mode,
            view_formats: vec![],
            desired_maximum_frame_latency: 2,
        };
        surface.configure(&device, &config);

        let depth_view = create_depth_view(&device, width, height);

        let shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some("cb2-shader"),
            source: wgpu::ShaderSource::Wgsl(include_str!("shader.wgsl").into()),
        });

        let uniform_buffer = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("cb2-uniforms"),
            contents: bytemuck::bytes_of(&Uniforms {
                view_proj: Mat4::IDENTITY.to_cols_array_2d(),
                model: Mat4::IDENTITY.to_cols_array_2d(),
                camera_pos: [0.0, 0.0, 2.68, 1.0],
                bg_color: [0.004, 0.005, 0.008, 1.0],
                pocket_world: [0.0; 4],
                pocket_tint: [0.24, 0.54, 0.98, 0.9],
                params: [0.0; 4],
            }),
            usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
        });

        let bind_group_layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("cb2-bgl"),
            entries: &[wgpu::BindGroupLayoutEntry {
                binding: 0,
                visibility: wgpu::ShaderStages::VERTEX_FRAGMENT,
                ty: wgpu::BindingType::Buffer {
                    ty: wgpu::BufferBindingType::Uniform,
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            }],
        });

        let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("cb2-bg"),
            layout: &bind_group_layout,
            entries: &[wgpu::BindGroupEntry {
                binding: 0,
                resource: uniform_buffer.as_entire_binding(),
            }],
        });

        let pipeline_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("cb2-pipeline-layout"),
            bind_group_layouts: &[&bind_group_layout],
            push_constant_ranges: &[],
        });

        let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
            label: Some("cb2-pipeline"),
            layout: Some(&pipeline_layout),
            vertex: wgpu::VertexState {
                module: &shader,
                entry_point: Some("vs_main"),
                buffers: &[wgpu::VertexBufferLayout {
                    array_stride: std::mem::size_of::<Vertex>() as u64,
                    step_mode: wgpu::VertexStepMode::Vertex,
                    attributes: &[
                        wgpu::VertexAttribute {
                            offset: 0,
                            shader_location: 0,
                            format: wgpu::VertexFormat::Float32x3,
                        },
                        wgpu::VertexAttribute {
                            offset: 12,
                            shader_location: 1,
                            format: wgpu::VertexFormat::Float32x3,
                        },
                        wgpu::VertexAttribute {
                            offset: 24,
                            shader_location: 2,
                            format: wgpu::VertexFormat::Float32x3,
                        },
                        wgpu::VertexAttribute {
                            offset: 36,
                            shader_location: 3,
                            format: wgpu::VertexFormat::Float32,
                        },
                    ],
                }],
                compilation_options: Default::default(),
            },
            fragment: Some(wgpu::FragmentState {
                module: &shader,
                entry_point: Some("fs_main"),
                targets: &[Some(wgpu::ColorTargetState {
                    format,
                    blend: Some(wgpu::BlendState::REPLACE),
                    write_mask: wgpu::ColorWrites::ALL,
                })],
                compilation_options: Default::default(),
            }),
            primitive: wgpu::PrimitiveState {
                topology: wgpu::PrimitiveTopology::TriangleList,
                cull_mode: Some(wgpu::Face::Back),
                front_face: wgpu::FrontFace::Ccw,
                ..Default::default()
            },
            depth_stencil: Some(wgpu::DepthStencilState {
                format: wgpu::TextureFormat::Depth24Plus,
                depth_write_enabled: true,
                depth_compare: wgpu::CompareFunction::Less,
                stencil: wgpu::StencilState::default(),
                bias: wgpu::DepthBiasState::default(),
            }),
            multisample: wgpu::MultisampleState::default(),
            multiview: None,
            cache: None,
        });

        let choice = LigandChoice::from_str_id(structure).unwrap_or(LigandChoice::BetaCaryophyllene);
        let theme = ThemeMode::from_str_id(theme_str);
        let complex = load_complex(ReceptorChoice::Cb2, choice);
        let mesh = build_complex_mesh(&complex, theme);

        let vertex_buffer = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("cb2-vertices"),
            contents: bytemuck::cast_slice(&mesh.vertices),
            usage: wgpu::BufferUsages::VERTEX,
        });
        let index_buffer = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("cb2-indices"),
            contents: bytemuck::cast_slice(&mesh.indices),
            usage: wgpu::BufferUsages::INDEX,
        });

        let mut this = Self {
            surface,
            device,
            queue,
            config,
            pipeline,
            uniform_buffer,
            bind_group,
            vertex_buffer,
            index_buffer,
            index_count: mesh.indices.len() as u32,
            pocket_local: mesh.pocket_local,
            complex,
            theme,
            reduced_motion,
            yaw: BEAT_POSES[0].0,
            pitch: BEAT_POSES[0].1,
            distance: BEAT_POSES[0].2,
            user_yaw: 0.0,
            target_user_yaw: 0.0,
            user_pitch: 0.0,
            target_user_pitch: 0.0,
            user_zoom: 0.0,
            target_user_zoom: 0.0,
            dissection_progress: 0.0,
            target_dissection: 0.0,
            viewport_offset: [0.0, 0.0],
            elapsed: 0.0,
            depth_view,
        };
        this.render_frame(0.0);
        Ok(this)
    }

    pub fn set_receptor(&mut self, receptor_str: &str) -> Result<(), JsValue> {
        let Some(rec) = ReceptorChoice::from_str_id(receptor_str) else {
            return Err(JsValue::from_str("unknown receptor identifier"));
        };
        if self.complex.receptor_choice != rec {
            self.complex = load_complex(rec, self.complex.ligand_choice);
            self.rebuild_buffers();
            self.render_frame(0.0);
        }
        Ok(())
    }

    pub fn set_structure(&mut self, structure: &str) -> Result<(), JsValue> {
        let Some(choice) = LigandChoice::from_str_id(structure) else {
            return Err(JsValue::from_str("unknown structure identifier"));
        };
        self.complex = load_complex(self.complex.receptor_choice, choice);
        self.rebuild_buffers();
        self.render_frame(0.0);
        Ok(())
    }

    pub fn set_theme(&mut self, theme_str: &str) {
        self.theme = ThemeMode::from_str_id(theme_str);
        self.rebuild_buffers();
        self.render_frame(0.0);
    }

    pub fn set_reduced_motion(&mut self, reduced: bool) {
        self.reduced_motion = reduced;
        if reduced {
            self.dissection_progress = self.target_dissection;
            self.user_yaw = self.target_user_yaw;
            self.user_pitch = self.target_user_pitch;
            self.user_zoom = self.target_user_zoom;
        }
        self.render_frame(0.0);
    }

    pub fn set_scroll_progress(&mut self, progress: f32) {
        self.set_dissection_progress(progress);
    }

    pub fn set_dissection_progress(&mut self, progress: f32) {
        self.target_dissection = progress.clamp(0.0, 1.0);
        if self.reduced_motion {
            self.dissection_progress = self.target_dissection;
            self.render_frame(0.0);
        }
    }

    pub fn set_beat_index(&mut self, beat: u8) {
        let p = (beat.min(3) as f32) / 3.0;
        self.target_dissection = p;
        self.dissection_progress = p;
        self.target_user_yaw = 0.0;
        self.user_yaw = 0.0;
        self.target_user_pitch = 0.0;
        self.user_pitch = 0.0;
        self.target_user_zoom = 0.0;
        self.user_zoom = 0.0;
        self.render_frame(0.0);
    }

    pub fn set_viewport_offset(&mut self, x_ndc: f32, y_ndc: f32) {
        self.viewport_offset = [x_ndc.clamp(-0.6, 0.6), y_ndc.clamp(-0.6, 0.6)];
        self.render_frame(0.0);
    }

    pub fn orbit_delta(&mut self, dx: f32, dy: f32) {
        self.target_user_yaw += dx * 0.0065;
        self.target_user_pitch = (self.target_user_pitch + dy * 0.0065).clamp(-1.1, 1.1);
        if self.reduced_motion {
            self.user_yaw = self.target_user_yaw;
            self.user_pitch = self.target_user_pitch;
        }
        self.render_frame(0.0);
    }

    pub fn zoom_delta(&mut self, delta: f32) {
        self.target_user_zoom = (self.target_user_zoom + delta).clamp(-0.9, 1.4);
        if self.reduced_motion {
            self.user_zoom = self.target_user_zoom;
        }
        self.render_frame(0.0);
    }

    pub fn reset_view(&mut self) {
        self.target_user_yaw = 0.0;
        self.target_user_pitch = 0.0;
        self.target_user_zoom = 0.0;
        if self.reduced_motion {
            self.user_yaw = 0.0;
            self.user_pitch = 0.0;
            self.user_zoom = 0.0;
        }
        self.render_frame(0.0);
    }

    pub fn resize(&mut self, width: u32, height: u32) {
        let w = width.max(1);
        let h = height.max(1);
        if self.config.width == w && self.config.height == h {
            return;
        }
        self.config.width = w;
        self.config.height = h;
        self.surface.configure(&self.device, &self.config);
        self.depth_view = create_depth_view(&self.device, w, h);
        self.render_frame(0.0);
    }

    pub fn render_frame(&mut self, dt_seconds: f32) {
        let dt = dt_seconds.clamp(0.0, 0.1);
        if !self.reduced_motion {
            self.elapsed += dt;
            let k = 1.0 - (-dt * 8.5).exp();
            self.dissection_progress += (self.target_dissection - self.dissection_progress) * k;
            self.user_yaw += (self.target_user_yaw - self.user_yaw) * k;
            self.user_pitch += (self.target_user_pitch - self.user_pitch) * k;
            self.user_zoom += (self.target_user_zoom - self.user_zoom) * k;
        }

        let (beat_yaw, beat_pitch, beat_dist) = sample_beat_pose(self.dissection_progress);
        let idle_spin = if self.reduced_motion {
            0.0
        } else {
            self.elapsed * 0.09
        };
        self.yaw = beat_yaw + idle_spin + self.user_yaw;
        self.pitch = (beat_pitch + self.user_pitch).clamp(-1.25, 1.25);
        self.distance = (beat_dist + self.user_zoom).clamp(1.25, 4.0);

        let aspect = (self.config.width as f32) / (self.config.height.max(1) as f32);
        let mut proj = Mat4::perspective_rh(38.0_f32.to_radians(), aspect, 0.1, 30.0);
        proj.z_axis.x -= self.viewport_offset[0];
        proj.z_axis.y -= self.viewport_offset[1];
        let cam_pos = Vec3::new(0.0, 0.04, self.distance);
        let view = Mat4::look_at_rh(cam_pos, Vec3::ZERO, Vec3::Y);
        let view_proj = proj * view;

        let model = Mat4::from_rotation_x(self.pitch) * Mat4::from_rotation_y(self.yaw);
        let pocket_w = model * Vec4::from((self.pocket_local, 1.0));
        let raw_bg = self.theme.bg_rgba();
        let is_srgb = self.config.format.is_srgb();
        let bg = if is_srgb {
            [
                raw_bg[0].powf(2.2),
                raw_bg[1].powf(2.2),
                raw_bg[2].powf(2.2),
                raw_bg[3],
            ]
        } else {
            raw_bg
        };

        let pocket_boost = 0.7 + 0.55 * (1.0 - (self.dissection_progress * 3.0 - 1.0).abs().min(1.0));
        let pocket_tint = match self.complex.receptor_choice {
            ReceptorChoice::Cb2 => [0.24, 0.56, 0.98, pocket_boost],
            ReceptorChoice::Cb1 => [0.94, 0.40, 0.14, pocket_boost],
        };

        let uniforms = Uniforms {
            view_proj: view_proj.to_cols_array_2d(),
            model: model.to_cols_array_2d(),
            camera_pos: [cam_pos.x, cam_pos.y, cam_pos.z, 1.0],
            bg_color: bg,
            pocket_world: [pocket_w.x, pocket_w.y, pocket_w.z, 1.0],
            pocket_tint,
            params: [
                self.elapsed,
                if is_srgb { 1.0 } else { 0.0 },
                if self.reduced_motion { 1.0 } else { 0.0 },
                self.dissection_progress,
            ],
        };
        self.queue
            .write_buffer(&self.uniform_buffer, 0, bytemuck::bytes_of(&uniforms));

        let frame = match self.surface.get_current_texture() {
            Ok(frame) => frame,
            Err(wgpu::SurfaceError::Lost | wgpu::SurfaceError::Outdated) => {
                self.surface.configure(&self.device, &self.config);
                return;
            }
            Err(_) => return,
        };
        let view_tex = frame
            .texture
            .create_view(&wgpu::TextureViewDescriptor::default());

        let mut encoder = self
            .device
            .create_command_encoder(&wgpu::CommandEncoderDescriptor {
                label: Some("cb2-encoder"),
            });

        {
            let mut rpass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("cb2-pass"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &view_tex,
                    resolve_target: None,
                    ops: wgpu::Operations {
                        load: wgpu::LoadOp::Clear(wgpu::Color {
                            r: bg[0] as f64,
                            g: bg[1] as f64,
                            b: bg[2] as f64,
                            a: 1.0,
                        }),
                        store: wgpu::StoreOp::Store,
                    },
                })],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                    view: &self.depth_view,
                    depth_ops: Some(wgpu::Operations {
                        load: wgpu::LoadOp::Clear(1.0),
                        store: wgpu::StoreOp::Discard,
                    }),
                    stencil_ops: None,
                }),
                timestamp_writes: None,
                occlusion_query_set: None,
            });
            rpass.set_pipeline(&self.pipeline);
            rpass.set_bind_group(0, &self.bind_group, &[]);
            rpass.set_vertex_buffer(0, self.vertex_buffer.slice(..));
            rpass.set_index_buffer(self.index_buffer.slice(..), wgpu::IndexFormat::Uint32);
            rpass.draw_indexed(0..self.index_count, 0, 0..1);
        }

        self.queue.submit(Some(encoder.finish()));
        frame.present();
    }

    pub fn stats_json(&self) -> String {
        let min_contact = self
            .complex
            .contacts
            .iter()
            .map(|c| c.dist_angstrom)
            .reduce(f32::min)
            .unwrap_or(0.0);
        format!(
            r#"{{"receptor":"{}","pdb":"{}","receptor_atoms":{},"ca_residues":{},"driver_residues":"{}","driver_atoms":{},"ligand":"{}","ligand_atoms":{},"ligand_bonds":{},"contact_count":{},"min_contact_angstrom":{:.2},"reduced_motion":{}}}"#,
            self.complex.receptor_choice.as_str(),
            self.complex.receptor_choice.pdb_id(),
            self.complex.receptor_total_atoms,
            self.complex.ca_positions.len(),
            self.complex.receptor_choice.driver_labels(),
            self.complex.driver_atoms.len(),
            self.complex.ligand_choice.as_str(),
            self.complex.ligand_atoms.len(),
            self.complex.ligand_bonds.len(),
            self.complex.contacts.len(),
            min_contact,
            self.reduced_motion
        )
    }

    fn rebuild_buffers(&mut self) {
        let mesh = build_complex_mesh(&self.complex, self.theme);
        self.pocket_local = mesh.pocket_local;
        self.vertex_buffer = self
            .device
            .create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("cb2-vertices"),
                contents: bytemuck::cast_slice(&mesh.vertices),
                usage: wgpu::BufferUsages::VERTEX,
            });
        self.index_buffer = self
            .device
            .create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("cb2-indices"),
                contents: bytemuck::cast_slice(&mesh.indices),
                usage: wgpu::BufferUsages::INDEX,
            });
        self.index_count = mesh.indices.len() as u32;
    }
}

fn sample_beat_pose(progress: f32) -> (f32, f32, f32) {
    let scaled = progress.clamp(0.0, 1.0) * 3.0;
    let idx = (scaled.floor() as usize).min(2);
    let u = scaled - (idx as f32);
    let smooth = u * u * (3.0 - 2.0 * u);
    let a = BEAT_POSES[idx];
    let b = BEAT_POSES[idx + 1];
    (
        a.0 + (b.0 - a.0) * smooth,
        a.1 + (b.1 - a.1) * smooth,
        a.2 + (b.2 - a.2) * smooth,
    )
}

fn create_depth_view(device: &wgpu::Device, width: u32, height: u32) -> wgpu::TextureView {
    let tex = device.create_texture(&wgpu::TextureDescriptor {
        label: Some("cb2-depth"),
        size: wgpu::Extent3d {
            width: width.max(1),
            height: height.max(1),
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format: wgpu::TextureFormat::Depth24Plus,
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
        view_formats: &[],
    });
    tex.create_view(&wgpu::TextureViewDescriptor::default())
}
