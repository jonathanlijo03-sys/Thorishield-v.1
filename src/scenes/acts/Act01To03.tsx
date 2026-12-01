import React from 'react';
import {
  SCRIPT,
  type ScriptAct01,
  type ScriptAct02,
  type ScriptAct03,
} from '../../content/loadScript';
import { useExhibitStore } from '../../state/useExhibitStore';
import { navigateTo } from '../../lib/router';

export function Act01Hero({ act }: { readonly act: ScriptAct01 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const pauseMotion = useExhibitStore((s) => s.pauseMotion);

  const scrollToAct2 = () => {
    const el = document.getElementById('act-02');
    if (el) {
      el.scrollIntoView({ behavior: pauseMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-01-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-left hairline-block copy-scrim copy-fade">
            <h1 id="act-01-heading" className="sr-only">
              {act.backdropWords.join(' ')}
            </h1>
            <h2 className="type-mono" style={{ margin: '0 0 0.75rem' }}>
              01 / {act.title}
            </h2>
            <p className="type-body" style={{ margin: '0 0 1.5rem' }}>
              {readingLevel === 'kid' ? act.kid : act.engineer}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '1rem 1.5rem',
                borderTop: '1px solid var(--line-hairline)',
                paddingTop: '1rem',
                marginBottom: '1.5rem',
              }}
            >
              {act.stats.map((st) => (
                <div key={st.value}>
                  <div
                    className="type-display"
                    style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)', color: 'var(--bone)' }}
                  >
                    {st.value}
                  </div>
                  <div className="type-mono" style={{ marginTop: '0.25rem' }}>
                    {st.label}
                    {st.concept && <span className="concept-flag">CONCEPT</span>}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
              <button type="button" className="ts-btn" onClick={scrollToAct2}>
                <span>{act.cta}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                  style={{ marginLeft: '0.6rem' }}
                >
                  <line x1="6" y1="1" x2="6" y2="10" stroke="currentColor" strokeWidth="1.2" />
                  <polyline points="2,7 6,11 10,7" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              </button>
              <a
                href="/text"
                className="type-mono"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/text');
                }}
              >
                PLAIN TEXT VERSION
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Act02OpenItUp({ act }: { readonly act: ScriptAct02 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const activeTourPart = useExhibitStore((s) => s.activeTourPart);
  const scrollProgress = useExhibitStore((s) => s.scrollProgress);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);

  const card = act.cards[Math.max(0, Math.min(act.cards.length - 1, activeTourPart - 1))]!;
  const isExplodingIntro = activeActIndex === 2 && scrollProgress < 0.14;

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-02-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-left hairline-block copy-scrim copy-fade">
            <h2 id="act-02-heading" className="type-mono" style={{ margin: '0 0 0.75rem' }}>
              02 / {act.title}
            </h2>

            {isExplodingIntro ? (
              <p className="type-body" style={{ margin: 0 }}>
                {readingLevel === 'kid' ? act.kid : act.engineer}
              </p>
            ) : (
              <div>
                <div className="part-card-num" aria-hidden="true">
                  {card.num}
                </div>
                <div className="type-mono" style={{ marginBottom: '0.25rem', color: 'var(--bone)' }}>
                  {card.partNo}
                </div>
                <h3 className="part-card-name">{card.name}</h3>
                <p className="type-body" style={{ margin: '0 0 0.75rem' }}>
                  {readingLevel === 'kid' ? card.kid : card.engineer}
                </p>
                {card.spec && (
                  <div className="type-mono" style={{ color: 'var(--bone)' }}>
                    {card.spec}
                    {card.concept && <span className="concept-flag">CONCEPT</span>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function DialGaugeSvg({
  value,
  max,
  accent,
  unit,
  label,
}: {
  readonly value: number;
  readonly max: number;
  readonly accent: string;
  readonly unit: string;
  readonly label: string;
}) {
  const frac = Math.min(1, Math.max(0, value / max));
  const angleDeg = -135 + frac * 270;
  const rad = (angleDeg * Math.PI) / 180;
  const nx = 60 + Math.sin(rad) * 34;
  const ny = 62 - Math.cos(rad) * 34;

  return (
    <svg width="120" height="110" viewBox="0 0 120 110" aria-label={`${label}: ${Math.round(value)} ${unit}`}>
      <circle cx="60" cy="62" r="44" fill="none" stroke="rgba(236,233,226,0.28)" strokeWidth="1" />
      <path
        d="M 28.9 93.1 A 44 44 0 1 1 91.1 93.1"
        fill="none"
        stroke="rgba(236,233,226,0.45)"
        strokeWidth="1.2"
      />
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const a = ((-135 + t * 270) * Math.PI) / 180;
        const x1 = 60 + Math.sin(a) * 38;
        const y1 = 62 - Math.cos(a) * 38;
        const x2 = 60 + Math.sin(a) * 44;
        const y2 = 62 - Math.cos(a) * 44;
        return (
          <line
            key={t}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#ECE9E2"
            strokeWidth="1"
          />
        );
      })}
      <line x1="60" y1="62" x2={nx} y2={ny} stroke={accent} strokeWidth="2" />
      <circle cx="60" cy="62" r="3.5" fill="#ECE9E2" />
      <text
        x="60"
        y="92"
        textAnchor="middle"
        fill={accent}
        fontFamily="JetBrains Mono, monospace"
        fontSize="11"
      >
        {Math.round(value)} {unit}
      </text>
      <text
        x="60"
        y="12"
        textAnchor="middle"
        fill="#8E98A4"
        fontFamily="JetBrains Mono, monospace"
        fontSize="9"
      >
        {label}
      </text>
    </svg>
  );
}

export function Act03WhyNotWater({ act }: { readonly act: ScriptAct03 }) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);
  const scrollProgress = useExhibitStore((s) => s.scrollProgress);
  const pauseMotion = useExhibitStore((s) => s.pauseMotion);

  // Climb counter 0 -> 150 as Act 03 enters
  const lwrAtm = pauseMotion || activeActIndex >= 3 ? Math.min(150, Math.round(150 * Math.min(1, Math.max(0.25, scrollProgress * 4.5)))) : 150;
  const displayAtm = activeActIndex > 3 ? 150 : lwrAtm;
  const paragraphs = readingLevel === 'kid' ? act.kid : act.engineer;

  return (
    <section
      id={act.id}
      className="act-section"
      style={{ minHeight: `${act.vh}vh` }}
      aria-labelledby="act-03-heading"
    >
      <div className="act-sticky">
        <div className="act-grid">
          <div className="col-panel carbon-panel" style={{ padding: '2rem clamp(1.5rem, 3vw, 2.5rem)' }}>
            <h2 id="act-03-heading" className="type-mono" style={{ margin: '0 0 1.25rem' }}>
              03 / {act.title}
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '2rem',
                marginBottom: '1.5rem',
              }}
            >
              {/* Left CAD drawing: Thick-walled LWR vessel + gauge climbing to 150 */}
              <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <span className="type-mono">WATER VESSEL (LWR)</span>
                  <span className="type-display" style={{ fontSize: '3rem', color: 'var(--alert)' }}>
                    {displayAtm} ATM
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <svg width="130" height="170" viewBox="0 0 130 170" aria-hidden="true">
                    {/* Thick steel pressure shell */}
                    <rect x="30" y="20" width="70" height="125" rx="0" fill="none" stroke="#ECE9E2" strokeWidth="10" />
                    <rect x="42" y="32" width="46" height="101" fill="none" stroke="#8EC3E6" strokeWidth="1" strokeDasharray="3 2" />
                    {/* Control rods */}
                    <line x1="55" y1="6" x2="55" y2="85" stroke="#ECE9E2" strokeWidth="2" />
                    <line x1="65" y1="6" x2="65" y2="85" stroke="#ECE9E2" strokeWidth="2" />
                    <line x1="75" y1="6" x2="75" y2="85" stroke="#ECE9E2" strokeWidth="2" />
                    <text x="65" y="162" textAnchor="middle" fill="#8E98A4" fontFamily="JetBrains Mono, monospace" fontSize="9">
                      WALL ~200 MM STEEL
                    </text>
                  </svg>
                  <DialGaugeSvg value={displayAtm} max={160} accent="#FF5148" unit="ATM" label="PRESSURE" />
                </div>
              </div>

              {/* Right CAD drawing: Thin ThoriShield vessel + gauge at 1 */}
              <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <span className="type-mono">THORISHIELD CORE</span>
                  <span className="type-display" style={{ fontSize: '3rem', color: 'var(--molten)' }}>
                    1 ATM
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <svg width="130" height="170" viewBox="0 0 130 170" aria-hidden="true">
                    {/* Thin 20 mm stainless vessel */}
                    <rect x="38" y="25" width="54" height="112" fill="none" stroke="#ECE9E2" strokeWidth="2" />
                    {/* Liquid molten salt */}
                    <rect x="42" y="42" width="46" height="90" fill="#FF8A1F" fillOpacity="0.35" stroke="#FF8A1F" strokeWidth="1" />
                    {/* Freeze plug drain */}
                    <line x1="65" y1="137" x2="65" y2="156" stroke="#FF8A1F" strokeWidth="2" />
                    <text x="65" y="166" textAnchor="middle" fill="#8E98A4" fontFamily="JetBrains Mono, monospace" fontSize="9">
                      WALL 20 MM (CONCEPT)
                    </text>
                  </svg>
                  <DialGaugeSvg value={1} max={160} accent="#A6E36E" unit="ATM" label="PRESSURE" />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
              {paragraphs.map((p, idx) => (
                <p key={idx} className="type-body" style={{ margin: 0 }}>
                  {p}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ExhibitFootnote() {
  return (
    <div className="type-mono" style={{ padding: '1rem 44px', borderTop: '1px solid var(--line-hairline)' }}>
      {SCRIPT.footnote}
    </div>
  );
}
