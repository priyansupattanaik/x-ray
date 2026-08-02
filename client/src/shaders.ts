export const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform vec2 resolution;
  uniform float time;
  uniform float uMode;
  uniform float uIntensity;
  uniform vec2 uBrush;
  uniform float uQuality;

  float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  float rand(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453123); }

  vec3 thermalColor(float b) {
    if (b < 0.32) return mix(vec3(0.0, 0.02, 0.25), vec3(0.7, 0.05, 0.0), b / 0.32);
    if (b < 0.66) return mix(vec3(0.7, 0.05, 0.0), vec3(1.0, 0.55, 0.0), (b - 0.32) / 0.34);
    return mix(vec3(1.0, 0.55, 0.0), vec3(1.0), (b - 0.66) / 0.34);
  }

  vec3 xrayPass(vec3 base, vec2 sampleUv, float luma, float intens) {
    vec2 texel = 1.0 / max(resolution, vec2(1.0));
    float lR = lum(texture2D(tDiffuse, sampleUv + vec2(texel.x, 0.0)).rgb);
    float lL = lum(texture2D(tDiffuse, sampleUv + vec2(-texel.x, 0.0)).rgb);
    float lU = lum(texture2D(tDiffuse, sampleUv + vec2(0.0, texel.y)).rgb);
    float lD = lum(texture2D(tDiffuse, sampleUv + vec2(0.0, -texel.y)).rgb);
    float edge = clamp((abs(lR - lL) + abs(lU - lD)) * 2.8 * intens, 0.0, 1.0);
    float grain = (rand(vUv * resolution.xy + time * 0.7) - 0.5) * 0.08 * intens;
    float scan = 0.9 + 0.1 * sin(gl_FragCoord.y * 1.4 + time * 1.2);
    vec3 med = vec3(0.04, 0.13, 0.32) + base * vec3(0.2, 0.55, 0.96) * 1.18;
    return (med + vec3(0.0, 0.85, 1.0) * edge + grain) * scan;
  }

  void main() {
    vec2 sampleUv = vec2(vUv.x, 1.0 - vUv.y);
    vec4 tex = texture2D(tDiffuse, sampleUv);
    vec3 base = tex.rgb;
    float luma = lum(base);
    float intens = clamp(uIntensity, 0.15, 2.5);
    float quality = clamp(uQuality, 0.0, 1.0);
    vec3 finalColor = base;

    if (uMode < 0.5) {
      float contour = smoothstep(0.36, 0.54, abs(sin(luma * 10.0 + time * 1.7))) * 0.85;
      vec2 grid = fract(vUv * mix(vec2(34.0, 25.0), vec2(58.0, 42.0), quality) + vec2(time * 0.18, -time * 0.12));
      float dotField = step(0.58, 1.0 - length(grid - 0.5) * 2.7);
      finalColor = base * 0.42 + contour * vec3(0.12, 0.86, 1.0) + dotField * vec3(0.75, 0.95, 1.0) * 0.48;
    } else if (uMode < 1.5) {
      finalColor = xrayPass(base, sampleUv, luma, intens);
    } else if (uMode < 2.5) {
      float d = length(vUv - uBrush);
      float falloff = exp(-d * d / 0.012);
      float specks = step(0.72, rand(vUv * 50.0 + time * 7.0)) * falloff;
      finalColor = mix(base * 0.68, vec3(0.45, 0.92, 1.0), falloff * 0.85) + specks * vec3(0.5, 1.0, 0.86);
    } else if (uMode < 3.5) {
      vec3 heat = thermalColor(luma);
      heat *= 0.96 + 0.04 * sin(vUv.y * 44.0 + time * 4.0);
      heat += (rand(vUv * resolution + time) - 0.5) * 0.055 * quality;
      finalColor = heat * intens;
    } else if (uMode < 4.5) {
      float edge = (abs(dFdx(luma)) + abs(dFdy(luma))) * 9.0 * intens;
      finalColor = base * 0.12 + vec3(0.08, 0.72, 1.0) * clamp(edge, 0.0, 1.0) + vec3(0.025);
    } else if (uMode < 5.5) {
      float vessel = sin(vUv.x * 42.0 + vUv.y * 24.0 + time * 3.2) * 0.5 + 0.5;
      float mask = smoothstep(0.28, 0.75, luma);
      finalColor = base * 0.38 + vec3(0.9, 0.04, 0.13) * vessel * mask * intens + vec3(0.0, 0.18, 0.35) * (1.0 - mask);
    } else if (uMode < 6.5) {
      float d = length(vUv - uBrush);
      float rings = sin((d * 42.0 - time * 5.5) * 3.14159) * 0.5 + 0.5;
      float beam = smoothstep(0.5, 0.0, d);
      finalColor = base * 0.36 + vec3(0.15, 0.95, 0.75) * rings * beam * intens;
    } else if (uMode < 7.5) {
      float crack = step(0.94, rand(floor((vUv + luma * 0.05) * 28.0))) * smoothstep(0.22, 0.8, luma);
      finalColor = base * 0.48 + vec3(1.0, 0.04, 0.06) * crack * intens + vec3(0.12, 0.0, 0.0);
    } else if (uMode < 8.5) {
      float gx = step(0.94, fract(vUv.x * 30.0 + time * 0.2));
      float gy = step(0.94, fract(vUv.y * 24.0 - time * 0.15));
      float edge = length(vec2(dFdx(luma), dFdy(luma))) * 5.0;
      finalColor = base * 0.22 + vec3(0.0, 0.85, 1.0) * (gx + gy + edge) * intens;
    } else if (uMode < 9.5) {
      float scan = 0.92 + 0.08 * sin(gl_FragCoord.y * 1.8 + time * 4.0);
      finalColor = vec3(0.04, luma * 1.45 + 0.08, 0.08) * scan * intens;
      finalColor += (rand(vUv * resolution) - 0.5) * 0.075;
    } else if (uMode < 10.5) {
      vec2 p = vUv - uBrush;
      float d = length(p);
      float a = atan(p.y, p.x);
      float field = sin(d * 34.0 + a * 6.0 + time * 2.1) * 0.5 + 0.5;
      finalColor = base * 0.44 + vec3(0.6, 0.18, 0.95) * field * smoothstep(0.75, 0.0, d) * intens;
    } else if (uMode < 11.5) {
      float d = length(vUv - uBrush);
      float spot = exp(-d * d * 85.0) * intens;
      finalColor = base * 0.2 + base * spot * 2.5 + vec3(0.02, 0.05, 0.08);
    } else if (uMode < 12.5) {
      float line = smoothstep(0.015, 0.0, abs(fract(vUv.y + time * 0.28) - 0.5));
      finalColor = base * 0.32 + vec3(0.1, 0.95, 1.0) * line * intens + base * step(fract(vUv.y + time * 0.28), 0.5);
    } else if (uMode < 13.5) {
      float ghost = 0.82 + 0.18 * sin(vUv.y * 5.0 + time * 1.4);
      finalColor = base * ghost * 0.75 + vec3(0.2, 0.0, 0.42) * (1.0 - ghost) + vec3(0.0, 0.65, 1.0) * (1.0 - luma) * 0.16;
    } else {
      vec3 xr = xrayPass(base, sampleUv, luma, intens);
      vec3 heat = thermalColor(luma);
      finalColor = mix(xr, heat, 0.38 + 0.18 * sin(time * 0.8));
    }

    gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 0.94);
  }
`;
