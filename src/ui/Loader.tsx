import React from 'react';
import { SCRIPT } from '../content/loadScript';
import { useExhibitStore } from '../state/useExhibitStore';

export function Loader() {
  const loaderProgress = useExhibitStore((s) => s.loaderProgress);
  const loaderDone = useExhibitStore((s) => s.loaderDone);

  if (loaderDone) return null;

  const pct = Math.round(Math.min(1, Math.max(0.15, loaderProgress)) * 100);
  const fillHeight = Math.round(32 * (pct / 100));

  return (
    <div
      className={`loader-overlay ${loaderDone ? 'loader-overlay--done' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={SCRIPT.loaderLabel}
    >
      <svg
        width="168"
        height="96"
        viewBox="0 0 168 96"
        fill="none"
        aria-hidden="true"
      >
        {/* Falling molten droplet (Liquid M1) */}
        <path
          d="M84 6 C88 14 90 19 90 23 A6 6 0 1 1 78 23 C78 19 80 14 84 6 Z"
          fill="#FF8A1F"
        />
        {/* 40-ft container silhouette */}
        <rect
          x="18"
          y="42"
          width="132"
          height="38"
          stroke="#ECE9E2"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        {/* Container fill rising from floor */}
        <rect
          x="21"
          y={77 - fillHeight}
          width="126"
          height={fillHeight}
          fill="#FF8A1F"
          fillOpacity="0.88"
        />
        {/* Corner casting marks */}
        <rect x="18" y="42" width="6" height="6" stroke="#ECE9E2" strokeWidth="1" />
        <rect x="144" y="42" width="6" height="6" stroke="#ECE9E2" strokeWidth="1" />
        <rect x="18" y="74" width="6" height="6" stroke="#ECE9E2" strokeWidth="1" />
        <rect x="144" y="74" width="6" height="6" stroke="#ECE9E2" strokeWidth="1" />
      </svg>
      <div className="type-mono">{SCRIPT.loaderLabel}</div>
    </div>
  );
}
