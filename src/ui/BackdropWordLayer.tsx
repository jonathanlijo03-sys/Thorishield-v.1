import React from 'react';
import { SCRIPT } from '../content/loadScript';
import { useExhibitStore } from '../state/useExhibitStore';

export function BackdropWordLayer() {
  const activeActIndex = useExhibitStore((s) => s.activeActIndex);

  const lines: string[] =
    activeActIndex <= 11
      ? (SCRIPT.acts.find((a) => a.index === activeActIndex)?.backdropWords ?? [])
      : [SCRIPT.outro.headline];

  const isDimmed =
    activeActIndex === 3 ||
    activeActIndex === 4 ||
    activeActIndex === 6 ||
    activeActIndex === 7;

  return (
    <div className="backdrop-layer" aria-hidden="true">
      {lines.map((line, i) => (
        <div key={`${activeActIndex}-${i}`} className="backdrop-word-mask">
          <div
            className={`backdrop-word-line ${isDimmed ? 'backdrop-word-line--dimmed' : ''}`}
            style={{ transitionDelay: `${i * 70}ms` }}
          >
            {line}
          </div>
        </div>
      ))}
    </div>
  );
}
