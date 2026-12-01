import React, { useState } from 'react';
import ThoriShieldScene from '../model/ThoriShieldScene';

const REF_IMAGES = [
  'ref-model-01-iso-container-drawing.png',
  'ref-model-02-container-reactor-layout.png',
  'ref-model-03-ornl-core-drawing.png',
  'ref-model-04-msr-vessel-cutaways.png',
  'ref-model-05-msr-process-flow.png',
  'ref-model-06-hx-cutaway.png',
  'ref-model-07-hx-elements.png',
  'ref-model-08-weld-seam.png',
  'ref-model-09-container-wall-wear.png',
  'ref-model-10-snow-ground.png',
];

export default function DevComparePage() {
  const [selectedRef, setSelectedRef] = useState(REF_IMAGES[0]!);
  const [overlayOpacity, setOverlayOpacity] = useState(0.45);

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
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div className="type-mono">DEV ONLY — REFERENCE PROPORTION CHECKER</div>
          <h1 className="type-display" style={{ fontSize: '2.8rem', margin: 0 }}>
            MODEL VS REFERENCE
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <select
            value={selectedRef}
            onChange={(e) => setSelectedRef(e.target.value)}
            aria-label="Select reference image"
            style={{
              minHeight: '44px',
              background: 'var(--carbon)',
              border: '1px solid var(--line-strong)',
              color: 'var(--bone)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              padding: '0 0.75rem',
            }}
          >
            {REF_IMAGES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <label className="type-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>OVERLAY OPACITY ({Math.round(overlayOpacity * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div style={{ position: 'relative', height: '520px', border: '1px solid var(--line-strong)', overflow: 'hidden' }}>
          <ThoriShieldScene mode="explore" />
          <img
            src={`/__ref/${selectedRef}`}
            alt={`Reference overlay ${selectedRef}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              opacity: overlayOpacity,
            }}
          />
        </div>

        <div style={{ height: '520px', border: '1px solid var(--line-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0D0F12' }}>
          <img
            src={`/__ref/${selectedRef}`}
            alt={`Reference sheet ${selectedRef}`}
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          />
        </div>
      </div>
    </main>
  );
}
