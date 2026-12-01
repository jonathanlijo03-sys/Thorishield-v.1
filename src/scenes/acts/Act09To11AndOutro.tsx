import React, { useEffect, useRef, useState } from 'react';
import {
  SCRIPT,
  type ScriptAct09,
  type ScriptAct10,
  type ScriptAct11,
} from '../../content/loadScript';
import { navigateTo } from '../../lib/router';
import { VORONOI_FRAG, VORONOI_VERT } from '../../shaders/voronoiGrainShader';
import { useSoftwareGl } from '../../model/softwareGl';
import { useExhibitStore } from '../../state/useExhibitStore';

const ZOOM_LEVELS = [
  { id: 0, label: '1 MM LINER', scaleText: '1 MM', zoomVal: 0.0 },
  { id: 1, label: '1 UM GRAINS', scaleText: '1 UM', zoomVal: 0.45 },
  { id: 2, label: '10 NM CARBIDE', scaleText: '10 NM', zoomVal: 1.0 },
] as const;

export function Act09AlloySkin({ act }: { readonly act: ScriptAct09 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const pauseMotion = useExhibitStore((s) => s.pauseMotion);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);
  const isSoftwareGl = useSoftwareGl();
  const [zoomIdx, setZoomIdx] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const zoomVal = ZOOM_LEVELS[zoomIdx]!.zoomVal;
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const vs = gl.createShader(gl.VERTEX_SHADER);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      const prog = gl.createProgram();
      if (vs && fs && prog) {
        gl.shaderSource(vs, VORONOI_VERT);
        gl.compileShader(vs);
        gl.shaderSource(fs, VORONOI_FRAG);
        gl.compileShader(fs);
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            gl.STATIC_DRAW,
          );
          const posLoc = gl.getAttribLocation(prog, 'position');
          const uvLoc = gl.getAttribLocation(prog, 'uv');
          const uTimeLoc = gl.getUniformLocation(prog, 'uTime');
          const uZoomLoc = gl.getUniformLocation(prog, 'uZoom');

          let raf = 0;
          const start = performance.now();
          const render = () => {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(prog);
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            if (posLoc >= 0) {
              gl.enableVertexAttribArray(posLoc);
              gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
            }
            if (uvLoc >= 0) {
              gl.enableVertexAttribArray(uvLoc);
              gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);
            }
            const t = pauseMotion ? 0 : (performance.now() - start) / 1000;
            if (uTimeLoc) gl.uniform1f(uTimeLoc, t);
            if (uZoomLoc) gl.uniform1f(uZoomLoc, zoomVal);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            if (!pauseMotion && !isSoftwareGl && activeActIndex === 9) {
              raf = window.requestAnimationFrame(render);
            }
          };
          render();
          return () => {
            window.cancelAnimationFrame(raf);
            gl.deleteBuffer(buf);
            gl.deleteProgram(prog);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
          };
        }
      }
    }

    // 2D fallback grain schematic if WebGL unavailable
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0D0F12';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(236, 233, 226, 0.35)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 95, 0);
        ctx.lineTo(i * 80 + 25, canvas.height);
        ctx.stroke();
      }
      ctx.fillStyle = '#ECE9E2';
      ctx.fillRect(canvas.width / 2 - 1, 0, 2, canvas.height);
    }
    return undefined;
  }, [zoomIdx, pauseMotion, isSoftwareGl, activeActIndex]);

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-09-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel carbon-panel" style={{ padding: '1.75rem clamp(1.25rem, 3vw, 2.5rem)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <h2 id="act-09-heading" className="type-mono" style={{ margin: 0 }}>
                09 / {act.title}
              </h2>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {ZOOM_LEVELS.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    className={`ts-btn ${zoomIdx === z.id ? 'ts-btn--active' : ''}`}
                    onClick={() => setZoomIdx(z.id)}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ border: '1px solid var(--line-hairline)', position: 'relative' }}>
                  <canvas
                    ref={canvasRef}
                    width={520}
                    height={190}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                    aria-label="Voronoi grain boundary comparison"
                  />
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '0.45rem 0.65rem',
                      borderTop: '1px solid var(--line-hairline)',
                      background: '#07080A',
                    }}
                  >
                    <span className="type-mono">PLAIN ALLOY</span>
                    <span className="type-mono" style={{ color: 'var(--bone)' }}>
                      SCALE: {ZOOM_LEVELS[zoomIdx]!.scaleText}
                    </span>
                    <span className="type-mono" style={{ color: 'var(--safe)' }}>
                      CARBIDE PINS
                    </span>
                  </div>
                </div>
                <div className="type-mono" style={{ marginTop: '0.5rem' }}>
                  {act.illustrationLabel}
                </div>
              </div>

              <div>
                <p className="type-body" style={{ margin: '0 0 1rem' }}>
                  {readingLevel === 'kid' ? act.kid : act.engineer}
                </p>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  {act.notes.map((n) => (
                    <span key={n} className="type-mono" style={{ color: 'var(--molten)' }}>
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Five-step test strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '1rem',
                borderTop: '1px solid var(--line-hairline)',
                paddingTop: '1rem',
              }}
            >
              {act.steps.map((st) => (
                <div key={st.num}>
                  <div className="type-mono" style={{ color: 'var(--bone)', marginBottom: '0.25rem' }}>
                    {st.num}  {st.name}
                  </div>
                  <p className="type-body" style={{ fontSize: '0.92rem', margin: 0, color: 'var(--mist)' }}>
                    {readingLevel === 'kid' ? st.kid : st.engineer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Act10HonestPart({ act }: { readonly act: ScriptAct10 }) {
  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-10-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel hairline-block" style={{ background: 'rgba(7,8,10,0.88)', paddingTop: '1.25rem' }}>
            <h2 id="act-10-heading" className="type-mono" style={{ margin: '0 0 1.25rem' }}>
              10 / {act.title}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '2rem' }}>
              {act.columns.map((col) => (
                <div key={col.heading} style={{ borderTop: '1px solid var(--line-strong)', paddingTop: '0.75rem' }}>
                  <h3 className="type-mono" style={{ color: 'var(--bone)', margin: '0 0 0.75rem' }}>
                    {col.heading}
                  </h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
                    {col.items.map((item) => (
                      <li key={item} className="type-body" style={{ fontSize: '1rem' }}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Act11History({ act }: { readonly act: ScriptAct11 }) {
  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-11-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel carbon-panel" style={{ padding: '2rem clamp(1.25rem, 3vw, 2.5rem)' }}>
            <h2 id="act-11-heading" className="type-mono" style={{ margin: '0 0 1.5rem' }}>
              11 / {act.title}
            </h2>

            {/* Horizontal CAD dimension line timeline */}
            <svg viewBox="0 0 1000 32" width="100%" height="32" aria-hidden="true" style={{ marginBottom: '1rem' }}>
              <line x1="16" y1="16" x2="984" y2="16" stroke="#ECE9E2" strokeWidth="1" />
              <polygon points="16,12 6,16 16,20" fill="#ECE9E2" />
              <polygon points="984,12 994,16 984,20" fill="#ECE9E2" />
              {act.markers.map((m, idx) => {
                const x = 60 + (idx * 880) / (act.markers.length - 1);
                return (
                  <g key={m.year}>
                    <line x1={x} y1="6" x2={x} y2="26" stroke="#ECE9E2" strokeWidth="1.2" />
                    <circle cx={x} cy="16" r="3" fill={idx === 6 ? '#FF8A1F' : '#ECE9E2'} />
                  </g>
                );
              })}
            </svg>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1.25rem' }}>
              {act.markers.map((m) => (
                <div key={m.year} style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '0.6rem' }}>
                  <div className="type-mono" style={{ color: 'var(--bone)' }}>{m.year}</div>
                  <div className="type-mono" style={{ fontSize: '0.6875rem', margin: '0.2rem 0 0.45rem' }}>{m.name}</div>
                  <p className="type-body" style={{ fontSize: '0.92rem', margin: 0 }}>
                    {m.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function OutroSection() {
  const { outro, footnote } = SCRIPT;
  return (
    <section
      id="outro"
      className="act-section"
      style={{ minHeight: `${outro.vh}vh` }}
      aria-labelledby="outro-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel hairline-block" style={{ paddingTop: '2rem', background: 'rgba(7,8,10,0.9)' }}>
            <h2
              id="outro-heading"
              className="type-display"
              style={{ fontSize: 'clamp(3.5rem, 9vw, 8.5rem)', margin: '0 0 1.5rem' }}
            >
              {outro.headline}
            </h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginBottom: '2.5rem' }}>
              {outro.links.map((lnk) => (
                <a
                  key={lnk.href}
                  href={lnk.href}
                  className="ts-btn"
                  style={{ fontSize: '0.85rem', padding: '0 1.75rem', minHeight: '52px' }}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(lnk.href);
                  }}
                >
                  {lnk.label}
                </a>
              ))}
            </div>

            <footer
              style={{
                borderTop: '1px solid var(--line-hairline)',
                paddingTop: '1rem',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <span className="type-mono">{outro.footerText}</span>
              <span className="type-mono">{footnote}</span>
              <a
                href={outro.footerLinkHref}
                className="type-mono"
                style={{ color: 'var(--bone)', borderBottom: '1px solid var(--line-strong)' }}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(outro.footerLinkHref);
                }}
              >
                {outro.footerLinkLabel}
              </a>
            </footer>
          </div>
        </div>
      </div>
    </section>
  );
}
