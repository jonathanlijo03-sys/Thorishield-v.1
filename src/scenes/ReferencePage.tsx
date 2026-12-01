import React, { useMemo, useState } from 'react';
import { GLOSSARY, SOURCES } from '../content/loadScript';

export function ReferencePage() {
  const [query, setQuery] = useState('');

  const filteredGlossary = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.kid.toLowerCase().includes(q) ||
        g.engineer.toLowerCase().includes(q),
    );
  }, [query]);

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
      <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '1.5rem',
            borderBottom: '1px solid var(--line-strong)',
            paddingBottom: '1.5rem',
            marginBottom: '2.5rem',
          }}
        >
          <div>
            <div className="type-mono">GLOSSARY AND SOURCES</div>
            <h1 className="type-display" style={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)', margin: '0.25rem 0 0' }}>
              REFERENCE
            </h1>
          </div>

          <div style={{ minWidth: '240px', flex: '0 1 320px' }}>
            <label htmlFor="glossary-filter" className="type-mono" style={{ display: 'block', marginBottom: '0.35rem' }}>
              FILTER TERMS ({filteredGlossary.length} / {GLOSSARY.length})
            </label>
            <input
              id="glossary-filter"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search term..."
              style={{
                width: '100%',
                minHeight: '44px',
                padding: '0 0.75rem',
                background: 'var(--carbon)',
                border: '1px solid var(--line-strong)',
                color: 'var(--bone)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
              }}
            />
          </div>
        </div>

        {/* Two-column dictionary list */}
        <section aria-labelledby="glossary-heading" style={{ marginBottom: '4rem' }}>
          <h2 id="glossary-heading" className="type-mono" style={{ marginBottom: '1.5rem' }}>
            DICTIONARY (18 TERMS)
          </h2>
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '2rem 3rem',
              margin: 0,
            }}
          >
            {filteredGlossary.map((entry) => (
              <div
                key={entry.term}
                style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '1rem' }}
              >
                <dt style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--bone)', marginBottom: '0.25rem' }}>
                  {entry.term}
                  <span className="type-mono" style={{ marginLeft: '0.65rem', fontWeight: 400 }}>
                    /{entry.pronounce}/
                  </span>
                </dt>
                <dd style={{ margin: '0.35rem 0 0', color: 'var(--bone)', fontSize: '1rem', lineHeight: 1.5 }}>
                  {entry.kid}
                </dd>
                <dd
                  style={{
                    margin: '0.45rem 0 0',
                    paddingLeft: '1rem',
                    borderLeft: '1px solid var(--line-strong)',
                    color: 'var(--mist)',
                    fontSize: '0.94rem',
                    lineHeight: 1.5,
                  }}
                >
                  {entry.engineer}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Hanging-indent bibliography */}
        <section aria-labelledby="sources-heading" style={{ borderTop: '1px solid var(--line-strong)', paddingTop: '2rem', marginBottom: '3rem' }}>
          <h2 id="sources-heading" className="type-mono" style={{ marginBottom: '1.25rem' }}>
            SOURCES
          </h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.9rem', maxWidth: '72ch' }}>
            {SOURCES.sources.map((src) => (
              <li
                key={src.id}
                className="type-body"
                style={{
                  paddingLeft: '2rem',
                  textIndent: '-2rem',
                  fontSize: '1rem',
                  maxWidth: 'none',
                }}
              >
                {src.citation}
              </li>
            ))}
          </ul>
        </section>

        {/* About */}
        <section aria-labelledby="about-heading" style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: '1.5rem' }}>
          <h2 id="about-heading" className="type-mono" style={{ marginBottom: '0.75rem' }}>
            ABOUT THIS EXHIBIT
          </h2>
          <p className="type-body" style={{ margin: 0 }}>
            {SOURCES.about}
          </p>
        </section>
      </div>
    </main>
  );
}
