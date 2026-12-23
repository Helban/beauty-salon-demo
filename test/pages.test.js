import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { WORKING_WEEKDAYS } from '../js/schedule.js';
import { INLINED_PAGES, STYLE_BLOCK } from '../scripts/inline-css.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

for (const page of INLINED_PAGES) {
  test(`${page} carries the current stylesheet`, () => {
    const inlined = read(page).match(STYLE_BLOCK)[0].replace(/<\/?style>/g, '').trim();
    assert.equal(inlined, read('css/styles.css').trim());
  });

  test(`${page} links only to files that exist and never to .html`, () => {
    const markup = read(page);
    assert.deepEqual(markup.match(/(?:href|action|content)="[^"]*\.html/g), null);
    const assets = [...markup.matchAll(/(?:src|srcset|href|content|url\()=?"?(?:https:\/\/salon\.helban\.dev)?\/?((?:img|js|fonts)\/[\w./-]+)/g)].map((match) => match[1]);
    assert.ok(assets.length > 10);
    for (const asset of assets) assert.ok(existsSync(new URL(`../${asset}`, import.meta.url)), asset);
  });
}

test('the weekdays shown on the homepage match the schedule', () => {
  const markup = read('index.html');
  for (const [person, weekdays] of Object.entries(WORKING_WEEKDAYS)) {
    const week = markup.match(new RegExp(`data-week="${person}">([\\s\\S]*?)</ul>`))[1];
    const shown = [...week.matchAll(/<li( class="is-on")?>/g)].flatMap((match, index) => (match[1] ? [index + 1] : []));
    assert.deepEqual(shown, weekdays, person);
  }
});
