import { BUILD_DATE } from '../content/config';
import {
  CONTROL_MM,
  FREEZE_PLUG_MM,
  HOUSING_MM,
  HX_MM,
  PART_METADATA,
  PIT_W_MM,
  PLINTH_W_MM,
  POWER_MM,
  PUMPS_MM,
  SHIELD_MM,
  SITE_W_MM,
  VESSEL_MM,
  WASTE_MODULE_W_MM,
  ZONES_H_MM,
} from '../model/params';

export interface CadDimensionItem {
  readonly id: string;
  readonly label: string;
  readonly valueMm: number;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly offset: number; // perpendicular offset in sheet mm
}

export interface CadBalloonItem {
  readonly number: string;
  readonly partNo: string;
  readonly x: number;
  readonly y: number;
  readonly tx: number;
  readonly ty: number;
}

export interface CadElement {
  readonly kind: 'rect' | 'circle' | 'line' | 'polyline' | 'path' | 'text';
  readonly layer: 'visible' | 'narrow' | 'center' | 'hidden' | 'hatch';
  readonly hatch?: 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6' | 'H7' | 'H8';
  readonly x?: number;
  readonly y?: number;
  readonly w?: number;
  readonly h?: number;
  readonly cx?: number;
  readonly cy?: number;
  readonly r?: number;
  readonly x1?: number;
  readonly y1?: number;
  readonly x2?: number;
  readonly y2?: number;
  readonly d?: string;
  readonly points?: string;
  readonly text?: string;
  readonly fontSize?: number;
}

export interface CadSheetSpec {
  readonly number: number;
  readonly dwgNo: string;
  readonly title: string;
  readonly scale: string;
  readonly subtitle: string;
  readonly elements: readonly CadElement[];
  readonly dimensions: readonly CadDimensionItem[];
  readonly balloons: readonly CadBalloonItem[];
  readonly notes: readonly string[];
  readonly lineList?: readonly string[];
}

export const GENERAL_NOTES: readonly string[] = [
  '1. ALL VALUES ARE CONCEPT DESIGN VALUES.',
  '2. DIMENSIONS IN MM UNLESS NOTED.',
  '3. TOLERANCES +/- 2 MM AND +/- 0.5 DEG.',
  '4. NOT FOR CONSTRUCTION.',
  '5. COMPONENT SIZES ARE REPRESENTATIVE; NO THERMAL-HYDRAULIC SIZING HAS BEEN DONE.',
  '6. EDGE BREAK 0.5 MM MAX.',
];

// A3 landscape viewBox is 0 0 420 297.
// Drawing area inside ISO 5457 border: x in [25, 405], y in [15, 282] (title block bottom-right 235..410, 237..287).

function fmt(n: number): string {
  return Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(1);
}

function buildSheet01(): CadSheetSpec {
  // Scale 1:100 => 1000 mm = 10 sheet mm.
  const s = 0.01;
  // Top view centered around (165, 92); South elevation baseline Y=0 at sheet y=218.
  const topCx = 165;
  const topCy = 92;
  const elevCx = 165;
  const elevY0 = 218;

  const hLen = HOUSING_MM.extLength * s; // 121.92
  const hWid = HOUSING_MM.extWidth * s; // 24.38
  const hHgt = HOUSING_MM.extHeight * s; // 25.91
  const pLen = PLINTH_W_MM.length * s; // 130
  const pWid = PLINTH_W_MM.width * s; // 30
  const pHgt = PLINTH_W_MM.height * s; // 6
  const pitLen = PIT_W_MM.outerLength * s; // 30
  const pitWid = PIT_W_MM.outerWidth * s; // 20
  const pitX = topCx + PIT_W_MM.centerX * s;

  const tLen = SITE_W_MM.trailerLength * s;
  const tWid = SITE_W_MM.trailerWidth * s;
  const tCy = topCy + SITE_W_MM.trailerCenterW[2] * s;

  const wCx = topCx + WASTE_MODULE_W_MM.centerW[0] * s;
  const wCy = topCy + WASTE_MODULE_W_MM.centerW[2] * s;
  const wLen = WASTE_MODULE_W_MM.padSize[0] * s;
  const wWid = WASTE_MODULE_W_MM.padSize[2] * s;

  const xfCx = topCx + POWER_MM.transformerCenterW[0] * s;
  const xfLen = POWER_MM.transformerSizeW[0] * s;
  const xfWid = POWER_MM.transformerSizeW[2] * s;
  const xfHgt = POWER_MM.transformerSizeW[1] * s;

  const chimX = topCx + PIT_W_MM.chimneyCenterX * s;
  const chimS = PIT_W_MM.chimneySize * s;

  const coolerX = elevCx + POWER_MM.roofCoolerXStart * s;
  const coolerW = POWER_MM.roofCoolerLength * s;
  const coolerH = (POWER_MM.roofCoolerHeight + POWER_MM.roofCoolerStandoff) * s;

  const roofW_Y = PLINTH_W_MM.height + HOUSING_MM.extHeight; // 3191
  const coolerTopW_Y = roofW_Y + POWER_MM.roofCoolerStandoff + POWER_MM.roofCoolerHeight + 300; // ~4091

  const elements: CadElement[] = [
    // Fence boundary (partial top view)
    {
      kind: 'rect',
      layer: 'center',
      x: topCx - (SITE_W_MM.fenceLength * s) / 2,
      y: topCy - (SITE_W_MM.fenceWidth * s) / 2 + 18,
      w: SITE_W_MM.fenceLength * s,
      h: SITE_W_MM.fenceWidth * s - 22,
    },
    // Top view: Plinth & Housing
    { kind: 'rect', layer: 'narrow', x: topCx - pLen / 2, y: topCy - pWid / 2, w: pLen, h: pWid },
    { kind: 'rect', layer: 'visible', x: topCx - hLen / 2, y: topCy - hWid / 2, w: hLen, h: hWid },
    // Pit outline dashed in top view
    { kind: 'rect', layer: 'hidden', x: pitX - pitLen / 2, y: topCy - pitWid / 2, w: pitLen, h: pitWid },
    // Chimney
    { kind: 'rect', layer: 'visible', x: chimX - chimS / 2, y: topCy - chimS / 2, w: chimS, h: chimS },
    // Waste module
    { kind: 'rect', layer: 'visible', x: wCx - wLen / 2, y: wCy - wWid / 2, w: wLen, h: wWid },
    // Trailer
    { kind: 'rect', layer: 'visible', x: topCx - tLen / 2, y: tCy - tWid / 2, w: tLen, h: tWid },
    // Transformer
    { kind: 'rect', layer: 'visible', x: xfCx - xfLen / 2, y: topCy - xfWid / 2, w: xfLen, h: xfWid },

    // South elevation ground line Y=0
    { kind: 'line', layer: 'center', x1: 35, y1: elevY0, x2: 335, y2: elevY0 },
    // Plinth
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H4',
      x: elevCx - pLen / 2,
      y: elevY0 - pHgt,
      w: pLen,
      h: pHgt,
    },
    // Housing elevation
    {
      kind: 'rect',
      layer: 'visible',
      x: elevCx - hLen / 2,
      y: elevY0 - pHgt - hHgt,
      w: hLen,
      h: hHgt,
    },
    // Roof cooler
    {
      kind: 'rect',
      layer: 'visible',
      x: coolerX,
      y: elevY0 - pHgt - hHgt - coolerH,
      w: coolerW,
      h: POWER_MM.roofCoolerHeight * s,
    },
    // Pit dashed below ground
    {
      kind: 'rect',
      layer: 'hidden',
      x: pitX - pitLen / 2,
      y: elevY0,
      w: pitLen,
      h: Math.abs(PIT_W_MM.yBottom) * s,
    },
    // Chimney elevation
    {
      kind: 'rect',
      layer: 'visible',
      x: chimX - chimS / 2,
      y: elevY0 - PIT_W_MM.chimneyYEnd * s,
      w: chimS,
      h: PIT_W_MM.chimneyYEnd * s,
    },
    // Transformer elevation
    {
      kind: 'rect',
      layer: 'visible',
      x: xfCx - xfLen / 2,
      y: elevY0 - xfHgt,
      w: xfLen,
      h: xfHgt,
    },
    { kind: 'text', layer: 'narrow', x: 42, y: 38, text: 'PLAN VIEW (1:100)', fontSize: 3.4 },
    { kind: 'text', layer: 'narrow', x: 42, y: 162, text: 'SOUTH ELEVATION (1:100)', fontSize: 3.4 },
    { kind: 'text', layer: 'narrow', x: 260, y: elevY0 - roofW_Y * s - 1, text: `EL +${fmt(roofW_Y)} ROOF`, fontSize: 2.8 },
    { kind: 'text', layer: 'narrow', x: 260, y: elevY0 - coolerTopW_Y * s, text: `EL +${fmt(coolerTopW_Y)} COOLER`, fontSize: 2.8 },
    { kind: 'text', layer: 'narrow', x: 260, y: elevY0 - PLINTH_W_MM.height * s, text: `EL +${fmt(PLINTH_W_MM.height)} PLINTH`, fontSize: 2.8 },
    { kind: 'text', layer: 'narrow', x: 260, y: elevY0 - 1, text: 'EL 0 GROUND', fontSize: 2.8 },
  ];

  const dimensions: CadDimensionItem[] = [
    {
      id: 's1-housing-len',
      label: fmt(HOUSING_MM.extLength),
      valueMm: HOUSING_MM.extLength,
      x1: topCx - hLen / 2,
      y1: topCy - hWid / 2,
      x2: topCx + hLen / 2,
      y2: topCy - hWid / 2,
      offset: -12,
    },
    {
      id: 's1-housing-wid',
      label: fmt(HOUSING_MM.extWidth),
      valueMm: HOUSING_MM.extWidth,
      x1: topCx + hLen / 2,
      y1: topCy - hWid / 2,
      x2: topCx + hLen / 2,
      y2: topCy + hWid / 2,
      offset: 10,
    },
    {
      id: 's1-housing-hgt',
      label: fmt(HOUSING_MM.extHeight),
      valueMm: HOUSING_MM.extHeight,
      x1: elevCx - hLen / 2,
      y1: elevY0 - pHgt - hHgt,
      x2: elevCx - hLen / 2,
      y2: elevY0 - pHgt,
      offset: -14,
    },
    {
      id: 's1-plinth-len',
      label: fmt(PLINTH_W_MM.length),
      valueMm: PLINTH_W_MM.length,
      x1: elevCx - pLen / 2,
      y1: elevY0,
      x2: elevCx + pLen / 2,
      y2: elevY0,
      offset: 14,
    },
    {
      id: 's1-plinth-wid',
      label: fmt(PLINTH_W_MM.width),
      valueMm: PLINTH_W_MM.width,
      x1: topCx - pLen / 2,
      y1: topCy - pWid / 2,
      x2: topCx - pLen / 2,
      y2: topCy + pWid / 2,
      offset: -10,
    },
    {
      id: 's1-plinth-hgt',
      label: fmt(PLINTH_W_MM.height),
      valueMm: PLINTH_W_MM.height,
      x1: elevCx + pLen / 2,
      y1: elevY0 - pHgt,
      x2: elevCx + pLen / 2,
      y2: elevY0,
      offset: 10,
    },
    {
      id: 's1-pit-len',
      label: fmt(PIT_W_MM.outerLength),
      valueMm: PIT_W_MM.outerLength,
      x1: pitX - pitLen / 2,
      y1: elevY0 + 25,
      x2: pitX + pitLen / 2,
      y2: elevY0 + 25,
      offset: 9,
    },
    {
      id: 's1-pit-wid',
      label: fmt(PIT_W_MM.outerWidth),
      valueMm: PIT_W_MM.outerWidth,
      x1: pitX - pitLen / 2,
      y1: topCy - pitWid / 2,
      x2: pitX - pitLen / 2,
      y2: topCy + pitWid / 2,
      offset: -8,
    },
  ];

  return {
    number: 1,
    dwgNo: 'TS-DWG-01',
    title: 'GENERAL ARRANGEMENT',
    scale: '1:100',
    subtitle: 'SITE PLAN AND SOUTH ELEVATION',
    elements,
    dimensions,
    balloons: [
      { number: '01', partNo: 'TS-100', x: topCx - 10, y: topCy - 24, tx: topCx - 5, ty: topCy - 6 },
      { number: '11', partNo: 'TS-C00', x: pitX - 24, y: elevY0 + 20, tx: pitX - 10, ty: elevY0 + 12 },
      { number: '12', partNo: 'TS-B00', x: wCx - 16, y: wCy - 14, tx: wCx, ty: wCy },
    ],
    notes: ['MODULE INSTALLED ON CONCRETE PLINTH OVER SUBSURFACE PIT; TRAILER PARKED AT Z +5,500 MM.'],
  };
}

function buildSheet02(): CadSheetSpec {
  // Scale 1:50 => 1000 mm = 20 sheet mm.
  const s = 0.02;
  const cx = 190;
  const yFloorH = 146; // H y=0 at sheet y=146 (so Y=2591 is 94, pit -2500 is 211)
  const hLen = HOUSING_MM.extLength * s; // 243.84
  const hHgt = HOUSING_MM.extHeight * s;

  const vx = cx + VESSEL_MM.axisX * s;
  const vW = VESSEL_MM.od * s;
  const vH = VESSEL_MM.heightApexToApex * s;
  const vTopY = yFloorH - VESSEL_MM.lidApexY * s;

  const shW = SHIELD_MM.outerWidth * s;
  const shH = (SHIELD_MM.topCapYEnd - SHIELD_MM.floorPlateYStart) * s;

  const hxX = cx + HX_MM.rearHeadXStart * s;
  const hxW = HX_MM.totalLength * s;
  const hxY = yFloorH - (HX_MM.axisY + HX_MM.shellOD / 2) * s;

  const elements: CadElement[] = [
    // Housing cut section
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: cx - hLen / 2,
      y: yFloorH + HOUSING_MM.floorStructure * s - hHgt,
      w: hLen,
      h: hHgt,
    },
    {
      kind: 'rect',
      layer: 'visible',
      x: cx - (HOUSING_MM.intLength * s) / 2,
      y: yFloorH - HOUSING_MM.intHeight * s,
      w: HOUSING_MM.intLength * s,
      h: HOUSING_MM.intHeight * s,
    },
    // Shield cell
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H4',
      x: vx - shW / 2,
      y: yFloorH - shH,
      w: shW,
      h: shH,
    },
    // Vessel & HEA liner
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H2',
      x: vx - vW / 2,
      y: vTopY,
      w: vW,
      h: vH,
    },
    // Fuel salt level
    {
      kind: 'rect',
      layer: 'narrow',
      hatch: 'H8',
      x: vx - (VESSEL_MM.linerID * s) / 2,
      y: yFloorH - VESSEL_MM.saltFreeSurfaceY * s,
      w: VESSEL_MM.linerID * s,
      h: (VESSEL_MM.saltFreeSurfaceY - VESSEL_MM.bottomApexY) * s,
    },
    // Freeze plug & drain down to pit
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H7',
      x: vx - (FREEZE_PLUG_MM.plugDia * s) / 2,
      y: yFloorH - FREEZE_PLUG_MM.plugYEnd * s,
      w: FREEZE_PLUG_MM.plugDia * s,
      h: FREEZE_PLUG_MM.plugHeight * s,
    },
    {
      kind: 'line',
      layer: 'visible',
      x1: vx,
      y1: yFloorH - VESSEL_MM.bottomApexY * s,
      x2: vx,
      y2: yFloorH + (750 + Math.abs(PIT_W_MM.manifoldY)) * s,
    },
    // Primary pump
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: cx + (PUMPS_MM.primary.centerH[0] - PUMPS_MM.primary.bowlDia / 2) * s,
      y: yFloorH - (PUMPS_MM.primary.centerH[1] + PUMPS_MM.primary.bowlHeight / 2) * s,
      w: PUMPS_MM.primary.bowlDia * s,
      h: PUMPS_MM.primary.bowlHeight * s,
    },
    // Heat exchanger
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: hxX,
      y: hxY,
      w: hxW,
      h: HX_MM.shellOD * s,
    },
    // Secondary pump
    {
      kind: 'rect',
      layer: 'visible',
      x: cx + PUMPS_MM.secondary.xStart * s,
      y: yFloorH - (PUMPS_MM.secondary.y + PUMPS_MM.secondary.casingDia / 2) * s,
      w: (PUMPS_MM.secondary.xEnd - PUMPS_MM.secondary.xStart) * s,
      h: PUMPS_MM.secondary.casingDia * s,
    },
    // Power conversion: heater, turbine, generator
    {
      kind: 'rect',
      layer: 'visible',
      x: cx + POWER_MM.heaterXStart * s,
      y: yFloorH - (POWER_MM.axisY + POWER_MM.heaterOD / 2) * s,
      w: POWER_MM.heaterLength * s,
      h: POWER_MM.heaterOD * s,
    },
    {
      kind: 'rect',
      layer: 'visible',
      x: cx + POWER_MM.turbineXStart * s,
      y: yFloorH - (POWER_MM.axisY + POWER_MM.turbineDia / 2) * s,
      w: POWER_MM.turbineLength * s,
      h: POWER_MM.turbineDia * s,
    },
    {
      kind: 'rect',
      layer: 'visible',
      x: cx + POWER_MM.generatorXStart * s,
      y: yFloorH - (POWER_MM.axisY + POWER_MM.generatorDia / 2) * s,
      w: POWER_MM.generatorLength * s,
      h: POWER_MM.generatorDia * s,
    },
    // Control cabinet
    {
      kind: 'rect',
      layer: 'visible',
      x: cx + (CONTROL_MM.cabinetCenterH[0] - CONTROL_MM.cabinetSize[0] / 2) * s,
      y: yFloorH - CONTROL_MM.cabinetSize[1] * s,
      w: CONTROL_MM.cabinetSize[0] * s,
      h: CONTROL_MM.cabinetSize[1] * s,
    },
    // Pit & 3 tanks in section
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H4',
      x: vx - (PIT_W_MM.outerLength * s) / 2,
      y: yFloorH + 750 * s,
      w: PIT_W_MM.outerLength * s,
      h: Math.abs(PIT_W_MM.yBottom) * s,
    },
    ...PIT_W_MM.tankXOffsets.map(
      (ox): CadElement => ({
        kind: 'rect',
        layer: 'visible',
        hatch: 'H1',
        x: vx + (ox - PIT_W_MM.tankDia / 2) * s,
        y: yFloorH + (750 - PIT_W_MM.tankYEnd) * s,
        w: PIT_W_MM.tankDia * s,
        h: PIT_W_MM.tankHeight * s,
      }),
    ),
    // Vessel centreline
    {
      kind: 'line',
      layer: 'center',
      x1: vx,
      y1: 72,
      x2: vx,
      y2: yFloorH + 70,
    },
  ];

  const dimensions: CadDimensionItem[] = [
    ...ZONES_H_MM.map((z) => ({
      id: `s2-zone-${z.id}`,
      label: fmt(z.length),
      valueMm: z.length,
      x1: cx + z.xMin * s,
      y1: yFloorH - HOUSING_MM.intHeight * s,
      x2: cx + z.xMax * s,
      y2: yFloorH - HOUSING_MM.intHeight * s,
      offset: -14,
    })),
    {
      id: 's2-vessel-axis',
      label: `AXIS X ${fmt(VESSEL_MM.axisX)}`,
      valueMm: Math.abs(VESSEL_MM.axisX),
      x1: vx,
      y1: yFloorH,
      x2: cx,
      y2: yFloorH,
      offset: -22,
    },
  ];

  const balloons: CadBalloonItem[] = PART_METADATA.slice(0, 11).map((p, idx) => ({
    number: String(p.index).padStart(2, '0'),
    partNo: p.partNo,
    x: 52 + idx * 24,
    y: 44,
    tx: cx + p.focusH_mm[0] * s,
    ty: p.partNo === 'TS-C00' ? yFloorH + 34 : yFloorH - Math.max(200, p.focusH_mm[1]) * s,
  }));

  return {
    number: 2,
    dwgNo: 'TS-DWG-02',
    title: 'LONGITUDINAL SECTION A-A',
    scale: '1:50',
    subtitle: 'SECTION AT Z = 0 SHOWING SIX ZONES AND DRAIN PIT',
    elements,
    dimensions,
    balloons,
    notes: ['SECTION PLANE Z = 0 THROUGH VESSEL AXIS X -4,815 MM AND PIT MANIFOLD.'],
  };
}

function buildSheet03(): CadSheetSpec {
  // Scale 1:25 => 1000 mm = 40 sheet mm.
  const s = 0.04;
  const cx = 195;
  const yFloorH = 148;

  const hW = HOUSING_MM.extWidth * s;
  const hH = HOUSING_MM.extHeight * s;
  const shW = SHIELD_MM.outerWidth * s;
  const shH = (SHIELD_MM.topCapYEnd - SHIELD_MM.floorPlateYStart) * s;
  const shWall = SHIELD_MM.totalThickness * s;

  const vW = VESSEL_MM.od * s;
  const vH = VESSEL_MM.heightApexToApex * s;
  const vTopY = yFloorH - VESSEL_MM.lidApexY * s;

  const pitW = PIT_W_MM.outerWidth * s;
  const pitD = Math.abs(PIT_W_MM.yBottom) * s;

  const elements: CadElement[] = [
    // Housing section
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: cx - hW / 2,
      y: yFloorH + HOUSING_MM.floorStructure * s - hH,
      w: hW,
      h: hH,
    },
    {
      kind: 'rect',
      layer: 'visible',
      x: cx - (HOUSING_MM.intWidth * s) / 2,
      y: yFloorH - HOUSING_MM.intHeight * s,
      w: HOUSING_MM.intWidth * s,
      h: HOUSING_MM.intHeight * s,
    },
    // Shield outer + inner
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H4',
      x: cx - shW / 2,
      y: yFloorH - shH,
      w: shW,
      h: shH,
    },
    {
      kind: 'rect',
      layer: 'visible',
      x: cx - shW / 2 + shWall,
      y: yFloorH - SHIELD_MM.yEnd * s,
      w: shW - 2 * shWall,
      h: (SHIELD_MM.yEnd - SHIELD_MM.yStart) * s,
    },
    // Vessel & skirt
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: cx - vW / 2,
      y: yFloorH - VESSEL_MM.skirtYEnd * s,
      w: vW,
      h: (VESSEL_MM.skirtYEnd - VESSEL_MM.skirtYStart) * s,
    },
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H2',
      x: cx - vW / 2,
      y: vTopY,
      w: vW,
      h: vH,
    },
    // Plinth
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H4',
      x: cx - (PLINTH_W_MM.width * s) / 2,
      y: yFloorH + HOUSING_MM.floorStructure * s,
      w: PLINTH_W_MM.width * s,
      h: PLINTH_W_MM.height * s,
    },
    // Pit & 2 tanks at z +/-400
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H4',
      x: cx - pitW / 2,
      y: yFloorH + 750 * s,
      w: pitW,
      h: pitD,
    },
    ...PIT_W_MM.tankZOffsets.map(
      (oz): CadElement => ({
        kind: 'rect',
        layer: 'visible',
        hatch: 'H1',
        x: cx + (oz - PIT_W_MM.tankDia / 2) * s,
        y: yFloorH + (750 - PIT_W_MM.tankYEnd) * s,
        w: PIT_W_MM.tankDia * s,
        h: PIT_W_MM.tankHeight * s,
      }),
    ),
    { kind: 'line', layer: 'center', x1: cx, y1: 35, x2: cx, y2: 265 },
  ];

  const dimensions: CadDimensionItem[] = [
    {
      id: 's3-shield-outer',
      label: fmt(SHIELD_MM.outerWidth),
      valueMm: SHIELD_MM.outerWidth,
      x1: cx - shW / 2,
      y1: yFloorH - shH,
      x2: cx + shW / 2,
      y2: yFloorH - shH,
      offset: -16,
    },
    {
      id: 's3-vessel-od',
      label: `DIA ${fmt(VESSEL_MM.od)}`,
      valueMm: VESSEL_MM.od,
      x1: cx - vW / 2,
      y1: yFloorH - 1250 * s,
      x2: cx + vW / 2,
      y2: yFloorH - 1250 * s,
      offset: -24,
    },
    {
      id: 's3-tank-gap',
      label: fmt(PIT_W_MM.tankSurfaceGap),
      valueMm: PIT_W_MM.tankSurfaceGap,
      x1: cx + (-400 + PIT_W_MM.tankDia / 2) * s,
      y1: yFloorH + (750 + 1350) * s,
      x2: cx + (400 - PIT_W_MM.tankDia / 2) * s,
      y2: yFloorH + (750 + 1350) * s,
      offset: 12,
    },
    {
      id: 's3-pit-width',
      label: fmt(PIT_W_MM.outerWidth),
      valueMm: PIT_W_MM.outerWidth,
      x1: cx - pitW / 2,
      y1: yFloorH + 750 * s + pitD,
      x2: cx + pitW / 2,
      y2: yFloorH + 750 * s + pitD,
      offset: 12,
    },
    {
      id: 's3-pit-depth',
      label: fmt(Math.abs(PIT_W_MM.yBottom)),
      valueMm: Math.abs(PIT_W_MM.yBottom),
      x1: cx + pitW / 2,
      y1: yFloorH + 750 * s,
      x2: cx + pitW / 2,
      y2: yFloorH + 750 * s + pitD,
      offset: 16,
    },
  ];

  return {
    number: 3,
    dwgNo: 'TS-DWG-03',
    title: 'TRANSVERSE SECTION B-B',
    scale: '1:25',
    subtitle: 'THROUGH VESSEL AXIS X = -4,815 MM',
    elements,
    dimensions,
    balloons: [
      { number: '02', partNo: 'TS-200', x: 75, y: 80, tx: cx - shW / 2 + 4, ty: 100 },
      { number: '03', partNo: 'TS-300', x: 75, y: 112, tx: cx - vW / 2, ty: 112 },
      { number: '11', partNo: 'TS-C00', x: 75, y: 220, tx: cx - 400 * s, ty: 220 },
    ],
    notes: ['SHIELD LAYERS: GAP 100 MM, INNER STEEL 50 MM, DENSE CONCRETE 200 MM, OUTER STEEL 50 MM.'],
  };
}

function buildSheet04(): CadSheetSpec {
  // Left: Freeze plug detail (1:5 => 100 mm = 20 sheet mm)
  const sf = 0.2;
  const fCx = 95;
  const fYBase = 165;
  const plugW = FREEZE_PLUG_MM.plugDia * sf;
  const plugH = FREEZE_PLUG_MM.plugHeight * sf;
  const jacketW = FREEZE_PLUG_MM.finOD * sf;
  const jacketH = FREEZE_PLUG_MM.jacketHeight * sf;
  const fanCx = fCx + 76;
  const fanR = (FREEZE_PLUG_MM.fanDia * sf) / 2;

  // Right: Lid flange plan (1:10 => 1000 mm = 100 sheet mm)
  const sl = 0.1;
  const lCx = 295;
  const lCy = 118;
  const flOutR = (VESSEL_MM.flangeOD * sl) / 2;
  const flInR = (VESSEL_MM.flangeID * sl) / 2;
  const boltR = (VESSEL_MM.studCircleDia * sl) / 2;

  const studCircles: CadElement[] = Array.from({ length: VESSEL_MM.studCount }, (_, i) => {
    const a = (i * VESSEL_MM.studSpacingDeg * Math.PI) / 180;
    return {
      kind: 'circle',
      layer: 'visible',
      cx: lCx + Math.cos(a) * boltR,
      cy: lCy + Math.sin(a) * boltR,
      r: (VESSEL_MM.studDia * sl) / 2,
    };
  });

  const elements: CadElement[] = [
    // Freeze plug pipe & salt plug & jacket
    {
      kind: 'rect',
      layer: 'visible',
      x: fCx - (FREEZE_PLUG_MM.drainPipeOD * sf) / 2,
      y: fYBase - plugH - 22,
      w: FREEZE_PLUG_MM.drainPipeOD * sf,
      h: plugH + 44,
    },
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H7',
      x: fCx - plugW / 2,
      y: fYBase - plugH,
      w: plugW,
      h: plugH,
    },
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: fCx - jacketW / 2,
      y: fYBase - jacketH + 4,
      w: jacketW,
      h: jacketH,
    },
    // Fan housing
    {
      kind: 'circle',
      layer: 'visible',
      cx: fanCx,
      cy: fYBase - plugH / 2,
      r: fanR,
    },
    {
      kind: 'circle',
      layer: 'narrow',
      cx: fanCx,
      cy: fYBase - plugH / 2,
      r: (FREEZE_PLUG_MM.fanHubDia * sf) / 2,
    },
    // Lid flange plan
    { kind: 'circle', layer: 'visible', cx: lCx, cy: lCy, r: flOutR },
    { kind: 'circle', layer: 'visible', cx: lCx, cy: lCy, r: flInR },
    { kind: 'circle', layer: 'center', cx: lCx, cy: lCy, r: boltR },
    ...studCircles,
    // Flange cross-section underneath
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: lCx - flOutR,
      y: 210,
      w: flOutR - flInR,
      h: VESSEL_MM.flangeThickness * sl * 2,
    },
    {
      kind: 'rect',
      layer: 'visible',
      hatch: 'H1',
      x: lCx + flInR,
      y: 210,
      w: flOutR - flInR,
      h: VESSEL_MM.flangeThickness * sl * 2,
    },
    { kind: 'text', layer: 'narrow', x: 40, y: 40, text: 'DETAIL A: FREEZE PLUG (1:5)', fontSize: 3.4 },
    { kind: 'text', layer: 'narrow', x: 225, y: 36, text: 'DETAIL B: LID FLANGE 36 STUDS (1:10)', fontSize: 3.4 },
  ];

  const dimensions: CadDimensionItem[] = [
    {
      id: 's4-plug-dia',
      label: `DIA ${fmt(FREEZE_PLUG_MM.plugDia)}`,
      valueMm: FREEZE_PLUG_MM.plugDia,
      x1: fCx - plugW / 2,
      y1: fYBase - plugH,
      x2: fCx + plugW / 2,
      y2: fYBase - plugH,
      offset: -24,
    },
    {
      id: 's4-plug-hgt',
      label: fmt(FREEZE_PLUG_MM.plugHeight),
      valueMm: FREEZE_PLUG_MM.plugHeight,
      x1: fCx - jacketW / 2,
      y1: fYBase - plugH,
      x2: fCx - jacketW / 2,
      y2: fYBase,
      offset: -14,
    },
    {
      id: 's4-jacket-od',
      label: `DIA ${fmt(FREEZE_PLUG_MM.finOD)}`,
      valueMm: FREEZE_PLUG_MM.finOD,
      x1: fCx - jacketW / 2,
      y1: fYBase,
      x2: fCx + jacketW / 2,
      y2: fYBase,
      offset: 16,
    },
    {
      id: 's4-flange-od',
      label: `DIA ${fmt(VESSEL_MM.flangeOD)}`,
      valueMm: VESSEL_MM.flangeOD,
      x1: lCx - flOutR,
      y1: lCy + flOutR,
      x2: lCx + flOutR,
      y2: lCy + flOutR,
      offset: 10,
    },
    {
      id: 's4-bolt-circle',
      label: `PCD ${fmt(VESSEL_MM.studCircleDia)}`,
      valueMm: VESSEL_MM.studCircleDia,
      x1: lCx - boltR,
      y1: lCy - flOutR,
      x2: lCx + boltR,
      y2: lCy - flOutR,
      offset: -10,
    },
  ];

  return {
    number: 4,
    dwgNo: 'TS-DWG-04',
    title: 'DETAILS: FREEZE PLUG & FLANGE',
    scale: '1:5 / 1:10',
    subtitle: 'FAN-HELD SALT PLUG AND 36-STUD BOLT CIRCLE',
    elements,
    dimensions,
    balloons: [
      { number: '10', partNo: 'TS-A00', x: 48, y: 74, tx: fCx - 6, ty: fYBase - plugH / 2 },
      { number: '03', partNo: 'TS-300', x: 222, y: 65, tx: lCx - flOutR, ty: lCy },
    ],
    notes: [
      '36 STUDS M30 x 260 ON DIA 1,420 MM BOLT CIRCLE AT 10 DEG SPACING; 24 RADIAL JACKET FINS; 7-BLADE FAN DIA 300 MM.',
    ],
  };
}

function buildSheet05(): CadSheetSpec {
  // Exchanger elevation 1:20 (1000 mm = 50 sheet mm) at top-left
  const s = 0.05;
  const x0 = 50;
  const y0 = 96;
  const len = HX_MM.totalLength * s; // 150
  const tsSpan = HX_MM.tubesheetSpan * s; // 120
  const rHead = 300 * s;
  const shellH = HX_MM.shellOD * s;

  // Tubesheet 1:2 (100 mm = 50 sheet mm) bottom-left
  const st = 0.5;
  const tsCx = 105;
  const tsCy = 205;
  const tubeR = (HX_MM.tubeOD * st) / 2;
  const pitch = HX_MM.tubePitch * st;

  const tubePositions: Array<[number, number]> = [[0, 0]];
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
        tubePositions.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
      }
    }
  }

  const elements: CadElement[] = [
    // HX elevation
    { kind: 'rect', layer: 'visible', hatch: 'H1', x: x0, y: y0 - shellH / 2, w: len, h: shellH },
    { kind: 'line', layer: 'center', x1: x0 - 8, y1: y0, x2: x0 + len + 8, y2: y0 },
    ...HX_MM.baffleXs.map(
      (bx): CadElement => ({
        kind: 'line',
        layer: 'narrow',
        x1: x0 + (bx - HX_MM.rearHeadXStart) * s,
        y1: y0 - shellH / 2,
        x2: x0 + (bx - HX_MM.rearHeadXStart) * s,
        y2: y0 + shellH / 2,
      }),
    ),
    {
      kind: 'line',
      layer: 'narrow',
      x1: x0 + rHead,
      y1: y0 - shellH / 2 - 4,
      x2: x0 + rHead,
      y2: y0 + shellH / 2 + 4,
    },
    {
      kind: 'line',
      layer: 'narrow',
      x1: x0 + rHead + tsSpan,
      y1: y0 - shellH / 2 - 4,
      x2: x0 + rHead + tsSpan,
      y2: y0 + shellH / 2 + 4,
    },
    // Tubesheet 1:2
    { kind: 'circle', layer: 'visible', cx: tsCx, cy: tsCy, r: (HX_MM.shellOD * st) / 2 - 4 },
    ...tubePositions.map(
      ([px, py]): CadElement => ({
        kind: 'circle',
        layer: 'narrow',
        cx: tsCx + px,
        cy: tsCy + py,
        r: tubeR * 0.48,
      }),
    ),
    // Piping isometric diagram (bottom-right, NTS)
    { kind: 'polyline', layer: 'visible', points: '235,170 285,152 335,152 355,165' }, // Lane A
    { kind: 'polyline', layer: 'hidden', points: '355,188 285,206 235,206 235,182' }, // Lane B
    { kind: 'polyline', layer: 'visible', points: '275,142 365,142 385,155' }, // Lane C
    { kind: 'polyline', layer: 'hidden', points: '385,180 325,212 275,192' }, // Lane D
    { kind: 'line', layer: 'center', x1: 235, y1: 185, x2: 235, y2: 236 }, // Drain
    { kind: 'text', layer: 'narrow', x: 42, y: 38, text: 'HX SECTION (1:20)', fontSize: 3.4 },
    { kind: 'text', layer: 'narrow', x: 42, y: 146, text: 'TUBESHEET 37 TUBES (1:2)', fontSize: 3.4 },
    { kind: 'text', layer: 'narrow', x: 235, y: 132, text: 'PIPING ISOMETRIC LANES A-D (NTS)', fontSize: 3.4 },
  ];

  const dimensions: CadDimensionItem[] = [
    {
      id: 's5-hx-total',
      label: fmt(HX_MM.totalLength),
      valueMm: HX_MM.totalLength,
      x1: x0,
      y1: y0 - shellH / 2,
      x2: x0 + len,
      y2: y0 - shellH / 2,
      offset: -14,
    },
    {
      id: 's5-hx-span',
      label: fmt(HX_MM.tubesheetSpan),
      valueMm: HX_MM.tubesheetSpan,
      x1: x0 + rHead,
      y1: y0 + shellH / 2,
      x2: x0 + rHead + tsSpan,
      y2: y0 + shellH / 2,
      offset: 12,
    },
    {
      id: 's5-hx-od',
      label: `OD ${fmt(HX_MM.shellOD)}`,
      valueMm: HX_MM.shellOD,
      x1: x0 + len,
      y1: y0 - shellH / 2,
      x2: x0 + len,
      y2: y0 + shellH / 2,
      offset: 14,
    },
    {
      id: 's5-tube-pitch',
      label: fmt(HX_MM.tubePitch),
      valueMm: HX_MM.tubePitch,
      x1: tsCx,
      y1: tsCy,
      x2: tsCx + pitch,
      y2: tsCy,
      offset: -18,
    },
  ];

  return {
    number: 5,
    dwgNo: 'TS-DWG-05',
    title: 'EXCHANGER AND PIPING',
    scale: '1:20 / 1:2 / NTS',
    subtitle: '37-TUBE SHELL-AND-TUBE EXCHANGER AND LANES A-D',
    elements,
    dimensions,
    balloons: [
      { number: '07', partNo: 'TS-700', x: 110, y: 60, tx: 118, ty: y0 - shellH / 2 },
      { number: '08', partNo: 'TS-800', x: 268, y: 122, tx: 295, ty: 142 },
    ],
    notes: ['37 TUBES (OD 25.4 MM, PITCH 38.1 MM) ARE REPRESENTATIVE FOR TEACHING ONLY; 5 BAFFLES AT 25% CUT.'],
    lineList: [
      'P1: C1->C3 DN100 LANE A (HOT FUEL SALT)',
      'P2: C4->C5 DN100 LANE A (HOT FUEL SALT)',
      'P3: C6->C2 DN100 LANE B (RETURN FUEL SALT)',
      'S1: C7->C9 DN80 LANE C (HOT NANOFLUID)',
      'S2: C10->C11 DN80 LANE D (COLD NANOFLUID)',
      'S3: C12->C8 DN80 LANE D (COLD NANOFLUID)',
      `DRAIN: VESSEL N3 -> PIT MANIFOLD DN100 (OD ${HX_MM.shellOD ? FREEZE_PLUG_MM.drainPipeOD : 114.3})`,
    ],
  };
}

export const CAD_SHEETS: readonly CadSheetSpec[] = [
  buildSheet01(),
  buildSheet02(),
  buildSheet03(),
  buildSheet04(),
  buildSheet05(),
];

export const REVISION_ROW = {
  rev: 'A',
  date: BUILD_DATE,
  description: 'FIRST ISSUE',
  by: 'THORISHIELD TEAM',
} as const;
