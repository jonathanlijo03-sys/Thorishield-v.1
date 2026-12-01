import React, { useMemo, useState } from 'react';
import type { ScriptAct05, ScriptAct06, ScriptAct07 } from '../../content/loadScript';
import { selfRegulationPowerFraction } from '../../lib/physics';
import { ACT_RANGES } from '../../lib/scrollTimeline';
import { useExhibitStore } from '../../state/useExhibitStore';

export function Act05FollowHeat({ act }: { readonly act: ScriptAct05 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const scrollProgress = useExhibitStore((s) => s.scrollProgress);

  const range = ACT_RANGES.find((r) => r.index === 5)!;
  const local = Math.min(1, Math.max(0, (scrollProgress - range.start) / Math.max(1e-6, range.end - range.start)));
  const mw = (local * 10).toFixed(1);

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-05-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-right hairline-block copy-fade">
            <h2 id="act-05-heading" className="type-mono" style={{ margin: '0 0 0.75rem' }}>
              05 / {act.title}
            </h2>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '0.75rem' }}>
              <div className="type-display" style={{ fontSize: 'clamp(3.2rem, 5vw, 4.5rem)', color: 'var(--molten)' }}>
                {mw} MW
              </div>
              <div className="type-mono">{act.counterLabel}</div>
            </div>

            <div style={{ borderTop: '1px solid var(--line-hairline)', borderBottom: '1px solid var(--line-hairline)', padding: '0.6rem 0', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="type-mono" style={{ color: 'var(--molten)' }}>
                  {act.scaleBar}
                  {act.scaleBarConcept && <span className="concept-flag">CONCEPT</span>}
                </span>
                <span className="type-mono" style={{ color: 'var(--ice)' }}>COOLANT LOOP</span>
              </div>
              <div style={{ height: '2px', background: 'var(--line-hairline)', marginTop: '0.4rem', position: 'relative' }}>
                <div style={{ width: '52%', height: '2px', background: 'var(--molten)' }} />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
              {act.tags.map((tag) => (
                <span
                  key={tag}
                  className="type-mono"
                  style={{
                    border: '1px solid var(--line-hairline)',
                    padding: '0.25rem 0.5rem',
                    color: 'var(--bone)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            <p className="type-body" style={{ margin: 0 }}>
              {readingLevel === 'kid' ? act.kid : act.engineer}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Act06ThoriumFuel({ act }: { readonly act: ScriptAct06 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const scrollProgress = useExhibitStore((s) => s.scrollProgress);

  const range = ACT_RANGES.find((r) => r.index === 6)!;
  const local = Math.min(1, Math.max(0, (scrollProgress - range.start) / Math.max(1e-6, range.end - range.start)));
  const activeStep = Math.min(3, Math.floor(local * 4));

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-06-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel carbon-panel" style={{ padding: '2rem clamp(1.25rem, 3vw, 2.5rem)' }}>
            <h2 id="act-06-heading" className="type-mono" style={{ margin: '0 0 1.25rem' }}>
              06 / {act.title}
            </h2>

            {/* Four nucleus tokens left-to-right */}
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
              {act.tokens.map((tok, idx) => {
                const isLit = idx <= activeStep || local === 0;
                const styles = [
                  { bg: '#232830', border: '#8E98A4', color: '#ECE9E2' },
                  { bg: 'transparent', border: '#FF8A1F', color: '#FF8A1F' },
                  { bg: 'rgba(255, 138, 31, 0.28)', border: '#FF8A1F', color: '#ECE9E2' },
                  { bg: '#FF8A1F', border: '#FFD08A', color: '#07080A' },
                ][idx]!;

                return (
                  <React.Fragment key={tok}>
                    <div
                      style={{
                        border: `1.5px solid ${styles.border}`,
                        background: styles.bg,
                        color: styles.color,
                        padding: '0.85rem 1.25rem',
                        opacity: isLit ? 1 : 0.4,
                        transition: 'opacity 300ms ease',
                      }}
                    >
                      <div className="type-display" style={{ fontSize: '2.2rem', lineHeight: 0.9 }}>
                        {tok}
                      </div>
                    </div>
                    {idx < act.arrows.length && (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <span className="type-mono" style={{ fontSize: '0.6875rem', marginBottom: '0.2rem' }}>
                          {act.arrows[idx]}
                        </span>
                        <svg width="54" height="10" viewBox="0 0 54 10" aria-hidden="true">
                          <line x1="0" y1="5" x2="48" y2="5" stroke="#ECE9E2" strokeWidth="1" />
                          <polygon points="46,2 54,5 46,8" fill="#ECE9E2" />
                        </svg>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Log time axis */}
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', maxWidth: '720px' }}>
                {act.axisTicks.map((t) => (
                  <div key={t} className="type-mono">
                    {t}
                  </div>
                ))}
              </div>
              <div className="type-mono" style={{ color: 'var(--molten)', marginTop: '0.6rem' }}>
                {act.tag}
              </div>
            </div>

            <p className="type-body" style={{ margin: 0 }}>
              {readingLevel === 'kid' ? act.kid : act.engineer}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Act07SelfRegulation({ act }: { readonly act: ScriptAct07 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const pauseMotion = useExhibitStore((s) => s.pauseMotion);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);
  const [tempC, setTempC] = useState(700);
  const [tick, setTick] = useState(0);

  React.useEffect(() => {
    if (pauseMotion || activeActIndex !== 7) return undefined;
    const id = window.setInterval(() => setTick((v) => v + 1), 160);
    return () => window.clearInterval(id);
  }, [pauseMotion, activeActIndex]);

  const powerFrac = selfRegulationPowerFraction(tempC);
  const powerPct = Math.round(powerFrac * 100);
  const norm = (tempC - 500) / 300; // 0..1

  // 64 fuel dots (8x8 lattice) expanding with temperature
  const dots = useMemo(() => {
    const arr: Array<{ x: number; y: number; dx: number; dy: number }> = [];
    const spacing = 14 + norm * 8;
    const start = 110 - (7 * spacing) / 2;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const jiggle = pauseMotion ? 0 : (1 + norm * 3.5);
        const phase = r * 7 + c * 11 + tick * 0.9;
        arr.push({
          x: start + c * spacing,
          y: start + r * spacing,
          dx: Math.sin(phase) * jiggle,
          dy: Math.cos(phase * 1.3) * jiggle,
        });
      }
    }
    return arr;
  }, [norm, tick, pauseMotion]);

  // Doppler broadening curve points
  const dopplerPath = useMemo(() => {
    const sigma = 14 + norm * 24;
    const pts: string[] = [];
    for (let x = 0; x <= 180; x += 4) {
      const dx = x - 90;
      const amp = (1400 / sigma) * Math.exp(-(dx * dx) / (2 * sigma * sigma));
      const y = 105 - Math.min(92, amp);
      pts.push(`${x === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [norm]);

  // Power line curve from 500 C to 800 C
  const powerCurvePath = useMemo(() => {
    const pts: string[] = [];
    for (let t = 500; t <= 800; t += 25) {
      const x = ((t - 500) / 300) * 180 + 20;
      const pf = selfRegulationPowerFraction(t);
      const y = 115 - (pf / 1.2) * 95;
      pts.push(`${t === 500 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const curPx = ((tempC - 500) / 300) * 180 + 20;
  const curPy = 115 - (powerFrac / 1.2) * 95;

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-07-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel carbon-panel" style={{ padding: '2rem clamp(1.25rem, 3vw, 2.5rem)' }}>
            <h2 id="act-07-heading" className="type-mono" style={{ margin: '0 0 1.25rem' }}>
              07 / {act.title}
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1.5rem',
                marginBottom: '1.25rem',
              }}
            >
              {/* Left: 64-dot thermal lattice + slider */}
              <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '0.75rem' }}>
                <svg viewBox="0 0 220 220" width="180" height="180" aria-label="64-dot expanding fuel lattice">
                  <rect x="2" y="2" width="216" height="216" fill="#07080A" stroke="rgba(236,233,226,0.18)" />
                  {dots.map((d, i) => (
                    <circle key={i} cx={d.x + d.dx} cy={d.y + d.dy} r={2.5} fill="#FF8A1F" />
                  ))}
                </svg>
                <div style={{ marginTop: '0.75rem' }}>
                  <label htmlFor="temp-slider" className="type-mono" style={{ display: 'block', marginBottom: '0.35rem' }}>
                    {act.sliderLabel}: {tempC} C
                  </label>
                  <input
                    id="temp-slider"
                    type="range"
                    min={500}
                    max={800}
                    step={5}
                    value={tempC}
                    onChange={(e) => setTempC(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#FF8A1F' }}
                  />
                </div>
              </div>

              {/* Center: Doppler broadening resonance curve */}
              <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '0.75rem' }}>
                <div className="type-mono" style={{ marginBottom: '0.5rem' }}>
                  DOPPLER CAPTURE
                </div>
                <svg viewBox="0 0 180 120" width="100%" height="135" aria-label="Doppler broadening resonance curve">
                  <rect x="0" y="0" width="180" height="120" fill="#07080A" stroke="rgba(236,233,226,0.18)" />
                  <path d={dopplerPath} fill="none" stroke="#ECE9E2" strokeWidth="1.5" />
                </svg>
              </div>

              {/* Right: Live Power line chart */}
              <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span className="type-mono">{act.chartLabel}</span>
                  <span className="type-mono" style={{ color: 'var(--bone)' }}>{powerPct} %</span>
                </div>
                <svg viewBox="0 0 220 130" width="100%" height="135" aria-label="Power vs temperature chart">
                  <rect x="20" y="10" width="180" height="105" fill="#07080A" stroke="rgba(236,233,226,0.18)" />
                  <path d={powerCurvePath} fill="none" stroke="#FF8A1F" strokeWidth="1.8" />
                  <circle cx={curPx} cy={curPy} r="4.5" fill="#ECE9E2" />
                </svg>
                <div className="type-mono" style={{ marginTop: '0.5rem', fontSize: '0.6875rem' }}>
                  {act.disclaimer}
                </div>
              </div>
            </div>

            <div className="sr-only" aria-live="polite">
              {`Temperature ${tempC} degrees Celsius. Power ${powerPct} percent.`}
            </div>

            <p className="type-body" style={{ margin: 0 }}>
              {readingLevel === 'kid' ? act.kid : act.engineer}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
