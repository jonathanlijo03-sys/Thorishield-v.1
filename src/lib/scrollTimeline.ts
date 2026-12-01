import { SCRIPT } from '../content/loadScript';
import { PART_METADATA, mm } from '../model/params';

export interface ActRange {
  readonly index: number; // 1..11, or 12 for outro
  readonly id: string;
  readonly vh: number;
  readonly start: number; // normalized 0..1
  readonly end: number; // normalized 0..1
}

const TOTAL_VH =
  SCRIPT.acts.reduce((sum, act) => sum + act.vh, 0) + SCRIPT.outro.vh;

export const ACT_RANGES: readonly ActRange[] = (() => {
  let cursor = 0;
  const ranges: ActRange[] = SCRIPT.acts.map((act) => {
    const start = cursor / TOTAL_VH;
    cursor += act.vh;
    const end = cursor / TOTAL_VH;
    return { index: act.index, id: act.id, vh: act.vh, start, end };
  });
  ranges.push({
    index: 12,
    id: 'outro',
    vh: SCRIPT.outro.vh,
    start: cursor / TOTAL_VH,
    end: 1,
  });
  return ranges;
})();

export function getActFromProgress(progress: number): {
  actIndex: number;
  localProgress: number;
  tourPart: number;
} {
  const p = Math.min(1, Math.max(0, progress));
  for (const r of ACT_RANGES) {
    if (p <= r.end || r.index === 12) {
      const span = Math.max(1e-6, r.end - r.start);
      const local = Math.min(1, Math.max(0, (p - r.start) / span));
      let tourPart = 1;
      if (r.index === 2) {
        // 720vh = 150 explode, 520 tour at 40 per part, 50 settle
        const tourVh = local * 720;
        if (tourVh <= 150) {
          tourPart = 1;
        } else if (tourVh >= 670) {
          tourPart = 13;
        } else {
          tourPart = Math.min(13, Math.max(1, Math.floor((tourVh - 150) / 40) + 1));
        }
      }
      return { actIndex: r.index, localProgress: local, tourPart };
    }
  }
  return { actIndex: 1, localProgress: 0, tourPart: 1 };
}

export interface CameraTargetState {
  readonly pos: [number, number, number];
  readonly target: [number, number, number];
  readonly fov: number;
}

function lerp3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function getPartFlyCamera(partIndex: number, explodeFactor = 1): CameraTargetState {
  const meta = PART_METADATA[Math.max(0, Math.min(12, partIndex - 1))]!;
  const isWorldPart = meta.partNo === 'TS-C00' || meta.partNo === 'TS-B00';
  const baseTarget: [number, number, number] = isWorldPart
    ? [
        mm(meta.focusH_mm[0] + meta.explodeH_mm[0] * explodeFactor),
        mm(meta.focusH_mm[1] + meta.explodeH_mm[1] * explodeFactor),
        mm(meta.focusH_mm[2] + meta.explodeH_mm[2] * explodeFactor),
      ]
    : [
        mm(meta.focusH_mm[0] + meta.explodeH_mm[0] * explodeFactor),
        mm(meta.focusH_mm[1] + 750 + meta.explodeH_mm[1] * explodeFactor),
        mm(meta.focusH_mm[2] + meta.explodeH_mm[2] * explodeFactor),
      ];

  const diagM = mm(meta.bboxDiag_mm);
  const dist = Math.max(1.4, Math.min(16, 1.4 * diagM));
  const az = (35 * Math.PI) / 180;
  const el = (18 * Math.PI) / 180;
  const x = baseTarget[0] + dist * Math.cos(el) * Math.sin(az);
  const y = Math.max(-2.6, baseTarget[1] + dist * Math.sin(el));
  const z = baseTarget[2] + dist * Math.cos(el) * Math.cos(az);
  return { pos: [x, y, z], target: baseTarget, fov: 34 };
}

export function computeActCamera(
  actIndex: number,
  localProgress: number,
  tourPart: number,
  cutPowerCameraY?: number,
): CameraTargetState {
  switch (actIndex) {
    case 1: {
      // At scroll 60..100% transition from Hero to Act 02 start
      const heroPos: [number, number, number] = [-13, 3.4, 13.5];
      const heroTarget: [number, number, number] = [0, 2.0, 0.5];
      const act2Pos: [number, number, number] = [-8.5, 5.5, 10.5];
      const act2Target: [number, number, number] = [-1, 2.0, 0];
      if (localProgress <= 0.6) {
        return { pos: heroPos, target: heroTarget, fov: 30 };
      }
      const t = (localProgress - 0.6) / 0.4;
      const s = t * t * (3 - 2 * t);
      return {
        pos: lerp3(heroPos, act2Pos, s),
        target: lerp3(heroTarget, act2Target, s),
        fov: 30 + 4 * s,
      };
    }
    case 2: {
      const vh = localProgress * 720;
      const startCam: CameraTargetState = {
        pos: [-8.5, 5.5, 10.5],
        target: [-1, 2.0, 0],
        fov: 34,
      };
      if (vh <= 150) {
        return startCam;
      }
      if (vh >= 670) {
        const settleT = (vh - 670) / 50;
        const lastCam = getPartFlyCamera(13, 1);
        return {
          pos: lerp3(lastCam.pos, startCam.pos, settleT),
          target: lerp3(lastCam.target, startCam.target, settleT),
          fov: 34,
        };
      }
      return getPartFlyCamera(tourPart, 1);
    }
    case 3:
    case 4:
    case 6:
    case 7:
      // Ghost of machine behind carbon panels
      return { pos: [-9.5, 3.2, 11.5], target: [0, 1.5, 0], fov: 34 };
    case 5: {
      // Travel along lanes from (-6, 3.0, 8) to (4, 3.0, 8), target at y 1.4
      const x = -6 + 10 * localProgress;
      return { pos: [x, 3.0, 8.0], target: [x * 0.65, 1.4, 0], fov: 34 };
    }
    case 8: {
      const y = cutPowerCameraY ?? 1.6;
      return { pos: [-9.2, y, 7.4], target: [-4.8, y - 1.0, 0], fov: 36 };
    }
    case 9:
      return { pos: [-4.8, 2.2, 5.6], target: [-4.8, 1.4, 0], fov: 32 };
    case 10:
    case 11:
    case 12:
    default:
      return { pos: [11.0, 4.2, 12.0], target: [0, 1.5, 0], fov: 32 };
  }
}
