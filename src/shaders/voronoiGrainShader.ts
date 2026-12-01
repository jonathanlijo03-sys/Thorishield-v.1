export const VORONOI_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const VORONOI_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uZoom; // 0 (1 mm liner) -> 1 (10 nm carbide)
  varying vec2 vUv;

  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }

  void main() {
    float scale = mix(7.0, 16.0, uZoom);
    vec2 uv = vUv * scale;
    vec2 n = floor(uv);
    vec2 f = fract(uv);

    float md = 8.0;
    float md2 = 8.0;
    vec2 mr = vec2(0.0);

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        vec2 r = g + (0.5 + 0.35 * sin(o * 6.2831 + 0.3)) - f;
        float d = dot(r, r);
        if (d < md) {
          md2 = md;
          md = d;
          mr = r;
        } else if (d < md2) {
          md2 = d;
        }
      }
    }

    float borderDist = abs(sqrt(md2) - sqrt(md));
    float grainBoundary = 1.0 - smoothstep(0.02, 0.085, borderDist);

    // Left half: plain alloy with chromium escaping along grain boundaries & amber salt pressing in
    // Right half: dark carbide dots pin the boundaries and chromium stays
    bool isRight = vUv.x >= 0.5;
    vec3 metal = mix(vec3(0.075, 0.082, 0.098), vec3(0.115, 0.125, 0.145), sqrt(md) * 0.65);
    vec3 col = metal;

    // Boundary line
    col = mix(col, vec3(0.925, 0.914, 0.886) * 0.45, grainBoundary);

    if (!isRight) {
      // Salt attack pressing down from top and down grain boundaries
      float saltFront = smoothstep(0.75, 0.98, vUv.y + grainBoundary * 0.25);
      col = mix(col, vec3(1.0, 0.541, 0.122), saltFront * 0.78);

      // Escaping chromium rings drifting upward along boundaries
      vec2 crPos = vec2(fract(uv.x * 1.4), fract(uv.y * 1.4 - uTime * 0.35));
      float ring = 1.0 - smoothstep(0.03, 0.08, abs(length(crPos - 0.5) - 0.14));
      col += vec3(0.557, 0.765, 0.902) * ring * grainBoundary * 0.9;
    } else {
      // Dark nano-carbide dots pinning boundaries
      vec2 dotGrid = fract(uv * 2.5) - 0.5;
      float carbide = 1.0 - smoothstep(0.14, 0.22, length(dotGrid));
      col = mix(col, vec3(0.03, 0.035, 0.045), carbide * grainBoundary);
      // Chromium stays stably inside grain interior
      vec2 crIn = fract(uv * 1.6) - 0.5;
      float ringIn = 1.0 - smoothstep(0.02, 0.07, abs(length(crIn) - 0.13));
      col += vec3(0.557, 0.765, 0.902) * ringIn * (1.0 - grainBoundary) * 0.45;
    }

    // Center divider line
    float centerSep = 1.0 - smoothstep(0.0, 0.0025, abs(vUv.x - 0.5));
    col = mix(col, vec3(0.925, 0.914, 0.886), centerSep);

    gl_FragColor = vec4(col, 1.0);
  }
`;
