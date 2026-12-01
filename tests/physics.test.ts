import { describe, expect, it } from 'vitest';
import {
  countAuditParams,
  fitAuditParams,
  interferenceAuditParams,
  powerTimeline,
  selfRegulationPowerFraction,
} from '../src/lib/physics';
import { mm } from '../src/model/params';

describe('powerTimeline(t)', () => {
  it('t = 0 dims lights 40%, fan full, plug frozen, vessel full', () => {
    const s = powerTimeline(0, true);
    expect(s.lights).toBeCloseTo(0.6);
    expect(s.fanRpm).toBeCloseTo(1);
    expect(s.plugTemp).toBeCloseTo(0);
    expect(s.plugMorph).toBeCloseTo(0);
    expect(s.drainFlow).toBeCloseTo(0);
    expect(s.vesselLevel).toBeCloseTo(1);
    expect(s.neutronCount).toBe(60);
    expect(s.statusIndex).toBe(0);
    expect(s.safeStamped).toBe(false);
  });

  it('t = 2.5 fan reaches 0 rpm and plug begins warming', () => {
    const s = powerTimeline(2.5, true);
    expect(s.fanRpm).toBeCloseTo(0);
    expect(s.plugTemp).toBeCloseTo(0);
    expect(s.statusIndex).toBe(2);
  });

  it('t = 5.0 plug reaches molten temperature and starts morphing', () => {
    const s = powerTimeline(5.0, true);
    expect(s.plugTemp).toBeCloseTo(1);
    expect(s.plugMorph).toBeCloseTo(0);
    expect(s.statusIndex).toBe(3);
  });

  it('t = 6.5 plug finishes morphing and drain stream begins', () => {
    const s = powerTimeline(6.5, true);
    expect(s.plugMorph).toBeCloseTo(1);
    expect(s.drainFlow).toBeCloseTo(0);
    expect(s.statusIndex).toBe(4);
  });

  it('t = 11.0 camera has descended to y = -0.9 and tanks are filling', () => {
    const s = powerTimeline(11.0, true);
    expect(s.cameraY).toBeCloseTo(-0.9);
    expect(s.tankLevel[0]).toBeGreaterThan(0.5);
    expect(s.vesselLevel).toBeLessThan(0.2);
    expect(s.neutronCount).toBeLessThan(10);
    expect(s.statusIndex).toBe(5);
  });

  it('t = 13.0 all 6 tanks full, vessel drained, neutrons zero, SAFE stamped, HUD returns', () => {
    const s = powerTimeline(13.0, true);
    expect(s.lights).toBeCloseTo(1);
    expect(s.vesselLevel).toBeCloseTo(0);
    expect(s.neutronCount).toBe(0);
    for (const lvl of s.tankLevel) {
      expect(lvl).toBeCloseTo(1);
    }
    expect(s.safeStamped).toBe(true);
    expect(s.statusIndex).toBe(7);
  });
});

describe('selfRegulationPowerFraction(T)', () => {
  it('matches clamp(1 - 0.5 * (T - 700) / 100, 0, 1.2)', () => {
    expect(selfRegulationPowerFraction(700)).toBeCloseTo(1.0);
    expect(selfRegulationPowerFraction(800)).toBeCloseTo(0.5);
    expect(selfRegulationPowerFraction(660)).toBeCloseTo(1.2);
    expect(selfRegulationPowerFraction(500)).toBeCloseTo(1.2);
    expect(selfRegulationPowerFraction(900)).toBeCloseTo(0.0);
  });
});

describe('params consistency & geometric audits', () => {
  it('converts mm to metres cleanly', () => {
    expect(mm(12192)).toBeCloseTo(12.192);
    expect(mm(1300)).toBeCloseTo(1.3);
  });

  it('passes fit audit with >= 50 mm wall clearance', () => {
    const fit = fitAuditParams();
    expect(fit.failures).toEqual([]);
    expect(fit.passed).toBe(true);
    expect(fit.minWallClearanceMm).toBeGreaterThanOrEqual(50);
  });

  it('passes exact component count checks', () => {
    const counts = countAuditParams();
    expect(counts.passed).toBe(true);
  });

  it('passes non-allow-listed interference audit with >= 25 mm clearance', () => {
    const inter = interferenceAuditParams();
    expect(inter.failures).toEqual([]);
    expect(inter.passed).toBe(true);
  });
});
