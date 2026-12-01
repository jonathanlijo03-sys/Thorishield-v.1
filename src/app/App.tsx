import React, { Suspense, lazy, useEffect, useState } from 'react';
import { resolveRoute, usePageMeta, type AppRoute } from '../lib/router';
import { useExhibitStore } from '../state/useExhibitStore';
import { Loader } from '../ui/Loader';
import { Hud } from '../ui/Hud';
import { BackdropWordLayer } from '../ui/BackdropWordLayer';
import { SvgCadOverlay } from '../ui/SvgCadOverlay';
import type { CadOverlaySnapshot } from '../model/ThoriShieldScene';
import { HomePage } from '../scenes/HomePage';
import { ExplorePage } from '../scenes/ExplorePage';
import { DrawingsPage } from '../scenes/DrawingsPage';
import { ReferencePage } from '../scenes/ReferencePage';
import { TextPage } from '../scenes/TextPage';
import { NotFoundPage } from '../scenes/NotFoundPage';

const ThoriShieldScene = lazy(() => import('../model/ThoriShieldScene'));
const DevSelfTestPage = lazy(() => import('virtual:dev-selftest'));
const DevComparePage = lazy(() => import('virtual:dev-compare'));

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? resolveRoute(window.location.pathname) : 'home',
  );
  const [overlaySnapshot, setOverlaySnapshot] = useState<CadOverlaySnapshot>({
    dims: [],
    balloons: [],
  });

  const pauseMotion = useExhibitStore((s) => s.pauseMotion);
  const setOsReducedMotion = useExhibitStore((s) => s.setOsReducedMotion);
  const setLoaderDone = useExhibitStore((s) => s.setLoaderDone);
  const cadView = useExhibitStore((s) => s.cadView);

  usePageMeta(route);

  // Sync popstate navigation
  useEffect(() => {
    const onPop = () => {
      setRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Remove SEO static shell once React hydrates
  useEffect(() => {
    const shell = document.getElementById('seo-shell');
    if (shell) shell.remove();
  }, []);

  // Track OS prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setOsReducedMotion(mq.matches);
    const onChange = () => setOsReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [setOsReducedMotion]);

  // Routes that do not mount the 3D scene immediately dismiss loader
  const needs3D = route === 'home' || route === 'explore';
  useEffect(() => {
    if (!needs3D) {
      setLoaderDone(true);
    }
  }, [needs3D, setLoaderDone]);

  return (
    <div className={pauseMotion ? 'motion-paused' : undefined}>
      <a href="/text" className="skip-link">
        SKIP TO PLAIN TEXT EXHIBIT (/TEXT)
      </a>

      {needs3D && <Loader />}

      <Hud route={route} />

      {route === 'home' && <BackdropWordLayer />}

      {needs3D && (
        <Suspense fallback={null}>
          <ThoriShieldScene
            mode={route === 'explore' ? 'explore' : 'home'}
            onOverlayUpdate={setOverlaySnapshot}
          />
        </Suspense>
      )}

      {needs3D && (
        <SvgCadOverlay snapshot={overlaySnapshot} darkPaper={cadView === 'paper'} />
      )}

      {route === 'home' && <HomePage />}
      {route === 'explore' && <ExplorePage />}
      {route === 'drawings' && <DrawingsPage />}
      {route === 'reference' && <ReferencePage />}
      {route === 'text' && <TextPage />}
      {route === 'not-found' && <NotFoundPage />}
      {route === 'dev-selftest' && (
        <Suspense fallback={null}>
          <DevSelfTestPage />
        </Suspense>
      )}
      {route === 'dev-compare' && (
        <Suspense fallback={null}>
          <DevComparePage />
        </Suspense>
      )}
    </div>
  );
}

export default App;
