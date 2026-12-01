import React from 'react';
import { SCRIPT } from '../content/loadScript';
import { ACT_RANGES } from '../lib/scrollTimeline';
import { navigateTo, type AppRoute } from '../lib/router';
import { useExhibitStore } from '../state/useExhibitStore';

interface HudProps {
  readonly route: AppRoute;
}

export function Hud({ route }: HudProps) {
  const readingLevel = useExhibitStore((s) => s.readingLevel);
  const setReadingLevel = useExhibitStore((s) => s.setReadingLevel);
  const pauseMotion = useExhibitStore((s) => s.pauseMotion);
  const togglePauseMotion = useExhibitStore((s) => s.togglePauseMotion);
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);
  const cameraReadout = useExhibitStore((s) => s.cameraReadout);
  const cutPowerTriggered = useExhibitStore((s) => s.cutPowerTriggered);
  const cutPowerElapsed = useExhibitStore((s) => s.cutPowerElapsed);
  const cadView = useExhibitStore((s) => s.cadView);

  const actObj = SCRIPT.acts.find((a) => a.index === activeActIndex);
  const sceneIndexText =
    route === 'home'
      ? activeActIndex <= 11 && actObj
        ? `${String(actObj.index).padStart(2, '0')} / 11  ${actObj.title}`
        : 'OUTRO  TAKE IT APART'
      : route.toUpperCase();

  // Dim HUD slightly during Cut the Power transition (0..13s)
  const hudDimmed = cutPowerTriggered && cutPowerElapsed < 13;
  const isPaper = cadView === 'paper' && route === 'explore';

  const scrollToAct = (actNum: number) => {
    const targetRange = ACT_RANGES.find((r) => r.index === actNum);
    if (!targetRange) return;
    const el = document.getElementById(targetRange.id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY + 2;
      window.scrollTo({
        top,
        behavior: pauseMotion ? 'auto' : 'smooth',
      });
      return;
    }
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round((targetRange.start + 0.002) * docHeight),
      behavior: pauseMotion ? 'auto' : 'smooth',
    });
  };

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigateTo(path);
  };

  return (
    <header
      className="no-print"
      style={{
        opacity: hudDimmed ? 0.55 : 1,
        transition: 'opacity 300ms ease',
        color: isPaper ? 'var(--ink)' : undefined,
      }}
    >
      {/* 14 px L-shaped registration marks 24 px from each viewport corner */}
      <div className="hud-corner hud-corner--tl" aria-hidden="true" />
      <div className="hud-corner hud-corner--tr" aria-hidden="true" />
      <div className="hud-corner hud-corner--bl" aria-hidden="true" />
      <div className="hud-corner hud-corner--br" aria-hidden="true" />

      <div className="hud-top">
        <a
          href="/"
          className="hud-wordmark"
          onClick={(e) => handleNav(e, '/')}
          style={{ color: isPaper ? 'var(--ink)' : undefined }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
            <line x1="12" y1="17" x2="12" y2="23" stroke="#FF8A1F" strokeWidth="1.5" />
          </svg>
          <span>THORISHIELD</span>
        </a>

        <div
          className="hud-scene-index"
          aria-live="polite"
          style={{ color: isPaper ? 'var(--ink)' : undefined }}
        >
          {sceneIndexText}
        </div>

        <nav className="hud-controls" aria-label="Primary controls">
          <div className="level-switch" role="group" aria-label="Reading level">
            <span
              className={`level-switch-indicator ${
                readingLevel === 'engineer' ? 'level-switch-indicator--engineer' : ''
              }`}
              aria-hidden="true"
            />
            <button
              type="button"
              className={`level-switch-btn ${readingLevel === 'kid' ? 'level-switch-btn--active' : ''}`}
              aria-pressed={readingLevel === 'kid'}
              onClick={() => setReadingLevel('kid')}
            >
              KID
            </button>
            <button
              type="button"
              className={`level-switch-btn ${
                readingLevel === 'engineer' ? 'level-switch-btn--active' : ''
              }`}
              aria-pressed={readingLevel === 'engineer'}
              onClick={() => setReadingLevel('engineer')}
            >
              ENGINEER
            </button>
          </div>

          <a
            href="/explore"
            className={`hud-nav-link ${route === 'explore' ? 'hud-nav-link--active' : ''}`}
            onClick={(e) => handleNav(e, '/explore')}
            style={{ color: isPaper ? 'var(--ink)' : undefined }}
          >
            EXPLORE
          </a>
          <a
            href="/drawings"
            className={`hud-nav-link ${route === 'drawings' ? 'hud-nav-link--active' : ''}`}
            onClick={(e) => handleNav(e, '/drawings')}
            style={{ color: isPaper ? 'var(--ink)' : undefined }}
          >
            DRAWINGS
          </a>

          <button
            type="button"
            className="hud-motion-btn"
            aria-pressed={pauseMotion}
            onClick={togglePauseMotion}
          >
            {pauseMotion ? 'MOTION PAUSED' : 'PAUSE MOTION'}
          </button>
        </nav>
      </div>

      {/* Bottom-left vertical ladder of 11 ticks on Home */}
      {route === 'home' && (
        <nav aria-label="Act navigation">
          <ol className="hud-ladder">
            {SCRIPT.acts.map((act) => {
              const active = act.index === activeActIndex;
              return (
                <li key={act.id}>
                  <button
                    type="button"
                    className={`hud-ladder-btn ${active ? 'hud-ladder-btn--active' : ''}`}
                    aria-current={active ? 'step' : undefined}
                    aria-label={`Jump to Act ${String(act.index).padStart(2, '0')}: ${act.title}`}
                    onClick={() => scrollToAct(act.index)}
                  >
                    <span className="hud-ladder-tick" aria-hidden="true" />
                    <span>{String(act.index).padStart(2, '0')}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* Bottom-right live camera coordinates (X Y Z in metres, hidden on mobile) */}
      {(route === 'home' || route === 'explore') && (
        <div
          className="hud-camera-readout"
          aria-hidden="true"
          style={{
            color: isPaper ? 'var(--ink)' : undefined,
            background: isPaper ? 'rgba(243, 241, 234, 0.85)' : undefined,
          }}
        >
          {`X ${cameraReadout.x.toFixed(1)} M   Y ${cameraReadout.y.toFixed(1)} M   Z ${cameraReadout.z.toFixed(1)} M`}
        </div>
      )}
    </header>
  );
}
