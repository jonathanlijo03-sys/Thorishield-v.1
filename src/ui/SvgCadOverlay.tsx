import React from 'react';
import type { CadOverlaySnapshot } from '../model/ThoriShieldScene';

interface SvgCadOverlayProps {
  readonly snapshot: CadOverlaySnapshot;
  readonly darkPaper: boolean;
}

export function SvgCadOverlay({ snapshot, darkPaper }: SvgCadOverlayProps) {
  if (snapshot.dims.length === 0 && snapshot.balloons.length === 0) return null;

  const strokeColor = darkPaper ? '#0B0C0E' : '#ECE9E2';
  const fillBg = darkPaper ? '#F3F1EA' : '#07080A';

  return (
    <svg
      className="cad-balloon-layer"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      {snapshot.dims.map((d) => {
        if (!d.visible) return null;
        const mx = (d.x1 + d.x2) / 2;
        const my = (d.y1 + d.y2) / 2;
        return (
          <g key={d.id}>
            <line
              x1={d.x1}
              y1={d.y1}
              x2={d.x2}
              y2={d.y2}
              stroke={strokeColor}
              strokeWidth={1}
              strokeDasharray="4 2"
            />
            <circle cx={d.x1} cy={d.y1} r={2.5} fill={strokeColor} />
            <circle cx={d.x2} cy={d.y2} r={2.5} fill={strokeColor} />
            <rect
              x={mx - 48}
              y={my - 10}
              width={96}
              height={18}
              fill={fillBg}
              stroke={strokeColor}
              strokeWidth={0.75}
            />
            <text
              x={mx}
              y={my + 3}
              textAnchor="middle"
              fill={strokeColor}
              fontFamily="JetBrains Mono, monospace"
              fontSize={10}
              letterSpacing="0.06em"
            >
              {d.label}
            </text>
          </g>
        );
      })}

      {snapshot.balloons.map((b) => {
        if (!b.visible) return null;
        return (
          <g key={b.partNo}>
            <line
              x1={b.ax}
              y1={b.ay}
              x2={b.bx}
              y2={b.by}
              stroke={strokeColor}
              strokeWidth={1}
            />
            <circle cx={b.ax} cy={b.ay} r={3} fill={strokeColor} />
            <circle
              cx={b.bx}
              cy={b.by}
              r={14}
              fill={fillBg}
              stroke={strokeColor}
              strokeWidth={1.2}
            />
            <text
              x={b.bx}
              y={b.by + 3.5}
              textAnchor="middle"
              fill={strokeColor}
              fontFamily="JetBrains Mono, monospace"
              fontSize={10}
              fontWeight={600}
            >
              {String(b.index).padStart(2, '0')}
            </text>
            <text
              x={b.bx + 20}
              y={b.by + 3.5}
              fill={strokeColor}
              fontFamily="JetBrains Mono, monospace"
              fontSize={10}
              letterSpacing="0.08em"
            >
              {b.partNo}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
