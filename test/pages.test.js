import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { WORKING_WEEKDAYS, hoursOn } from '../public/js/schedule.js';
import { SLOT_MINUTES, TREATMENTS, slotsNeeded } from '../public/js/treatments.js';
import { PAGES, syncedPage } from '../scripts/sync-pages.js';

const inRepo = (path) => new URL(`../public/${path}`, import.meta.url);
const read = (path) => readFileSync(inRepo(path), 'utf8');

const PRICE_ROW = /<span class="price-name">([^<]+)<\/span> <span class="price-time">(\d+) min<\/span> <span class="price-amount">(\d+) zł<\/span> <a class="price-book" href="\/kontakt\?zabieg=(\w+)#rezerwacja" aria-label="Umów: ([^"]+)"/g;
const PEOPLE_IN_GROUP = {
  'U Igi': () => ['iga'],
  'U Marty': () => ['marta'],
  'U Igi i Marty': () => ['iga', 'marta'],
  'U Marty, laminacja i lifting także u Igi': (key) => (['laminacja', 'lifting'].includes(key) ? ['iga', 'marta'] : ['marta']),
};
const PRICE_GROUP = /<p>(U [^<]+)<\/p>[\s\S]*?<ul class="price-list">([\s\S]*?)<\/ul>/g;
const pricesOn = (page) => [...read(`${page}.html`).matchAll(PRICE_GROUP)].flatMap(([, at, rows]) => (
  [...rows.matchAll(PRICE_ROW)].map(([, name, minutes, price, key, label]) => {
    assert.equal(label, name);
    return { key, name, minutes: Number(minutes), price: Number(price), people: PEOPLE_IN_GROUP[at.replaceAll('&nbsp;', ' ')](key) };
  })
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
    for (const [, target, treatment, fragment] of markup.matchAll(/\s(?:href|action)="\/?([\w-]*)(?:\?zabieg=(\w+))?(?:#([\w-]+))?"/g)) {
      assert.ok(!target || PAGES.includes(target), target);
      assert.ok(!treatment || TREATMENTS.some(({ key }) => key === treatment), treatment);
      if (fragment) assert.match(read(`${target || page}.html`), new RegExp(`id="${fragment}"`));
    }
  });

  test(`${page} says that it is a demo and has one main heading`, () => {
    const markup = read(`${page}.html`);
    assert.match(markup, /To demo\. Salon nie istnieje, a&nbsp;umówiona wizyta nie trafia do żadnego gabinetu\./);
    assert.equal(markup.match(/<h1/g).length, 1);
    const summaries = markup.match(/<meta (?:name="description"|property="og:description") content="[^"]*demonstracyjn/g);
    assert.equal(summaries?.length ?? 0, page === '404' ? 0 : 2);
  });
}

test('the full price list shows every treatment with its time and price', () => {
  const expected = TREATMENTS.map(({ key, name, minutes, price, people }) => ({ key, name, minutes, price, people }));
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

const SPOKEN_WEEKS = {
  iga: { weekdays: [1, 2, 4, 5], text: 'Pracuje w poniedziałki, wtorki, czwartki i piątki.' },
  marta: { weekdays: [2, 3, 4, 5, 6], text: 'Pracuje od wtorku do soboty.' },
};

test('the weekdays read out by a screen reader match the schedule', () => {
  for (const [person, { weekdays, text }] of Object.entries(SPOKEN_WEEKS)) {
    assert.deepEqual(WORKING_WEEKDAYS[person], weekdays);
    for (const page of ['index', 'o-nas']) {
      assert.match(read(`${page}.html`), new RegExp(`${text}</p>\\s*<ul class="week" aria-hidden="true" data-week="${person}"`));
    }
  }
});

test('opening hours in the texts match the calendar', () => {
  assert.equal(hoursOn('2027-01-08').at(0), '9:00');
  assert.equal(hoursOn('2027-01-08').at(-1), '18:45');
  assert.equal(hoursOn('2027-01-09').at(-1), '14:00');
  for (const page of PAGES) assert.match(read(`${page}.html`), /9:00–20:00[\s\S]*9:00–15:15/);
  assert.match(read('kontakt.html'), /piątku <span class="nowrap">9:00–20:00<\/span>, w&nbsp;sobotę <span class="nowrap">9:00–15:15/);
  assert.match(read('o-nas.html'), new RegExp(`co ${SLOT_MINUTES}&nbsp;minut`));
});

test('the gallery loads its viewer', () => {
  assert.match(read('realizacje.html'), /src="\/js\/gallery\.js"/);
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
