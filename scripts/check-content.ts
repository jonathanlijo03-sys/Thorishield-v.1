import fs from 'fs';
import path from 'path';

const CONTENT_DIR = path.resolve(process.cwd(), 'src/content');
const SCRIPT_PATH = path.join(CONTENT_DIR, 'script.json');
const GLOSSARY_PATH = path.join(CONTENT_DIR, 'glossary.json');
const SOURCES_PATH = path.join(CONTENT_DIR, 'sources.json');
const SRC_DIR = path.resolve(process.cwd(), 'src');

function walkTs(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (/\.(ts|tsx|json)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function main() {
  const script = JSON.parse(fs.readFileSync(SCRIPT_PATH, 'utf8'));
  const glossary = JSON.parse(fs.readFileSync(GLOSSARY_PATH, 'utf8'));
  const sources = JSON.parse(fs.readFileSync(SOURCES_PATH, 'utf8'));

  if (!Array.isArray(script.acts) || script.acts.length !== 11) {
    console.error(`Expected 11 acts in script.json, found ${script.acts?.length}`);
    process.exit(1);
  }
  const act02 = script.acts[1];
  if (!Array.isArray(act02.cards) || act02.cards.length !== 13) {
    console.error(`Expected 13 part cards in Act 02, found ${act02?.cards?.length}`);
    process.exit(1);
  }
  if (!Array.isArray(glossary) || glossary.length !== 18) {
    console.error(`Expected 18 glossary terms, found ${glossary?.length}`);
    process.exit(1);
  }
  if (!Array.isArray(sources.sources) || sources.sources.length < 7) {
    console.error('Expected bibliography entries in sources.json.');
    process.exit(1);
  }

  // Scan content files and scenes for placeholder/lorem/TODO text
  const forbidden = /\b(lorem|ipsum|todo|tbd|placeholder)\b/i;
  for (const file of walkTs(SRC_DIR)) {
    const rel = path.relative(process.cwd(), file);
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i]!;
      // Allow HTML input placeholder attribute in ReferencePage search input
      if (/placeholder="Search term\.\.\."/.test(ln)) continue;
      if (forbidden.test(ln)) {
        console.error(`Content check FAILED in ${rel}:${i + 1}: ${ln.trim()}`);
        process.exit(1);
      }
    }
  }

  console.warn('Content check passed: 11 acts, 13 part cards, 18 glossary terms, 0 placeholder strings.');
}

main();
