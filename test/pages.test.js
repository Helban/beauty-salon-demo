import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { WORKING_WEEKDAYS } from '../js/schedule.js';
import { TREATMENTS, slotsNeeded } from '../js/treatments.js';
import { PAGES, syncedPage } from '../scripts/sync-pages.js';

const inRepo = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(inRepo(path), 'utf8');

const PRICE_ROW = /\?zabieg=(\w+)#rezerwacja"><span class="price-name">([^<]+)<\/span><span class="price-time">(\d+) min<\/span><span class="price-amount">(\d+) zł/g;
const pricesOn = (page) => [...read(`${page}.html`).matchAll(PRICE_ROW)].map(([, key, name, minutes, price]) => (
  { key, name, minutes: Number(minutes), price: Number(price) }
));

for (const page of PAGES) {
  test(`${page} carries the current stylesheet, header and footer`, () => {
    assert.equal(read(`${page}.html`), syncedPage(page));
  });

  test(`${page} points only at files and pages that exist`, () => {
    const markup = read(`${page}.html`);
    assert.deepEqual(markup.match(/(?:href|action|content)="[^"]*\.html/g), null);
    const assets = [...markup.matchAll(/(?:https:\/\/salon\.helban\.dev)?\/((?:img|js|fonts)\/[\w./-]+)/g)].map((match) => match[1]);
    assert.ok(assets.length >= 4);
    for (const asset of assets) assert.ok(existsSync(inRepo(asset)), asset);
    for (const [, target] of markup.matchAll(/(?:href|action)="\/([\w-]+)(?:[?#][^"]*)?"/g)) {
      assert.ok(PAGES.includes(target), target);
    }
  });

  test(`${page} says that it is a demo and has one main heading`, () => {
    const markup = read(`${page}.html`);
    assert.match(markup, /To strona demonstracyjna\. Salon nie istnieje/);
    assert.equal(markup.match(/<h1/g).length, 1);
  });
}

test('the full price list shows every treatment with its time and price', () => {
  const expected = TREATMENTS.map(({ key, name, minutes, price }) => ({ key, name, minutes, price }));
  const byKey = (one, other) => one.key.localeCompare(other.key);
  assert.deepEqual(pricesOn('uslugi').sort(byKey), expected.sort(byKey));
});

test('the homepage price list agrees with the full one', () => {
  const shown = pricesOn('index');
  assert.equal(shown.length, 9);
  const full = pricesOn('uslugi');
  for (const row of shown) assert.deepEqual(row, full.find(({ key }) => key === row.key));
});

test('a treatment longer than an hour takes two slots', () => {
  const slots = Object.fromEntries(TREATMENTS.map((treatment) => [treatment.key, slotsNeeded(treatment)]));
  assert.equal(slots.hybryda, 1);
  assert.equal(slots.permanentny, 2);
});

test('the weekdays shown on the pages match the schedule', () => {
  for (const page of ['index', 'o-nas']) {
    for (const [person, weekdays] of Object.entries(WORKING_WEEKDAYS)) {
      const week = read(`${page}.html`).match(new RegExp(`data-week="${person}">([\\s\\S]*?)</ul>`))[1];
      const shown = [...week.matchAll(/<li( class="is-on")?>/g)].flatMap((match, index) => (match[1] ? [index + 1] : []));
      assert.deepEqual(shown, weekdays, `${page}: ${person}`);
    }
  }
});
