import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nearestStart, reasonAgainst, startsOfTreatment } from '../public/js/nearest-start.js';
import { findTreatment } from '../public/js/treatments.js';

const TUESDAY = '2026-12-29';
const THURSDAY = '2026-12-31';
const AVAILABILITY = [
  { day: '2026-12-28', free: { iga: ['9:00'], marta: [] } },
  { day: TUESDAY, free: { iga: ['9:00'], marta: ['11:30', '12:45', '18:45'] } },
  { day: THURSDAY, free: { iga: ['9:00', '14:00', '18:45'], marta: ['9:00', '15:15'] } },
];
const startsOf = (key, people) => startsOfTreatment(findTreatment(key), people, AVAILABILITY);

test('a free wish is offered as it is', () => {
  const wish = { day: THURSDAY, hour: '14:00' };
  assert.deepEqual(nearestStart(startsOf('peeling', ['iga']), wish), wish);
});

test('the nearest hour of the same day wins over the first one', () => {
  assert.deepEqual(nearestStart(startsOf('peeling', ['iga']), { day: THURSDAY, hour: '15:15' }), { day: THURSDAY, hour: '14:00' });
});

test('nine in the morning is earlier than ten', () => {
  assert.deepEqual(nearestStart(startsOf('peeling', ['iga']), { day: THURSDAY, hour: '10:15' }), { day: THURSDAY, hour: '9:00' });
});

test('a day off leads to the nearest day of that person', () => {
  assert.deepEqual(nearestStart(startsOf('hybryda', ['marta']), { day: '2026-12-28', hour: '17:30' }), { day: TUESDAY, hour: '11:30' });
});

test('without a wish the first start is offered', () => {
  assert.deepEqual(nearestStart(startsOf('peeling', ['iga']), { day: null, hour: null }), { day: '2026-12-28', hour: '9:00' });
});

test('a two-slot treatment starts only where both slots are free', () => {
  assert.deepEqual(startsOf('permanentny', ['marta']), [{ day: TUESDAY, hour: '11:30' }]);
});

test('the reason names what really stands in the way', () => {
  const laminacja = findTreatment('laminacja');
  assert.equal(reasonAgainst({ day: '2026-12-28', hour: '9:00' }, findTreatment('hybryda'), ['marta']), 'Marta nie pracuje w wybranym dniu.');
  assert.equal(reasonAgainst({ day: THURSDAY, hour: '15:15' }, findTreatment('zel'), ['marta']), 'Ten zabieg trwa 135 minut i o 15:15 się nie zmieści.');
  assert.equal(reasonAgainst({ day: THURSDAY, hour: '10:15' }, laminacja, ['marta']), 'Marta ma o 10:15 zajęte.');
  assert.equal(reasonAgainst({ day: THURSDAY, hour: '10:15' }, laminacja, ['iga', 'marta']), 'O 10:15 jest już zajęte.');
});
