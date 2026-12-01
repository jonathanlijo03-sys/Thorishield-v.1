export const MM_TO_M = 0.001;

export function mm(valueMm: number): number {
  return valueMm * MM_TO_M;
}

export type FrameVec3Mm = readonly [number, number, number];

export const FRAME_ORIGIN_W_MM: FrameVec3Mm = [0, 750, 0];

export function hToW(hMm: FrameVec3Mm): [number, number, number] {
  return [
    mm(hMm[0] + FRAME_ORIGIN_W_MM[0]),
    mm(hMm[1] + FRAME_ORIGIN_W_MM[1]),
    mm(hMm[2] + FRAME_ORIGIN_W_MM[2]),
  ];
}

export function wToH(wMm: FrameVec3Mm): [number, number, number] {
  return [
    mm(wMm[0] - FRAME_ORIGIN_W_MM[0]),
    mm(wMm[1] - FRAME_ORIGIN_W_MM[1]),
    mm(wMm[2] - FRAME_ORIGIN_W_MM[2]),
  ];
}

export interface PartMetadata {
  readonly index: number;
  readonly partNo: string;
  readonly name: string;
  readonly assembly: string;
  readonly materialId: string;
  readonly explodeH_mm: FrameVec3Mm;
  readonly focusH_mm: FrameVec3Mm;
  readonly bboxDiag_mm: number;
}

export const HOUSING_MM = {
  extLength: 12192,
  extWidth: 2438,
  extHeight: 2591,
  intLength: 12030,
  intWidth: 2352,
  intHeight: 2393,
  floorStructure: 150,
  roofThickness: 48,
  cornerCasting: [178, 162, 118] as const,
  corrugationPitch: 100,
  corrugationDepth: 36,
  corrugationCrest: 28,
  corrugationValley: 28,
  corrugationCount: 122,
  doorLeaves: 2,
  lockingRods: 4,
  lockingRodDia: 38,
  hinges: 8,
} as const;

export const PLINTH_W_MM = {
  length: 13000,
  width: 3000,
  height: 600,
  center: [0, 300, 0] as FrameVec3Mm,
  chamfer: 50,
  openingDia: 600,
  openingX: -4815,
} as const;

export const ZONES_H_MM = [
  { id: 'vessel-cell', label: 'VESSEL CELL', xMin: -6015, xMax: -3615, length: 2400 },
  { id: 'primary-pump', label: 'PRIMARY PUMP', xMin: -3615, xMax: -2415, length: 1200 },
  { id: 'heat-exchanger', label: 'HEAT EXCHANGER', xMin: -2415, xMax: 585, length: 3000 },
  { id: 'secondary-pump', label: 'SECONDARY PUMP', xMin: 585, xMax: 1485, length: 900 },
  { id: 'power-conversion', label: 'POWER CONVERSION', xMin: 1485, xMax: 5085, length: 3600 },
  { id: 'control-door', label: 'CONTROL & DOOR', xMin: 5085, xMax: 6015, length: 930 },
] as const;

export const SHIELD_MM = {
  axisX: -4815,
  axisZ: 0,
  gap: 100,
  innerSteel: 50,
  denseConcrete: 200,
  outerSteel: 50,
  totalThickness: 300,
  outerWidth: 2100,
  outerDepth: 2100,
  yStart: 50,
  yEnd: 2160,
  floorPlateYStart: 0,
  floorPlateYEnd: 50,
  topCapYStart: 2160,
  topCapYEnd: 2310,
  topCapSteelBottom: 50,
  topCapConcrete: 50,
  topCapSteelTop: 50,
} as const;

export const VESSEL_MM = {
  axisX: -4815,
  axisZ: 0,
  od: 1300,
  wall: 20,
  bottomApexY: 480,
  bottomTangentY: 805,
  shellTopY: 1675,
  headDepth: 325,
  bodyFlangeYStart: 1675,
  bodyFlangeYEnd: 1745,
  lidFlangeYStart: 1745,
  lidFlangeYEnd: 1815,
  flangeOD: 1500,
  flangeID: 1260,
  flangeThickness: 70,
  studCount: 36,
  studDia: 30,
  studLength: 260,
  studCircleDia: 1420,
  studSpacingDeg: 10,
  studProtrusion: 30,
  nutsPerStud: 2,
  lidApexY: 2140,
  heightApexToApex: 1660,
  n1OutletY: 1500,
  n1OutletDN: 100,
  n2InletY: 950,
  n2InletDN: 100,
  n3DrainDN: 100,
  instrumentNozzleDN: 25,
  instrumentYs: [1150, 1400] as const,
  n8CoverGasDN: 50,
  lugCount: 4,
  lugAnglesDeg: [45, 135, 225, 315] as const,
  skirtOD: 1300,
  skirtWall: 12,
  skirtYStart: 50,
  skirtYEnd: 805,
  skirtGussets: 8,
  inspectionOpeningDia: 400,
  linerThickness: 6,
  linerID: 1248,
  saltFreeSurfaceY: 1600,
} as const;

export const FREEZE_PLUG_MM = {
  axisX: -4815,
  axisZ: 0,
  drainPipeOD: 114.3,
  drainPipeWall: 6,
  drainStartY: 480,
  plugDia: 102,
  plugHeight: 200,
  plugYStart: 250,
  plugYEnd: 450,
  jacketCoreDia: 160,
  jacketHeight: 240,
  jacketYStart: 230,
  jacketYEnd: 470,
  finCount: 24,
  finThickness: 3,
  finRadialLength: 60,
  finOD: 280,
  fanDia: 300,
  fanBlades: 7,
  fanHubDia: 90,
  fanCenterH: [-4435, 350, 0] as FrameVec3Mm,
  thermocoupleYs: [300, 350, 400] as const,
} as const;

export const PIT_W_MM = {
  centerX: -4815,
  centerZ: 0,
  outerLength: 3000,
  outerWidth: 2000,
  yBottom: -2500,
  yTop: 0,
  wallThickness: 300,
  baseSlabYStart: -2500,
  baseSlabYEnd: -2200,
  coverSlabYStart: -300,
  coverSlabYEnd: 0,
  coverOpeningDia: 600,
  tankCount: 6,
  tankDia: 200,
  tankHeight: 1600,
  tankYStart: -2150,
  tankYEnd: -550,
  tankXOffsets: [-800, 0, 800] as const,
  tankZOffsets: [-400, 400] as const,
  tankSurfaceGap: 600,
  tankWeldRings: 2,
  manifoldDN: 100,
  manifoldY: -450,
  branchDN: 50,
  inletDuctSize: 300,
  inletDuctYStart: -1800,
  inletDuctYEnd: -1500,
  louvreZ: 1300,
  exhaustDuctSize: 300,
  exhaustDuctYStart: -700,
  exhaustDuctYEnd: -400,
  chimneySize: 400,
  chimneyYStart: 0,
  chimneyYEnd: 3000,
  chimneyCenterX: -6715,
} as const;

export const HX_MM = {
  axisY: 900,
  axisZ: 0,
  shellOD: 323.9,
  shellWall: 12.7,
  tubesheetSpan: 2400,
  xTubesheetLeft: -2115,
  xTubesheetRight: 285,
  rearHeadXStart: -2415,
  rearHeadXEnd: -2115,
  channelHeadXStart: 285,
  channelHeadXEnd: 585,
  totalLength: 3000,
  tubesheetCount: 2,
  tubesheetThickness: 40,
  tubeCount: 37,
  tubePitch: 38.1,
  tubeOD: 25.4,
  tubeWall: 2.1,
  baffleCount: 5,
  baffleCutPct: 25,
  baffleXs: [-1750, -1270, -790, -310, 170] as const,
  tieRodCount: 4,
  tieRodDia: 12,
  bellowsX: -1000,
  saddleXs: [-1715, -115] as const,
  liftingLugCount: 2,
  shellInX: -1915,
  shellOutX: 85,
  shellNozzleDN: 100,
  channelNozzleX: 435,
  channelNozzleDN: 80,
  flangeOD: 483,
  flangeBoltCount: 12,
  flangeBoltDia: 22,
} as const;

export const PUMPS_MM = {
  primary: {
    bowlDia: 450,
    bowlHeight: 400,
    centerH: [-3015, 1500, 0] as FrameVec3Mm,
    motorDia: 350,
    motorHeight: 450,
    suctionX: -3240,
    dischargeX: -2790,
  },
  secondary: {
    casingDia: 320,
    xStart: 800,
    xEnd: 1300,
    y: 450,
    z: -450,
  },
} as const;

export const POWER_MM = {
  heaterOD: 450,
  heaterLength: 1300,
  axisY: 1000,
  heaterXStart: 1500,
  heaterXEnd: 2800,
  turbineDia: 600,
  turbineLength: 1000,
  turbineXStart: 2900,
  turbineXEnd: 3900,
  turbineBladeRows: [24, 28, 32, 36] as const,
  generatorDia: 700,
  generatorLength: 1000,
  generatorXStart: 4000,
  generatorXEnd: 5000,
  baseframeLength: 3600,
  baseframeWidth: 900,
  baseframeHeight: 150,
  baseframeXCenter: 3275,
  roofCoolerLength: 3000,
  roofCoolerWidth: 2200,
  roofCoolerHeight: 450,
  roofCoolerStandoff: 150,
  roofBaseH_Y: 2441, // W 3191 - 750
  roofCoolerXStart: 1500,
  roofCoolerXEnd: 4500,
  roofFanDia: 900,
  roofFanBlades: 7,
  roofFanXs: [2250, 3750] as const,
  roofFanZs: [-550, 550] as const,
  transformerSizeW: [1800, 1700, 1500] as const, // L x H x W
  transformerCenterW: [8300, 850, 0] as FrameVec3Mm,
} as const;

export const CONTROL_MM = {
  cabinetSize: [800, 1900, 600] as const, // X, Y, Z
  cabinetCenterH: [5500, 950, -700] as FrameVec3Mm,
  cableTrayWidth: 300,
  cableTrayHeight: 60,
  cableTrayY: 2100,
  cableTrayZ: -976, // 50mm off -1176 wall (edge at -1126)
  cableTrayXStart: -3650,
  cableTrayXEnd: 5500,
} as const;

export const WASTE_MODULE_W_MM = {
  centerW: [-2000, 0, -4200] as FrameVec3Mm,
  padSize: [2400, 200, 1600] as const,
  skidSize: [2000, 200, 1200] as const,
  blockSize: [1200, 900, 800] as const,
  heatPipeCount: 12,
  heatPipeDia: 40,
  heatPipeLength: 1800,
  heatPipeGrid: [4, 3] as const,
  heatPipePitch: 150,
  heatPipeYStart: 800,
  heatPipeYEnd: 2600,
  finCount: 60,
  finSize: [600, 2, 400] as const,
  finPitch: 12,
  finYStart: 1880,
  finYEnd: 2600,
} as const;

export const SITE_W_MM = {
  trailerCenterW: [0, 0, 5500] as FrameVec3Mm,
  trailerLength: 12900,
  trailerWidth: 2550,
  trailerDeckTopY: 1300,
  trailerIBeamZ: 520,
  trailerIBeamDepth: 400,
  trailerCrossMemberStep: 1200,
  trailerAxleXs: [3300, 4670, 6040] as const,
  tyreOD: 1020,
  tyreWidth: 295,
  tyreZs: [-1090, -760, 760, 1090] as const,
  fenceLength: 24000,
  fenceWidth: 16000,
  fencePostStep: 2500,
  fenceHeight: 2400,
  fenceGateWidth: 5000,
  adultHeight: 1750,
  adultPosW: [-1500, 0, 3600] as FrameVec3Mm,
  childHeight: 1200,
  childPosW: [-750, 0, 3650] as FrameVec3Mm,
} as const;

export const PIPE_ELBOW_RADIUS_MM = {
  DN100: 150, // ~1.5x DN (171 mm standard 1.5D LR elbow, using 171)
  LR100: 171,
  LR80: 133,
} as const;

export const PIPE_CONNECTIONS_H_MM = {
  C1: [-3765, 1500, 0] as FrameVec3Mm,
  C2: [-3765, 950, 0] as FrameVec3Mm,
  C3: [-3240, 1500, 0] as FrameVec3Mm,
  C4: [-2790, 1500, 0] as FrameVec3Mm,
  C5: [-1915, 1212, 0] as FrameVec3Mm,
  C6: [85, 588, 0] as FrameVec3Mm,
  C7: [435, 1212, 0] as FrameVec3Mm,
  C8: [435, 588, 0] as FrameVec3Mm,
  C9: [1600, 1375, 0] as FrameVec3Mm,
  C10: [2700, 625, 0] as FrameVec3Mm,
  C11: [1300, 450, -450] as FrameVec3Mm,
  C12: [800, 450, -450] as FrameVec3Mm,
} as const;

export const PIPE_ROUTES_H_MM: Record<
  'P1' | 'P2' | 'P3' | 'S1' | 'S2' | 'S3',
  {
    readonly dn: 100 | 80;
    readonly lane: 'A' | 'B' | 'C' | 'D';
    readonly hot: boolean;
    readonly waypoints: readonly FrameVec3Mm[];
  }
> = {
  P1: {
    dn: 100,
    lane: 'A',
    hot: true,
    waypoints: [PIPE_CONNECTIONS_H_MM.C1, PIPE_CONNECTIONS_H_MM.C3],
  },
  P2: {
    dn: 100,
    lane: 'A',
    hot: true,
    waypoints: [
      PIPE_CONNECTIONS_H_MM.C4,
      [-1915, 1500, 0],
      PIPE_CONNECTIONS_H_MM.C5,
    ],
  },
  P3: {
    dn: 100,
    lane: 'B',
    hot: false,
    waypoints: [
      PIPE_CONNECTIONS_H_MM.C6,
      [85, 450, 0],
      [85, 450, 450],
      [-3500, 450, 450],
      [-3500, 450, 0],
      [-3500, 950, 0],
      PIPE_CONNECTIONS_H_MM.C2,
    ],
  },
  S1: {
    dn: 80,
    lane: 'C',
    hot: true,
    waypoints: [
      PIPE_CONNECTIONS_H_MM.C7,
      [435, 1900, 0],
      [1600, 1900, 0],
      PIPE_CONNECTIONS_H_MM.C9,
    ],
  },
  S2: {
    dn: 80,
    lane: 'D',
    hot: false,
    waypoints: [
      PIPE_CONNECTIONS_H_MM.C10,
      [2700, 450, 0],
      [2700, 450, -450],
      PIPE_CONNECTIONS_H_MM.C11,
    ],
  },
  S3: {
    dn: 80,
    lane: 'D',
    hot: false,
    waypoints: [
      PIPE_CONNECTIONS_H_MM.C12,
      [435, 450, -450],
      [435, 450, 0],
      PIPE_CONNECTIONS_H_MM.C8,
    ],
  },
};

export const PART_METADATA: readonly PartMetadata[] = [
  {
    index: 1,
    partNo: 'TS-100',
    name: 'HOUSING',
    assembly: 'housing',
    materialId: 'slatePaint',
    explodeH_mm: [0, 1500, 0],
    focusH_mm: [0, 1200, 0],
    bboxDiag_mm: 12700,
  },
  {
    index: 2,
    partNo: 'TS-200',
    name: 'RADIATION SHIELD',
    assembly: 'shield',
    materialId: 'denseConcrete',
    explodeH_mm: [0, 1200, 0],
    focusH_mm: [-4815, 1150, 0],
    bboxDiag_mm: 3600,
  },
  {
    index: 3,
    partNo: 'TS-300',
    name: 'REACTOR VESSEL',
    assembly: 'vessel',
    materialId: 'brushedStainless',
    explodeH_mm: [0, 1000, 0],
    focusH_mm: [-4815, 1300, 0],
    bboxDiag_mm: 2400,
  },
  {
    index: 4,
    partNo: 'TS-400',
    name: 'ALLOY LINER',
    assembly: 'liner',
    materialId: 'heaLiner',
    explodeH_mm: [0, 550, 0],
    focusH_mm: [-4815, 1250, 0],
    bboxDiag_mm: 1950,
  },
  {
    index: 5,
    partNo: 'TS-500',
    name: 'FUEL SALT',
    assembly: 'fuel-salt',
    materialId: 'moltenSalt',
    explodeH_mm: [0, 1100, 0],
    focusH_mm: [-4815, 1250, 0],
    bboxDiag_mm: 1850,
  },
  {
    index: 6,
    partNo: 'TS-600',
    name: 'FUEL PUMP',
    assembly: 'primary-pump',
    materialId: 'gunmetal',
    explodeH_mm: [0, 800, 0],
    focusH_mm: [-3015, 1650, 0],
    bboxDiag_mm: 1450,
  },
  {
    index: 7,
    partNo: 'TS-700',
    name: 'HEAT EXCHANGER',
    assembly: 'heat-exchanger',
    materialId: 'brushedStainless',
    explodeH_mm: [-1800, 0, 0],
    focusH_mm: [-915, 900, 0],
    bboxDiag_mm: 3100,
  },
  {
    index: 8,
    partNo: 'TS-800',
    name: 'COOLANT LOOP',
    assembly: 'coolant-loop',
    materialId: 'nanofluid',
    explodeH_mm: [0, 0, -700],
    focusH_mm: [1050, 800, -250],
    bboxDiag_mm: 2600,
  },
  {
    index: 9,
    partNo: 'TS-900',
    name: 'TURBINE AND GENERATOR',
    assembly: 'power-conversion',
    materialId: 'gunmetal',
    explodeH_mm: [400, 1200, 0],
    focusH_mm: [3300, 1300, 0],
    bboxDiag_mm: 4100,
  },
  {
    index: 10,
    partNo: 'TS-A00',
    name: 'FREEZE PLUG',
    assembly: 'freeze-plug',
    materialId: 'frozenSalt',
    explodeH_mm: [600, -700, 0],
    focusH_mm: [-4650, 350, 0],
    bboxDiag_mm: 1150,
  },
  {
    index: 11,
    partNo: 'TS-C00',
    name: 'DRAIN TANKS',
    assembly: 'drain-tanks',
    materialId: 'denseConcrete',
    explodeH_mm: [0, -1500, 0],
    focusH_mm: [-4815, -2000, 0],
    bboxDiag_mm: 3900,
  },
  {
    index: 12,
    partNo: 'TS-B00',
    name: 'WASTE MODULE',
    assembly: 'waste-module',
    materialId: 'brushedStainless',
    explodeH_mm: [0, 0, -1500],
    focusH_mm: [-2000, 600, -4200],
    bboxDiag_mm: 3100,
  },
  {
    index: 13,
    partNo: 'TS-D00',
    name: 'SENSORS AND CONTROL',
    assembly: 'instrumentation',
    materialId: 'gunmetal',
    explodeH_mm: [600, 0, 0],
    focusH_mm: [5500, 1100, -700],
    bboxDiag_mm: 2400,
  },
] as const;

export const MATERIALS_SPEC = {
  slatePaint: { color: '#4A5560', metalness: 0.0, roughness: 0.55 },
  exposedSteel: { color: '#7D858E', metalness: 0.8, roughness: 0.6 },
  gunmetal: { color: '#3A4048', metalness: 0.45, roughness: 0.45 },
  brushedStainless: { color: '#C5C9CC', metalness: 1.0, roughness: 0.35 },
  polishedPipe: { color: '#D6DADC', metalness: 1.0, roughness: 0.12 },
  aluminiumJacket: { color: '#B8BDC2', metalness: 1.0, roughness: 0.45 },
  heaLiner: { color: '#A9907A', metalness: 1.0, roughness: 0.3 },
  denseConcrete: { color: '#8E8A82', metalness: 0.0, roughness: 0.95 },
  frozenSalt: { color: '#E9E4D6', metalness: 0.0, roughness: 0.8 },
  nanofluid: { color: '#3E8B93', metalness: 1.0, roughness: 0.1 },
  copper: { color: '#B87333', metalness: 1.0, roughness: 0.35 },
  rubber: { color: '#1A1A1A', metalness: 0.0, roughness: 0.9 },
  grating: { color: '#A7ADB1', metalness: 1.0, roughness: 0.5 },
  snow: { color: '#DCE6F0', metalness: 0.0, roughness: 0.9 },
  gravel: { color: '#5A5650', metalness: 0.0, roughness: 0.95 },
  soilOchre: { color: '#B79B7A', metalness: 0.0, roughness: 0.95 },
  soilClay: { color: '#8C6F52', metalness: 0.0, roughness: 0.95 },
  soilRock: { color: '#6B6A66', metalness: 0.0, roughness: 0.9 },
} as const;

export const CAD_OVERLAY_DIMENSIONS = [
  {
    id: 'overall-length',
    label: `${HOUSING_MM.extLength.toLocaleString('en-US')} MM`,
    aH: [-HOUSING_MM.extLength / 2, HOUSING_MM.extHeight - HOUSING_MM.floorStructure + 300, 1219] as FrameVec3Mm,
    bH: [HOUSING_MM.extLength / 2, HOUSING_MM.extHeight - HOUSING_MM.floorStructure + 300, 1219] as FrameVec3Mm,
  },
  {
    id: 'overall-width',
    label: `${HOUSING_MM.extWidth.toLocaleString('en-US')} MM`,
    aH: [HOUSING_MM.extLength / 2 + 400, -150, -HOUSING_MM.extWidth / 2] as FrameVec3Mm,
    bH: [HOUSING_MM.extLength / 2 + 400, -150, HOUSING_MM.extWidth / 2] as FrameVec3Mm,
  },
  {
    id: 'overall-height',
    label: `${HOUSING_MM.extHeight.toLocaleString('en-US')} MM`,
    aH: [HOUSING_MM.extLength / 2 + 400, -150, 1219] as FrameVec3Mm,
    bH: [HOUSING_MM.extLength / 2 + 400, HOUSING_MM.extHeight - 150, 1219] as FrameVec3Mm,
  },
  {
    id: 'vessel-od',
    label: `DIA ${VESSEL_MM.od.toLocaleString('en-US')} MM`,
    aH: [VESSEL_MM.axisX - VESSEL_MM.od / 2, 1250, 780] as FrameVec3Mm,
    bH: [VESSEL_MM.axisX + VESSEL_MM.od / 2, 1250, 780] as FrameVec3Mm,
  },
  {
    id: 'vessel-height',
    label: `${VESSEL_MM.heightApexToApex.toLocaleString('en-US')} MM`,
    aH: [VESSEL_MM.axisX - 850, VESSEL_MM.bottomApexY, 0] as FrameVec3Mm,
    bH: [VESSEL_MM.axisX - 850, VESSEL_MM.lidApexY, 0] as FrameVec3Mm,
  },
  {
    id: 'flange-od',
    label: `DIA ${VESSEL_MM.flangeOD.toLocaleString('en-US')} MM`,
    aH: [VESSEL_MM.axisX - VESSEL_MM.flangeOD / 2, VESSEL_MM.lidFlangeYEnd + 240, 0] as FrameVec3Mm,
    bH: [VESSEL_MM.axisX + VESSEL_MM.flangeOD / 2, VESSEL_MM.lidFlangeYEnd + 240, 0] as FrameVec3Mm,
  },
  {
    id: 'hx-length',
    label: `${HX_MM.totalLength.toLocaleString('en-US')} MM`,
    aH: [HX_MM.rearHeadXStart, HX_MM.axisY + 420, 0] as FrameVec3Mm,
    bH: [HX_MM.channelHeadXEnd, HX_MM.axisY + 420, 0] as FrameVec3Mm,
  },
  {
    id: 'pit-dims',
    label: `PIT ${PIT_W_MM.outerLength.toLocaleString('en-US')} x ${PIT_W_MM.outerWidth.toLocaleString('en-US')} x ${Math.abs(PIT_W_MM.yBottom).toLocaleString('en-US')} MM`,
    aH: [PIT_W_MM.centerX - PIT_W_MM.outerLength / 2, -750 - 2500, 1050] as FrameVec3Mm,
    bH: [PIT_W_MM.centerX + PIT_W_MM.outerLength / 2, -750 - 2500, 1050] as FrameVec3Mm,
  },
  {
    id: 'tank-gap',
    label: `${PIT_W_MM.tankSurfaceGap} MM GAP`,
    aH: [PIT_W_MM.centerX - 700, -750 - 1350, 400] as FrameVec3Mm,
    bH: [PIT_W_MM.centerX - 100, -750 - 1350, 400] as FrameVec3Mm,
  },
] as const;
