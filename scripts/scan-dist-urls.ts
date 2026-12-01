import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

const ALLOWED_LOCAL_XML_NAMESPACES = new Set([
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xlink',
  'http://www.w3.org/1999/xhtml',
  'http://www.w3.org/XML/1998/namespace',
  'http://www.w3.org/1998/Math/MathML',
  'https://schema.org',
  'https://www.sitemaps.org/schemas/sitemap/0.9',
]);

const SITE_CANONICAL_PREFIX = 'https://thorishield-how-it-works.web.app';

const VENDOR_DOC_ALLOWLIST_PREFIXES = [
  'https://react.dev/errors/',
  'https://github.com/react-spring/react-use-measure/',
  'https://github.com/drcmda',
  'https://github.com/joshuaellis',
  'https://github.com/codyjasonbennett',
  'https://github.com/krispya',
  'https://github.com/pmndrs/react-three-fiber',
  'https://opencollective.com/react-three-fiber',
  'https://docs.pmnd.rs/react-three-fiber',
  'https://www.shadertoy.com/view/4tsBD7',
  'https://www.iquilezles.org/www/articles/intersectors/',
  'https://gsap.com',
];

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function isVendorChunk(relPath: string): boolean {
  return (
    relPath.includes('react-vendor-') ||
    relPath.includes('three-vendor-') ||
    relPath.includes('gsap-vendor-')
  );
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('dist/ directory does not exist. Run vite build first.');
    process.exit(1);
  }

  const urlRegex = /https?:\/\/[^\s"'`)<>\\]+/g;
  const violations: string[] = [];

  for (const file of walkFiles(DIST_DIR)) {
    const relPath = path.relative(DIST_DIR, file);
    const stat = fs.statSync(file);

    // Check binary asset cap (300 KB) for images/models/audio/video
    if (/\.(png|jpg|jpeg|webp|avif|glb|gltf|mp3|ogg|mp4|woff2)$/i.test(file)) {
      if (stat.size > 300 * 1024) {
        violations.push(`Binary asset exceeds 300 KB: ${relPath} (${Math.round(stat.size / 1024)} KB)`);
      }
    }

    // Verify no dev tools or reference images leaked into dist
    if (relPath.includes('reference') || relPath.includes('DevSelfTest') || relPath.includes('DevCompare')) {
      violations.push(`Dev-only file leaked to dist/: ${relPath}`);
    }

    if (!/\.(html|js|css|txt|json|xml|svg|webmanifest)$/i.test(file)) continue;
    const content = fs.readFileSync(file, 'utf8');
    const matches = content.match(urlRegex) ?? [];

    for (const url of matches) {
      const cleaned = url.replace(/[.,;]+$/, '');
      if (ALLOWED_LOCAL_XML_NAMESPACES.has(cleaned)) continue;

      if (cleaned.startsWith(SITE_CANONICAL_PREFIX)) {
        continue;
      }

      if (
        isVendorChunk(relPath) &&
        VENDOR_DOC_ALLOWLIST_PREFIXES.some((prefix) => cleaned.startsWith(prefix))
      ) {
        continue;
      }

      violations.push(`${relPath}: ${cleaned}`);
    }

    // Report JS chunk gzipped sizes against budgets
    if (relPath.startsWith('assets/') && relPath.endsWith('.js')) {
      const gzKb = zlib.gzipSync(Buffer.from(content)).length / 1024;
      if (relPath.includes('index-') && gzKb > 150) {
        violations.push(`Initial JS chunk exceeds 150 KB gzipped: ${relPath} (${gzKb.toFixed(1)} KB)`);
      }
      if (relPath.includes('three-vendor-') && gzKb > 700) {
        violations.push(`3D vendor chunk exceeds 700 KB gzipped: ${relPath} (${gzKb.toFixed(1)} KB)`);
      }
    }
  }

  if (violations.length > 0) {
    console.error('Dist security/budget scan FAILED:');
    for (const v of violations) {
      console.error('  -', v);
    }
    process.exit(1);
  }

  console.warn('Dist URL, leak, and bundle budget scan passed.');
}

main();
