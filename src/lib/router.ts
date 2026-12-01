import { useEffect } from 'react';
import { SITE_ORIGIN } from '../content/config';

export type AppRoute =
  | 'home'
  | 'explore'
  | 'drawings'
  | 'reference'
  | 'text'
  | 'dev-selftest'
  | 'dev-compare'
  | 'not-found';

const IS_DEV = typeof __THORISHIELD_DEV__ !== 'undefined' && __THORISHIELD_DEV__;

export function resolveRoute(pathname: string): AppRoute {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  switch (clean) {
    case '':
    case '/':
      return 'home';
    case '/explore':
      return 'explore';
    case '/drawings':
      return 'drawings';
    case '/reference':
      return 'reference';
    case '/text':
      return 'text';
    case '/dev/selftest':
      return IS_DEV ? 'dev-selftest' : 'not-found';
    case '/dev/compare':
      return IS_DEV ? 'dev-compare' : 'not-found';
    default:
      return 'not-found';
  }
}

export function navigateTo(path: string): void {
  if (window.location.pathname === path) return;
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
}

interface PageMetaConfig {
  readonly title: string;
  readonly description: string;
  readonly path: string;
}

const ROUTE_META: Record<AppRoute, PageMetaConfig> = {
  home: {
    title: 'Home | ThoriShield',
    description:
      'ThoriShield is an educational 3D teardown of a concept 10 MW molten-salt thorium micro-reactor in a 40-foot shipping container, with CAD drawings and physics.',
    path: '/',
  },
  explore: {
    title: 'Explore | ThoriShield',
    description:
      'Inspect all 13 concept assemblies of the ThoriShield molten-salt micro-reactor in full-screen 3D with explode, section, CAD edge view, and freeze-plug drain.',
    path: '/explore',
  },
  drawings: {
    title: 'Drawings | ThoriShield',
    description:
      'Five ISO-style A3 CAD engineering drawing sheets generated directly from ThoriShield concept dimensions, covering general arrangement, sections, and details.',
    path: '/drawings',
  },
  reference: {
    title: 'Reference | ThoriShield',
    description:
      'Technical glossary of 18 nuclear engineering terms in kid and engineer explanations alongside bibliography sources for molten-salt reactor history and safety.',
    path: '/reference',
  },
  text: {
    title: 'Text | ThoriShield',
    description:
      'Complete plain-text transcript of all 11 acts and 13 machine cards of the ThoriShield molten-salt thorium micro-reactor exhibit in kid and engineer levels.',
    path: '/text',
  },
  'dev-selftest': {
    title: 'Self-Test | ThoriShield',
    description:
      'Development-only engineering and rendering verification suite for ThoriShield dimensions, counts, clearances, timelines, and canvas frames.',
    path: '/dev/selftest',
  },
  'dev-compare': {
    title: 'Compare | ThoriShield',
    description:
      'Development-only proportion comparison tool placing the live 3D machine beside reference drawings.',
    path: '/dev/compare',
  },
  'not-found': {
    title: 'Not Found | ThoriShield',
    description:
      'The requested ThoriShield route was not found. Return to the main 3D teardown, explorer, CAD drawings, or glossary and sources reference.',
    path: '/404',
  },
};

export function usePageMeta(route: AppRoute): void {
  useEffect(() => {
    const meta = ROUTE_META[route];
    document.title = meta.title;

    let descTag = document.querySelector('meta[name="description"]');
    if (!descTag) {
      descTag = document.createElement('meta');
      descTag.setAttribute('name', 'description');
      document.head.appendChild(descTag);
    }
    descTag.setAttribute('content', meta.description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${SITE_ORIGIN}${meta.path}`);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', meta.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', meta.description);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', `${SITE_ORIGIN}${meta.path}`);
  }, [route]);
}
