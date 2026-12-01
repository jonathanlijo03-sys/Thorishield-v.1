import React from 'react';
import {
  SCRIPT,
  type ScriptAct01,
  type ScriptAct02,
  type ScriptAct03,
  type ScriptAct04,
  type ScriptAct05,
  type ScriptAct06,
  type ScriptAct07,
  type ScriptAct08,
  type ScriptAct09,
  type ScriptAct10,
  type ScriptAct11,
} from '../content/loadScript';
import { navigateTo } from '../lib/router';

export function TextPage() {
  const acts = SCRIPT.acts;
  const act01 = acts[0] as ScriptAct01;
  const act02 = acts[1] as ScriptAct02;
  const act03 = acts[2] as ScriptAct03;
  const act04 = acts[3] as ScriptAct04;
  const act05 = acts[4] as ScriptAct05;
  const act06 = acts[5] as ScriptAct06;
  const act07 = acts[6] as ScriptAct07;
  const act08 = acts[7] as ScriptAct08;
  const act09 = acts[8] as ScriptAct09;
  const act10 = acts[9] as ScriptAct10;
  const act11 = acts[10] as ScriptAct11;

  return (
    <main
      id="main-content"
      style={{
        minHeight: '100vh',
        background: 'var(--void)',
        color: 'var(--bone)',
        padding: '100px 44px 72px',
      }}
    >
      <div style={{ maxWidth: '820px', margin: '0 auto', display: 'grid', gap: '2.5rem' }}>
        <div style={{ borderBottom: '1px solid var(--line-strong)', paddingBottom: '1.25rem' }}>
          <div className="type-mono">PLAIN TEXT TRANSCRIPT</div>
          <h1 className="type-display" style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', margin: '0.25rem 0 0.75rem' }}>
            THORISHIELD SCRIPT
          </h1>
          <p className="type-mono">{SCRIPT.footnote}</p>
        </div>

        <section>
          <h2 className="type-mono">01 / {act01.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act01.kid}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act01.engineer}</p>
        </section>

        <section>
          <h2 className="type-mono">02 / {act02.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act02.kid}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act02.engineer}</p>
          <div style={{ display: 'grid', gap: '1.25rem', marginTop: '1rem' }}>
            {act02.cards.map((c) => (
              <div key={c.partNo} style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '0.75rem' }}>
                <div className="type-mono">{c.num}  {c.partNo}  {c.name}</div>
                <p className="type-body"><strong>KID:</strong> {c.kid}</p>
                <p className="type-body"><strong>ENGINEER:</strong> {c.engineer}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="type-mono">03 / {act03.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act03.kid.join(' ')}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act03.engineer.join(' ')}</p>
        </section>

        <section>
          <h2 className="type-mono">04 / {act04.title}</h2>
          <p className="type-body"><strong>KID (FISSION):</strong> {act04.partA.kid}</p>
          <p className="type-body"><strong>ENGINEER (FISSION):</strong> {act04.partA.engineer}</p>
          <p className="type-body"><strong>KID (CHAIN):</strong> {act04.partB.kid}</p>
          <p className="type-body"><strong>ENGINEER (CHAIN):</strong> {act04.partB.engineer}</p>
        </section>

        <section>
          <h2 className="type-mono">05 / {act05.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act05.kid}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act05.engineer}</p>
        </section>

        <section>
          <h2 className="type-mono">06 / {act06.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act06.kid}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act06.engineer}</p>
        </section>

        <section>
          <h2 className="type-mono">07 / {act07.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act07.kid}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act07.engineer}</p>
        </section>

        <section>
          <h2 className="type-mono">08 / {act08.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act08.kid}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act08.engineer}</p>
          <p className="type-body"><strong>{act08.sidebar.title} (KID):</strong> {act08.sidebar.kid}</p>
          <p className="type-body"><strong>{act08.sidebar.title} (ENGINEER):</strong> {act08.sidebar.engineer}</p>
        </section>

        <section>
          <h2 className="type-mono">09 / {act09.title}</h2>
          <p className="type-body"><strong>KID:</strong> {act09.kid}</p>
          <p className="type-body"><strong>ENGINEER:</strong> {act09.engineer}</p>
        </section>

        <section>
          <h2 className="type-mono">10 / {act10.title}</h2>
          {act10.columns.map((col) => (
            <div key={col.heading} style={{ marginBottom: '1rem' }}>
              <h3 className="type-mono">{col.heading}</h3>
              <ul>
                {col.items.map((it) => (
                  <li key={it} className="type-body">{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section>
          <h2 className="type-mono">11 / {act11.title}</h2>
          <ul>
            {act11.markers.map((m) => (
              <li key={m.year} className="type-body">
                <strong>{m.year} {m.name}:</strong> {m.text}
              </li>
            ))}
          </ul>
        </section>

        <div>
          <a
            href="/"
            className="ts-btn"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/');
            }}
          >
            RETURN TO 3D EXHIBIT
          </a>
        </div>
      </div>
    </main>
  );
}
