import * as THREE from 'three';

export function createPlugMeltShaderParams(): THREE.ShaderMaterialParameters {
  return {
    uniforms: {
      uTime: { value: 0 },
      uPlugTemp: { value: 0 }, // 0 frozen -> 1 molten
      uPlugMorph: { value: 0 }, // 0 solid -> 1 softened/melted
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPlugMorph;
      varying vec3 vNormalDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec3 pos = position;
        float wobble = sin(position.y * 28.0 - uTime * 5.0) * cos(position.x * 22.0 + uTime * 3.0);
        float drip = smoothstep(0.0, 1.0, uPlugMorph);
        pos += normal * wobble * 0.018 * drip;
        pos.y -= drip * 0.09 * (1.0 - (position.y + 0.1) * 2.0);
        vNormalDir = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPlugTemp;
      uniform float uPlugMorph;
      varying vec3 vNormalDir;
      varying vec3 vLocalPos;

      void main() {
        vec3 frozen = vec3(0.914, 0.894, 0.839); // #E9E4D6
        vec3 warm = vec3(1.0, 0.541, 0.122);     // #FF8A1F
        vec3 hot = vec3(1.0, 0.816, 0.541);      // #FFD08A

        vec3 col = mix(frozen, warm, smoothstep(0.05, 0.65, uPlugTemp));
        col = mix(col, hot, smoothstep(0.65, 1.0, uPlugTemp) * 0.65);

        float alpha = 1.0 - smoothstep(0.75, 1.0, uPlugMorph);
        if (alpha < 0.04) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
  };
}

export function createPlugMeltMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial(createPlugMeltShaderParams());
}

export function createDrainStreamShaderParams(): THREE.ShaderMaterialParameters {
  return {
    uniforms: {
      uTime: { value: 0 },
      uDrainFlow: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uDrainFlow;
      varying vec2 vUv;
      varying vec3 vNormalDir;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float t = vUv.x;
        // Travelling Gaussian blobs for surface-tension look (liquid morph M4)
        float b1 = exp(-pow(fract(t - uTime * 0.85) - 0.5, 2.0) * 48.0);
        float b2 = exp(-pow(fract(t - uTime * 0.85 + 0.37) - 0.5, 2.0) * 60.0);
        float b3 = exp(-pow(fract(t - uTime * 0.85 + 0.71) - 0.5, 2.0) * 52.0);
        float bulge = 1.0 + (b1 + b2 + b3) * 0.55 * uDrainFlow;
        pos += normal * 0.018 * (bulge - 1.0);
        vNormalDir = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uDrainFlow;
      varying vec2 vUv;
      varying vec3 vNormalDir;

      void main() {
        if (uDrainFlow <= 0.02) discard;
        float pulse = 0.5 + 0.5 * sin(vUv.x * 24.0 - uTime * 9.0);
        vec3 amber = vec3(1.0, 0.541, 0.122);
        vec3 core = vec3(1.0, 0.816, 0.541);
        vec3 cool = vec3(0.28, 0.14, 0.08);
        vec3 col = mix(cool, amber, uDrainFlow);
        col = mix(col, core, pulse * 0.4 * uDrainFlow);
        gl_FragColor = vec4(col, uDrainFlow);
      }
    `,
    transparent: true,
  };
}

export function createDrainStreamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial(createDrainStreamShaderParams());
}
