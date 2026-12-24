// The thin green edge and violet folds follow Aurora's night curtain palette.
fn curtain(point: vec2<f32>, time: f32) -> vec3<f32> {
  let x = point.x;
  let folds = sin(x * 5.8 + time * 0.12) * 0.09
    + sin(x * 11.3 - time * 0.23) * 0.045;
  let lower = 0.54 + folds;
  let above = lower - point.y;
  let height = smoothstep(-0.016, 0.018, above) * exp(-max(above, 0.0) * 10.5);
  let rays = pow(0.5 + 0.5 * sin(x * 76.0 + sin(x * 13.0 + time * 0.18) * 3.0), 3.0);
  let pulse = 0.77 + 0.23 * sin(x * 9.0 + time * 0.26);
  let emerald = vec3<f32>(0.025, 0.235, 0.155);
  let violet = vec3<f32>(0.177, 0.043, 0.243);
  let tint = mix(emerald, violet, smoothstep(0.012, 0.19, above));
  return tint * height * pulse * (0.54 + 0.46 * rays);
}

fn ridge(x: f32, frequency: f32) -> f32 {
  return 0.76 + (abs(fract(x * frequency) - 0.5) - 0.26) * 0.16
    + sin(x * 15.0) * 0.035 + sin(x * 39.0 + 0.5) * 0.011;
}

fn landscape(uv: vec2<f32>, time: f32) -> vec3<f32> {
  let sky = mix(vec3<f32>(0.023, 0.029, 0.072), vec3<f32>(0.059, 0.087, 0.141), uv.y);
  let light = curtain(uv, time) + curtain(vec2<f32>(uv.x + 0.24, uv.y + 0.118), -time) * 0.44;
  let cell = uv * vec2<f32>(113.0, 71.0);
  let seed = fract(sin(dot(floor(cell), vec2<f32>(41.73, 81.29))) * 43758.5453);
  let radius = length(fract(cell) - 0.5);
  let core = 1.0 - smoothstep(0.031, 0.108, radius);
  let halo = 1.0 - smoothstep(0.050, 0.190, radius);
  let stars = smoothstep(0.99, 1.0, seed) * (core * 0.78 + halo * 0.22);
  let star_color = vec3<f32>(0.42, 0.49, 0.57);
  let horizon = ridge(uv.x, 3.5);
  return mix(sky + light + stars * star_color, vec3<f32>(0.056, 0.075, 0.125),
    smoothstep(horizon - 0.001, horizon + 0.002, uv.y));
}

@fragment
fn fs_main(input: RuneShaderIn) -> @location(0) vec4<f32> {
  let original = rune_sample_srgb(input.uv);
  let base = vec3<f32>(rune_param(0u), rune_param(1u), rune_param(2u));
  let delta = abs(original.rgb - base);
  let distance = max(delta.r, max(delta.g, delta.b));
  let empty = 1.0 - smoothstep(0.008, 0.043, distance);
  let transparent = 1.0 - original.a;
  let weight = max(transparent, empty * original.a);
  if weight < 0.001 {
    return rune_sample(input.uv);
  }

  let gutter = smoothstep(0.08, 0.39, abs(input.uv.x - 0.5));
  let scene = landscape(input.uv, u_rune.time);
  let shade = mix(base, scene, 0.58 + 0.42 * gutter);
  let composed = mix(original.rgb, shade, weight);
  return rune_from_srgb(vec4<f32>(composed, 1.0));
}
