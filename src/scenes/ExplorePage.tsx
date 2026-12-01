import React, { useEffect } from 'react';
import { SCRIPT, type ScriptAct02 } from '../content/loadScript';
import { powerTimeline } from '../lib/physics';
import { PART_METADATA } from '../model/params';
import { useExhibitStore, type CadViewMode, type SectionAxis } from '../state/useExhibitStore';

export function ExplorePage() {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const selectedPartNo = useExhibitStore((s) => s.selectedPartNo);
  const setSelectedPartNo = useExhibitStore((s) => s.setSelectedPartNo);
  const explodeAmount = useExhibitStore((s) => s.explodeAmount);
  const setExplodeAmount = useExhibitStore((s) => s.setExplodeAmount);
  const sectionAxis = useExhibitStore((s) => s.sectionAxis);
  const setSectionAxis = useExhibitStore((s) => s.setSectionAxis);
  const sectionPos = useExhibitStore((s) => s.sectionPos);
  const setSectionPos = useExhibitStore((s) => s.setSectionPos);
  const cadView = useExhibitStore((s) => s.cadView);
  const setCadView = useExhibitStore((s) => s.setCadView);
  const functionColours = useExhibitStore((s) => s.functionColours);
  const setFunctionColours = useExhibitStore((s) => s.setFunctionColours);
  const glassHousing = useExhibitStore((s) => s.glassHousing);
  const setGlassHousing = useExhibitStore((s) => s.setGlassHousing);
  const flowActive = useExhibitStore((s) => s.flowActive);
  const setFlowActive = useExhibitStore((s) => s.setFlowActive);
  const flowPaused = useExhibitStore((s) => s.flowPaused);
  const setFlowPaused = useExhibitStore((s) => s.setFlowPaused);
  const stepFlow = useExhibitStore((s) => s.stepFlow);
  const cutPowerTriggered = useExhibitStore((s) => s.cutPowerTriggered);
  const cutPowerElapsed = useExhibitStore((s) => s.cutPowerElapsed);
  const triggerCutPower = useExhibitStore((s) => s.triggerCutPower);
  const resetCutPower = useExhibitStore((s) => s.resetCutPower);
  const triggerResetCamera = useExhibitStore((s) => s.triggerResetCamera);

  // Escape resets camera & modes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerResetCamera();
        resetCutPower();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerResetCamera, resetCutPower]);

  const act02 = SCRIPT.acts[1] as ScriptAct02;
  const activeCard = act02.cards.find((c) => c.partNo === selectedPartNo) ?? null;
  const isPaper = cadView === 'paper';
  const timeline = powerTimeline(cutPowerElapsed);
  const statusLines = (SCRIPT.acts[7] as { statusLines: string[] }).statusLines;

  return (
    <main
      id="main-content"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 12,
        pointerEvents: 'none',
        color: isPaper ? 'var(--ink)' : 'var(--bone)',
      }}
    >
      <h1 className="sr-only">EXPLORE THE THORISHIELD MACHINE IN 3D</h1>

      {/* Left 13-assembly drawer */}
      <aside
        aria-label="Machine assemblies"
        style={{
          position: 'fixed',
          top: '84px',
          left: '24px',
          bottom: '96px',
          width: 'clamp(220px, 22vw, 300px)',
          overflowY: 'auto',
          pointerEvents: 'auto',
          background: isPaper ? 'rgba(243, 241, 234, 0.94)' : 'rgba(7, 8, 10, 0.88)',
          border: `1px solid ${isPaper ? 'rgba(11, 12, 14, 0.25)' : 'var(--line-hairline)'}`,
          padding: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span className="type-mono" style={{ color: isPaper ? 'var(--ink)' : 'var(--mist)' }}>
            13 ASSEMBLIES
          </span>
          <button
            type="button"
            className="type-mono"
            style={{
              background: 'transparent',
              border: 0,
              cursor: 'pointer',
              color: isPaper ? 'var(--ink)' : 'var(--bone)',
              padding: '4px',
            }}
            onClick={() => {
              setSelectedPartNo(null);
              triggerResetCamera();
            }}
          >
            RESET
          </button>
        </div>

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '2px' }}>
          {PART_METADATA.map((p) => {
            const selected = selectedPartNo === p.partNo;
            return (
              <li key={p.partNo}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedPartNo(selected ? null : p.partNo)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    minHeight: '36px',
                    padding: '0.3rem 0.5rem',
                    border: `1px solid ${selected ? (isPaper ? 'var(--ink)' : 'var(--bone)') : 'transparent'}`,
                    background: selected ? (isPaper ? 'var(--ink)' : 'var(--bone)') : 'transparent',
                    color: selected ? (isPaper ? 'var(--paper)' : 'var(--void)') : isPaper ? 'var(--ink)' : 'var(--bone)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.6875rem',
                    letterSpacing: '0.06em',
                    cursor: 'pointer',
                  }}
                >
                  <span>{String(p.index).padStart(2, '0')} {p.name}</span>
                  <span style={{ opacity: 0.7 }}>{p.partNo}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {activeCard && (
          <div style={{ borderTop: '1px solid var(--line-strong)', marginTop: '0.75rem', paddingTop: '0.75rem' }}>
            <div className="type-mono" style={{ color: isPaper ? 'var(--ink)' : 'var(--molten)' }}>
              {activeCard.partNo}  {activeCard.name}
            </div>
            <p className="type-body" style={{ fontSize: '0.9rem', margin: '0.4rem 0', color: isPaper ? 'var(--ink)' : 'var(--bone)' }}>
              {readingLevel === 'kid' ? activeCard.kid : activeCard.engineer}
            </p>
            {activeCard.spec && (
              <div className="type-mono" style={{ color: isPaper ? 'var(--ink)' : 'var(--mist)' }}>
                {activeCard.spec}
                {activeCard.concept && <span className="concept-flag">CONCEPT</span>}
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Bottom-centre hairline mono toolbar */}
      <div
        role="toolbar"
        aria-label="3D inspection controls"
        style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0.5rem',
          maxWidth: '92vw',
          background: isPaper ? 'rgba(243, 241, 234, 0.96)' : 'rgba(7, 8, 10, 0.92)',
          border: `1px solid ${isPaper ? 'var(--ink)' : 'var(--line-strong)'}`,
          padding: '0.45rem 0.65rem',
        }}
      >
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }} className="type-mono">
          <span>EXPLODE</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={explodeAmount}
            onChange={(e) => setExplodeAmount(Number(e.target.value))}
            aria-label="Explode amount"
            style={{ width: '80px', accentColor: '#FF8A1F' }}
          />
        </label>

        <div style={{ display: 'inline-flex', border: '1px solid var(--line-hairline)' }}>
          {(['none', 'x', 'y', 'z', 'wedge'] as SectionAxis[]).map((ax) => (
            <button
              key={ax}
              type="button"
              className={`ts-btn ${sectionAxis === ax ? 'ts-btn--active' : ''}`}
              style={{ minHeight: '36px', padding: '0 0.5rem', border: 0 }}
              onClick={() => setSectionAxis(ax)}
            >
              {ax === 'none' ? 'SOLID' : ax.toUpperCase()}
            </button>
          ))}
        </div>

        {(sectionAxis === 'x' || sectionAxis === 'y' || sectionAxis === 'z') && (
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={sectionPos}
            onChange={(e) => setSectionPos(Number(e.target.value))}
            aria-label="Section slice position"
            style={{ width: '70px', accentColor: '#FF8A1F' }}
          />
        )}

        <div style={{ display: 'inline-flex', border: '1px solid var(--line-hairline)' }}>
          {(['off', 'dark', 'paper'] as CadViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`ts-btn ${cadView === mode ? 'ts-btn--active' : ''}`}
              style={{ minHeight: '36px', padding: '0 0.5rem', border: 0 }}
              onClick={() => setCadView(mode)}
            >
              CAD {mode.toUpperCase()}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`ts-btn ${flowActive ? 'ts-btn--active' : ''}`}
          style={{ minHeight: '36px', padding: '0 0.65rem' }}
          aria-pressed={flowActive}
          onClick={() => setFlowActive(!flowActive)}
        >
          FLOW
        </button>

        {flowActive && (
          <>
            <button
              type="button"
              className="ts-btn"
              style={{ minHeight: '36px', padding: '0 0.5rem' }}
              onClick={() => setFlowPaused(!flowPaused)}
            >
              {flowPaused ? 'PLAY' : 'PAUSE'}
            </button>
            <button
              type="button"
              className="ts-btn"
              style={{ minHeight: '36px', padding: '0 0.5rem' }}
              onClick={stepFlow}
            >
              STEP
            </button>
          </>
        )}

        <button
          type="button"
          className={`ts-btn ${functionColours ? 'ts-btn--active' : ''}`}
          style={{ minHeight: '36px', padding: '0 0.65rem' }}
          aria-pressed={functionColours}
          onClick={() => setFunctionColours(!functionColours)}
        >
          FUNCTION
        </button>

        <button
          type="button"
          className={`ts-btn ${glassHousing ? 'ts-btn--active' : ''}`}
          style={{ minHeight: '36px', padding: '0 0.65rem' }}
          aria-pressed={glassHousing}
          onClick={() => setGlassHousing(!glassHousing)}
        >
          GLASS
        </button>

        <button
          type="button"
          className={`ts-btn ${cutPowerTriggered ? 'ts-btn--active' : 'ts-btn--heat'}`}
          style={{ minHeight: '36px', padding: '0 0.75rem' }}
          onClick={() => (cutPowerTriggered ? resetCutPower() : triggerCutPower())}
        >
          {cutPowerTriggered ? 'RESET POWER' : 'CUT THE POWER'}
        </button>
      </div>

      {cutPowerTriggered && (
        <div
          aria-live="polite"
          className="type-mono"
          style={{
            position: 'fixed',
            top: '84px',
            right: '24px',
            background: 'rgba(7, 8, 10, 0.9)',
            border: '1px solid var(--molten)',
            color: cutPowerElapsed >= 13 ? 'var(--safe)' : 'var(--molten)',
            padding: '0.6rem 0.9rem',
          }}
        >
          {statusLines[timeline.statusIndex]}
        </div>
      )}
    </main>
  );
}
