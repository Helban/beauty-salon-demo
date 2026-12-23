// Copies css/styles.css into the <style> element of the pages that carry it inline.
// Run after every change of the stylesheet; test/pages.test.js fails when it was forgotten.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const INLINED_PAGES = ['index.html'];
export const STYLE_BLOCK = /<style>[\s\S]*?<\/style>/;

const root = new URL('../', import.meta.url);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stylesheet = readFileSync(new URL('css/styles.css', root), 'utf8').trim();
  for (const page of INLINED_PAGES) {
    const address = new URL(page, root);
    const markup = readFileSync(address, 'utf8');
    if (!STYLE_BLOCK.test(markup)) throw new Error(`${page} has no <style> element`);
    writeFileSync(address, markup.replace(STYLE_BLOCK, () => `<style>\n${stylesheet}\n</style>`));
    console.log(`${page}: ${stylesheet.length} bytes of CSS`);
  }
}
