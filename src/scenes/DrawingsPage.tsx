import React, { useEffect, useRef, useState } from 'react';
import {
  CAD_SHEETS,
  GENERAL_NOTES,
  REVISION_ROW,
  type CadDimensionItem,
  type CadElement,
} from '../cad/sheets';

function strokeWidthForLayer(layer: CadElement['layer']): number {
  switch (layer) {
    case 'visible':
      return 1.6;
    case 'hatch':
      return 0.7;
    case 'center':
    case 'hidden':
    case 'narrow':
    default:
      return 1.0;
  }
}

function dashArrayForLayer(layer: CadElement['layer']): string | undefined {
  if (layer === 'center') return '8 2 2 2';
  if (layer === 'hidden') return '4 2';
  return undefined;
}

function DimensionSvg({ dim, ink }: { readonly dim: CadDimensionItem; readonly ink: string }) {
  const dx = dim.x2 - dim.x1;
  const dy = dim.y2 - dim.y1;
  const isHoriz = Math.abs(dx) >= Math.abs(dy);

  if (isHoriz) {
    const dimY = dim.y1 + dim.offset;
    const extDir = dim.offset >= 0 ? 1 : -1;
    const midX = (dim.x1 + dim.x2) / 2;
    return (
      <g>
        <line
          x1={dim.x1}
          y1={dim.y1 + extDir * 1}
          x2={dim.x1}
          y2={dimY + extDir * 2}
          stroke={ink}
          strokeWidth={0.8}
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={dim.x2}
          y1={dim.y2 + extDir * 1}
          x2={dim.x2}
          y2={dimY + extDir * 2}
          stroke={ink}
          strokeWidth={0.8}
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={dim.x1}
          y1={dimY}
          x2={dim.x2}
          y2={dimY}
          stroke={ink}
          strokeWidth={0.9}
          vectorEffect="non-scaling-stroke"
        />
        <polygon points={`${dim.x1},${dimY} ${dim.x1 + 3},${dimY - 0.9} ${dim.x1 + 3},${dimY + 0.9}`} fill={ink} />
        <polygon points={`${dim.x2},${dimY} ${dim.x2 - 3},${dimY - 0.9} ${dim.x2 - 3},${dimY + 0.9}`} fill={ink} />
        <text
          x={midX}
          y={dimY - 1.5}
          textAnchor="middle"
          fill={ink}
          fontFamily="JetBrains Mono, monospace"
          fontSize={3.5}
        >
          {dim.label}
        </text>
      </g>
    );
  }

  const dimX = dim.x1 + dim.offset;
  const extDir = dim.offset >= 0 ? 1 : -1;
  const midY = (dim.y1 + dim.y2) / 2;
  return (
    <g>
      <line
        x1={dim.x1 + extDir * 1}
        y1={dim.y1}
        x2={dimX + extDir * 2}
        y2={dim.y1}
        stroke={ink}
        strokeWidth={0.8}
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={dim.x2 + extDir * 1}
        y1={dim.y2}
        x2={dimX + extDir * 2}
        y2={dim.y2}
        stroke={ink}
        strokeWidth={0.8}
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={dimX}
        y1={dim.y1}
        x2={dimX}
        y2={dim.y2}
        stroke={ink}
        strokeWidth={0.9}
        vectorEffect="non-scaling-stroke"
      />
      <polygon points={`${dimX},${dim.y1} ${dimX - 0.9},${dim.y1 + 3} ${dimX + 0.9},${dim.y1 + 3}`} fill={ink} />
      <polygon points={`${dimX},${dim.y2} ${dimX - 0.9},${dim.y2 - 3} ${dimX + 0.9},${dim.y2 - 3}`} fill={ink} />
      <text
        x={dimX - 1.8}
        y={midY}
        textAnchor="middle"
        fill={ink}
        fontFamily="JetBrains Mono, monospace"
        fontSize={3.5}
        transform={`rotate(-90 ${dimX - 1.8} ${midY})`}
      >
        {dim.label}
      </text>
    </g>
  );
}

export function DrawingsPage() {
  const [sheetIdx, setSheetIdx] = useState(0);
  const [paperMode, setPaperMode] = useState<'paper' | 'dark'>('paper');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [textOpen, setTextOpen] = useState(false);
  const [doneSheetIdx, setDoneSheetIdx] = useState(-1);
  const animPhase: 'drawing' | 'done' = doneSheetIdx === sheetIdx ? 'done' : 'drawing';

  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const sheet = CAD_SHEETS[sheetIdx]!;
  const isPaper = paperMode === 'paper';
  const bgColor = isPaper ? '#F3F1EA' : '#07080A';
  const inkColor = isPaper ? '#0B0C0E' : '#ECE9E2';
  const subInk = isPaper ? 'rgba(11,12,14,0.65)' : 'rgba(236,233,226,0.65)';

  // Complete DRAW-IN animation after sheet transitions
  useEffect(() => {
    const id = window.setTimeout(() => setDoneSheetIdx(sheetIdx), 1400);
    return () => window.clearTimeout(id);
  }, [sheetIdx]);

  // Set zoom and pan transform via element.style.setProperty (BRIEF 4 §4.1)
  useEffect(() => {
    if (svgRef.current) {
      svgRef.current.style.setProperty(
        'transform',
        `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
      );
      svgRef.current.style.setProperty('transform-origin', 'center center');
    }
  }, [zoom, pan]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    setZoom((z) => Math.min(3.5, Math.max(0.75, z - e.deltaY * 0.0012)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const downloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const src = serializer.serializeToString(svgRef.current);
    const blob = new Blob([src], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sheet.dwgNo}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main
      id="main-content"
      style={{
        minHeight: '100vh',
        background: 'var(--void)',
        color: 'var(--bone)',
        padding: '80px 44px 28px',
      }}
    >
      <div style={{ maxWidth: '1320px', margin: '0 auto' }}>
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <h1 className="type-display" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', margin: 0 }}>
              ENGINEERING DRAWINGS
            </h1>
            <p className="type-mono" style={{ margin: '0.25rem 0 0', color: 'var(--molten)' }}>
              Concept design. Component sizes are representative. No thermal sizing has been done.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="ts-btn"
              onClick={() => setPaperMode(isPaper ? 'dark' : 'paper')}
            >
              {isPaper ? 'DARK' : 'PAPER'}
            </button>
            <button
              type="button"
              className="ts-btn"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            >
              RESET VIEW ({Math.round(zoom * 100)}%)
            </button>
            <button type="button" className="ts-btn" onClick={() => window.print()}>
              PRINT A3
            </button>
            <button type="button" className="ts-btn" onClick={downloadSvg}>
              DOWNLOAD SVG
            </button>
            <button
              type="button"
              className={`ts-btn ${textOpen ? 'ts-btn--active' : ''}`}
              aria-expanded={textOpen}
              onClick={() => setTextOpen((v) => !v)}
            >
              READ THIS SHEET AS TEXT
            </button>
          </div>
        </div>

        {/* Main A3 Landscape Sheet */}
        <div
          ref={viewportRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          style={{
            width: 'min(100%, max(320px, calc((100vh - 290px) * 420 / 297)))',
            aspectRatio: '420 / 297',
            margin: '0 auto',
            background: bgColor,
            border: '1px solid var(--line-strong)',
            overflow: 'hidden',
            cursor: 'grab',
            position: 'relative',
          }}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 420 297"
            width="100%"
            height="100%"
            role="img"
            aria-label={`${sheet.dwgNo} ${sheet.title} scale ${sheet.scale}`}
          >
            <defs>
              <pattern id="H1" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="4" stroke={inkColor} strokeWidth="0.4" />
              </pattern>
              <pattern id="H2" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="2.4" stroke="#A9907A" strokeWidth="0.45" />
              </pattern>
              <pattern id="H3" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(135)">
                <line x1="0" y1="0" x2="0" y2="4" stroke={inkColor} strokeWidth="0.4" />
              </pattern>
              <pattern id="H4" width="4" height="4" patternUnits="userSpaceOnUse">
                <circle cx="1.2" cy="1.2" r="0.35" fill={inkColor} />
                <circle cx="3.1" cy="2.8" r="0.3" fill={inkColor} />
              </pattern>
              <pattern id="H5" width="5" height="3" patternUnits="userSpaceOnUse">
                <line x1="0" y1="1.5" x2="2.5" y2="1.5" stroke={inkColor} strokeWidth="0.35" />
              </pattern>
              <pattern id="H6" width="6" height="4" patternUnits="userSpaceOnUse">
                <path d="M0 2 Q 1.5 0, 3 2 T 6 2" fill="none" stroke={inkColor} strokeWidth="0.35" />
              </pattern>
              <pattern id="H7" width="4" height="4" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="4" y2="4" stroke={inkColor} strokeWidth="0.35" />
                <line x1="4" y1="0" x2="0" y2="4" stroke={inkColor} strokeWidth="0.35" />
              </pattern>
              <pattern id="H8" width="4" height="4" patternUnits="userSpaceOnUse">
                <rect width="4" height="4" fill="#FF8A1F" fillOpacity="0.18" />
              </pattern>
            </defs>

            <rect x="0" y="0" width="420" height="297" fill={bgColor} />

            {/* ISO 5457 border: 20 mm left margin, 10 mm elsewhere */}
            <rect
              x="20"
              y="10"
              width="390"
              height="277"
              fill="none"
              stroke={inkColor}
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x="24"
              y="14"
              width="382"
              height="269"
              fill="none"
              stroke={subInk}
              strokeWidth={0.7}
              vectorEffect="non-scaling-stroke"
            />

            {/* Zone Grid A..D and 1..6 */}
            {['A', 'B', 'C', 'D'].map((row, idx) => (
              <text key={row} x="21.5" y={46 + idx * 67} fill={subInk} fontFamily="JetBrains Mono, monospace" fontSize="2.8">
                {row}
              </text>
            ))}
            {[1, 2, 3, 4, 5, 6].map((col, idx) => (
              <text key={col} x={52 + idx * 64} y="13" fill={subInk} fontFamily="JetBrains Mono, monospace" fontSize="2.8">
                {col}
              </text>
            ))}

            {/* Revision Table Top-Right */}
            <g>
              <rect x="275" y="14" width="131" height="14" fill="none" stroke={inkColor} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
              <text x="278" y="19.5" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.6">
                REV  DATE        DESCRIPTION      BY
              </text>
              <line x1="275" y1="21" x2="406" y2="21" stroke={inkColor} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
              <text x="278" y="25.5" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.6">
                {`${REVISION_ROW.rev}    ${REVISION_ROW.date}  ${REVISION_ROW.description}      ${REVISION_ROW.by}`}
              </text>
            </g>

            {/* General Notes bottom-left */}
            <g style={{ opacity: animPhase === 'done' ? 1 : 0.85, transition: 'opacity 400ms ease' }}>
              <text x="27" y="256" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.8" fontWeight={700}>
                GENERAL NOTES:
              </text>
              {GENERAL_NOTES.map((note, idx) => (
                <text key={note} x="27" y={260.5 + idx * 3.8} fill={inkColor} fontFamily="Hanken Grotesk, sans-serif" fontSize="2.6">
                  {note}
                </text>
              ))}
              {sheet.notes.map((n, idx) => (
                <text key={n} x="27" y={251 - idx * 4} fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.7">
                  {n}
                </text>
              ))}
              {sheet.lineList && (
                <g>
                  <text x="225" y="218" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight={700}>
                    LINE LIST:
                  </text>
                  {sheet.lineList.map((ln, idx) => (
                    <text key={ln} x="225" y={221.5 + idx * 3} fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.2">
                      {ln}
                    </text>
                  ))}
                </g>
              )}
            </g>

            {/* Engineering Geometry Elements */}
            <g>
              {sheet.elements.map((el, idx) => {
                const sw = strokeWidthForLayer(el.layer);
                const dash = dashArrayForLayer(el.layer);
                const fillVal = el.hatch ? `url(#${el.hatch})` : 'none';
                if (el.kind === 'rect') {
                  return (
                    <rect
                      key={idx}
                      x={el.x}
                      y={el.y}
                      width={el.w}
                      height={el.h}
                      fill={fillVal}
                      stroke={inkColor}
                      strokeWidth={sw}
                      strokeDasharray={dash}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }
                if (el.kind === 'circle') {
                  return (
                    <circle
                      key={idx}
                      cx={el.cx}
                      cy={el.cy}
                      r={el.r}
                      fill={fillVal}
                      stroke={inkColor}
                      strokeWidth={sw}
                      strokeDasharray={dash}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }
                if (el.kind === 'line') {
                  return (
                    <line
                      key={idx}
                      x1={el.x1}
                      y1={el.y1}
                      x2={el.x2}
                      y2={el.y2}
                      stroke={inkColor}
                      strokeWidth={sw}
                      strokeDasharray={dash}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }
                if (el.kind === 'polyline') {
                  return (
                    <polyline
                      key={idx}
                      points={el.points}
                      fill="none"
                      stroke={inkColor}
                      strokeWidth={sw}
                      strokeDasharray={dash}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }
                if (el.kind === 'text') {
                  return (
                    <text
                      key={idx}
                      x={el.x}
                      y={el.y}
                      fill={inkColor}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={el.fontSize ?? 3}
                    >
                      {el.text}
                    </text>
                  );
                }
                return null;
              })}
            </g>

            {/* Dimensions */}
            <g style={{ opacity: animPhase === 'done' ? 1 : 0.7, transition: 'opacity 600ms ease' }}>
              {sheet.dimensions.map((d) => (
                <DimensionSvg key={d.id} dim={d} ink={inkColor} />
              ))}
            </g>

            {/* Balloons */}
            <g style={{ opacity: animPhase === 'done' ? 1 : 0.75, transition: 'opacity 300ms ease' }}>
              {sheet.balloons.map((b) => (
                <g key={`${b.partNo}-${b.number}`}>
                  <line x1={b.x} y1={b.y} x2={b.tx} y2={b.ty} stroke={inkColor} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
                  <circle cx={b.tx} cy={b.ty} r={1.2} fill={inkColor} />
                  <circle cx={b.x} cy={b.y} r={4.5} fill={bgColor} stroke={inkColor} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
                  <text x={b.x} y={b.y + 1.2} textAnchor="middle" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize={3.2}>
                    {b.number}
                  </text>
                </g>
              ))}
            </g>

            {/* Title Block Bottom-Right (170 x 45 mm) */}
            <g>
              <rect x="236" y="238" width="170" height="45" fill={bgColor} stroke={inkColor} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
              <line x1="236" y1="250" x2="406" y2="250" stroke={inkColor} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
              <line x1="236" y1="264" x2="406" y2="264" stroke={inkColor} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
              <line x1="330" y1="264" x2="330" y2="283" stroke={inkColor} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
              {/* Third-angle projection symbol */}
              <circle cx="248" cy="273" r="3" fill="none" stroke={inkColor} strokeWidth={0.7} />
              <circle cx="248" cy="273" r="1.4" fill="none" stroke={inkColor} strokeWidth={0.7} />
              <polygon points="256,271.5 262,270 262,276 256,274.5" fill="none" stroke={inkColor} strokeWidth={0.7} />

              <text x="240" y="246" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="3">
                OWNER: THORISHIELD TEAM    STATUS: CONCEPT - NOT FOR CONSTRUCTION
              </text>
              <text x="240" y="260" fill={inkColor} fontFamily="Big Shoulders Display, sans-serif" fontSize="8" fontWeight={800}>
                {sheet.title}
              </text>
              <text x="268" y="272" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.9">
                DWG NO: {sheet.dwgNo}
              </text>
              <text x="268" y="279" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.9">
                SHEET {sheet.number} OF 5   SCALE {sheet.scale}
              </text>
              <text x="334" y="272" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.9">
                UNITS: MM   REV: A
              </text>
              <text x="334" y="279" fill={inkColor} fontFamily="JetBrains Mono, monospace" fontSize="2.9">
                DATE: {REVISION_ROW.date}
              </text>
            </g>
          </svg>
        </div>

        {/* Thumbnail Strip of 5 Sheets */}
        <div
          className="no-print"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.75rem',
            marginTop: '1rem',
          }}
        >
          {CAD_SHEETS.map((s, idx) => (
            <button
              key={s.dwgNo}
              type="button"
              className={`ts-btn ${idx === sheetIdx ? 'ts-btn--active' : ''}`}
              style={{
                flexDirection: 'column',
                alignItems: 'flex-start',
                padding: '0.6rem 0.8rem',
                height: 'auto',
                textAlign: 'left',
              }}
              onClick={() => setSheetIdx(idx)}
            >
              <span style={{ fontSize: '0.6875rem', opacity: 0.75 }}>{s.dwgNo}  ({s.scale})</span>
              <span style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>{s.title}</span>
            </button>
          ))}
        </div>

        {/* Accessible Text Disclosure */}
        {textOpen && (
          <section
            aria-label="Drawing sheet text description"
            style={{
              marginTop: '1.5rem',
              borderTop: '1px solid var(--line-strong)',
              paddingTop: '1rem',
            }}
          >
            <h2 className="type-mono" style={{ color: 'var(--bone)', marginBottom: '0.75rem' }}>
              {sheet.dwgNo} — {sheet.title} ({sheet.scale})
            </h2>
            <p className="type-body">{sheet.subtitle}</p>
            <h3 className="type-mono">DIMENSIONS (MM)</h3>
            <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem' }}>
              {sheet.dimensions.map((d) => (
                <li key={d.id} className="type-mono" style={{ color: 'var(--bone)' }}>
                  {d.id}: {d.label} ({d.valueMm} MM)
                </li>
              ))}
            </ul>
            <h3 className="type-mono" style={{ marginTop: '1rem' }}>CALLOUTS & NOTES</h3>
            <ul>
              {sheet.balloons.map((b) => (
                <li key={b.number} className="type-mono">
                  BALLOON {b.number}: {b.partNo}
                </li>
              ))}
              {sheet.notes.map((n) => (
                <li key={n} className="type-body" style={{ fontSize: '0.95rem' }}>
                  {n}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
