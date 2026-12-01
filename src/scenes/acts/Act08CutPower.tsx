import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ScriptAct08 } from '../../content/loadScript';
import { powerTimeline } from '../../lib/physics';
import { useExhibitStore } from '../../state/useExhibitStore';

export function Act08CutPower({ act }: { readonly act: ScriptAct08 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const cutPowerTriggered = useExhibitStore((s) => s.cutPowerTriggered);
  const cutPowerElapsed = useExhibitStore((s) => s.cutPowerElapsed);
  const triggerCutPower = useExhibitStore((s) => s.triggerCutPower);
  const resetCutPower = useExhibitStore((s) => s.resetCutPower);

  const [leverPull, setLeverPull] = useState(0); // 0..1
  const [holdProgress, setHoldProgress] = useState(0); // 0..1 for 400ms keyboard hold
  const dragStartY = useRef<number | null>(null);
  const holdRafRef = useRef<number>(0);

  const fireCutPower = useCallback(() => {
    setLeverPull(1);
    setHoldProgress(0);
    triggerCutPower();
  }, [triggerCutPower]);

  const handleReset = useCallback(() => {
    setLeverPull(0);
    setHoldProgress(0);
    resetCutPower();
  }, [resetCutPower]);

  // Pointer drag down on the physical breaker lever
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (cutPowerTriggered) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartY.current = e.clientY;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null || cutPowerTriggered) return;
    const dy = Math.max(0, e.clientY - dragStartY.current);
    const frac = Math.min(1, dy / 56);
    setLeverPull(frac);
    if (frac >= 0.72) {
      dragStartY.current = null;
      fireCutPower();
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartY.current === null) return;
    const dy = e.clientY - dragStartY.current;
    dragStartY.current = null;
    if (!cutPowerTriggered && Math.abs(dy) < 6) {
      // Allow single deliberate click fallback on the breaker switch button as well
      fireCutPower();
    } else if (!cutPowerTriggered) {
      setLeverPull(0);
    }
  };

  // Keyboard Enter or Space hold for 400 ms
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (cutPowerTriggered) return;
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      const start = performance.now();
      const tickHold = () => {
        const elapsed = performance.now() - start;
        const frac = Math.min(1, elapsed / 400);
        setHoldProgress(frac);
        setLeverPull(frac);
        if (frac >= 1) {
          fireCutPower();
        } else {
          holdRafRef.current = window.requestAnimationFrame(tickHold);
        }
      };
      holdRafRef.current = window.requestAnimationFrame(tickHold);
    }
  };

  const onKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      window.cancelAnimationFrame(holdRafRef.current);
      if (!cutPowerTriggered) {
        setHoldProgress(0);
        setLeverPull(0);
      }
    }
  };

  useEffect(() => {
    return () => window.cancelAnimationFrame(holdRafRef.current);
  }, []);

  const state = powerTimeline(cutPowerElapsed);
  const currentStatus = cutPowerTriggered
    ? act.statusLines[state.statusIndex] ?? act.statusLines[0]!
    : 'NORMAL OPERATION  FAN COOLING PLUG';
  const showSafeStamp = cutPowerTriggered && cutPowerElapsed >= 13;

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-08-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-left hairline-block copy-fade">
            <h2 id="act-08-heading" className="type-mono" style={{ margin: '0 0 0.75rem' }}>
              08 / {act.title}
            </h2>

            {/* Physical-looking vector breaker lever */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1rem' }}>
              <div
                role="button"
                tabIndex={0}
                aria-label={`${act.leverLabel}. Drag down or hold Enter or Space for 400 milliseconds.`}
                aria-pressed={cutPowerTriggered}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                style={{
                  border: `1px solid ${cutPowerTriggered ? 'var(--molten)' : 'var(--line-strong)'}`,
                  background: '#0D0F12',
                  padding: '0.6rem 0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.9rem',
                  cursor: cutPowerTriggered ? 'default' : 'ns-resize',
                  userSelect: 'none',
                  touchAction: 'none',
                }}
              >
                <svg width="38" height="68" viewBox="0 0 38 68" aria-hidden="true">
                  <rect x="14" y="6" width="10" height="56" fill="#07080A" stroke="rgba(236,233,226,0.35)" />
                  <line x1="6" y1="16" x2="12" y2="16" stroke="#A6E36E" strokeWidth="1.5" />
                  <line x1="6" y1="52" x2="12" y2="52" stroke="#FF8A1F" strokeWidth="1.5" />
                  <rect
                    x="4"
                    y={8 + leverPull * 38}
                    width="30"
                    height="12"
                    fill={cutPowerTriggered ? '#FF8A1F' : '#ECE9E2'}
                  />
                </svg>
                <div>
                  <div className="type-mono" style={{ color: 'var(--bone)' }}>
                    {act.leverLabel}
                  </div>
                  <div className="type-mono" style={{ fontSize: '0.625rem', marginTop: '0.25rem' }}>
                    {holdProgress > 0
                      ? `HOLDING ${Math.round(holdProgress * 100)}%`
                      : 'DRAG DOWN / HOLD ENTER'}
                  </div>
                </div>
              </div>

              {cutPowerTriggered && (
                <button type="button" className="ts-btn" onClick={handleReset}>
                  {act.resetLabel}
                </button>
              )}

              {showSafeStamp && (
                <div
                  className="type-display"
                  style={{
                    border: '2px solid var(--safe)',
                    color: 'var(--safe)',
                    padding: '0.2rem 0.75rem',
                    fontSize: '2rem',
                  }}
                >
                  {act.stampLabel}
                </div>
              )}
            </div>

            <div
              className="type-mono"
              aria-live="polite"
              style={{
                color: showSafeStamp ? 'var(--safe)' : cutPowerTriggered ? 'var(--molten)' : 'var(--bone)',
                marginBottom: '0.9rem',
                minHeight: '1.4em',
              }}
            >
              {currentStatus}
            </div>

            <p className="type-body" style={{ margin: '0 0 0.75rem' }}>
              {readingLevel === 'kid' ? act.kid : act.engineer}
            </p>
            <div className="type-mono">{act.timingNote}</div>
          </div>

          {/* Right sidebar: WHY SKINNY TANKS? */}
          <div className="col-right hairline-block copy-fade" style={{ background: 'rgba(7, 8, 10, 0.85)', padding: '1rem' }}>
            <h3 className="type-mono" style={{ color: 'var(--bone)', margin: '0 0 0.75rem' }}>
              {act.sidebar.title}
            </h3>

            {/* Wide drum vs narrow pipes neutron diagram */}
            <svg viewBox="0 0 320 96" width="100%" height="90" aria-hidden="true" style={{ marginBottom: '0.75rem' }}>
              <rect x="16" y="16" width="84" height="64" fill="none" stroke="#FF5148" strokeWidth="1.5" />
              <line x1="36" y1="36" x2="72" y2="54" stroke="#FFD08A" strokeWidth="1" />
              <polyline points="72,54 44,68 62,28" fill="none" stroke="#FFD08A" strokeWidth="1" />
              <text x="58" y="90" textAnchor="middle" fill="#8E98A4" fontFamily="JetBrains Mono, monospace" fontSize="8">
                WIDE DRUM: STAYS IN
              </text>

              {[180, 210, 240, 270].map((tx) => (
                <rect key={tx} x={tx} y="16" width="14" height="64" fill="none" stroke="#A6E36E" strokeWidth="1.2" />
              ))}
              <line x1="187" y1="38" x2="205" y2="24" stroke="#8EC3E6" strokeWidth="1" />
              <line x1="247" y1="48" x2="266" y2="62" stroke="#8EC3E6" strokeWidth="1" />
              <text x="232" y="90" textAnchor="middle" fill="#8E98A4" fontFamily="JetBrains Mono, monospace" fontSize="8">
                SKINNY TANKS: ESCAPES
              </text>
            </svg>

            <p className="type-body" style={{ fontSize: '0.95rem', margin: '0 0 0.65rem' }}>
              {readingLevel === 'kid' ? act.sidebar.kid : act.sidebar.engineer}
            </p>
            <div className="type-mono" style={{ fontSize: '0.6875rem' }}>
              {act.sidebar.verifyNote}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
