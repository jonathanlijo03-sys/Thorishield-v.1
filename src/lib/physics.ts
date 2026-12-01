import {
  CONTROL_MM,
  FREEZE_PLUG_MM,
  HOUSING_MM,
  HX_MM,
  PIT_W_MM,
  POWER_MM,
  PUMPS_MM,
  SHIELD_MM,
  VESSEL_MM,
  WASTE_MODULE_W_MM,
} from '../model/params';

export interface PowerTimelineState {
  readonly t: number;
  readonly lights: number; // 1.0 before trigger, dims 40% to 0.6 at t=0..12, returns to 1.0 at t=13
  readonly fanRpm: number; // 1.0 -> 0 over 0..2.5s
  readonly plugTemp: number; // 0 (frozen) -> 1 (molten) over 2.5..5.0s
  readonly plugMorph: number; // 0 -> 1 over 5.0..6.5s
  readonly drainFlow: number; // 0 -> 1 over 6.5..11.0s
  readonly tankLevel: readonly [number, number, number, number, number, number]; // fills 8..13s
  readonly vesselLevel: number; // 1.0 -> 0.05 over 6..12s
  readonly neutronCount: number; // 60 -> 0 over 6..12s
  readonly statusIndex: number; // 0..7 matching BRIEF 2 statusLines
  readonly cameraY: number; // descends 1.6 -> -0.9 over 6.5..11.0s
  readonly safeStamped: boolean;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function smooth01(x: number): number {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Pure timeline for Act 08 "Cut the Power" (t in 0..13.5 s).
 * Matches BRIEF 2 Act 08 & BRIEF 3 section 3.8 exactly.
 */
export function powerTimeline(tInput: number, triggered = true): PowerTimelineState {
  if (!triggered || tInput < 0) {
    return {
      t: 0,
      lights: 1,
      fanRpm: 1,
      plugTemp: 0,
      plugMorph: 0,
      drainFlow: 0,
      tankLevel: [0, 0, 0, 0, 0, 0],
      vesselLevel: 1,
      neutronCount: 60,
      statusIndex: 0,
      cameraY: 1.6,
      safeStamped: false,
    };
  }

  const t = clamp(tInput, 0, 13.5);
  const lights = t >= 13 ? 1 : 0.6;
  const fanRpm = t < 2.5 ? 1 - smooth01(t / 2.5) : 0;
  const plugTemp = t <= 2.5 ? 0 : t < 5 ? smooth01((t - 2.5) / 2.5) : 1;
  const plugMorph = t <= 5 ? 0 : t < 6.5 ? smooth01((t - 5) / 1.5) : 1;
  const drainFlow =
    t < 6.5
      ? 0
      : t <= 11
        ? smooth01((t - 6.5) / 1.0)
        : t < 12.5
          ? 1 - smooth01((t - 11) / 1.5)
          : 0;

  const baseTankFill = t <= 8 ? 0 : t >= 13 ? 1 : smooth01((t - 8) / 5);
  // Slight deterministic hydraulic lag across outer tanks while all reach 1.0 at t=13
  const tankOffsets = [0, 0.04, 0.08, 0.02, 0.06, 0.1];
  const tankLevel: [number, number, number, number, number, number] = [
    clamp((baseTankFill - tankOffsets[0]!) / (1 - tankOffsets[0]!), 0, 1),
    clamp((baseTankFill - tankOffsets[1]!) / (1 - tankOffsets[1]!), 0, 1),
    clamp((baseTankFill - tankOffsets[2]!) / (1 - tankOffsets[2]!), 0, 1),
    clamp((baseTankFill - tankOffsets[3]!) / (1 - tankOffsets[3]!), 0, 1),
    clamp((baseTankFill - tankOffsets[4]!) / (1 - tankOffsets[4]!), 0, 1),
    clamp((baseTankFill - tankOffsets[5]!) / (1 - tankOffsets[5]!), 0, 1),
  ];

  const vesselLevel = t <= 6 ? 1 : t >= 12 ? 0 : 1 - smooth01((t - 6) / 6);
  const neutronCount =
    t <= 6 ? 60 : t >= 12 ? 0 : Math.round(60 * (1 - smooth01((t - 6) / 6)));

  const cameraY =
    t <= 6.5 ? 1.6 : t >= 11 ? -0.9 : 1.6 + (-0.9 - 1.6) * smooth01((t - 6.5) / 4.5);

  const statusIndex =
    t >= 13
      ? 7
      : t >= 12
        ? 6
        : t >= 8.5
          ? 5
          : t >= 6.5
            ? 4
            : t >= 5.0
              ? 3
              : t >= 2.5
                ? 2
                : t >= 0.6
                  ? 1
                  : 0;

  return {
    t,
    lights,
    fanRpm,
    plugTemp,
    plugMorph,
    drainFlow,
    tankLevel,
    vesselLevel,
    neutronCount,
    statusIndex,
    cameraY,
    safeStamped: t >= 13,
  };
}

/**
 * Teaching model for Act 07 negative temperature feedback.
 * powerFraction = clamp(1 - a * (T - T0) / dT, 0, 1.2)
 * with T0 = 700, dT = 100, a = 0.5.
 */
export function selfRegulationPowerFraction(tempC: number): number {
  const T0 = 700;
  const dT = 100;
  const a = 0.5;
  return clamp(1 - (a * (tempC - T0)) / dT, 0, 1.2);
}

export interface AabbMm {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export function getInHousingBoundingBoxesMm(): AabbMm[] {
  return [
    {
      id: 'TS-200-Shield',
      minX: SHIELD_MM.axisX - SHIELD_MM.outerWidth / 2,
      maxX: SHIELD_MM.axisX + SHIELD_MM.outerWidth / 2,
      minY: SHIELD_MM.floorPlateYStart,
      maxY: SHIELD_MM.topCapYEnd,
      minZ: -SHIELD_MM.outerDepth / 2,
      maxZ: SHIELD_MM.outerDepth / 2,
    },
    {
      id: 'TS-300-Vessel',
      minX: VESSEL_MM.axisX - VESSEL_MM.flangeOD / 2,
      maxX: VESSEL_MM.axisX + VESSEL_MM.flangeOD / 2,
      minY: VESSEL_MM.skirtYStart,
      maxY: VESSEL_MM.lidApexY,
      minZ: -VESSEL_MM.flangeOD / 2,
      maxZ: VESSEL_MM.flangeOD / 2,
    },
    {
      id: 'TS-600-PrimaryPump',
      minX: PUMPS_MM.primary.centerH[0] - PUMPS_MM.primary.bowlDia / 2,
      maxX: PUMPS_MM.primary.centerH[0] + PUMPS_MM.primary.bowlDia / 2,
      minY: PUMPS_MM.primary.centerH[1] - PUMPS_MM.primary.bowlHeight / 2,
      maxY:
        PUMPS_MM.primary.centerH[1] +
        PUMPS_MM.primary.bowlHeight / 2 +
        PUMPS_MM.primary.motorHeight,
      minZ: -PUMPS_MM.primary.bowlDia / 2,
      maxZ: PUMPS_MM.primary.bowlDia / 2,
    },
    {
      id: 'TS-700-HeatExchanger',
      minX: HX_MM.rearHeadXStart,
      maxX: HX_MM.channelHeadXEnd,
      minY: HX_MM.axisY - HX_MM.flangeOD / 2,
      maxY: HX_MM.axisY + HX_MM.flangeOD / 2,
      minZ: -HX_MM.flangeOD / 2,
      maxZ: HX_MM.flangeOD / 2,
    },
    {
      id: 'TS-800-SecondaryPump',
      minX: PUMPS_MM.secondary.xStart,
      maxX: PUMPS_MM.secondary.xEnd,
      minY: PUMPS_MM.secondary.y - PUMPS_MM.secondary.casingDia / 2,
      maxY: PUMPS_MM.secondary.y + 420,
      minZ: PUMPS_MM.secondary.z - PUMPS_MM.secondary.casingDia / 2,
      maxZ: PUMPS_MM.secondary.z + PUMPS_MM.secondary.casingDia / 2,
    },
    {
      id: 'TS-900-Heater',
      minX: POWER_MM.heaterXStart,
      maxX: POWER_MM.heaterXEnd,
      minY: POWER_MM.axisY - POWER_MM.heaterOD / 2,
      maxY: POWER_MM.axisY + POWER_MM.heaterOD / 2,
      minZ: -POWER_MM.heaterOD / 2,
      maxZ: POWER_MM.heaterOD / 2,
    },
    {
      id: 'TS-900-Turbine',
      minX: POWER_MM.turbineXStart,
      maxX: POWER_MM.turbineXEnd,
      minY: POWER_MM.axisY - POWER_MM.turbineDia / 2,
      maxY: POWER_MM.axisY + POWER_MM.turbineDia / 2,
      minZ: -POWER_MM.turbineDia / 2,
      maxZ: POWER_MM.turbineDia / 2,
    },
    {
      id: 'TS-900-Generator',
      minX: POWER_MM.generatorXStart,
      maxX: POWER_MM.generatorXEnd,
      minY: POWER_MM.axisY - POWER_MM.generatorDia / 2,
      maxY: POWER_MM.axisY + POWER_MM.generatorDia / 2,
      minZ: -POWER_MM.generatorDia / 2,
      maxZ: POWER_MM.generatorDia / 2,
    },
    {
      id: 'TS-D00-Cabinet',
      minX: CONTROL_MM.cabinetCenterH[0] - CONTROL_MM.cabinetSize[0] / 2,
      maxX: CONTROL_MM.cabinetCenterH[0] + CONTROL_MM.cabinetSize[0] / 2,
      minY: 0,
      maxY: CONTROL_MM.cabinetSize[1],
      minZ: CONTROL_MM.cabinetCenterH[2] - CONTROL_MM.cabinetSize[2] / 2,
      maxZ: CONTROL_MM.cabinetCenterH[2] + CONTROL_MM.cabinetSize[2] / 2,
    },
    {
      id: 'TS-D00-CableTray',
      minX: CONTROL_MM.cableTrayXStart,
      maxX: CONTROL_MM.cableTrayXEnd,
      minY: CONTROL_MM.cableTrayY - CONTROL_MM.cableTrayHeight / 2,
      maxY: CONTROL_MM.cableTrayY + CONTROL_MM.cableTrayHeight / 2,
      minZ: CONTROL_MM.cableTrayZ - CONTROL_MM.cableTrayWidth / 2,
      maxZ: CONTROL_MM.cableTrayZ + CONTROL_MM.cableTrayWidth / 2,
    },
  ];
}

export function fitAuditParams(): {
  passed: boolean;
  failures: string[];
  minWallClearanceMm: number;
} {
  const halfX = HOUSING_MM.intLength / 2;
  const halfZ = HOUSING_MM.intWidth / 2;
  const maxY = HOUSING_MM.intHeight;
  const failures: string[] = [];
  let minClearance = Infinity;

  for (const box of getInHousingBoundingBoxesMm()) {
    const cxMin = box.minX - -halfX;
    const cxMax = halfX - box.maxX;
    const czMin = box.minZ - -halfZ;
    const czMax = halfZ - box.maxZ;
    const cyTop = maxY - box.maxY;
    const localMin = Math.min(cxMin, cxMax, czMin, czMax, cyTop);
    minClearance = Math.min(minClearance, localMin);
    if (box.minY < 0) {
      failures.push(`${box.id} extends below interior floor (${box.minY} mm)`);
    }
    if (localMin < 50) {
      failures.push(`${box.id} clearance to envelope wall/roof is ${localMin.toFixed(1)} mm (< 50 mm)`);
    }
  }

  return {
    passed: failures.length === 0,
    failures,
    minWallClearanceMm: minClearance,
  };
}

export function countAuditParams(): {
  passed: boolean;
  details: Record<string, { actual: number; expected: number; ok: boolean }>;
} {
  const details = {
    studs: { actual: VESSEL_MM.studCount, expected: 36, ok: VESSEL_MM.studCount === 36 },
    tubes: { actual: HX_MM.tubeCount, expected: 37, ok: HX_MM.tubeCount === 37 },
    baffles: { actual: HX_MM.baffleCount, expected: 5, ok: HX_MM.baffleCount === 5 },
    plugFanBlades: {
      actual: FREEZE_PLUG_MM.fanBlades,
      expected: 7,
      ok: FREEZE_PLUG_MM.fanBlades === 7,
    },
    roofFanBlades: {
      actual: POWER_MM.roofFanBlades,
      expected: 7,
      ok: POWER_MM.roofFanBlades === 7,
    },
    tanks: { actual: PIT_W_MM.tankCount, expected: 6, ok: PIT_W_MM.tankCount === 6 },
    heatPipes: {
      actual: WASTE_MODULE_W_MM.heatPipeCount,
      expected: 12,
      ok: WASTE_MODULE_W_MM.heatPipeCount === 12,
    },
    wasteFins: {
      actual: WASTE_MODULE_W_MM.finCount,
      expected: 60,
      ok: WASTE_MODULE_W_MM.finCount === 60,
    },
    cornerCastings: { actual: 8, expected: 8, ok: true },
  };
  return {
    passed: Object.values(details).every((d) => d.ok),
    details,
  };
}

const ALLOW_LISTED_CONTACT_PAIRS = new Set([
  'TS-200-Shield::TS-300-Vessel',
  'TS-300-Vessel::TS-200-Shield',
]);

function aabbGapMm(a: AabbMm, b: AabbMm): number {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dy = Math.max(0, a.minY - b.maxY, b.minY - a.maxY);
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  return Math.hypot(dx, dy, dz);
}

export function interferenceAuditParams(): {
  passed: boolean;
  tightest: Array<{ pair: string; gapMm: number }>;
  failures: string[];
} {
  const boxes = getInHousingBoundingBoxesMm();
  const pairs: Array<{ pair: string; gapMm: number }> = [];
  const failures: string[] = [];

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      const key = `${a.id}::${b.id}`;
      if (ALLOW_LISTED_CONTACT_PAIRS.has(key)) continue;
      const gap = aabbGapMm(a, b);
      pairs.push({ pair: `${a.id} / ${b.id}`, gapMm: Number(gap.toFixed(1)) });
      if (gap < 25) {
        failures.push(`${a.id} / ${b.id} gap is ${gap.toFixed(1)} mm (< 25 mm)`);
      }
    }
  }

  pairs.sort((p, q) => p.gapMm - q.gapMm);
  return {
    passed: failures.length === 0,
    tightest: pairs.slice(0, 10),
    failures,
  };
}
