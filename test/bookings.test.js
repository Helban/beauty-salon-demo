import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { onRequestPost } from '../functions/api/bookings.js';
import { slotsFrom, startsOn, worksOn } from '../public/js/booking-rules.js';
import { hoursOn } from '../public/js/schedule.js';
import { findTreatment } from '../public/js/treatments.js';
import { book, BOOKING_LIFETIME_MS, BOOKINGS_KEPT, listAvailability } from '../src/bookings.js';
import { isTakenBySample } from '../src/sample-occupancy.js';

const NOW = Date.parse('2026-12-23T20:00:00Z');
const migration = readFileSync(new URL('../migrations/0001_taken_slots.sql', import.meta.url), 'utf8');

// The part of the D1 interface the code uses, over a real SQLite with the real schema.
const createDatabase = () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migration);
  const prepare = (sql) => ({
    bind: (...values) => ({
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      first: async () => sqlite.prepare(sql).get(...values),
      run: () => sqlite.prepare(sql).run(...values),
    }),
  });
  const batch = async (statements) => {
    sqlite.exec('BEGIN');
    try {
      statements.forEach((statement) => statement.run());
      sqlite.exec('COMMIT');
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  };
  return { prepare, batch };
};

const firstStart = async (db, key, person, now = NOW) => {
  for (const { day, free } of await listAvailability(db, now)) {
    const [start] = startsOn(day, findTreatment(key), [person], free);
    if (start) return { treatment: key, person, day, hour: start.hour };
  }
  throw new Error(`No free start for ${key}`);
};
const freeHours = async (db, person, day, now = NOW) => (await listAvailability(db, now)).find((entry) => entry.day === day).free[person];

test('a booked slot disappears for that person and stays open for the other', async () => {
  const db = createDatabase();
  const days = await listAvailability(db, NOW);
  const { day, free } = days.find((entry) => entry.free.iga.some((hour) => entry.free.marta.includes(hour)));
  const hour = free.iga.find((open) => free.marta.includes(open));
  await book(db, { treatment: 'laminacja', person: 'iga', day, hour }, NOW);
  assert.ok(!(await freeHours(db, 'iga', day)).includes(hour));
  assert.ok((await freeHours(db, 'marta', day)).includes(hour));
});

test('of two simultaneous requests for one slot exactly one wins', async () => {
  const db = createDatabase();
  const visit = await firstStart(db, 'peeling', 'iga');
  const outcomes = await Promise.allSettled([book(db, visit, NOW), book(db, visit, NOW)]);
  assert.deepEqual(outcomes.map(({ status }) => status).sort(), ['fulfilled', 'rejected']);
  assert.equal(outcomes.find(({ status }) => status === 'rejected').reason.code, 'taken');
});

test('a long visit takes both slots, or none when the second is gone', async () => {
  const db = createDatabase();
  const long = await firstStart(db, 'permanentny', 'marta');
  const [first, second] = slotsFrom(long.hour, long.day, findTreatment('permanentny'));
  await book(db, { treatment: 'hybryda', person: 'marta', day: long.day, hour: second }, NOW);
  await assert.rejects(book(db, long, NOW), { code: 'taken' });
  assert.ok((await freeHours(db, 'marta', long.day)).includes(first));
});

test('a long visit never runs into the afternoon break or past closing', () => {
  const long = findTreatment('permanentny');
  assert.equal(slotsFrom('15:15', '2027-01-08', long), null);
  assert.equal(slotsFrom('18:45', '2027-01-08', long), null);
  assert.equal(slotsFrom('14:00', '2027-01-09', long), null);
  assert.deepEqual(slotsFrom('17:30', '2027-01-08', long), ['17:30', '18:45']);
});

test('requests the page would never send are refused', async () => {
  const db = createDatabase();
  const visit = await firstStart(db, 'peeling', 'iga');
  const forged = [
    { ...visit, person: 'marta' }, { ...visit, person: 'toString' }, { ...visit, treatment: 'nic' },
    { ...visit, day: '2026-12-25' }, { ...visit, day: '2026-12-23' }, { ...visit, day: '2027-12-01' },
    { ...visit, hour: '9:01' }, { ...visit, hour: undefined }, {},
  ];
  for (const request of forged) await assert.rejects(book(db, request, NOW), { code: 'invalid' }, JSON.stringify(request));
});

test('a slot opens again after two days', async () => {
  const db = createDatabase();
  const visit = await firstStart(db, 'peeling', 'iga');
  await book(db, visit, NOW);
  const later = NOW + BOOKING_LIFETIME_MS;
  assert.ok(!(await freeHours(db, 'iga', visit.day, later - 1)).includes(visit.hour));
  assert.ok((await freeHours(db, 'iga', visit.day, later)).includes(visit.hour));
  await book(db, visit, later);
});

test('new bookings push out the oldest, so nobody can fill the calendar', async () => {
  const db = createDatabase();
  const visits = [];
  for (let count = 0; count <= BOOKINGS_KEPT; count += 1) {
    const visit = await firstStart(db, 'pachy', count % 2 ? 'iga' : 'marta', NOW + count);
    await book(db, visit, NOW + count);
    visits.push(visit);
  }
  const [oldest, second] = visits;
  assert.ok((await freeHours(db, oldest.person, oldest.day)).includes(oldest.hour));
  assert.ok(!(await freeHours(db, second.person, second.day)).includes(second.hour));
});

test('a long visit counts as one booking', async () => {
  const db = createDatabase();
  const long = await firstStart(db, 'permanentny', 'marta');
  await book(db, long, NOW);
  await book(db, await firstStart(db, 'zel', 'marta', NOW + 1), NOW + 1);
  for (let count = 2; count < BOOKINGS_KEPT; count += 1) {
    await book(db, await firstStart(db, 'peeling', 'iga', NOW + count), NOW + count);
  }
  const stillFree = await freeHours(db, 'marta', long.day);
  for (const slot of slotsFrom(long.hour, long.day, findTreatment('permanentny'))) assert.ok(!stillFree.includes(slot), slot);
});

test('a slot shown as taken by the sample cannot be booked', async () => {
  const db = createDatabase();
  const { day, free } = (await listAvailability(db, NOW)).find((entry) => worksOn('iga', entry.day) && entry.free.iga.length < hoursOn(entry.day).length);
  const hour = hoursOn(day).find((slot) => !free.iga.includes(slot));
  await assert.rejects(book(db, { treatment: 'peeling', person: 'iga', day, hour }, NOW), { code: 'taken' });
});

test('nobody can be booked on a day off or beyond the calendar', async () => {
  const db = createDatabase();
  const isOpen = (day) => hoursOn(day).find((hour) => !isTakenBySample('iga', day, hour));
  const [wednesday, monday] = ['2026-12-30', '2027-01-18'];
  assert.ok(isOpen(wednesday) && isOpen(monday) && worksOn('iga', monday));
  await assert.rejects(book(db, { treatment: 'peeling', person: 'iga', day: wednesday, hour: isOpen(wednesday) }, NOW), { code: 'invalid' });
  await assert.rejects(book(db, { treatment: 'peeling', person: 'iga', day: monday, hour: isOpen(monday) }, NOW), { code: 'invalid' });
});

const send = async (db, body, headers = { Origin: 'https://salon.example' }) => {
  const request = new Request('https://salon.example/api/bookings', { method: 'POST', body, headers });
  const answer = await onRequestPost({ request, env: { DB: db } });
  return { status: answer.status, body: await answer.json() };
};

test('the endpoint books once and answers a second request with a conflict', async () => {
  const db = createDatabase();
  const visit = JSON.stringify(await firstStart(db, 'peeling', 'iga', Date.now()));
  assert.equal((await send(db, visit)).status, 201);
  assert.deepEqual(await send(db, visit), { status: 409, body: { error: 'taken' } });
});

test('the endpoint refuses other sites, malformed and oversized bodies', async () => {
  const db = createDatabase();
  const visit = JSON.stringify(await firstStart(db, 'peeling', 'iga', Date.now()));
  assert.equal((await send(db, visit, {})).status, 403);
  assert.equal((await send(db, visit, { Origin: 'https://elsewhere.example' })).status, 403);
  for (const body of ['', '{', 'null', '[]', '7']) assert.equal((await send(db, body)).status, 400, body);
  assert.equal((await send(db, visit.replace('}', `,"padding":"${'x'.repeat(2000)}"}`))).status, 400);
});

test('the endpoint hides the cause of a database failure', async (context) => {
  context.mock.method(console, 'error', () => {});
  const broken = { prepare: () => ({ bind: () => ({}) }), batch: async () => { throw new Error('D1_ERROR: secret'); } };
  const visit = JSON.stringify(await firstStart(createDatabase(), 'peeling', 'iga', Date.now()));
  assert.deepEqual(await send(broken, visit), { status: 500, body: { error: 'failed' } });
});

test('every offered day of the year has a free hour', async () => {
  for (let week = 0; week < 52; week += 1) {
    for (const { day, free } of await listAvailability(createDatabase(), NOW + week * 7 * 86_400_000)) {
      const open = new Set([...free.iga, ...free.marta]);
      assert.ok(open.size > 0, day);
    }
  }
});
