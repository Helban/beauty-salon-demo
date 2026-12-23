// Copies public/css/ and partials/ into every page, so that a page needs one request for its
// first paint. Run after a change of either; test/pages.test.js fails when it was forgotten.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PAGES = ['index', 'uslugi', 'realizacje', 'o-nas', 'blog', 'kontakt', '404'];

const stylesheetsOf = (page) => (page === 'kontakt' ? ['styles', 'booking'] : ['styles']);

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const replaceBlock = (markup, pattern, block) => {
  if (!pattern.test(markup)) throw new Error(`No block matches ${pattern}`);
  return markup.replace(pattern, () => block);
};

export const syncedPage = (page) => {
  const header = read('partials/header.html').replace(`href="/${page}"`, `href="/${page}" aria-current="page"`);
  const styles = stylesheetsOf(page).map((name) => read(`public/css/${name}.css`).trim()).join('\n\n');
  let markup = read(`public/${page}.html`);
  markup = replaceBlock(markup, /<style>[\s\S]*?<\/style>/, `<style>\n${styles}\n</style>`);
  markup = replaceBlock(markup, / *<header class="site-header">[\s\S]*?<\/header>\n/, header);
  return replaceBlock(markup, / *<footer class="site-footer">[\s\S]*?<\/footer>\n/, read('partials/footer.html'));
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const page of PAGES) writeFileSync(new URL(`public/${page}.html`, root), syncedPage(page));
  console.log(`Synced ${PAGES.length} pages`);
}
