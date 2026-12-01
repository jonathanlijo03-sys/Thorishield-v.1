import fs from 'fs';
import path from 'path';

const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));

const components = [
  ...Object.entries(pkg.dependencies ?? {}).map(([name, version]) => ({
    type: 'library',
    name,
    version,
    scope: 'required',
    purl: `pkg:npm/${encodeURIComponent(name)}@${version}`,
  })),
  ...Object.entries(pkg.devDependencies ?? {}).map(([name, version]) => ({
    type: 'library',
    name,
    version,
    scope: 'optional',
    purl: `pkg:npm/${encodeURIComponent(name)}@${version}`,
  })),
];

const bom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    component: {
      type: 'application',
      name: pkg.name,
      version: pkg.version,
    },
  },
  components,
};

fs.mkdirSync(path.resolve(process.cwd(), 'dist'), { recursive: true });
fs.writeFileSync(path.resolve(process.cwd(), 'dist/sbom.cdx.json'), JSON.stringify(bom, null, 2));
console.warn(`Generated CycloneDX SBOM with ${components.length} components.`);
