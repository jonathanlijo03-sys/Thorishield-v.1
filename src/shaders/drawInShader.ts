import * as THREE from 'three';

export function createDrawInEdgeMaterial(colorHex = '#ECE9E2'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uReveal: { value: 1.0 },
      uFocus: { value: new THREE.Vector3(0, 1.5, 0) },
      uMaxDist: { value: 14.0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.9 },
    },
    vertexShader: /* glsl */ `
      uniform vec3 uFocus;
      uniform float uMaxDist;
      varying float vNormDist;
      varying float vHash;

      float hash13(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormDist = clamp(distance(worldPos.xyz, uFocus) / max(0.5, uMaxDist), 0.0, 1.0);
        vHash = hash13(floor(position * 12.0));
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vNormDist;
      varying float vHash;

      void main() {
        float threshold = vNormDist * 0.78 + vHash * 0.22;
        if (uReveal < threshold) discard;
        gl_FragColor = vec4(uColor, uOpacity);
      }
    `,
    transparent: true,
    depthTest: true,
  });
}
