import { describe, expect, it } from 'vitest';
import { CAD_SHEETS } from '../src/cad/sheets';
import {
  HOUSING_MM,
  HX_MM,
  PIT_W_MM,
  PLINTH_W_MM,
  SHIELD_MM,
  VESSEL_MM,
  FREEZE_PLUG_MM,
  ZONES_H_MM,
} from '../src/model/params';

describe('CAD drawing sheets generated from params.ts', () => {
  it('emits 5 sheets TS-DWG-01 through TS-DWG-05', () => {
    expect(CAD_SHEETS).toHaveLength(5);
    expect(CAD_SHEETS.map((s) => s.dwgNo)).toEqual([
      'TS-DWG-01',
      'TS-DWG-02',
      'TS-DWG-03',
      'TS-DWG-04',
      'TS-DWG-05',
    ]);
  });

  it('parses dimension labels on every sheet and matches params.ts exactly', () => {
    const findDim = (sheetIndex: number, id: string) => {
      const sheet = CAD_SHEETS[sheetIndex]!;
      const dim = sheet.dimensions.find((d) => d.id === id);
      if (!dim) throw new Error(`Missing dimension ${id} on sheet ${sheetIndex + 1}`);
      const numericPart = Number(dim.label.replace(/[^0-9.]/g, ''));
      return { dim, numericPart };
    };

    expect(findDim(0, 's1-housing-len').numericPart).toBe(HOUSING_MM.extLength);
    expect(findDim(0, 's1-housing-wid').numericPart).toBe(HOUSING_MM.extWidth);
    expect(findDim(0, 's1-housing-hgt').numericPart).toBe(HOUSING_MM.extHeight);
    expect(findDim(0, 's1-plinth-len').numericPart).toBe(PLINTH_W_MM.length);
    expect(findDim(0, 's1-pit-len').numericPart).toBe(PIT_W_MM.outerLength);

    for (const z of ZONES_H_MM) {
      expect(findDim(1, `s2-zone-${z.id}`).numericPart).toBe(z.length);
    }

    expect(findDim(2, 's3-shield-outer').numericPart).toBe(SHIELD_MM.outerWidth);
    expect(findDim(2, 's3-vessel-od').numericPart).toBe(VESSEL_MM.od);
    expect(findDim(2, 's3-tank-gap').numericPart).toBe(PIT_W_MM.tankSurfaceGap);
    expect(findDim(2, 's3-pit-depth').numericPart).toBe(Math.abs(PIT_W_MM.yBottom));

    expect(findDim(3, 's4-plug-dia').numericPart).toBe(FREEZE_PLUG_MM.plugDia);
    expect(findDim(3, 's4-plug-hgt').numericPart).toBe(FREEZE_PLUG_MM.plugHeight);
    expect(findDim(3, 's4-flange-od').numericPart).toBe(VESSEL_MM.flangeOD);
    expect(findDim(3, 's4-bolt-circle').numericPart).toBe(VESSEL_MM.studCircleDia);

    expect(findDim(4, 's5-hx-total').numericPart).toBe(HX_MM.totalLength);
    expect(findDim(4, 's5-hx-span').numericPart).toBe(HX_MM.tubesheetSpan);
    expect(findDim(4, 's5-hx-od').numericPart).toBe(HX_MM.shellOD);
    expect(findDim(4, 's5-tube-pitch').numericPart).toBe(HX_MM.tubePitch);
  });
});
