import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { HOUSING_MM, MATERIALS_SPEC, SHIELD_MM, mm } from './params';
import { getProceduralTextures } from './proceduralTextures';
import { makeRoundedBox, mergeStaticGeometries } from './geometryHelpers';

interface HousingAndShieldProps {
  readonly glassHousing: boolean;
  readonly explodeFactor: number;
  readonly selectedPartNo: string | null;
  readonly dimOthers: boolean;
  readonly functionColours: boolean;
  readonly cadView: 'off' | 'dark' | 'paper';
  readonly sectionMode: 'none' | 'x' | 'y' | 'z' | 'wedge';
  readonly heroDoorGlow: number;
  readonly drawInTrigger: string;
  readonly reducedMotion: boolean;
}

function getPartOpacity(
  partNo: string,
  selectedPartNo: string | null,
  dimOthers: boolean,
  base = 1,
): number {
  if (!dimOthers || !selectedPartNo) return base;
  return selectedPartNo === partNo ? base : Math.min(base, 0.18);
}

export function HousingAndShield({
  glassHousing,
  explodeFactor,
  selectedPartNo,
  dimOthers,
  functionColours,
  cadView,
  sectionMode,
  heroDoorGlow,
  drawInTrigger,
  reducedMotion,
}: HousingAndShieldProps) {
  const tex = useMemo(() => getProceduralTextures(), []);

  // H-frame origin is at W (0, 0.75, 0)
  const extL = mm(HOUSING_MM.extLength);
  const extW = mm(HOUSING_MM.extWidth);
  const extH = mm(HOUSING_MM.extHeight);
  const floorT = mm(HOUSING_MM.floorStructure);

  // Corrugated wall geometry: trapezoidal wave repeated across wall length
  const buildCorrugatedWall = (spanX: number, wallH: number) => {
    const pitch = mm(HOUSING_MM.corrugationPitch);
    const depth = mm(HOUSING_MM.corrugationDepth);
    const count = Math.floor(spanX / pitch);
    const shape = new THREE.Shape();
    const startX = -spanX / 2;
    shape.moveTo(startX, 0);
    for (let i = 0; i < count; i++) {
      const x0 = startX + i * pitch;
      shape.lineTo(x0 + pitch * 0.18, 0);
      shape.lineTo(x0 + pitch * 0.34, depth);
      shape.lineTo(x0 + pitch * 0.66, depth);
      shape.lineTo(x0 + pitch * 0.82, 0);
      shape.lineTo(x0 + pitch, 0);
    }
    shape.lineTo(startX + count * pitch, -0.012);
    shape.lineTo(startX, -0.012);
    shape.closePath();

    const g = new THREE.ExtrudeGeometry(shape, {
      depth: wallH,
      bevelEnabled: false,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  };

  // Solid ISO frame (posts, rails, 8 corner castings, floor deck, roof bows)
  const housingFrameGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const [cL, cW, cH] = HOUSING_MM.cornerCasting.map(mm) as [number, number, number];
    const postW = 0.14;

    // 4 corner posts
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = makeRoundedBox(postW, extH - 2 * cH, postW, 0.012);
        post.translate(sx * (extL / 2 - postW / 2), extH / 2 - floorT, sz * (extW / 2 - postW / 2));
        parts.push(post);

        // Top & bottom corner castings with recessed block silhouette
        for (const cy of [-floorT + cH / 2, extH - floorT - cH / 2]) {
          const cast = makeRoundedBox(cL, cH, cW, 0.008);
          cast.translate(sx * (extL / 2 - cL / 2), cy, sz * (extW / 2 - cW / 2));
          parts.push(cast);
        }
      }
    }

    // Longitudinal top & bottom side rails
    for (const sz of [-1, 1]) {
      const topRail = makeRoundedBox(extL - 2 * cL, 0.12, 0.12, 0.01);
      topRail.translate(0, extH - floorT - 0.06, sz * (extW / 2 - 0.06));
      parts.push(topRail);

      const botRail = makeRoundedBox(extL - 2 * cL, 0.15, 0.14, 0.01);
      botRail.translate(0, -floorT + 0.075, sz * (extW / 2 - 0.07));
      parts.push(botRail);
    }

    // End header & sill beams + floor structure
    for (const sx of [-1, 1]) {
      const topEnd = makeRoundedBox(0.12, 0.12, extW - 2 * cW, 0.01);
      topEnd.translate(sx * (extL / 2 - 0.06), extH - floorT - 0.06, 0);
      parts.push(topEnd);

      const botEnd = makeRoundedBox(0.14, 0.15, extW - 2 * cW, 0.01);
      botEnd.translate(sx * (extL / 2 - 0.07), -floorT + 0.075, 0);
      parts.push(botEnd);
    }

    // Floor plate
    const floorDeck = makeRoundedBox(extL - 0.16, floorT, extW - 0.16, 0.01);
    floorDeck.translate(0, -floorT / 2, 0);
    parts.push(floorDeck);

    // -X bulkhead wall (solid)
    const backBulkhead = makeRoundedBox(0.06, extH - 0.24, extW - 0.24, 0.01);
    backBulkhead.translate(-extL / 2 + 0.04, (extH - 0.24) / 2 - floorT + 0.12, 0);
    parts.push(backBulkhead);

    return mergeStaticGeometries(parts);
  }, [extH, extL, extW, floorT]);

  const frontWallGeo = useMemo(
    () => buildCorrugatedWall(extL - 0.36, extH - 0.28),
    [extH, extL],
  );
  const backWallGeo = useMemo(
    () => buildCorrugatedWall(extL - 0.36, extH - 0.28),
    [extH, extL],
  );

  const roofGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const roofPlate = makeRoundedBox(extL - 0.18, mm(HOUSING_MM.roofThickness), extW - 0.18, 0.008);
    roofPlate.translate(0, extH - floorT - mm(HOUSING_MM.roofThickness) / 2, 0);
    parts.push(roofPlate);
    for (let i = -4; i <= 4; i++) {
      const bow = makeRoundedBox(0.08, 0.06, extW - 0.22, 0.006);
      bow.translate(i * 1.25, extH - floorT - 0.06, 0);
      parts.push(bow);
    }
    return mergeStaticGeometries(parts);
  }, [extH, extL, extW, floorT]);

  // +X Door set (2 leaves, 4 locking rods, cam keepers, 8 hinges)
  const doorGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const doorH = extH - 0.3;
    const leafW = (extW - 0.3) / 2;
    for (const sz of [-1, 1]) {
      const leaf = makeRoundedBox(0.055, doorH, leafW - 0.02, 0.008);
      leaf.translate(0, doorH / 2 - floorT + 0.15, sz * (leafW / 2));
      parts.push(leaf);
      // 4 hinges per leaf
      for (let h = 0; h < 4; h++) {
        const hy = -floorT + 0.35 + h * 0.62;
        const hinge = makeRoundedBox(0.07, 0.09, 0.06, 0.008);
        hinge.translate(0.03, hy, sz * (leafW - 0.04));
        parts.push(hinge);
      }
      // 2 locking rods per leaf (4 total)
      for (const rz of [0.22, 0.56]) {
        const rodZ = sz * rz * leafW;
        const rod = makeRoundedBox(0.038, doorH - 0.08, 0.038, 0.015);
        rod.translate(0.045, doorH / 2 - floorT + 0.15, rodZ);
        parts.push(rod);
        const handle = makeRoundedBox(0.045, 0.04, 0.22, 0.008);
        handle.translate(0.06, 0.95, rodZ + sz * 0.09);
        parts.push(handle);
      }
    }
    return mergeStaticGeometries(parts);
  }, [extH, extW, floorT]);

  // TS-200 Radiation shield (300 mm layered: steel 50 / dense concrete 200 / steel 50)
  const shieldMainGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const w = mm(SHIELD_MM.outerWidth);
    const wall = mm(SHIELD_MM.totalThickness);
    const h = mm(SHIELD_MM.yEnd - SHIELD_MM.yStart);
    const yMid = mm(SHIELD_MM.yStart) + h / 2;

    // Floor plate
    const floorPlate = makeRoundedBox(w, mm(SHIELD_MM.floorPlateYEnd), w, 0.01);
    floorPlate.translate(0, mm(SHIELD_MM.floorPlateYEnd) / 2, 0);
    parts.push(floorPlate);

    // -X wall, -Z wall, and partial +Z / +X walls (leave cutaway open in section/wedge)
    const backX = makeRoundedBox(wall, h, w, 0.01);
    backX.translate(-w / 2 + wall / 2, yMid, 0);
    parts.push(backX);

    const backZ = makeRoundedBox(w - wall, h, wall, 0.01);
    backZ.translate(wall / 2, yMid, -w / 2 + wall / 2);
    parts.push(backZ);

    return mergeStaticGeometries(parts);
  }, []);

  const shieldFrontDoorsGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const w = mm(SHIELD_MM.outerWidth);
    const wall = mm(SHIELD_MM.totalThickness);
    const h = mm(SHIELD_MM.yEnd - SHIELD_MM.yStart);
    const yMid = mm(SHIELD_MM.yStart) + h / 2;

    const frontX = makeRoundedBox(wall, h, w - wall, 0.01);
    frontX.translate(w / 2 - wall / 2, yMid, wall / 2);
    parts.push(frontX);

    const frontZ = makeRoundedBox(w - 2 * wall, h, wall, 0.01);
    frontZ.translate(0, yMid, w / 2 - wall / 2);
    parts.push(frontZ);

    return mergeStaticGeometries(parts);
  }, []);

  const shieldCapGeo = useMemo(() => {
    const w = mm(SHIELD_MM.outerWidth);
    const h = mm(SHIELD_MM.topCapYEnd - SHIELD_MM.topCapYStart);
    const g = makeRoundedBox(w, h, w, 0.012);
    g.translate(0, mm(SHIELD_MM.topCapYStart) + h / 2, 0);
    return g;
  }, []);

  const drawEdgesGeo = useMemo(() => new THREE.EdgesGeometry(housingFrameGeo, 25), [housingFrameGeo]);
  const drawWallEdgesGeo = useMemo(() => new THREE.EdgesGeometry(frontWallGeo, 28), [frontWallGeo]);

  // Clean disposal
  useEffect(() => {
    return () => {
      housingFrameGeo.dispose();
      frontWallGeo.dispose();
      backWallGeo.dispose();
      roofGeo.dispose();
      doorGeo.dispose();
      shieldMainGeo.dispose();
      shieldFrontDoorsGeo.dispose();
      shieldCapGeo.dispose();
      drawEdgesGeo.dispose();
      drawWallEdgesGeo.dispose();
    };
  }, [
    housingFrameGeo,
    frontWallGeo,
    backWallGeo,
    roofGeo,
    doorGeo,
    shieldMainGeo,
    shieldFrontDoorsGeo,
    shieldCapGeo,
    drawEdgesGeo,
    drawWallEdgesGeo,
  ]);

  const housingOpacity = getPartOpacity('TS-100', selectedPartNo, dimOthers, 1);
  const shieldOpacity = getPartOpacity('TS-200', selectedPartNo, dimOthers, 1);
  const cadFlatColor = cadView === 'paper' ? '#E4E2DB' : '#16191E';
  const structureColor =
    cadView !== 'off'
      ? cadFlatColor
      : functionColours
        ? '#4A5560'
        : MATERIALS_SPEC.slatePaint.color;

  const shieldColor =
    cadView !== 'off'
      ? cadFlatColor
      : functionColours
        ? '#8E8A82'
        : MATERIALS_SPEC.denseConcrete.color;

  const hideFrontForCut = sectionMode === 'wedge' || sectionMode === 'z';
  const panelOpacity = glassHousing ? 0.12 : housingOpacity;

  const lineRef = useRef<THREE.LineSegments>(null);
  const lineMatRef = useRef<THREE.LineBasicMaterial>(null);
  const drawInStartRef = useRef(0);

  useEffect(() => {
    drawInStartRef.current = reducedMotion ? 0 : performance.now();
    if (lineRef.current) {
      lineRef.current.visible = !reducedMotion || cadView !== 'off';
    }
  }, [drawInTrigger, cadView, reducedMotion]);

  useFrame(() => {
    const seg = lineRef.current;
    const mat = lineMatRef.current;
    if (!seg || !mat) return;
    if (cadView !== 'off') {
      seg.visible = true;
      mat.opacity = 0.9;
      return;
    }
    if (reducedMotion || drawInStartRef.current === 0) {
      seg.visible = false;
      mat.opacity = 0;
      return;
    }
    const progress = Math.min(1, (performance.now() - drawInStartRef.current) / 1200);
    seg.visible = progress < 0.99;
    mat.opacity = 0.45 * (1 - progress);
  });

  return (
    <group>
      {/* TS-100 HOUSING */}
      <group
        name="TS-100_Housing"
        userData={{ partNo: 'TS-100', assembly: 'housing', materialId: 'slatePaint', cdv: true }}
      >
        <mesh geometry={housingFrameGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : '#272D35'}
            metalness={cadView !== 'off' ? 0 : 0.7}
            roughness={cadView !== 'off' ? 0.9 : 0.45}
            transparent={housingOpacity < 1}
            opacity={housingOpacity}
          />
        </mesh>

        {/* -Z rear corrugated wall */}
        <mesh
          geometry={backWallGeo}
          position={[0, 0, -extW / 2 + 0.05]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={structureColor}
            roughness={MATERIALS_SPEC.slatePaint.roughness}
            roughnessMap={tex.containerRoughness}
            metalness={cadView !== 'off' ? 0 : 0.1}
            transparent={panelOpacity < 1}
            opacity={panelOpacity}
            depthWrite={!glassHousing}
          />
        </mesh>

        {/* +Z hero corrugated wall (explodes +1.5m along +Z, hidden in wedge/section Z) */}
        {!hideFrontForCut && (
          <mesh
            geometry={frontWallGeo}
            position={[0, 0, extW / 2 - 0.05 + explodeFactor * 1.5]}
            rotation={[0, Math.PI, 0]}
            castShadow={!glassHousing}
            receiveShadow
          >
            <meshStandardMaterial
              color={structureColor}
              roughness={MATERIALS_SPEC.slatePaint.roughness}
              roughnessMap={tex.containerRoughness}
              metalness={cadView !== 'off' ? 0 : 0.1}
              transparent={panelOpacity < 1}
              opacity={panelOpacity}
              depthWrite={!glassHousing}
            />
          </mesh>
        )}

        {/* Roof (explodes +1.5m along +Y) */}
        <mesh
          geometry={roofGeo}
          position={[0, explodeFactor * 1.5, 0]}
          castShadow={!glassHousing}
          receiveShadow
        >
          <meshStandardMaterial
            color={structureColor}
            roughness={0.55}
            metalness={0.15}
            transparent={panelOpacity < 1}
            opacity={panelOpacity}
            depthWrite={!glassHousing}
          />
        </mesh>

        {/* +X Door set (explodes +1.5m along +X) */}
        <mesh
          geometry={doorGeo}
          position={[extL / 2 - 0.06 + explodeFactor * 1.5, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={structureColor}
            roughness={0.48}
            metalness={0.25}
            transparent={housingOpacity < 1}
            opacity={housingOpacity}
          />
        </mesh>

        {/* 2048 Nameplate & Hazard decal on +Z rail / door */}
        {!glassHousing && !hideFrontForCut && cadView === 'off' && (
          <>
            <mesh position={[-3.2, 1.32, extW / 2 + 0.006 + explodeFactor * 1.5]}>
              <planeGeometry args={[1.6, 0.4]} />
              <meshStandardMaterial map={tex.nameplateColor} roughness={0.4} metalness={0.1} />
            </mesh>
            <mesh
              position={[extL / 2 + 0.015 + explodeFactor * 1.5, 1.35, -0.52]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <planeGeometry args={[0.52, 0.52]} />
              <meshStandardMaterial map={tex.hazardDecalColor} roughness={0.4} metalness={0.1} />
            </mesh>
          </>
        )}

        {/* 8 mm warm door-seam emissive strips (blue-hour hero bloom) */}
        {heroDoorGlow > 0.01 && (
          <mesh position={[extL / 2 + 0.01, 1.15, 0]}>
            <boxGeometry args={[0.008, extH - 0.35, 0.014]} />
            <meshBasicMaterial color="#FF9E42" toneMapped={false} />
          </mesh>
        )}

        {/* CAD / Draw-In Edges */}
        <lineSegments ref={lineRef} geometry={drawEdgesGeo}>
          <lineBasicMaterial
            ref={lineMatRef}
            color={cadView === 'paper' ? '#0B0C0E' : '#ECE9E2'}
            transparent
            opacity={cadView !== 'off' ? 0.9 : 0.45}
          />
        </lineSegments>
        {cadView !== 'off' && !hideFrontForCut && (
          <lineSegments geometry={drawWallEdgesGeo} position={[0, 0, extW / 2 - 0.05 + explodeFactor * 1.5]} rotation={[0, Math.PI, 0]}>
            <lineBasicMaterial color={cadView === 'paper' ? '#0B0C0E' : '#ECE9E2'} transparent opacity={0.55} />
          </lineSegments>
        )}
      </group>

      {/* TS-200 RADIATION SHIELD */}
      <group
        name="TS-200_RadiationShield"
        position={[mm(SHIELD_MM.axisX), 0, 0]}
        userData={{ partNo: 'TS-200', assembly: 'shield', materialId: 'denseConcrete', cdv: true }}
      >
        <mesh geometry={shieldMainGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={shieldColor}
            map={cadView === 'off' ? tex.concreteColor : null}
            normalMap={cadView === 'off' ? tex.concreteNormal : null}
            roughness={MATERIALS_SPEC.denseConcrete.roughness}
            metalness={0}
            transparent={shieldOpacity < 1}
            opacity={shieldOpacity}
          />
        </mesh>

        {/* Front / +X shield walls explode outward & hide during cutaway */}
        {!hideFrontForCut && (
          <mesh
            geometry={shieldFrontDoorsGeo}
            position={[explodeFactor * 0.9, 0, explodeFactor * 0.7]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={shieldColor}
              map={cadView === 'off' ? tex.concreteColor : null}
              roughness={0.92}
              metalness={0}
              transparent={glassHousing || shieldOpacity < 1}
              opacity={glassHousing ? Math.min(shieldOpacity, 0.24) : shieldOpacity}
            />
          </mesh>
        )}

        {/* Shield Top Cap (explodes +1.2 m along +Y) */}
        <mesh
          geometry={shieldCapGeo}
          position={[0, explodeFactor * 1.2, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : '#4A5560'}
            roughness={0.6}
            metalness={0.35}
            transparent={shieldOpacity < 1}
            opacity={shieldOpacity}
          />
        </mesh>
      </group>
    </group>
  );
}
