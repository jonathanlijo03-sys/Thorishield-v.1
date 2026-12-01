import * as THREE from 'three';

export type HatchType = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/**
 * World-space procedural hatch shader for stencil-capped section faces (BRIEF 3 section 3.7):
 * H1 steel 45 deg, H2 liner dense 45 deg bronze, H3 shield steel 135 deg,
 * H4 concrete stipple dots, H5 soil dashes, H6 insulation waves,
 * H7 frozen salt cross-hatch, H8 fluids flat wash.
 */
export function createHatchCapMaterial(hatchType: HatchType, baseHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uHatchType: { value: hatchType },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uLineColor: { value: new THREE.Color('#ECE9E2') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform int uHatchType;
      uniform vec3 uBaseColor;
      uniform vec3 uLineColor;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vec2(vWorldPos.x + vWorldPos.z * 0.7, vWorldPos.y) * 28.0;
        float line = 0.0;

        if (uHatchType == 1) {
          line = step(0.86, fract((p.x + p.y) * 0.65));
        } else if (uHatchType == 2) {
          line = step(0.80, fract((p.x + p.y) * 1.35));
        } else if (uHatchType == 3) {
          line = step(0.86, fract((p.x - p.y) * 0.65));
        } else if (uHatchType == 4) {
          vec2 g = fract(p * 0.7) - 0.5;
          line = 1.0 - step(0.18, length(g));
        } else if (uHatchType == 5) {
          float row = step(0.85, fract(p.y * 0.6));
          float dash = step(0.45, fract(p.x * 0.4));
          line = row * dash;
        } else if (uHatchType == 6) {
          float w = sin(p.x * 1.4) * 0.35;
          line = step(0.84, fract((p.y + w) * 0.7));
        } else if (uHatchType == 7) {
          float a = step(0.86, fract((p.x + p.y) * 0.85));
          float b = step(0.86, fract((p.x - p.y) * 0.85));
          line = max(a, b);
        } else {
          line = 0.0;
        }

        vec3 col = mix(uBaseColor * 0.55, uLineColor, line * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}
