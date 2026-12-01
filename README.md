# ThoriShield

An educational 3D engineering teardown of a concept 10 MW(e) molten-salt thorium micro-reactor inside a 40-foot ISO shipping container (`12,192 x 2,438 x 2,591 mm`), featuring five programmatically generated A3 CAD drawing sheets and dual reading levels (`KID` and `ENGINEER`).

## Commands

- `npm run dev` — Start local Vite dev server on port 3000 (includes dev-only `/dev/selftest` and `/dev/compare`)
- `npm test` — Run Vitest unit tests (`tests/physics.test.ts`, `tests/cad.test.ts`)
- `npm run lint` — TypeScript check (`tsc --noEmit`) + ESLint security and React rules
- `npm run build` — Verify verbatim/placeholder content rules, build production bundle, inject static SEO shell, scan `dist/` for external URLs and bundle budgets, and emit `dist/sbom.cdx.json`

## Security Model

- **Static Architecture**: Purely client-side static hosting (`firebase.json`) with zero backend endpoints, zero user input/forms/accounts, zero cookies, zero analytics, and zero third-party network calls.
- **Content Security Policy**: Strict CSP (`default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests`) plus report-only Trusted Types (`require-trusted-types-for 'script'`), HSTS, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`, and `Permissions-Policy`.
- **No Inline Code or Runtime Sinks**: `build.modulePreload.polyfill` is disabled, source maps are disabled in production, all fonts (`@fontsource*`) and assets are self-hosted, and ESLint enforces bans on `dangerouslySetInnerHTML`, `eval`, `new Function`, `document.write`, and unvalidated dynamic DOM sinks.
- **Supply Chain & Verification**: Exact-pinned dependencies, CycloneDX SBOM emitted at build (`dist/sbom.cdx.json`), automated `dist/` URL & binary-size scanner (`scripts/scan-dist-urls.ts`), and dev-only routes stripped via compile-time dead-code elimination and virtual modules.
