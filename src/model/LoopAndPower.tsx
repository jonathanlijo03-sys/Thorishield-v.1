import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CONTROL_MM,
  HX_MM,
  MATERIALS_SPEC,
  PIPE_ELBOW_RADIUS_MM,
  PIPE_ROUTES_H_MM,
  POWER_MM,
  PUMPS_MM,
  WASTE_MODULE_W_MM,
  mm,
} from './params';
import { makeExtrudedAnnulus, makeFilletedPipeCurve, makeRoundedBox, mergeStaticGeometries } from './geometryHelpers';

interface LoopAndPowerProps {
  readonly explodeFactor: number;
  readonly selectedPartNo: string | null;
  readonly dimOthers: boolean;
  readonly functionColours: boolean;
  readonly cadView: 'off' | 'dark' | 'paper';
  readonly flowActive: boolean;
  readonly flowSpeed: number;
  readonly flowPaused: boolean;
  readonly flowStepNonce: number;
  readonly powerLineActive: boolean;
  readonly cutPowerTriggered: boolean;
  readonly pauseMotion: boolean;
}

function opFor(partNo: string, sel: string | null, dim: boolean, base = 1): number {
  if (!dim || !sel) return base;
  return selectedPartNoMatch(partNo, sel) ? base : Math.min(base, 0.18);
}

function selectedPartNoMatch(partNo: string, sel: string): boolean {
  return partNo === sel;
}

export function LoopAndPower({
  explodeFactor,
  selectedPartNo,
  dimOthers,
  functionColours,
  cadView,
  flowActive,
  flowSpeed,
  flowPaused,
  flowStepNonce,
  powerLineActive,
  cutPowerTriggered,
  pauseMotion,
}: LoopAndPowerProps) {

  // TS-600 Primary Pump
  const primaryPumpGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const rBowl = mm(PUMPS_MM.primary.bowlDia) / 2;
    const hBowl = mm(PUMPS_MM.primary.bowlHeight);
    const bowl = new THREE.CylinderGeometry(rBowl, rBowl * 0.9, hBowl, 28);
    parts.push(bowl);
    const rMotor = mm(PUMPS_MM.primary.motorDia) / 2;
    const hMotor = mm(PUMPS_MM.primary.motorHeight);
    const motor = new THREE.CylinderGeometry(rMotor, rMotor, hMotor, 24);
    motor.translate(0, hBowl / 2 + hMotor / 2, 0);
    parts.push(motor);
    for (let i = 0; i < 6; i++) {
      const fin = makeExtrudedAnnulus(rMotor + 0.025, rMotor, 0.015, 0.002, 24);
      fin.translate(0, hBowl / 2 + 0.08 + i * 0.06, 0);
      parts.push(fin);
    }
    return mergeStaticGeometries(parts);
  }, []);

  // TS-700 Heat Exchanger (shell, flanges, dished heads, saddles, 37 tubes, 5 baffles)
  const hxShellGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const rShell = mm(HX_MM.shellOD) / 2;
    const len = mm(HX_MM.tubesheetSpan);
    const xMid = mm(HX_MM.xTubesheetLeft + HX_MM.xTubesheetRight) / 2;
    const shell = new THREE.CylinderGeometry(rShell, rShell, len, 32, 1, true);
    shell.rotateZ(Math.PI / 2);
    shell.translate(xMid, 0, 0);
    parts.push(shell);

    for (const fx of [mm(HX_MM.xTubesheetLeft), mm(HX_MM.xTubesheetRight)]) {
      const fl = makeExtrudedAnnulus(mm(HX_MM.flangeOD) / 2, rShell * 0.9, 0.045, 0.004, 32);
      fl.rotateZ(Math.PI / 2);
      fl.translate(fx, 0, 0);
      parts.push(fl);
    }

    // Channel head & rear head
    const chHead = new THREE.CylinderGeometry(rShell, rShell, 0.3, 28);
    chHead.rotateZ(Math.PI / 2);
    chHead.translate(mm(HX_MM.channelHeadXStart + HX_MM.channelHeadXEnd) / 2, 0, 0);
    parts.push(chHead);

    const rearHead = new THREE.SphereGeometry(rShell, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    rearHead.rotateZ(Math.PI / 2);
    rearHead.translate(mm(HX_MM.xTubesheetLeft), 0, 0);
    parts.push(rearHead);

    // 2 Support saddles
    for (const sx of HX_MM.saddleXs) {
      const sad = makeRoundedBox(0.14, 0.34, rShell * 1.8, 0.01);
      sad.translate(mm(sx), -rShell - 0.14, 0);
      parts.push(sad);
    }

    return mergeStaticGeometries(parts);
  }, []);

  // 37 instanced HX tubes
  const singleTubeGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(
      mm(HX_MM.tubeOD) / 2,
      mm(HX_MM.tubeOD) / 2,
      mm(HX_MM.tubesheetSpan),
      10,
    );
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);

  const tubeOffsets = useMemo(() => {
    const pitch = mm(HX_MM.tubePitch);
    const pts: Array<[number, number]> = [[0, 0]];
    for (let ring = 1; ring <= 3; ring++) {
      for (let side = 0; side < 6; side++) {
        const angle = (side * Math.PI) / 3;
        const nextAngle = ((side + 1) * Math.PI) / 3;
        for (let step = 0; step < ring; step++) {
          const ax = Math.cos(angle) * ring * pitch;
          const ay = Math.sin(angle) * ring * pitch;
          const bx = Math.cos(nextAngle) * ring * pitch;
          const by = Math.sin(nextAngle) * ring * pitch;
          const t = step / ring;
          pts.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
        }
      }
    }
    return pts;
  }, []);

  const tubeInstRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!tubeInstRef.current) return;
    const dummy = new THREE.Object3D();
    const xMid = mm(HX_MM.xTubesheetLeft + HX_MM.xTubesheetRight) / 2;
    tubeOffsets.forEach(([y, z], i) => {
      dummy.position.set(xMid, y, z);
      dummy.updateMatrix();
      tubeInstRef.current!.setMatrixAt(i, dummy.matrix);
    });
    tubeInstRef.current.instanceMatrix.needsUpdate = true;
    tubeInstRef.current.computeBoundingSphere();
  }, [tubeOffsets]);

  // 5 baffles
  const baffleGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const r = mm(HX_MM.shellOD) / 2 - 0.015;
    for (const bx of HX_MM.baffleXs) {
      const disc = new THREE.CylinderGeometry(r, r, 0.014, 24);
      disc.rotateZ(Math.PI / 2);
      disc.translate(mm(bx), 0, 0);
      parts.push(disc);
    }
    return mergeStaticGeometries(parts);
  }, []);

  // TS-800 Pipe routes P1..P3, S1..S3 + secondary pump
  const pipeData = useMemo(() => {
    const entries = Object.entries(PIPE_ROUTES_H_MM).map(([id, route]) => {
      const vecs = route.waypoints.map((wp) => new THREE.Vector3(mm(wp[0]), mm(wp[1]), mm(wp[2])));
      const rElbow = mm(route.dn === 100 ? PIPE_ELBOW_RADIUS_MM.LR100 : PIPE_ELBOW_RADIUS_MM.LR80);
      const curve = makeFilletedPipeCurve(vecs, rElbow);
      const pipeR = mm(route.dn) / 2;
      const insR = pipeR + (route.hot ? 0.045 : 0.025);
      return {
        id,
        lane: route.lane,
        hot: route.hot,
        curve,
        pipeGeo: new THREE.TubeGeometry(curve, 36, pipeR, 14, false),
        insGeo: new THREE.TubeGeometry(curve, 36, insR, 14, false),
      };
    });
    return entries;
  }, []);

  const secondaryPumpGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const r = mm(PUMPS_MM.secondary.casingDia) / 2;
    const len = mm(PUMPS_MM.secondary.xEnd - PUMPS_MM.secondary.xStart);
    const casing = new THREE.CylinderGeometry(r, r, len, 24);
    casing.rotateZ(Math.PI / 2);
    parts.push(casing);
    const motor = new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.34, 20);
    motor.translate(0, r + 0.16, 0);
    parts.push(motor);
    return mergeStaticGeometries(parts);
  }, []);

  // GPU-instanced flow particles along lanes P2, P3, S1, S2 (600 total)
  const FLOW_COUNT = 480;
  const flowParticleGeo = useMemo(() => new THREE.SphereGeometry(0.026, 8, 8), []);
  const flowInstRef = useRef<THREE.InstancedMesh>(null);
  const flowT = useRef<Float32Array>(
    Float32Array.from({ length: FLOW_COUNT }, (_, i) => (i % 120) / 120),
  );
  const flowDummy = useMemo(() => new THREE.Object3D(), []);
  const flowVec = useMemo(() => new THREE.Vector3(), []);

  // TS-900 Power conversion (Heater, Turbine + spinning rotor, Generator, Baseframe, Roof cooler)
  const powerStaticGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const yAxis = mm(POWER_MM.axisY);

    // Baseframe
    const bf = makeRoundedBox(
      mm(POWER_MM.baseframeLength),
      mm(POWER_MM.baseframeHeight),
      mm(POWER_MM.baseframeWidth),
      0.015,
    );
    bf.translate(mm(POWER_MM.baseframeXCenter), mm(POWER_MM.baseframeHeight) / 2, 0);
    parts.push(bf);

    // Working-fluid heater
    const hR = mm(POWER_MM.heaterOD) / 2;
    const heater = new THREE.CylinderGeometry(hR, hR, mm(POWER_MM.heaterLength), 24);
    heater.rotateZ(Math.PI / 2);
    heater.translate(mm(POWER_MM.heaterXStart + POWER_MM.heaterXEnd) / 2, yAxis, 0);
    parts.push(heater);

    // Turbine outer half-casing
    const tR = mm(POWER_MM.turbineDia) / 2;
    const turbCase = new THREE.CylinderGeometry(tR, tR * 0.85, mm(POWER_MM.turbineLength), 28, 1, true, Math.PI * 0.4, Math.PI * 1.2);
    turbCase.rotateZ(Math.PI / 2);
    turbCase.translate(mm(POWER_MM.turbineXStart + POWER_MM.turbineXEnd) / 2, yAxis, 0);
    parts.push(turbCase);

    // Generator stator + cooling fins
    const gR = mm(POWER_MM.generatorDia) / 2;
    const gLen = mm(POWER_MM.generatorLength);
    const gCx = mm(POWER_MM.generatorXStart + POWER_MM.generatorXEnd) / 2;
    const gen = new THREE.CylinderGeometry(gR, gR, gLen, 28);
    gen.rotateZ(Math.PI / 2);
    gen.translate(gCx, yAxis, 0);
    parts.push(gen);
    for (let i = -5; i <= 5; i++) {
      const fin = makeExtrudedAnnulus(gR + 0.03, gR, 0.02, 0.002, 24);
      fin.rotateZ(Math.PI / 2);
      fin.translate(gCx + i * 0.085, yAxis, 0);
      parts.push(fin);
    }

    return mergeStaticGeometries(parts);
  }, []);

  const turbineRotorGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const shaft = new THREE.CylinderGeometry(0.075, 0.075, 2.05, 16);
    shaft.rotateZ(Math.PI / 2);
    parts.push(shaft);
    POWER_MM.turbineBladeRows.forEach((count, rowIdx) => {
      const rx = -0.85 + rowIdx * 0.25;
      const bladeLen = 0.14 + rowIdx * 0.028;
      for (let b = 0; b < count; b++) {
        const ang = (b / count) * Math.PI * 2;
        const blade = makeRoundedBox(0.016, bladeLen, 0.024, 0.002);
        blade.rotateY(0.38);
        blade.translate(rx, 0.075 + bladeLen / 2, 0);
        blade.rotateX(ang);
        parts.push(blade);
      }
    });
    return mergeStaticGeometries(parts);
  }, []);
  const turbineRotorRef = useRef<THREE.Mesh>(null);

  const roofCoolerGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const cx = mm(POWER_MM.roofCoolerXStart + POWER_MM.roofCoolerXEnd) / 2;
    const baseY = mm(POWER_MM.roofBaseH_Y);
    const stH = mm(POWER_MM.roofCoolerStandoff);
    const boxH = mm(POWER_MM.roofCoolerHeight);
    const boxL = mm(POWER_MM.roofCoolerLength);
    const boxW = mm(POWER_MM.roofCoolerWidth);

    // 4 standoffs
    for (const sx of [-1.2, 1.2]) {
      for (const sz of [-0.9, 0.9]) {
        const leg = makeRoundedBox(0.12, stH, 0.12, 0.008);
        leg.translate(cx + sx, baseY + stH / 2, sz);
        parts.push(leg);
      }
    }
    const coolerBody = makeRoundedBox(boxL, boxH, boxW, 0.02);
    coolerBody.translate(cx, baseY + stH + boxH / 2, 0);
    parts.push(coolerBody);

    // 4 roof fan shrouds
    for (const fx of POWER_MM.roofFanXs) {
      for (const fz of POWER_MM.roofFanZs) {
        const ring = new THREE.TorusGeometry(mm(POWER_MM.roofFanDia) / 2, 0.035, 10, 28);
        ring.rotateX(Math.PI / 2);
        ring.translate(mm(fx), baseY + stH + boxH + 0.04, mm(fz));
        parts.push(ring);
      }
    }
    return mergeStaticGeometries(parts);
  }, []);

  // TS-B00 Waste Module (W origin: H y = -0.75)
  const wasteGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const [pL, pH, pW] = WASTE_MODULE_W_MM.padSize.map(mm) as [number, number, number];
    const [sL, sH, sW] = WASTE_MODULE_W_MM.skidSize.map(mm) as [number, number, number];
    const [bL, bH, bW] = WASTE_MODULE_W_MM.blockSize.map(mm) as [number, number, number];

    const pad = makeRoundedBox(pL, pH, pW, 0.015);
    pad.translate(0, pH / 2, 0);
    parts.push(pad);

    const skid = makeRoundedBox(sL, sH, sW, 0.012);
    skid.translate(0, pH + sH / 2, 0);
    parts.push(skid);

    const block = makeRoundedBox(bL, bH, bW, 0.025);
    block.translate(0, pH + sH + bH / 2, 0);
    parts.push(block);

    // 12 heat pipes (4x3 grid)
    const pipeR = mm(WASTE_MODULE_W_MM.heatPipeDia) / 2;
    const pipeH = mm(WASTE_MODULE_W_MM.heatPipeLength);
    const pitch = mm(WASTE_MODULE_W_MM.heatPipePitch);
    for (let ix = 0; ix < 4; ix++) {
      for (let iz = 0; iz < 3; iz++) {
        const hp = new THREE.CylinderGeometry(pipeR, pipeR, pipeH, 10);
        hp.translate((ix - 1.5) * pitch, mm(WASTE_MODULE_W_MM.heatPipeYStart) + pipeH / 2, (iz - 1) * pitch);
        parts.push(hp);
      }
    }
    return mergeStaticGeometries(parts);
  }, []);

  // 60 waste cooling fins instanced
  const wasteFinGeo = useMemo(
    () =>
      makeRoundedBox(
        mm(WASTE_MODULE_W_MM.finSize[0]),
        mm(WASTE_MODULE_W_MM.finSize[1]),
        mm(WASTE_MODULE_W_MM.finSize[2]),
        0.001,
      ),
    [],
  );
  const wasteFinInstRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!wasteFinInstRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < WASTE_MODULE_W_MM.finCount; i++) {
      dummy.position.set(0, mm(WASTE_MODULE_W_MM.finYStart + i * WASTE_MODULE_W_MM.finPitch), 0);
      dummy.updateMatrix();
      wasteFinInstRef.current.setMatrixAt(i, dummy.matrix);
    }
    wasteFinInstRef.current.instanceMatrix.needsUpdate = true;
    wasteFinInstRef.current.computeBoundingSphere();
  }, []);

  // TS-D00 Control cabinet + Cable tray
  const controlGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const [cx, cy, cz] = CONTROL_MM.cabinetCenterH.map(mm) as [number, number, number];
    const [w, h, d] = CONTROL_MM.cabinetSize.map(mm) as [number, number, number];
    const cab = makeRoundedBox(w, h, d, 0.015);
    cab.translate(cx, cy, cz);
    parts.push(cab);

    const trayLen = mm(CONTROL_MM.cableTrayXEnd - CONTROL_MM.cableTrayXStart);
    const tray = makeRoundedBox(
      trayLen,
      mm(CONTROL_MM.cableTrayHeight),
      mm(CONTROL_MM.cableTrayWidth),
      0.008,
    );
    tray.translate(
      mm(CONTROL_MM.cableTrayXStart + CONTROL_MM.cableTrayXEnd) / 2,
      mm(CONTROL_MM.cableTrayY),
      mm(CONTROL_MM.cableTrayZ),
    );
    parts.push(tray);

    return mergeStaticGeometries(parts);
  }, []);

  const prevStepNonce = useRef(flowStepNonce);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const stepPressed = flowStepNonce !== prevStepNonce.current;
    if (stepPressed) prevStepNonce.current = flowStepNonce;

    if (!pauseMotion && flowActive && turbineRotorRef.current) {
      turbineRotorRef.current.rotation.x += dt * 7.5 * flowSpeed;
    }

    if (flowInstRef.current && flowActive) {
      const lanes = pipeData.filter((p) => p.id === 'P2' || p.id === 'P3' || p.id === 'S1' || p.id === 'S2');
      const colorHot = new THREE.Color('#FF8A1F');
      const colorCold = new THREE.Color('#8EC3E6');
      const advance = (!pauseMotion && !flowPaused ? dt * 0.35 * flowSpeed : stepPressed ? 0.08 : 0);

      for (let i = 0; i < FLOW_COUNT; i++) {
        const laneIdx = i % lanes.length;
        const lane = lanes[laneIdx]!;
        let t = (flowT.current[i]! + advance) % 1;
        if (t < 0) t += 1;
        flowT.current[i] = t;
        lane.curve.getPointAt(t, flowVec);
        flowDummy.position.copy(flowVec);
        flowDummy.updateMatrix();
        flowInstRef.current.setMatrixAt(i, flowDummy.matrix);
        flowInstRef.current.setColorAt(i, lane.hot ? colorHot : colorCold);
      }
      flowInstRef.current.instanceMatrix.needsUpdate = true;
      if (flowInstRef.current.instanceColor) flowInstRef.current.instanceColor.needsUpdate = true;
    }
  });

  useEffect(() => {
    return () => {
      primaryPumpGeo.dispose();
      hxShellGeo.dispose();
      singleTubeGeo.dispose();
      baffleGeo.dispose();
      secondaryPumpGeo.dispose();
      flowParticleGeo.dispose();
      powerStaticGeo.dispose();
      turbineRotorGeo.dispose();
      roofCoolerGeo.dispose();
      wasteGeo.dispose();
      wasteFinGeo.dispose();
      controlGeo.dispose();
      for (const p of pipeData) {
        p.pipeGeo.dispose();
        p.insGeo.dispose();
      }
    };
  }, [
    primaryPumpGeo,
    hxShellGeo,
    singleTubeGeo,
    baffleGeo,
    secondaryPumpGeo,
    flowParticleGeo,
    powerStaticGeo,
    turbineRotorGeo,
    roofCoolerGeo,
    wasteGeo,
    wasteFinGeo,
    controlGeo,
    pipeData,
  ]);

  const cadFlatColor = cadView === 'paper' ? '#E4E2DB' : '#16191E';
  const pumpOp = opFor('TS-600', selectedPartNo, dimOthers, 1);
  const hxOp = opFor('TS-700', selectedPartNo, dimOthers, 1);
  const loopOp = opFor('TS-800', selectedPartNo, dimOthers, 1);
  const pwrOp = opFor('TS-900', selectedPartNo, dimOthers, 1);
  const wasteOp = opFor('TS-B00', selectedPartNo, dimOthers, 1);
  const ctrlOp = opFor('TS-D00', selectedPartNo, dimOthers, 1);

  return (
    <group>
      {/* TS-600 Primary Pump */}
      <mesh
        name="TS-600_PrimaryPump"
        geometry={primaryPumpGeo}
        position={[
          mm(PUMPS_MM.primary.centerH[0]),
          mm(PUMPS_MM.primary.centerH[1]) + explodeFactor * 0.8,
          mm(PUMPS_MM.primary.centerH[2]),
        ]}
        userData={{ partNo: 'TS-600', assembly: 'primary-pump', materialId: 'gunmetal', cdv: true }}
        castShadow
      >
        <meshStandardMaterial
          color={cadView !== 'off' ? cadFlatColor : functionColours ? '#FF8A1F' : MATERIALS_SPEC.gunmetal.color}
          metalness={cadView !== 'off' ? 0 : 0.55}
          roughness={0.42}
          transparent={pumpOp < 1}
          opacity={pumpOp}
        />
      </mesh>

      {/* TS-700 Heat Exchanger */}
      <group
        name="TS-700_HeatExchanger"
        position={[0, mm(HX_MM.axisY), 0]}
        userData={{ partNo: 'TS-700', assembly: 'heat-exchanger', materialId: 'brushedStainless', cdv: true }}
      >
        <mesh geometry={hxShellGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.brushedStainless.color}
            metalness={cadView !== 'off' ? 0 : 1}
            roughness={0.35}
            transparent={hxOp < 1 || explodeFactor > 0.1}
            opacity={explodeFactor > 0.1 ? Math.min(hxOp, 0.35) : hxOp}
            side={THREE.DoubleSide}
          />
        </mesh>
        <group position={[-explodeFactor * 1.8, 0, 0]}>
          <instancedMesh ref={tubeInstRef} args={[singleTubeGeo, undefined, tubeOffsets.length]}>
            <meshStandardMaterial
              color={cadView !== 'off' ? cadFlatColor : functionColours ? '#8EC3E6' : MATERIALS_SPEC.nanofluid.color}
              metalness={cadView !== 'off' ? 0 : 0.9}
              roughness={0.18}
              transparent={hxOp < 1}
              opacity={hxOp}
            />
          </instancedMesh>
          <mesh geometry={baffleGeo}>
            <meshStandardMaterial color="#C5C9CC" metalness={0.9} roughness={0.35} />
          </mesh>
        </group>
      </group>

      {/* TS-800 Coolant Loop & Pipe Lanes A-D */}
      <group
        name="TS-800_CoolantLoop"
        userData={{ partNo: 'TS-800', assembly: 'coolant-loop', materialId: 'nanofluid', cdv: true }}
      >
        {pipeData.map((p) => {
          const isSecondary = p.id.startsWith('S');
          const pipeColor =
            cadView !== 'off'
              ? cadFlatColor
              : functionColours
                ? isSecondary
                  ? '#8EC3E6'
                  : '#FF8A1F'
                : MATERIALS_SPEC.polishedPipe.color;
          const op = isSecondary ? loopOp : pumpOp;
          return (
            <group key={p.id}>
              <mesh geometry={p.pipeGeo} castShadow>
                <meshStandardMaterial
                  color={pipeColor}
                  metalness={cadView !== 'off' ? 0 : 0.95}
                  roughness={0.15}
                  transparent={op < 1}
                  opacity={op}
                />
              </mesh>
              <mesh geometry={p.insGeo}>
                <meshStandardMaterial
                  color={cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.aluminiumJacket.color}
                  metalness={cadView !== 'off' ? 0 : 0.85}
                  roughness={0.45}
                  transparent
                  opacity={flowActive ? 0.22 * op : 0.45 * op}
                />
              </mesh>
            </group>
          );
        })}

        <mesh
          geometry={secondaryPumpGeo}
          position={[
            mm(PUMPS_MM.secondary.xStart + PUMPS_MM.secondary.xEnd) / 2,
            mm(PUMPS_MM.secondary.y),
            mm(PUMPS_MM.secondary.z) - explodeFactor * 0.7,
          ]}
          castShadow
        >
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : functionColours ? '#8EC3E6' : MATERIALS_SPEC.gunmetal.color}
            metalness={0.5}
            roughness={0.42}
            transparent={loopOp < 1}
            opacity={loopOp}
          />
        </mesh>

        {/* GPU-instanced flow particles along lanes A-D */}
        <instancedMesh
          ref={flowInstRef}
          args={[flowParticleGeo, undefined, FLOW_COUNT]}
          visible={flowActive}
        >
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      </group>

      {/* TS-900 Power Conversion & Roof Cooler */}
      <group
        name="TS-900_PowerConversion"
        position={[explodeFactor * 0.4, explodeFactor * 1.2, 0]}
        userData={{ partNo: 'TS-900', assembly: 'power-conversion', materialId: 'gunmetal', cdv: true }}
      >
        <mesh geometry={powerStaticGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : functionColours ? '#8E98A4' : MATERIALS_SPEC.gunmetal.color}
            metalness={cadView !== 'off' ? 0 : 0.65}
            roughness={0.38}
            side={THREE.DoubleSide}
            transparent={pwrOp < 1}
            opacity={pwrOp}
          />
        </mesh>
        <mesh
          ref={turbineRotorRef}
          geometry={turbineRotorGeo}
          position={[mm(POWER_MM.turbineXStart + POWER_MM.turbineXEnd) / 2 + 0.3, mm(POWER_MM.axisY), 0]}
        >
          <meshStandardMaterial color="#D6DADC" metalness={1} roughness={0.22} />
        </mesh>
        <mesh geometry={roofCoolerGeo} position={[0, explodeFactor * 0.6, 0]} castShadow>
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.aluminiumJacket.color}
            metalness={0.85}
            roughness={0.4}
            transparent={pwrOp < 1}
            opacity={pwrOp}
          />
        </mesh>

        {/* Thin electric power line from generator out +X door end to transformer in Act 05 */}
        {powerLineActive && (
          <mesh position={[6.65, 0.9, 0]}>
            <boxGeometry args={[3.3, 0.025, 0.025]} />
            <meshBasicMaterial color="#FFD08A" toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* TS-B00 Waste Module (W coords converted to H frame by y - 0.75) */}
      <group
        name="TS-B00_WasteModule"
        position={[
          mm(WASTE_MODULE_W_MM.centerW[0]),
          -0.75,
          mm(WASTE_MODULE_W_MM.centerW[2]) - explodeFactor * 1.5,
        ]}
        userData={{ partNo: 'TS-B00', assembly: 'waste-module', materialId: 'brushedStainless', cdv: true }}
      >
        <mesh geometry={wasteGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.brushedStainless.color}
            metalness={cadView !== 'off' ? 0 : 0.75}
            roughness={0.42}
            transparent={wasteOp < 1}
            opacity={wasteOp}
          />
        </mesh>
        <instancedMesh
          ref={wasteFinInstRef}
          args={[wasteFinGeo, undefined, WASTE_MODULE_W_MM.finCount]}
        >
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.aluminiumJacket.color}
            metalness={0.85}
            roughness={0.4}
            transparent={wasteOp < 1}
            opacity={wasteOp}
          />
        </instancedMesh>
      </group>

      {/* TS-D00 Instrumentation & Control Cabinet */}
      <group
        name="TS-D00_SensorsControl"
        position={[explodeFactor * 0.6, 0, 0]}
        userData={{ partNo: 'TS-D00', assembly: 'instrumentation', materialId: 'gunmetal', cdv: true }}
      >
        <mesh geometry={controlGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={cadView !== 'off' ? cadFlatColor : MATERIALS_SPEC.gunmetal.color}
            metalness={cadView !== 'off' ? 0 : 0.45}
            roughness={0.45}
            transparent={ctrlOp < 1}
            opacity={ctrlOp}
          />
        </mesh>
        {/* Tiny status LEDs on control cabinet face (green normal, amber on Cut the Power) */}
        <mesh position={[mm(CONTROL_MM.cabinetCenterH[0]) - 0.41, 1.45, mm(CONTROL_MM.cabinetCenterH[2])]}>
          <boxGeometry args={[0.02, 0.06, 0.14]} />
          <meshBasicMaterial color={cutPowerTriggered ? '#FF8A1F' : '#A6E36E'} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
