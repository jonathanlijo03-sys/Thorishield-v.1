import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function devOnlyToolsPlugin(isBuild: boolean): Plugin {
  const selftestVirtualId = 'virtual:dev-selftest';
  const resolvedSelftestId = `\0${selftestVirtualId}`;
  const compareVirtualId = 'virtual:dev-compare';
  const resolvedCompareId = `\0${compareVirtualId}`;
  const referenceDir = path.resolve(import.meta.dirname, 'reference');

  return {
    name: 'thorishield-dev-only-tools',
    resolveId(id) {
      if (id === selftestVirtualId) return resolvedSelftestId;
      if (id === compareVirtualId) return resolvedCompareId;
      return undefined;
    },
    load(id) {
      if (id === resolvedSelftestId) {
        if (isBuild) {
          return 'export default function DevSelfTestStub() { return null; }';
        }
        return "import DevSelfTestPage from '/src/dev/DevSelfTestPage.tsx'; export default DevSelfTestPage;";
      }
      if (id === resolvedCompareId) {
        if (isBuild) {
          return 'export default function DevCompareStub() { return null; }';
        }
        return "import DevComparePage from '/src/dev/DevComparePage.tsx'; export default DevComparePage;";
      }
      return undefined;
    },
    configureServer(server) {
      server.middlewares.use('/__ref', (req, res, next) => {
        const safeName = path.basename((req.url ?? '').split('?')[0] ?? '');
        if (!safeName.endsWith('.png')) return next();
        const filePath = path.join(referenceDir, safeName);
        if (!filePath.startsWith(referenceDir) || !fs.existsSync(filePath)) {
          res.statusCode = 404;
          res.end('Reference image not found');
          return;
        }
        res.setHeader('Content-Type', 'image/png');
        fs.createReadStream(filePath).pipe(res);
      });
    },
  };
}

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';
  return {
    plugins: [react(), devOnlyToolsPlugin(isBuild)],
    define: {
      __THORISHIELD_DEV__: JSON.stringify(!isBuild),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    build: {
      sourcemap: false,
      modulePreload: {
        polyfill: false,
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (
              id.includes('/node_modules/three/') ||
              id.includes('/node_modules/@react-three/') ||
              id.includes('/node_modules/react-reconciler/') ||
              id.includes('/node_modules/postprocessing/') ||
              id.includes('/node_modules/maath/')
            ) {
              return 'three-vendor';
            }
            if (id.includes('/node_modules/gsap/')) {
              return 'gsap-vendor';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      ...(isBuild ? {} : { allowedHosts: true }),
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
