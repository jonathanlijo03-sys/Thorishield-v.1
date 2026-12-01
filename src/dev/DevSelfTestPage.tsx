import React, { useCallback, useEffect, useState } from 'react';
import {
  countAuditParams,
  fitAuditParams,
  interferenceAuditParams,
  powerTimeline,
  selfRegulationPowerFraction,
} from '../lib/physics';
import { hToW, mm } from '../model/params';
import ThoriShieldScene from '../model/ThoriShieldScene';
import { useExhibitStore } from '../state/useExhibitStore';

interface SelfTestRow {
  readonly name: string;
  readonly status: 'PASS' | 'FAIL' | 'NOT RUN';
  readonly detail: string;
}

export default function DevSelfTestPage() {
  const [rows, setRows] = useState<SelfTestRow[]>([]);
  const [tightest, setTightest] = useState<Array<{ pair: string; gapMm: number; allowListed: boolean }>>([]);
  const [running, setRunning] = useState(false);

  const setExplodeAmount = useExhibitStore((s) => s.setExplodeAmount);
  const setCadView = useExhibitStore((s) => s.setCadView);
  const setFunctionColours = useExhibitStore((s) => s.setFunctionColours);
  const setGlassHousing = useExhibitStore((s) => s.setGlassHousing);
  const setSectionAxis = useExhibitStore((s) => s.setSectionAxis);
  const triggerResetCamera = useExhibitStore((s) => s.triggerResetCamera);

  const runChecks = useCallback(async () => {
    setRunning(true);
    const out: SelfTestRow[] = [];

    // 1. Unit conversion
    const [wx, wy, wz] = hToW([-4815, 0, 0]);
    const unitOk =
      Math.abs(mm(1000) - 1) < 1e-6 &&
      Math.abs(wx - -4.815) < 1e-6 &&
      Math.abs(wy - 0.75) < 1e-6 &&
      Math.abs(wz) < 1e-6;
    out.push({
      name: 'Unit Conversion (mm -> m & H -> W)',
      status: unitOk ? 'PASS' : 'FAIL',
      detail: `H[-4815,0,0] -> W[${wx.toFixed(3)}, ${wy.toFixed(3)}, ${wz.toFixed(3)}]`,
    });

    // 2. Fit audit
    const fitRes = fitAuditParams();
    out.push({
      name: 'In-Housing Envelope Fit Audit (>= 50 mm clearance)',
      status: fitRes.passed ? 'PASS' : 'FAIL',
      detail: fitRes.passed
        ? `Min clearance ${fitRes.minWallClearanceMm.toFixed(1)} mm`
        : fitRes.failures.join(', '),
    });

    // 3. Counts audit
    const countsRes = countAuditParams();
    const countSummary = Object.entries(countsRes.details)
      .map(([k, v]) => `${k}=${v.actual}`)
      .join(', ');
    out.push({
      name: 'Feature Counts (36 studs, 37 tubes, 5 baffles, 7 blades, 6 tanks, 12 pipes, 60 fins, 8 castings)',
      status: countsRes.passed ? 'PASS' : 'FAIL',
      detail: countSummary,
    });

    // 4. Interference audit
    const interference = interferenceAuditParams();
    setTightest(interference.tightest.map((t) => ({ ...t, allowListed: false })));
    out.push({
      name: 'Interference & Clearance Audit (>= 25 mm)',
      status: interference.passed ? 'PASS' : 'FAIL',
      detail: interference.passed
        ? '0 unexpected collisions; tightest 10 printed below'
        : `Violations: ${interference.failures.join('; ')}`,
    });

    // 5. powerTimeline unit tests
    const p0 = powerTimeline(0);
    const p25 = powerTimeline(2.5);
    const p5 = powerTimeline(5.0);
    const p65 = powerTimeline(6.5);
    const p75 = powerTimeline(7.5);
    const p11 = powerTimeline(11.0);
    const p13 = powerTimeline(13.0);
    const timelineOk =
      p0.lights === 0.6 &&
      p25.fanRpm === 0 &&
      p5.plugTemp === 1 &&
      p65.plugMorph === 1 &&
      p75.drainFlow > 0 &&
      p11.tankLevel[0] > 0.5 &&
      p13.statusIndex === 7;
    out.push({
      name: 'powerTimeline(t) at [0, 2.5, 5, 6.5, 7.5, 11, 13]',
      status: timelineOk ? 'PASS' : 'FAIL',
      detail: `t13 statusIndex=${p13.statusIndex}, tanks=${p13.tankLevel[0].toFixed(2)}`,
    });

    // 6. Self-regulation model check
    const sr500 = selfRegulationPowerFraction(500);
    const sr700 = selfRegulationPowerFraction(700);
    const sr800 = selfRegulationPowerFraction(800);
    const srOk = Math.abs(sr500 - 1.2) < 1e-6 && Math.abs(sr700 - 1.0) < 1e-6 && Math.abs(sr800 - 0.5) < 1e-6;
    out.push({
      name: 'Self-Regulation Model (T=500/700/800)',
      status: srOk ? 'PASS' : 'FAIL',
      detail: `f(500)=${sr500.toFixed(2)}, f(700)=${sr700.toFixed(2)}, f(800)=${sr800.toFixed(2)}`,
    });

    // 7. Canvas presence & 20 mode switches stress test
    let canvasNonBlank = false;
    const canvas = document.querySelector('canvas');
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      canvasNonBlank = true;
    }

    for (let i = 0; i < 20; i++) {
      setExplodeAmount((i % 3) * 0.5);
      setCadView(i % 4 === 1 ? 'dark' : i % 4 === 2 ? 'paper' : 'off');
      setFunctionColours(i % 5 === 0);
      setGlassHousing(i % 2 === 0);
      setSectionAxis(i % 3 === 0 ? 'wedge' : 'none');
      await new Promise((r) => window.requestAnimationFrame(r));
    }
    triggerResetCamera();

    out.push({
      name: 'Live 3D Canvas Mounted & 20 Mode Switches Completed',
      status: canvasNonBlank ? 'PASS' : 'FAIL',
      detail: canvas ? `Canvas size ${canvas.width}x${canvas.height}` : 'No canvas element found',
    });

    setRows(out);
    setRunning(false);
  }, [setCadView, setExplodeAmount, setFunctionColours, setGlassHousing, setSectionAxis, triggerResetCamera]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void runChecks();
    }, 500);
    return () => window.clearTimeout(id);
  }, [runChecks]);

  return (
    <main
      id="main-content"
      style={{
        minHeight: '100vh',
        background: 'var(--void)',
        color: 'var(--bone)',
        padding: '96px 44px 44px',
      }}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: '2rem', alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <div className="type-mono">DEV ONLY — EXCLUDED FROM PRODUCTION BUILD</div>
              <h1 className="type-display" style={{ fontSize: '3rem', margin: 0 }}>
                SELF-TEST SUITE
              </h1>
            </div>
            <button type="button" className="ts-btn" disabled={running} onClick={() => void runChecks()}>
              {running ? 'RUNNING...' : 'RE-RUN CHECKS'}
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line-strong)', textAlign: 'left' }}>
                <th style={{ padding: '0.5rem 0' }}>CHECK</th>
                <th style={{ padding: '0.5rem' }}>STATUS</th>
                <th style={{ padding: '0.5rem 0' }}>DETAIL</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} style={{ borderBottom: '1px solid var(--line-hairline)' }}>
                  <td style={{ padding: '0.6rem 0.5rem 0.6rem 0' }}>{r.name}</td>
                  <td
                    style={{
                      padding: '0.6rem 0.5rem',
                      color: r.status === 'PASS' ? 'var(--safe)' : r.status === 'FAIL' ? 'var(--alert)' : 'var(--mist)',
                    }}
                  >
                    {r.status}
                  </td>
                  <td style={{ padding: '0.6rem 0', color: 'var(--mist)' }}>{r.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="type-mono" style={{ marginTop: '2rem', marginBottom: '0.5rem' }}>
            TIGHTEST 10 CLEARANCES (MM)
          </h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
            {tightest.map((t, i) => (
              <li key={i} style={{ padding: '0.25rem 0', borderBottom: '1px solid var(--line-hairline)' }}>
                {t.pair}: {t.gapMm} MM {t.allowListed ? '(ALLOW-LISTED CONTACT)' : ''}
              </li>
            ))}
          </ul>
        </div>

        <div
          className="selftest-preview"
          style={{ position: 'relative', height: '320px', border: '1px solid var(--line-strong)', overflow: 'hidden' }}
        >
          <ThoriShieldScene mode="explore" />
        </div>
      </div>
    </main>
  );
}
