import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ScriptAct04 } from '../../content/loadScript';
import { useExhibitStore } from '../../state/useExhibitStore';

interface ChainNode {
  readonly id: number;
  readonly gen: number;
  readonly parentId: number | null;
  readonly x: number;
  readonly y: number;
}

function buildChainGenerationTree(
  mode: 'fizzles' | 'steady' | 'runaway',
  targetGen: number,
): ChainNode[] {
  const nodes: ChainNode[] = [{ id: 0, gen: 0, parentId: null, x: 30, y: 110 }];
  let nextId = 1;
  let prevGen: ChainNode[] = [nodes[0]!];

  for (let g = 1; g <= targetGen && nodes.length < 200; g++) {
    const nextGenCandidates: Array<{ parentId: number }> = [];
    for (let p = 0; p < prevGen.length; p++) {
      const childrenCount =
        mode === 'fizzles'
          ? g === 1
            ? 1
            : p % 2 === 0 && g < 3
              ? 1
              : 0
          : mode === 'steady'
            ? 1
            : 2;
      for (let c = 0; c < childrenCount; c++) {
        nextGenCandidates.push({ parentId: prevGen[p]!.id });
      }
    }
    if (nextGenCandidates.length === 0) break;

    const x = 30 + g * 88;
    const count = Math.min(nextGenCandidates.length, 200 - nodes.length);
    const created: ChainNode[] = [];
    for (let i = 0; i < count; i++) {
      const y = ((i + 1) / (count + 1)) * 200 + 10;
      const node: ChainNode = {
        id: nextId++,
        gen: g,
        parentId: nextGenCandidates[i]!.parentId,
        x,
        y,
      };
      nodes.push(node);
      created.push(node);
    }
    prevGen = created;
  }
  return nodes;
}

export function Act04SplitAtom({ act }: { readonly act: ScriptAct04 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const pauseMotion = useExhibitStore((s) => s.pauseMotion);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<{ phase: number; active: boolean; autoFired: boolean }>({
    phase: 0,
    active: false,
    autoFired: false,
  });
  const [fissionStatus, setFissionStatus] = useState<'ready' | 'splitting' | 'split'>('ready');
  const [announcement, setAnnouncement] = useState('');

  const [chainMode, setChainMode] = useState<'fizzles' | 'steady' | 'runaway'>('steady');
  const [chainGen, setChainGen] = useState(2);
  const [chainPaused, setChainPaused] = useState(false);

  const fireNeutron = useCallback(() => {
    animRef.current.phase = 0;
    animRef.current.active = true;
    setFissionStatus('splitting');
    setAnnouncement('Neutron fired at Uranium-233 nucleus. Nucleus deforming and splitting into two fragments plus heat and prompt neutrons.');
  }, []);

  // Auto-fire at 40% into Act 04
  useEffect(() => {
    if (activeActIndex === 4 && !animRef.current.autoFired && !pauseMotion) {
      const id = window.setTimeout(() => {
        if (!animRef.current.autoFired) {
          animRef.current.autoFired = true;
          fireNeutron();
        }
      }, 600);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [activeActIndex, pauseMotion, fireNeutron]);

  // 2D Canvas metaball liquid-morph M3 renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (animRef.current.active && !pauseMotion) {
        animRef.current.phase += dt * 0.45;
        if (animRef.current.phase >= 1.25) {
          animRef.current.active = false;
          animRef.current.phase = 1.25;
          setFissionStatus('split');
        }
      }

      const p = animRef.current.phase;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const cx = W * 0.5;
      const cy = H * 0.52;

      // Incoming neutron before impact (p in 0..0.28)
      if (p < 0.28) {
        const nx = W * 0.08 + (cx - W * 0.08) * (p / 0.28);
        ctx.strokeStyle = 'rgba(255, 208, 138, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(nx - 26, cy);
        ctx.lineTo(nx, cy);
        ctx.stroke();

        ctx.fillStyle = '#FFD08A';
        ctx.beginPath();
        ctx.arc(nx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Metaball scalar field for nucleus wobble, necking, and scission (p >= 0.25)
      const splitProgress = Math.max(0, Math.min(1, (p - 0.28) / 0.62));
      const wobble = p < 0.28 ? 0 : Math.sin((p - 0.28) * 18) * 6 * (1 - splitProgress);
      const sep = splitProgress * 78;
      const rx1 = cx - sep;
      const ry1 = cy + wobble * 0.3;
      const rx2 = cx + sep;
      const ry2 = cy - wobble * 0.3;
      const R = p > 0.28 ? 31 - splitProgress * 4 : 36;

      // Evaluate implicit metaball field on a crisp grid for genuine neck bridge
      const step = 3;
      for (let y = 16; y < H - 16; y += step) {
        for (let x = 32; x < W - 32; x += step) {
          const d1 = (x - rx1) * (x - rx1) + (y - ry1) * (y - ry1) + 1;
          const d2 = (x - rx2) * (x - rx2) + (y - ry2) * (y - ry2) + 1;
          const field = (R * R) / d1 + (R * R) / d2;
          if (field >= 1.12) {
            ctx.fillStyle = field > 2.3 ? '#FFD08A' : '#FF8A1F';
            ctx.fillRect(x, y, step, step);
          }
        }
      }

      // Prompt neutrons & heat wave pulse after split
      if (p > 0.62) {
        const fly = (p - 0.62) / 0.63;
        const heatRadius = 38 + fly * 96;
        ctx.strokeStyle = `rgba(255, 74, 18, ${Math.max(0, 1 - fly)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, heatRadius, 0, Math.PI * 2);
        ctx.stroke();

        const angles = [-0.65, 0.12, 0.72];
        for (const ang of angles) {
          const d = 30 + fly * 135;
          const px = cx + Math.cos(ang) * d;
          const py = cy + Math.sin(ang) * d;
          ctx.strokeStyle = 'rgba(255, 208, 138, 0.6)';
          ctx.beginPath();
          ctx.moveTo(px - Math.cos(ang) * 18, py - Math.sin(ang) * 18);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.fillStyle = '#FFD08A';
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (animRef.current.active && !pauseMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [pauseMotion, fissionStatus]);

  // Chain reaction advancement timer
  useEffect(() => {
    if (chainPaused || pauseMotion || activeActIndex !== 4) return undefined;
    const id = window.setInterval(() => {
      setChainGen((g) => (g >= 6 ? 1 : g + 1));
    }, 1100);
    return () => window.clearInterval(id);
  }, [chainPaused, pauseMotion, activeActIndex]);

  const nodes = useMemo(() => buildChainGenerationTree(chainMode, chainGen), [chainMode, chainGen]);
  const nodeMap = useMemo(() => {
    const m = new Map<number, ChainNode>();
    for (const n of nodes) m.set(n.id, n);
    return m;
  }, [nodes]);

  const genCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const n of nodes) {
      counts.set(n.gen, (counts.get(n.gen) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [nodes]);

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-04-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel carbon-panel" style={{ padding: '1.75rem clamp(1.25rem, 3vw, 2.5rem)' }}>
            <h2 id="act-04-heading" className="type-mono" style={{ margin: '0 0 1rem' }}>
              04 / {act.title}
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '2rem',
                alignItems: 'start',
              }}
            >
              {/* Part A: Liquid Morph M3 Fission */}
              <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '1rem' }}>
                <div style={{ position: 'relative', border: '1px solid var(--line-hairline)', background: '#07080A', marginBottom: '1rem' }}>
                  <canvas
                    ref={canvasRef}
                    width={460}
                    height={210}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                    aria-label="Fission droplet simulation"
                  />
                  {/* External mono labels positioned outside shapes */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '0.4rem 0.65rem',
                      borderTop: '1px solid var(--line-hairline)',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                    }}
                  >
                    {act.partA.labels.map((lbl) => (
                      <span key={lbl} className="type-mono" style={{ fontSize: '0.625rem' }}>
                        {lbl}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                  <button type="button" className="ts-btn ts-btn--heat" onClick={fireNeutron}>
                    {act.partA.buttonLabel}
                  </button>
                  <span className="type-mono">STATUS: {fissionStatus.toUpperCase()}</span>
                </div>

                <p className="type-body" style={{ margin: 0 }}>
                  {readingLevel === 'kid' ? act.partA.kid : act.partA.engineer}
                </p>
              </div>

              {/* Part B: Chain Reaction Tree (capped at 200 nodes) + Domino row */}
              <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  {act.partB.modes.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`ts-btn ${chainMode === m.id ? 'ts-btn--active' : ''}`}
                      onClick={() => {
                        setChainMode(m.id);
                        setChainGen(1);
                        setAnnouncement(`Chain reaction mode set to ${m.label}.`);
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="ts-btn"
                    onClick={() => setChainGen((g) => (g >= 6 ? 1 : g + 1))}
                  >
                    {act.partB.stepLabel}
                  </button>
                  <button
                    type="button"
                    className={`ts-btn ${chainPaused ? 'ts-btn--active' : ''}`}
                    aria-pressed={chainPaused}
                    onClick={() => setChainPaused((v) => !v)}
                  >
                    {act.partB.pauseLabel}
                  </button>
                </div>

                <div style={{ border: '1px solid var(--line-hairline)', background: '#07080A', padding: '0.5rem', marginBottom: '0.75rem' }}>
                  <svg viewBox="0 0 600 220" width="100%" height="165" aria-label={`Chain reaction tree: ${nodes.length} nodes`}>
                    {nodes.map((n) => {
                      if (n.parentId === null) return null;
                      const p = nodeMap.get(n.parentId);
                      if (!p) return null;
                      return (
                        <line
                          key={`e-${n.id}`}
                          x1={p.x}
                          y1={p.y}
                          x2={n.x}
                          y2={n.y}
                          stroke="rgba(236,233,226,0.35)"
                          strokeWidth="1"
                        />
                      );
                    })}
                    {nodes.map((n) => (
                      <circle
                        key={`n-${n.id}`}
                        cx={n.x}
                        cy={n.y}
                        r={n.gen === 0 ? 4.5 : 3}
                        fill={chainMode === 'runaway' ? '#FF5148' : chainMode === 'steady' ? '#FF8A1F' : '#8E98A4'}
                      />
                    ))}
                  </svg>

                  {/* Row of dominoes echoing generation counts */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: '1rem',
                      borderTop: '1px solid var(--line-hairline)',
                      paddingTop: '0.45rem',
                    }}
                  >
                    {genCounts.map(([gen, count]) => (
                      <div key={gen} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            width: '4px',
                            height: '16px',
                            background: '#FF8A1F',
                            transform: 'rotate(24deg)',
                          }}
                        />
                        <span className="type-mono" style={{ fontSize: '0.625rem' }}>
                          G{gen}:{count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="type-body" style={{ margin: 0 }}>
                  {readingLevel === 'kid' ? act.partB.kid : act.partB.engineer}
                </p>
              </div>
            </div>

            <div className="sr-only" aria-live="polite">
              {announcement}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
