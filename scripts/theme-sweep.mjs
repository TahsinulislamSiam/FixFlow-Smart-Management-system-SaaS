// One-off migration: dark theme utilities -> warm light theme.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'D:/Project+automation/FixFlow-Smart Maintenance Saas/web/src';

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(jsx|js)$/.test(p)) out.push(p);
  }
  return out;
}

const KEEP_WHITE = /(from-brand-4|to-accent-5|bg-danger-500|bg-ok-500|bg-brand-500 text-white|bg-brand-500\/85|ring-2 ring-ink|TONE_HEX|h-7 w-7 shrink-0)/;

let changed = 0;
for (const file of walk(ROOT)) {
  const before = readFileSync(file, 'utf8');
  let text = before;

  text = text.replace(/group-hover:text-white/g, 'group-hover:text-brand-700');
  text = text.replace(/hover:text-white/g, 'hover:text-brand-600');

  text = text
    .split('\n')
    .map((line) => {
      if (!line.includes('text-white')) return line;
      if (KEEP_WHITE.test(line)) return line;
      return line.replace(/text-white/g, 'text-ink-100');
    })
    .join('\n');

  // Glass overlays on a dark canvas become warm tints on paper.
  const bgMap = [
    ['bg-white/[0.025]', 'bg-white'],
    ['bg-white/[0.02]', 'bg-ink-925'],
    ['hover:bg-white/10', 'hover:bg-ink-850'],
    ['hover:bg-white/6', 'hover:bg-ink-850'],
    ['hover:bg-white/5', 'hover:bg-ink-800'],
    ['bg-white/8', 'bg-ink-800'],
    ['bg-white/6', 'bg-ink-800'],
    ['bg-white/5', 'bg-ink-850'],
    ['bg-white/4', 'bg-ink-850'],
    ['bg-white/3', 'bg-ink-925'],
    ['bg-white/2', 'bg-ink-925'],
  ];
  for (const [from, to] of bgMap) text = text.split(from).join(to);

  if (text !== before) {
    writeFileSync(file, text);
    changed += 1;
    console.log('updated', file.replace(ROOT + '/', ''));
  }
}
console.log(`\n${changed} files updated`);
