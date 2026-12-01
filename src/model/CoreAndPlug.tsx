import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  FREEZE_PLUG_MM,
  MATERIALS_SPEC,
  PIT_W_MM,
  VESSEL_MM,
  mm,
} from './params';
import { getProceduralTextures } from './proceduralTextures';
import { makeExtrudedAnnulus, makeRoundedBox, mergeStaticGeometries } from './geometryHelpers';
import { createFuelSaltShaderParams } from '../shaders/fuelSaltShader';
import { createDrainStreamShaderParams, createPlugMeltShaderParams } from '../shaders/plugMeltShader';
import { createHatchCapMaterial } from '../shaders/hatchCapShader';

interface CoreAndPlugProps {
  readonly explodeFactor: number;
  readonly selectedPartNo: string | null;
  readonly dimOthers: boolean;
  readonly functionColours: boolean;
  readonly cadView: 'off' | 'dark' | 'paper';
  readonly sectionMode: 'none' | 'x' | 'y' | 'z' | 'wedge';
  readonly vesselLevel: number; // 0..1
  readonly plugTemp: number; // 0..1
  readonly plugMorph: number; // 0..1
  readonly drainFlow: number; // 0..1
  readonly tankLevels: readonly [number, number, number, number, number, number];
  readonly fanRpm: number; // 0..1
  readonly neutronCount: number; // 0..60
  readonly pauseMotion: boolean;
}

function opFor(partNo: string, sel: string | null, dim: boolean, base = 1): number {
  if (!dim || !sel) return base;
  return sel === partNo ? base : Math.min(base, 0.18);
}

export function CoreAndPlug({
  explodeFactor,
  selectedPartNo,
  dimOthers,
  functionColours,
  cadView,
  sectionMode,
  vesselLevel,
  plugTemp,
  plugMorph,
  drainFlow,
  tankLevels,
  fanRpm,
  neutronCount,
  pauseMotion,
}: CoreAndPlugProps) {
  const tex = useMemo(() => getProceduralTextures(), []);

  const vx = mm(VESSEL_MM.axisX);
  const cutOpen = sectionMode === 'wedge' || sectionMode === 'z';
  const phiStart = cutOpen ? Math.PI * 0.5 : 0;
  const phiLength = cutOpen ? Math.PI * 1.5 : Math.PI * 2;

  // TS-300 Reactor Vessel Lathe (128 radial segments)
  const vesselBodyGeo = useMemo(() => {
    const rOut = mm(VESSEL_MM.od) / 2;
    const rIn = rOut - mm(VESSEL_MM.wall);
    const botApex = mm(VESSEL_MM.bottomApexY);
    const botTan = mm(VESSEL_MM.bottomTangentY);
    const topTan = mm(VESSEL_MM.shellTopY);

    const pts: THREE.Vector2[] = [];
    // Bottom elliptical head (2:1)
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.sin(a) * rOut, botTan - Math.cos(a) * (botTan - botApex)));
    }
    pts.push(new THREE.Vector2(rOut, topTan));
    pts.push(new THREE.Vector2(rIn, topTan));
    for (let i = 14; i >= 0; i--) {
      const a = (i / 14) * (Math.PI / 2);
      pts.push(
        new THREE.Vector2(
          Math.sin(a) * rIn,
          botTan - Math.cos(a) * (botTan - botApex - mm(VESSEL_MM.wall)),
        ),
      );
    }
    return new THREE.LatheGeometry(pts, 64, phiStart, phiLength);
  }, [phiStart, phiLength]);

  const vesselLidGeo = useMemo(() => {
    const rOut = mm(VESSEL_MM.od) / 2;
    const flOut = mm(VESSEL_MM.flangeOD) / 2;
    const lidStart = mm(VESSEL_MM.lidFlangeYStart);
    const lidEnd = mm(VESSEL_MM.lidFlangeYEnd);
    const lidApex = mm(VESSEL_MM.lidApexY);
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(rOut, lidStart),
      new THREE.Vector2(flOut, lidStart),
      new THREE.Vector2(flOut, lidEnd),
      new THREE.Vector2(rOut, lidEnd),
    ];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.cos(a) * rOut, lidEnd + Math.sin(a) * (lidApex - lidEnd)));
    }
    return new THREE.LatheGeometry(pts, 64, phiStart, phiLength);
  }, [phiStart, phiLength]);

  const bodyFlangeGeo = useMemo(
    () =>
      makeExtrudedAnnulus(
        mm(VESSEL_MM.flangeOD) / 2,
        mm(VESSEL_MM.flangeID) / 2,
        mm(VESSEL_MM.flangeThickness),
        0.005,
        48,
      ),
    [],
  );

  const skirtGeo = useMemo(() => {
    const rOut = mm(VESSEL_MM.skirtOD) / 2;
    const parts: THREE.BufferGeometry[] = [];
    const wall = new THREE.CylinderGeometry(
      rOut,
      rOut,
      mm(VESSEL_MM.skirtYEnd - VESSEL_MM.skirtYStart),
      48,
      1,
      true,
      phiStart,
      phiLength,
    );
    wall.translate(0, mm(VESSEL_MM.skirtYStart + VESSEL_MM.skirtYEnd) / 2, 0);
    parts.push(wall);
    for (let i = 0; i < VESSEL_MM.skirtGussets; i++) {
      const ang = (i / VESSEL_MM.skirtGussets) * Math.PI * 2;
      const g = makeRoundedBox(0.02, 0.36, 0.14, 0.004);
      g.rotateY(-ang);
      g.translate(Math.cos(ang) * (rOut + 0.04), mm(VESSEL_MM.skirtYStart) + 0.18, Math.sin(ang) * (rOut + 0.04));
      parts.push(g);
    }
    return mergeStaticGeometries(parts);
  }, [phiStart, phiLength]);

  const weldRingGeo = useMemo(
    () => new THREE.TorusGeometry(mm(VESSEL_MM.od) / 2 + 0.004, 0.006, 10, 64),
    [],
  );

  // 36 instanced M30 studs + 72 hex nuts
  const studGeo = useMemo(
    () => new THREE.CylinderGeometry(mm(VESSEL_MM.studDia) / 2, mm(VESSEL_MM.studDia) / 2, mm(VESSEL_MM.studLength), 6),
    [],
  );
  const nutGeo = useMemo(() => new THREE.CylinderGeometry(0.026, 0.026, 0.024, 6), []);
  const studInstRef = useRef<THREE.InstancedMesh>(null);
  const nutInstRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const rBolt = mm(VESSEL_MM.studCircleDia) / 2;
    const yMid = mm(VESSEL_MM.lidFlangeYStart) + 0.02 + explodeFactor * 0.7;
    if (studInstRef.current && nutInstRef.current) {
      for (let i = 0; i < VESSEL_MM.studCount; i++) {
        const a = (i * VESSEL_MM.studSpacingDeg * Math.PI) / 180;
        const x = Math.cos(a) * rBolt;
        const z = Math.sin(a) * rBolt;
        dummy.position.set(x, yMid, z);
        dummy.updateMatrix();
        studInstRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, yMid + 0.09, z);
        dummy.updateMatrix();
        nutInstRef.current.setMatrixAt(i * 2, dummy.matrix);

        dummy.position.set(x, yMid - 0.09, z);
        dummy.updateMatrix();
        nutInstRef.current.setMatrixAt(i * 2 + 1, dummy.matrix);
      }
      studInstRef.current.instanceMatrix.needsUpdate = true;
      nutInstRef.current.instanceMatrix.needsUpdate = true;
      studInstRef.current.computeBoundingSphere();
      nutInstRef.current.computeBoundingSphere();
    }
  }, [explodeFactor]);

  // TS-400 Alloy Liner (6 mm Ni-Mo-Cr HEA)
  const linerGeo = useMemo(() => {
    const rOut = mm(VESSEL_MM.linerID) / 2 + mm(VESSEL_MM.linerThickness);
    const rIn = mm(VESSEL_MM.linerID) / 2;
    const botApex = mm(VESSEL_MM.bottomApexY) + 0.035;
    const botTan = mm(VESSEL_MM.bottomTangentY);
    const topTan = mm(VESSEL_MM.shellTopY) - 0.02;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.sin(a) * rOut, botTan - Math.cos(a) * (botTan - botApex)));
    }
    pts.push(new THREE.Vector2(rOut, topTan));
    pts.push(new THREE.Vector2(rIn, topTan));
    for (let i = 12; i >= 0; i--) {
      const a = (i / 12) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.sin(a) * rIn, botTan - Math.cos(a) * (botTan - botApex - 0.01)));
    }
    return new THREE.LatheGeometry(pts, 56, phiStart, phiLength);
  }, [phiStart, phiLength]);

  // TS-500 Fuel Salt core mesh + custom shader
  const saltGeo = useMemo(() => {
    const r = mm(VESSEL_MM.linerID) / 2 - 0.008;
    const botApex = mm(VESSEL_MM.bottomApexY) + 0.055;
    const botTan = mm(VESSEL_MM.bottomTangentY);
    const topY = mm(VESSEL_MM.saltFreeSurfaceY);
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, botApex)];
    for (let i = 1; i <= 10; i++) {
      const a = (i / 10) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.sin(a) * r, botTan - Math.cos(a) * (botTan - botApex)));
    }
    pts.push(new THREE.Vector2(r, topY));
    pts.push(new THREE.Vector2(0, topY));
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  const saltShaderParams = useMemo(() => createFuelSaltShaderParams(), []);
  const saltMatRef = useRef<THREE.ShaderMaterial | null>(null);

  // TS-A00 Freeze plug + 24 fins + 7-blade fan + wire guard
  const drainPipeGeo = useMemo(() => {
    const r = mm(FREEZE_PLUG_MM.drainPipeOD) / 2;
    const len = mm(FREEZE_PLUG_MM.drainStartY + 750 - Math.abs(PIT_W_MM.manifoldY));
    const g = new THREE.CylinderGeometry(r, r, len, 20, 1, true);
    g.translate(0, mm(FREEZE_PLUG_MM.drainStartY) - len / 2, 0);
    return g;
  }, []);

  const plugGeo = useMemo(
    () =>
      new THREE.CylinderGeometry(
        mm(FREEZE_PLUG_MM.plugDia) / 2,
        mm(FREEZE_PLUG_MM.plugDia) / 2,
        mm(FREEZE_PLUG_MM.plugHeight),
        24,
        12,
      ),
    [],
  );
  const plugShaderParams = useMemo(() => createPlugMeltShaderParams(), []);
  const plugMatRef = useRef<THREE.ShaderMaterial | null>(null);

  const finGeo = useMemo(
    () =>
      makeRoundedBox(
        mm(FREEZE_PLUG_MM.finRadialLength),
        mm(FREEZE_PLUG_MM.jacketHeight),
        mm(FREEZE_PLUG_MM.finThickness),
        0.001,
      ),
    [],
  );
  const finInstRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!finInstRef.current) return;
    const dummy = new THREE.Object3D();
    const rMid = mm(FREEZE_PLUG_MM.jacketCoreDia + FREEZE_PLUG_MM.finRadialLength) / 2;
    for (let i = 0; i < FREEZE_PLUG_MM.finCount; i++) {
      const a = (i / FREEZE_PLUG_MM.finCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * rMid, 0, Math.sin(a) * rMid);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      finInstRef.current.setMatrixAt(i, dummy.matrix);
    }
    finInstRef.current.instanceMatrix.needsUpdate = true;
    finInstRef.current.computeBoundingSphere();
  }, []);

  const fanRotorRef = useRef<THREE.Group>(null);
  const fanShroudGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const r = mm(FREEZE_PLUG_MM.fanDia) / 2;
    const bell = new THREE.TorusGeometry(r, 0.018, 12, 32);
    bell.rotateY(Math.PI / 2);
    parts.push(bell);
    for (let ring = 1; ring <= 4; ring++) {
      const rg = new THREE.TorusGeometry((r * ring) / 4.2, 0.004, 6, 28);
      rg.rotateY(Math.PI / 2);
      rg.translate(0.06, 0, 0);
      parts.push(rg);
    }
    return mergeStaticGeometries(parts);
  }, []);

  const fanBladesGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const hub = new THREE.CylinderGeometry(
      mm(FREEZE_PLUG_MM.fanHubDia) / 2,
      mm(FREEZE_PLUG_MM.fanHubDia) / 2,
      0.06,
      16,
    );
    hub.rotateZ(Math.PI / 2);
    parts.push(hub);
    for (let i = 0; i < FREEZE_PLUG_MM.fanBlades; i++) {
      const a = (i / FREEZE_PLUG_MM.fanBlades) * Math.PI * 2;
      const blade = makeRoundedBox(0.01, 0.095, 0.036, 0.003);
      blade.rotateY(0.42);
      blade.translate(0, 0.085, 0);
      blade.rotateX(a);
      parts.push(blade);
    }
    return mergeStaticGeometries(parts);
  }, []);

  // Drain stream (liquid morph M4)
  const drainStreamGeo = useMemo(() => {
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(0, mm(FREEZE_PLUG_MM.plugYStart), 0),
      new THREE.Vector3(0, -0.75 + mm(PIT_W_MM.manifoldY), 0),
    );
    return new THREE.TubeGeometry(curve, 32, 0.032, 14, false);
  }, []);
  const drainStreamShaderParams = useMemo(() => createDrainStreamShaderParams(), []);
  const drainStreamMatRef = useRef<THREE.ShaderMaterial | null>(null);

  // TS-C00 Pit & 6 slender drain tanks (world Y = -2.5..0 -> H y = -3.25..-0.75)
  const pitWallGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const l = mm(PIT_W_MM.outerLength);
    const w = mm(PIT_W_MM.outerWidth);
    const d = mm(Math.abs(PIT_W_MM.yBottom));
    const wall = mm(PIT_W_MM.wallThickness);
    const base = makeRoundedBox(l, wall, w, 0.015);
    base.translate(0, -d + wall / 2, 0);
    parts.push(base);
    const backX = makeRoundedBox(wall, d, w, 0.01);
    backX.translate(-l / 2 + wall / 2, -d / 2, 0);
    parts.push(backX);
    const frontX = makeRoundedBox(wall, d, w, 0.01);
    frontX.translate(l / 2 - wall / 2, -d / 2, 0);
    parts.push(frontX);
    const backZ = makeRoundedBox(l - 2 * wall, d, wall, 0.01);
    backZ.translate(0, -d / 2, -w / 2 + wall / 2);
    parts.push(backZ);
    const cover = makeRoundedBox(l, wall, w, 0.012);
    cover.translate(0, -wall / 2, 0);
    parts.push(cover);
    // Air chimney (-X side)
    const chSize = mm(PIT_W_MM.chimneySize);
    const chH = mm(PIT_W_MM.chimneyYEnd);
    const chimney = makeRoundedBox(chSize, chH, chSize, 0.015);
    chimney.translate(mm(PIT_W_MM.chimneyCenterX - PIT_W_MM.centerX), chH / 2, 0);
    parts.push(chimney);
    return mergeStaticGeometries(parts);
  }, []);

  const singleTankGeo = useMemo(() => {
    const r = mm(PIT_W_MM.tankDia) / 2;
    const h = mm(PIT_W_MM.tankHeight);
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.sin(a) * r, r * (1 - Math.cos(a))));
    }
    pts.push(new THREE.Vector2(r, h - r));
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.cos(a) * r, h - r + Math.sin(a) * r));
    }
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  const tankPositions = useMemo(() => {
    const list: Array<[number, number, number]> = [];
    for (const ox of PIT_W_MM.tankXOffsets) {
      for (const oz of PIT_W_MM.tankZOffsets) {
        list.push([mm(ox), mm(PIT_W_MM.tankYStart), mm(oz)]);
      }
    }
    return list;
  }, []);

  // Neutron points inside core
  const neutronPointsRef = useRef<THREE.Points>(null);
  const neutronGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const rad = 0.1 + ((i * 0.618) % 1) * 0.42;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = 0.85 + ((i * 0.37) % 1) * 0.65;
      pos[i * 3 + 2] = Math.sin(a) * rad;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // Section cap hatch for vessel cutaway
  const hatchMat = useMemo(() => createHatchCapMaterial(2, MATERIALS_SPEC.heaLiner.color), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const sMat = saltMatRef.current;
    const pMat = plugMatRef.current;
    const dMat = drainStreamMatRef.current;
    if (!pauseMotion) {
      if (sMat?.uniforms.uTime) sMat.uniforms.uTime.value += dt;
      if (pMat?.uniforms.uTime) pMat.uniforms.uTime.value += dt;
      if (dMat?.uniforms.uTime) dMat.uniforms.uTime.value += dt;
      if (fanRotorRef.current) {
        fanRotorRef.current.rotation.x += dt * 16 * fanRpm;
      }
      if (neutronPointsRef.current && neutronCount > 0) {
        neutronPointsRef.current.rotation.y += dt * 1.4;
      }
    }
    if (sMat?.uniforms.uTemp) sMat.uniforms.uTemp.value = Math.max(0.25, vesselLevel);
    // H-frame salt surface is at 1.60m -> W frame 2.35m; bottom apex is 0.48m -> W 1.23m
    if (sMat?.uniforms.uClipY) {
      sMat.uniforms.uClipY.value =
        mm(VESSEL_MM.bottomApexY + 60) +
        0.75 +
        vesselLevel * mm(VESSEL_MM.saltFreeSurfaceY - VESSEL_MM.bottomApexY - 60);
    }
    if (sMat?.uniforms.uOpacity) sMat.uniforms.uOpacity.value = opFor('TS-500', selectedPartNo, dimOthers, 1);

    if (pMat?.uniforms.uPlugTemp) pMat.uniforms.uPlugTemp.value = plugTemp;
    if (pMat?.uniforms.uPlugMorph) pMat.uniforms.uPlugMorph.value = plugMorph;
    if (dMat?.uniforms.uDrainFlow) dMat.uniforms.uDrainFlow.value = drainFlow;

    if (neutronPointsRef.current) {
      neutronPointsRef.current.geometry.setDrawRange(0, Math.max(0, Math.min(60, neutronCount)));
    }
  });

  useEffect(() => {
    return () => {
      vesselBodyGeo.dispose();
      vesselLidGeo.dispose();
      bodyFlangeGeo.dispose();
      skirtGeo.dispose();
      weldRingGeo.dispose();
      studGeo.dispose();
      nutGeo.dispose();
      linerGeo.dispose();
      saltGeo.dispose();
      drainPipeGeo.dispose();
      plugGeo.dispose();
      finGeo.dispose();
      fanShroudGeo.dispose();
      fanBladesGeo.dispose();
      drainStreamGeo.dispose();
      pitWallGeo.dispose();
      singleTankGeo.dispose();
      neutronGeo.dispose();
      hatchMat.dispose();
    };
  }, [
    vesselBodyGeo,
    vesselLidGeo,
    bodyFlangeGeo,
    skirtGeo,
    weldRingGeo,
    studGeo,
    nutGeo,
    linerGeo,
    saltGeo,
    drainPipeGeo,
    plugGeo,
    finGeo,
    fanShroudGeo,
    fanBladesGeo,
    drainStreamGeo,
    pitWallGeo,
    singleTankGeo,
    neutronGeo,
    hatchMat,
  ]);

  const vOp = opFor('TS-300', selectedPartNo, dimOthers, 1);
  const lOp = opFor('TS-400', selectedPartNo, dimOthers, 1);
  const plugOp = opFor('TS-A00', selectedPartNo, dimOthers, 1);
  const tankOp = opFor('TS-C00', selectedPartNo, dimOthers, 1);
  const cadFlatColor = cadView === 'paper' ? '#E4E2DB' : '#16191E';

  const vesselColor =
    cadView !== 'off'
      ? cadFlatColor
      : functionColours
        ? '#4A5560'
        : MATERIALS_SPEC.brushedStainless.color;

  const linerColor =
    cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.heaLiner.color;

  return (
    <group>
      {/* Vessel Cell at H x = -4.815 */}
      <group position={[vx, 0, 0]}>
        {/* TS-300 Reactor Vessel */}
        <group
          name="TS-300_ReactorVessel"
          userData={{ partNo: 'TS-300', assembly: 'vessel', materialId: 'brushedStainless', cdv: true }}
        >
          <mesh geometry={vesselBodyGeo} castShadow receiveShadow>
            <meshStandardMaterial
              color={vesselColor}
              metalness={cadView !== 'off' ? 0 : 1}
              roughness={cadView !== 'off' ? 0.85 : 0.35}
              side={THREE.DoubleSide}
              transparent={vOp < 1}
              opacity={vOp}
            />
          </mesh>
          <mesh
            geometry={bodyFlangeGeo}
            position={[0, mm(VESSEL_MM.bodyFlangeYStart), 0]}
            castShadow
          >
            <meshStandardMaterial
              color={vesselColor}
              metalness={cadView !== 'off' ? 0 : 1}
              roughness={0.3}
              transparent={vOp < 1}
              opacity={vOp}
            />
          </mesh>
          <mesh geometry={skirtGeo} castShadow receiveShadow>
            <meshStandardMaterial
              color={vesselColor}
              metalness={cadView !== 'off' ? 0 : 0.9}
              roughness={0.4}
              side={THREE.DoubleSide}
              transparent={vOp < 1}
              opacity={vOp}
            />
          </mesh>
          {/* Weld beads with procedural crescent-ripple normal map */}
          <mesh
            geometry={weldRingGeo}
            position={[0, mm(VESSEL_MM.bottomTangentY), 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <meshStandardMaterial
              color="#D4D8DC"
              metalness={0.95}
              roughness={0.28}
              normalMap={tex.weldNormal}
            />
          </mesh>
          <mesh
            geometry={weldRingGeo}
            position={[0, mm(VESSEL_MM.shellTopY), 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <meshStandardMaterial
              color="#D4D8DC"
              metalness={0.95}
              roughness={0.28}
              normalMap={tex.weldNormal}
            />
          </mesh>

          {/* Lid + lid flange (explodes +1.0 m along +Y) */}
          <mesh geometry={vesselLidGeo} position={[0, explodeFactor * 1.0, 0]} castShadow>
            <meshStandardMaterial
              color={vesselColor}
              metalness={cadView !== 'off' ? 0 : 1}
              roughness={0.32}
              side={THREE.DoubleSide}
              transparent={vOp < 1}
              opacity={vOp}
            />
          </mesh>

          {/* 36 Instanced Studs & 72 Nuts (explode +0.7 m) */}
          <instancedMesh
            ref={studInstRef}
            args={[studGeo, undefined, VESSEL_MM.studCount]}
            castShadow
          >
            <meshStandardMaterial color="#C8CCD0" metalness={1} roughness={0.28} />
          </instancedMesh>
          <instancedMesh
            ref={nutInstRef}
            args={[nutGeo, undefined, VESSEL_MM.studCount * 2]}
          >
            <meshStandardMaterial color="#B5BAC0" metalness={1} roughness={0.32} />
          </instancedMesh>
        </group>

        {/* TS-400 Alloy Liner (explodes +0.55 m) */}
        <mesh
          name="TS-400_AlloyLiner"
          geometry={linerGeo}
          position={[0, explodeFactor * 0.55, 0]}
          userData={{ partNo: 'TS-400', assembly: 'liner', materialId: 'heaLiner', cdv: true }}
        >
          <meshStandardMaterial
            color={linerColor}
            metalness={cadView !== 'off' ? 0 : 1}
            roughness={0.3}
            side={THREE.DoubleSide}
            transparent={lOp < 1}
            opacity={lOp}
          />
        </mesh>

        {/* Cutaway hatch ring when sectioned */}
        {cutOpen && cadView === 'off' && (
          <mesh position={[mm(VESSEL_MM.od) / 2 - 0.015, 1.24, 0]} rotation={[0, Math.PI / 2, 0]} material={hatchMat}>
            <planeGeometry args={[0.04, 0.85]} />
          </mesh>
        )}

        {/* TS-500 Molten Fuel Salt (explodes +1.1 m) */}
        <group
          name="TS-500_FuelSalt"
          position={[0, explodeFactor * 1.1, 0]}
          userData={{ partNo: 'TS-500', assembly: 'fuel-salt', materialId: 'moltenSalt', cdv: true }}
        >
          <mesh geometry={saltGeo}>
            <shaderMaterial ref={saltMatRef} args={[saltShaderParams]} />
          </mesh>
          {/* The fuel salt is the only strong internal light source (BRIEF 1) */}
          <pointLight
            position={[0, 1.22, 0]}
            color="#FF7A1A"
            intensity={Math.max(0.2, vesselLevel * 6.0)}
            distance={4.2}
            decay={2}
          />
          <points ref={neutronPointsRef} geometry={neutronGeo}>
            <pointsMaterial color="#FFD08A" size={0.042} sizeAttenuation transparent opacity={0.92} />
          </points>
        </group>

        {/* TS-A00 Freeze Plug & Fan */}
        <group
          name="TS-A00_FreezePlug"
          userData={{ partNo: 'TS-A00', assembly: 'freeze-plug', materialId: 'frozenSalt', cdv: true }}
        >
          <mesh
            geometry={drainPipeGeo}
            position={[0, -explodeFactor * 1.4, 0]}
            castShadow
          >
            <meshStandardMaterial
              color={cadView !== 'off' ? cadFlatColor : '#C5C9CC'}
              metalness={0.95}
              roughness={0.32}
              side={THREE.DoubleSide}
              transparent={plugOp < 1}
              opacity={plugOp}
            />
          </mesh>
          <group position={[0, mm(350) - explodeFactor * 0.7, 0]}>
            <mesh geometry={plugGeo}>
              <shaderMaterial ref={plugMatRef} args={[plugShaderParams]} />
            </mesh>
            <instancedMesh
              ref={finInstRef}
              args={[finGeo, undefined, FREEZE_PLUG_MM.finCount]}
              castShadow
            >
              <meshStandardMaterial
                color={cadView !== 'off' ? cadFlatColor : '#B8BDC2'}
                metalness={0.9}
                roughness={0.38}
                transparent={plugOp < 1}
                opacity={plugOp}
              />
            </instancedMesh>
          </group>
          {/* Axial fan blowing toward -X */}
          <group position={[mm(380) + explodeFactor * 0.6, mm(350) - explodeFactor * 0.7, 0]}>
            <mesh geometry={fanShroudGeo} castShadow>
              <meshStandardMaterial color="#3A4048" metalness={0.6} roughness={0.42} />
            </mesh>
            <group ref={fanRotorRef}>
              <mesh geometry={fanBladesGeo} castShadow>
                <meshStandardMaterial color="#A7ADB1" metalness={0.85} roughness={0.35} />
              </mesh>
            </group>
          </group>
          {/* Travelling Gaussian-blob molten drain stream */}
          <mesh geometry={drainStreamGeo}>
            <shaderMaterial ref={drainStreamMatRef} args={[drainStreamShaderParams]} />
          </mesh>
        </group>
      </group>

      {/* TS-C00 Underground Pit & 6 Slender Drain Tanks (W origin is H y = -0.75) */}
      <group
        name="TS-C00_DrainTanks"
        position={[vx, -0.75 - explodeFactor * 1.5, 0]}
        userData={{ partNo: 'TS-C00', assembly: 'drain-tanks', materialId: 'denseConcrete', cdv: true }}
      >
        <mesh geometry={pitWallGeo} receiveShadow>
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.denseConcrete.color}
            map={cadView === 'off' ? tex.concreteColor : null}
            roughness={0.95}
            metalness={0}
            transparent={tankOp < 1}
            opacity={tankOp}
          />
        </mesh>

        <group position={[0, -explodeFactor * 0.6, 0]}>
          {tankPositions.map(([tx, ty, tz], idx) => {
            const fill = tankLevels[idx] ?? 0;
            const tankH = mm(PIT_W_MM.tankHeight);
            const fillH = Math.max(0.01, fill * (tankH - 0.08));
            return (
              <group key={idx} position={[tx, ty, tz]}>
                <mesh geometry={singleTankGeo} castShadow>
                  <meshStandardMaterial
                    color={cadView !== 'off' ? cadFlatColor : '#C5C9CC'}
                    metalness={cadView !== 'off' ? 0 : 0.85}
                    roughness={0.32}
                    transparent={tankOp < 1}
                    opacity={Math.min(tankOp, 0.55)}
                    depthWrite={false}
                  />
                </mesh>
                {fill > 0.02 && (
                  <group>
                    <mesh position={[0, fillH / 2 + 0.03, 0]}>
                      <cylinderGeometry args={[0.086, 0.086, fillH, 20]} />
                      <meshStandardMaterial
                        color="#FF8A1F"
                        emissive="#FF5A16"
                        emissiveIntensity={1.6}
                        roughness={0.25}
                      />
                    </mesh>
                    {/* Meniscus ring */}
                    <mesh position={[0, fillH + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[0.084, 0.008, 8, 24]} />
                      <meshBasicMaterial color="#FFD08A" />
                    </mesh>
                  </group>
                )}
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}
