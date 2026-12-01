import React from 'react';
import { navigateTo } from '../lib/router';

export function NotFoundPage() {
  return (
    <main
      id="main-content"
      style={{
        minHeight: '100vh',
        background: 'var(--void)',
        color: 'var(--bone)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 44px',
      }}
    >
      <div className="type-mono">STATUS 404</div>
      <h1 className="type-display" style={{ fontSize: 'clamp(4rem, 12vw, 10rem)', margin: '0.25rem 0 1rem' }}>
        NOT FOUND.
      </h1>
      <div>
        <a
          href="/"
          className="ts-btn"
          onClick={(e) => {
            e.preventDefault();
            navigateTo('/');
          }}
        >
          RETURN TO EXHIBIT
        </a>
      </div>
    </main>
  );
}
