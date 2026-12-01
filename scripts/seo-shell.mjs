import fs from 'fs';
import path from 'path';

const DIST_HTML = path.resolve(process.cwd(), 'dist/index.html');
const SCRIPT_PATH = path.resolve(process.cwd(), 'src/content/script.json');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function main() {
  if (!fs.existsSync(DIST_HTML)) {
    console.error('dist/index.html does not exist.');
    process.exit(1);
  }

  const html = fs.readFileSync(DIST_HTML, 'utf8');
  if (html.includes('id="seo-shell"')) {
    console.warn('SEO shell already injected.');
    return;
  }

  const script = JSON.parse(fs.readFileSync(SCRIPT_PATH, 'utf8'));
  const parts = [];
  parts.push('<main id="seo-shell">');
  parts.push(`<h1>${escapeHtml(script.acts[0].backdropWords.join(' '))}</h1>`);

  for (const act of script.acts) {
    parts.push(`<section><h2>${escapeHtml(String(act.index).padStart(2, '0'))} ${escapeHtml(act.title)}</h2>`);
    if (typeof act.kid === 'string') parts.push(`<p>${escapeHtml(act.kid)}</p>`);
    if (Array.isArray(act.kid)) {
      for (const p of act.kid) parts.push(`<p>${escapeHtml(p)}</p>`);
    }
    if (typeof act.engineer === 'string') parts.push(`<p>${escapeHtml(act.engineer)}</p>`);
    if (Array.isArray(act.engineer)) {
      for (const p of act.engineer) parts.push(`<p>${escapeHtml(p)}</p>`);
    }
    if (Array.isArray(act.cards)) {
      for (const c of act.cards) {
        parts.push(`<article><h3>${escapeHtml(c.partNo)} ${escapeHtml(c.name)}</h3><p>${escapeHtml(c.kid)}</p><p>${escapeHtml(c.engineer)}</p></article>`);
      }
    }
    if (act.partA && act.partB) {
      parts.push(`<p>${escapeHtml(act.partA.kid)}</p><p>${escapeHtml(act.partA.engineer)}</p>`);
      parts.push(`<p>${escapeHtml(act.partB.kid)}</p><p>${escapeHtml(act.partB.engineer)}</p>`);
    }
    if (act.sidebar) {
      parts.push(`<p>${escapeHtml(act.sidebar.kid)}</p><p>${escapeHtml(act.sidebar.engineer)}</p>`);
    }
    if (Array.isArray(act.columns)) {
      for (const col of act.columns) {
        parts.push(`<h3>${escapeHtml(col.heading)}</h3>`);
        for (const it of col.items) parts.push(`<p>${escapeHtml(it)}</p>`);
      }
    }
    if (Array.isArray(act.markers)) {
      for (const m of act.markers) {
        parts.push(`<p>${escapeHtml(m.year)} ${escapeHtml(m.name)}: ${escapeHtml(m.text)}</p>`);
      }
    }
    parts.push('</section>');
  }

  parts.push(`<p>${escapeHtml(script.footnote)}</p>`);
  parts.push('</main>');

  const injected = html.replace('<div id="root"></div>', `${parts.join('\n')}\n    <div id="root"></div>`);
  fs.writeFileSync(DIST_HTML, injected, 'utf8');
  console.warn('SEO semantic shell injected into dist/index.html.');
}

main();
