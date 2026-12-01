import * as THREE from 'three';

export function createFuelSaltShaderParams(): THREE.ShaderMaterialParameters {
  return {
    uniforms: {
      uTime: { value: 0 },
      uTemp: { value: 1.0 },
      uClipY: { value: 2.35 }, // W frame max liquid height
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalDir;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalDir = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uTemp;
      uniform float uClipY;
      uniform float uOpacity;
      varying vec3 vWorldPos;
      varying vec3 vNormalDir;
      varying vec2 vUv;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      void main() {
        if (vWorldPos.y > uClipY) discard;
        vec3 p = vWorldPos * 3.8 + vec3(0.0, -uTime * 0.42, 0.0);
        float c1 = noise3(p);
        float c2 = noise3(p * 2.1 + vec3(uTime * 0.25, 0.0, -uTime * 0.15));
        float swirl = c1 * 0.65 + c2 * 0.35;

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, dot(viewDir, normalize(vNormalDir))), 2.6);

        vec3 core = vec3(1.0, 0.816, 0.541);   // #FFD08A
        vec3 mid = vec3(1.0, 0.541, 0.122);    // #FF8A1F
        vec3 rim = vec3(1.0, 0.290, 0.071);    // #FF4A12

        vec3 col = mix(rim, mid, smoothstep(0.25, 0.72, swirl));
        col = mix(col, core, smoothstep(0.68, 0.96, swirl) * uTemp);
        col = mix(col, rim * 1.15, fresnel * 0.55);

        float meniscus = 1.0 - smoothstep(0.0, 0.025, abs(vWorldPos.y - uClipY));
        col += core * meniscus * 0.4;

        gl_FragColor = vec4(col * (0.65 + 0.55 * uTemp), uOpacity);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  };
}

export function createFuelSaltMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial(createFuelSaltShaderParams());
}
