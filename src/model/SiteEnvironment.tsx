import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import {
  MATERIALS_SPEC,
  PLINTH_W_MM,
  POWER_MM,
  SITE_W_MM,
  mm,
} from './params';
import { getProceduralTextures } from './proceduralTextures';
import { makeExtrudedAnnulus, makeRoundedBox, mergeStaticGeometries } from './geometryHelpers';
import type { QualityTier } from '../state/useExhibitStore';

interface SiteEnvironmentProps {
  readonly heroMix: number; // 1 = blue hour exterior, 0 = black studio
  readonly qualityTier: QualityTier;
  readonly isSoftwareGl: boolean;
  readonly cadView: 'off' | 'dark' | 'paper';
  readonly cutPowerMode: boolean;
}

export function SiteEnvironment({
  heroMix,
  qualityTier,
  isSoftwareGl,
  cadView,
  cutPowerMode,
}: SiteEnvironmentProps) {
  const tex = useMemo(() => getProceduralTextures(), []);

  // Plinth geometry with circular drain opening at x = -4.815
  const plinthGeo = useMemo(() => {
    const halfL = mm(PLINTH_W_MM.length) / 2;
    const halfW = mm(PLINTH_W_MM.width) / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-halfL, -halfW);
    shape.lineTo(halfL, -halfW);
    shape.lineTo(halfL, halfW);
    shape.lineTo(-halfL, halfW);
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(mm(PLINTH_W_MM.openingX), 0, mm(PLINTH_W_MM.openingDia) / 2, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const g = new THREE.ExtrudeGeometry(shape, {
      depth: mm(PLINTH_W_MM.height) - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 32,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.02, 0);
    return g;
  }, []);

  // Trailer chassis merged steel structure
  const trailerSteelGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const len = mm(SITE_W_MM.trailerLength);
    const beamH = mm(SITE_W_MM.trailerIBeamDepth);
    const deckY = mm(SITE_W_MM.trailerDeckTopY);

    // Two main I-beams at z +/- 0.52 m
    for (const sz of [-1, 1]) {
      const z = sz * mm(SITE_W_MM.trailerIBeamZ);
      const web = makeRoundedBox(len - 0.3, beamH, 0.04, 0.005);
      web.translate(0, deckY - beamH / 2 - 0.05, z);
      parts.push(web);
      for (const flangeOffset of [-beamH / 2, beamH / 2]) {
        const fl = makeRoundedBox(len - 0.3, 0.028, 0.16, 0.004);
        fl.translate(0, deckY - beamH / 2 - 0.05 + flangeOffset, z);
        parts.push(fl);
      }
    }

    // Perimeter side rails + gooseneck deck
    const deck = makeRoundedBox(len, 0.06, mm(SITE_W_MM.trailerWidth), 0.01);
    deck.translate(0, deckY - 0.03, 0);
    parts.push(deck);

    // Cross members every 1.2 m
    for (let x = -len / 2 + 0.4; x <= len / 2 - 0.4; x += mm(SITE_W_MM.trailerCrossMemberStep)) {
      const cm = makeRoundedBox(0.08, 0.14, mm(SITE_W_MM.trailerWidth) - 0.12, 0.005);
      cm.translate(x, deckY - 0.13, 0);
      parts.push(cm);
    }

    // Landing legs at -X gooseneck
    for (const sz of [-1, 1]) {
      const leg = makeRoundedBox(0.11, deckY - 0.2, 0.11, 0.01);
      leg.translate(-len / 2 + 2.3, (deckY - 0.2) / 2, sz * 0.78);
      parts.push(leg);
      const foot = makeRoundedBox(0.28, 0.06, 0.28, 0.008);
      foot.translate(-len / 2 + 2.3, 0.03, sz * 0.78);
      parts.push(foot);
    }

    // Tri-axle beams + mudflap brackets
    for (const axMm of SITE_W_MM.trailerAxleXs) {
      const ax = mm(axMm) - len / 2 + 1.2;
      const axleTube = makeRoundedBox(0.12, 0.12, mm(SITE_W_MM.trailerWidth) - 0.25, 0.02);
      axleTube.translate(ax, mm(SITE_W_MM.tyreOD) / 2, 0);
      parts.push(axleTube);
    }

    // Rear mudflaps & light bar
    const rearBar = makeRoundedBox(0.14, 0.18, mm(SITE_W_MM.trailerWidth), 0.015);
    rearBar.translate(len / 2 - 0.07, 0.85, 0);
    parts.push(rearBar);

    return mergeStaticGeometries(parts);
  }, []);

  // Tyre lathe profile (12 dual tyres)
  const tyreGeo = useMemo(() => {
    const outerR = mm(SITE_W_MM.tyreOD) / 2;
    const rimR = outerR * 0.54;
    const halfW = mm(SITE_W_MM.tyreWidth) / 2;
    const pts = [
      new THREE.Vector2(rimR, -halfW * 0.85),
      new THREE.Vector2(outerR * 0.92, -halfW),
      new THREE.Vector2(outerR, -halfW * 0.82),
      new THREE.Vector2(outerR, halfW * 0.82),
      new THREE.Vector2(outerR * 0.92, halfW),
      new THREE.Vector2(rimR, halfW * 0.85),
    ];
    const g = new THREE.LatheGeometry(pts, 28);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);

  const rimGeo = useMemo(() => {
    const rimR = (mm(SITE_W_MM.tyreOD) / 2) * 0.54;
    return makeExtrudedAnnulus(rimR, rimR * 0.35, mm(SITE_W_MM.tyreWidth) * 0.65, 0.008, 24);
  }, []);

  const tyrePositions = useMemo(() => {
    const len = mm(SITE_W_MM.trailerLength);
    const y = mm(SITE_W_MM.tyreOD) / 2;
    const list: Array<[number, number, number]> = [];
    for (const axMm of SITE_W_MM.trailerAxleXs) {
      const x = mm(axMm) - len / 2 + 1.2;
      for (const zMm of SITE_W_MM.tyreZs) {
        list.push([x, y, mm(zMm)]);
      }
    }
    return list;
  }, []);

  const tyreInstRef = useRef<THREE.InstancedMesh>(null);
  const rimInstRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (tyreInstRef.current && rimInstRef.current) {
      tyrePositions.forEach(([x, y, z], idx) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        tyreInstRef.current!.setMatrixAt(idx, dummy.matrix);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        rimInstRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      tyreInstRef.current.instanceMatrix.needsUpdate = true;
      rimInstRef.current.instanceMatrix.needsUpdate = true;
      tyreInstRef.current.computeBoundingSphere();
      rimInstRef.current.computeBoundingSphere();
    }
  }, [tyrePositions]);

  // Perimeter fence posts instanced (wide south loading-bay opening keeps hero camera sightline clear)
  const fencePosts = useMemo(() => {
    const halfL = mm(SITE_W_MM.fenceLength) / 2;
    const halfW = mm(SITE_W_MM.fenceWidth) / 2;
    const step = mm(SITE_W_MM.fencePostStep);
    const pts: Array<[number, number]> = [];
    for (let x = -halfL; x <= halfL; x += step) {
      pts.push([x, -halfW]);
      if (x < -11.5 || x > 5.0) {
        pts.push([x, halfW]);
      }
    }
    for (let z = -halfW + step; z < halfW; z += step) {
      pts.push([-halfL, z], [halfL, z]);
    }
    return pts;
  }, []);

  const fencePostGeo = useMemo(() => makeRoundedBox(0.08, mm(SITE_W_MM.fenceHeight), 0.08, 0.006), []);
  const fenceInstRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!fenceInstRef.current) return;
    const dummy = new THREE.Object3D();
    const h = mm(SITE_W_MM.fenceHeight) / 2;
    fencePosts.forEach(([x, z], idx) => {
      dummy.position.set(x, h, z);
      dummy.updateMatrix();
      fenceInstRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    fenceInstRef.current.instanceMatrix.needsUpdate = true;
    fenceInstRef.current.computeBoundingSphere();
  }, [fencePosts]);

  // Scale human figures (16 rounded primitives combined for adult 1.75 m and child 1.20 m)
  const buildFigureGeo = (heightM: number) => {
    const s = heightM / 1.75;
    const parts: THREE.BufferGeometry[] = [];
    // Boots + legs
    for (const side of [-0.095, 0.095]) {
      const leg = makeRoundedBox(0.11 * s, 0.82 * s, 0.12 * s, 0.03 * s);
      leg.translate(side * s, 0.41 * s, 0);
      parts.push(leg);
    }
    // Torso
    const torso = makeRoundedBox(0.38 * s, 0.56 * s, 0.22 * s, 0.05 * s);
    torso.translate(0, 1.11 * s, 0);
    parts.push(torso);
    // Arms
    for (const side of [-0.245, 0.245]) {
      const arm = makeRoundedBox(0.09 * s, 0.52 * s, 0.1 * s, 0.03 * s);
      arm.translate(side * s, 1.08 * s, 0);
      parts.push(arm);
    }
    // Neck + head
    const head = makeRoundedBox(0.19 * s, 0.23 * s, 0.21 * s, 0.07 * s);
    head.translate(0, 1.56 * s, 0);
    parts.push(head);
    return mergeStaticGeometries(parts);
  };

  const adultGeo = useMemo(() => buildFigureGeo(mm(SITE_W_MM.adultHeight)), []);
  const childGeo = useMemo(() => buildFigureGeo(mm(SITE_W_MM.childHeight)), []);

  // Transformer at W (8.3, 0, 0)
  const transformerGeo = useMemo(() => {
    const [l, h, w] = POWER_MM.transformerSizeW.map(mm) as [number, number, number];
    const parts: THREE.BufferGeometry[] = [];
    const body = makeRoundedBox(l * 0.72, h * 0.78, w * 0.8, 0.03);
    body.translate(0, h * 0.39, 0);
    parts.push(body);
    // Cooling radiator fins
    for (let i = -3; i <= 3; i++) {
      const fin = makeRoundedBox(0.04, h * 0.62, w * 0.94, 0.006);
      fin.translate(i * 0.16, h * 0.38, 0);
      parts.push(fin);
    }
    // 3 HV porcelain bushings on top
    for (const bz of [-0.36, 0, 0.36]) {
      const bush = makeRoundedBox(0.12, h * 0.22, 0.12, 0.04);
      bush.translate(0, h * 0.89, bz);
      parts.push(bush);
    }
    return mergeStaticGeometries(parts);
  }, []);

  // Dusk sky dome gradient shader (active only during heroMix > 0.02)
  const skyMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const skyUniforms = useMemo(
    () => ({
      uOpacity: { value: heroMix },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    if (skyMatRef.current?.uniforms.uOpacity) {
      skyMatRef.current.uniforms.uOpacity.value = heroMix;
    }
  }, [heroMix]);

  useEffect(() => {
    return () => {
      plinthGeo.dispose();
      trailerSteelGeo.dispose();
      tyreGeo.dispose();
      rimGeo.dispose();
      fencePostGeo.dispose();
      adultGeo.dispose();
      childGeo.dispose();
      transformerGeo.dispose();
    };
  }, [
    plinthGeo,
    trailerSteelGeo,
    tyreGeo,
    rimGeo,
    fencePostGeo,
    adultGeo,
    childGeo,
    transformerGeo,
  ]);

  const showExterior = heroMix > 0.02 && !cutPowerMode && cadView === 'off';
  const showStudioFloor = !cutPowerMode && cadView === 'off' && heroMix < 0.92;
  const trailerPos = SITE_W_MM.trailerCenterW.map(mm) as [number, number, number];
  const xfPos = [mm(POWER_MM.transformerCenterW[0]), 0, mm(POWER_MM.transformerCenterW[2])] as [
    number,
    number,
    number,
  ];

  // Subtle power glow line running from container +X door end to transformer in Act 05
  return (
    <group name="SiteEnvironment">
      {/* Blue-hour dusk sky dome */}
      {showExterior && (
        <mesh renderOrder={-2}>
          <sphereGeometry args={[75, 24, 16]} />
          <shaderMaterial
            ref={skyMatRef}
            uniforms={skyUniforms}
            vertexShader={/* glsl */ `
              varying vec3 vDir;
              void main() {
                vDir = normalize(position);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={/* glsl */ `
              uniform float uOpacity;
              varying vec3 vDir;
              void main() {
                float h = clamp(vDir.y, 0.0, 1.0);
                vec3 horizon = vec3(0.11, 0.17, 0.27);
                vec3 duskBand = vec3(0.24, 0.20, 0.22);
                vec3 zenith = vec3(0.03, 0.045, 0.08);
                vec3 col = mix(horizon, duskBand, smoothstep(0.0, 0.14, h) * (1.0 - smoothstep(0.14, 0.38, h)));
                col = mix(col, zenith, smoothstep(0.12, 0.75, h));
                float alpha = uOpacity * mix(0.88, 0.34, smoothstep(0.02, 0.32, h));
                gl_FragColor = vec4(col, alpha);
              }
            `}
            side={THREE.BackSide}
            depthWrite={false}
            transparent
          />
        </mesh>
      )}

      {/* Blue-hour snow ground & cleared gravel pad */}
      {showExterior && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <circleGeometry args={[62, 64]} />
            <meshStandardMaterial
              color={MATERIALS_SPEC.snow.color}
              roughness={MATERIALS_SPEC.snow.roughness}
              metalness={0}
              normalMap={tex.snowNormal}
              normalScale={new THREE.Vector2(0.45, 0.45)}
              transparent
              opacity={heroMix}
            />
          </mesh>
          {/* Cleared compacted gravel pad around module and trailer */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.4, 0.002, 1.5]} receiveShadow>
            <planeGeometry args={[21, 14]} />
            <meshStandardMaterial
              color="#ffffff"
              map={tex.gravelColor}
              normalMap={tex.gravelNormal}
              normalScale={new THREE.Vector2(0.7, 0.7)}
              roughness={MATERIALS_SPEC.gravel.roughness}
              metalness={0}
              transparent
              opacity={heroMix}
            />
          </mesh>
          {/* Perimeter fence posts */}
          <instancedMesh
            ref={fenceInstRef}
            args={[fencePostGeo, undefined, fencePosts.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#555C65"
              metalness={0.7}
              roughness={0.5}
              transparent
              opacity={heroMix}
            />
          </instancedMesh>
        </group>
      )}

      {/* Reflective dark studio floor (BRIEF 3 §3.6) */}
      {showStudioFloor && (
        <group position={[0, -0.005, 0]}>
          {qualityTier !== 'LOW' && !isSoftwareGl ? (
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[38, 64]} />
              <MeshReflectorMaterial
                blur={[300, 100]}
                resolution={qualityTier === 'HIGH' ? 1024 : 512}
                mixBlur={1}
                mixStrength={0.35}
                roughness={0.55}
                depthScale={1}
                minDepthThreshold={0.4}
                maxDepthThreshold={1.4}
                color="#0B0D10"
                metalness={0.25}
                map={tex.floorGridColor}
              />
            </mesh>
          ) : (
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[38, 48]} />
              <meshStandardMaterial
                color="#14181E"
                map={tex.floorGridColor}
                roughness={0.55}
                metalness={0.2}
                transparent
                opacity={1 - heroMix * 0.85}
              />
            </mesh>
          )}
        </group>
      )}

      {/* Concrete Plinth */}
      {!cutPowerMode && (
        <mesh
          name="SITE_Plinth"
          geometry={plinthGeo}
          position={[0, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color="#ffffff"
            map={tex.concreteColor}
            normalMap={tex.concreteNormal}
            roughness={MATERIALS_SPEC.denseConcrete.roughness}
            metalness={0}
          />
        </mesh>
      )}

      {/* Transformer at (8.3, 0, 0) */}
      <mesh
        name="SITE_Transformer"
        geometry={transformerGeo}
        position={xfPos}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#3A4048" metalness={0.45} roughness={0.48} />
      </mesh>

      {/* Gooseneck Semi-Trailer parked at z = +5.5 m */}
      {showExterior && (
        <group name="SITE_Trailer" position={trailerPos}>
          <mesh geometry={trailerSteelGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#2A3038" metalness={0.55} roughness={0.52} />
          </mesh>
          <instancedMesh
            ref={tyreInstRef}
            args={[tyreGeo, undefined, tyrePositions.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={MATERIALS_SPEC.rubber.color}
              roughness={MATERIALS_SPEC.rubber.roughness}
              metalness={0}
              normalMap={tex.tyreNormal}
              normalScale={new THREE.Vector2(0.8, 0.8)}
            />
          </instancedMesh>
          <instancedMesh
            ref={rimInstRef}
            args={[rimGeo, undefined, tyrePositions.length]}
            castShadow
          >
            <meshStandardMaterial color="#B8BDC2" metalness={0.9} roughness={0.32} />
          </instancedMesh>
        </group>
      )}

      {/* Scale Figures (adult 1.75 m + child 1.20 m) */}
      {showExterior && (
        <group>
          <mesh
            name="SITE_AdultFigure"
            geometry={adultGeo}
            position={SITE_W_MM.adultPosW.map(mm) as [number, number, number]}
            castShadow
          >
            <meshStandardMaterial color="#1A1D22" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh
            name="SITE_ChildFigure"
            geometry={childGeo}
            position={SITE_W_MM.childPosW.map(mm) as [number, number, number]}
            castShadow
          >
            <meshStandardMaterial color="#1A1D22" roughness={0.85} metalness={0.05} />
          </mesh>
        </group>
      )}
    </group>
  );
}
