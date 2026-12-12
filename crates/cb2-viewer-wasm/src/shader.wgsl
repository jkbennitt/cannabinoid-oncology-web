struct Uniforms {
    view_proj: mat4x4<f32>,
    model: mat4x4<f32>,
    camera_pos: vec4<f32>,
    bg_color: vec4<f32>,
    params: vec4<f32>,
};

@group(0) @binding(0)
var<uniform> uniforms: Uniforms;

struct VertexInput {
    @location(0) pos: vec3<f32>,
    @location(1) normal: vec3<f32>,
    @location(2) color: vec3<f32>,
    @location(3) material: f32,
};

struct VertexOutput {
    @builtin(position) clip_pos: vec4<f32>,
    @location(0) world_pos: vec3<f32>,
    @location(1) world_normal: vec3<f32>,
    @location(2) color: vec3<f32>,
    @location(3) material: f32,
};

@vertex
fn vs_main(in: VertexInput) -> VertexOutput {
    var out: VertexOutput;
    let world = uniforms.model * vec4<f32>(in.pos, 1.0);
    out.clip_pos = uniforms.view_proj * world;
    out.world_pos = world.xyz;
    out.world_normal = normalize((uniforms.model * vec4<f32>(in.normal, 0.0)).xyz);
    out.color = in.color;
    out.material = in.material;
    return out;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
    let n = normalize(in.world_normal);
    let view_dir = normalize(uniforms.camera_pos.xyz - in.world_pos);

    let key_dir = normalize(vec3<f32>(0.55, 0.80, 0.72));
    let rim_dir = normalize(vec3<f32>(-0.75, -0.35, -0.50));

    let diff_key = max(dot(n, key_dir), 0.0);
    let diff_rim = max(dot(n, rim_dir), 0.0);

    let half_vec = normalize(key_dir + view_dir);
    let spec_pow = mix(24.0, 56.0, in.material);
    let spec = pow(max(dot(n, half_vec), 0.0), spec_pow) * mix(0.26, 0.65, in.material);

    let fresnel = pow(1.0 - max(dot(n, view_dir), 0.0), 3.0);
    let hemi = 0.24 + 0.14 * (0.5 + 0.5 * n.y);

    let key_light = vec3<f32>(1.00, 0.98, 0.96) * diff_key * 0.88;
    let rim_light = vec3<f32>(0.18, 0.68, 0.96) * diff_rim * 0.34;
    let rim_glow = vec3<f32>(0.22, 0.85, 0.95) * fresnel * mix(0.28, 0.55, in.material);

    let base_col = select(in.color, pow(in.color, vec3<f32>(2.2)), uniforms.params.y > 0.5);
    var lit = base_col * (hemi + key_light + rim_light) + vec3<f32>(spec) + rim_glow;

    if (in.material > 0.45 && in.material < 0.70) {
        lit = base_col * (0.68 + 0.45 * fresnel);
    }

    let dist = length(uniforms.camera_pos.xyz - in.world_pos);
    let fog = clamp((dist - 2.85) / 2.2, 0.0, 0.48);
    let final_rgb = mix(lit, uniforms.bg_color.rgb, fog);

    return vec4<f32>(final_rgb, 1.0);
}
