import { DAYS_OFFERED, slotsFrom, worksOn } from '../public/js/booking-rules.js';
import { hoursOn, todayInWarsaw, upcomingDays } from '../public/js/schedule.js';
import { findTreatment, PEOPLE } from '../public/js/treatments.js';
import { isTakenBySample } from './sample-occupancy.js';

const HOUR_MS = 3_600_000;
// Visitors of a demo book and never come. Their slots open again after two days, or earlier
// when newer bookings push them out: nobody can fill the calendar or keep others from booking.
export const BOOKING_LIFETIME_MS = 48 * HOUR_MS;
export const BOOKINGS_KEPT = 25;

export class BookingError extends Error {
  constructor(code, status) {
    super(code);
    this.name = 'BookingError';
    this.code = code;
    this.status = status;
  }
}

export const listAvailability = async (db, now) => {
  const days = upcomingDays(todayInWarsaw(new Date(now)), DAYS_OFFERED);
  const { results: rows } = await db
    .prepare('SELECT person, day, hour FROM taken_slots WHERE day BETWEEN ? AND ? AND created_at > ?')
    .bind(days.at(0), days.at(-1), now - BOOKING_LIFETIME_MS)
    .all();
  const booked = new Set(rows.map(({ person, day, hour }) => `${person} ${day} ${hour}`));
  const freeHours = (person, day) => (worksOn(person, day) ? hoursOn(day) : []).filter((hour) => (
    !isTakenBySample(person, day, hour) && !booked.has(`${person} ${day} ${hour}`)
  ));
  return days.map((day) => ({
    day,
    free: Object.fromEntries(Object.keys(PEOPLE).map((person) => [person, freeHours(person, day)])),
  }));
};

const requestedSlots = ({ treatment: key, person, day, hour }, now) => {
  const treatment = findTreatment(key);
  if (!treatment || !treatment.people.includes(person)) throw new BookingError('invalid', 400);
  if (!upcomingDays(todayInWarsaw(new Date(now)), DAYS_OFFERED).includes(day)) throw new BookingError('invalid', 400);
  const slots = worksOn(person, day) ? slotsFrom(hour, day, treatment) : null;
  if (!slots) throw new BookingError('invalid', 400);
  if (slots.some((slot) => isTakenBySample(person, day, slot))) throw new BookingError('taken', 409);
  return slots;
};

const releaseExpired = (db, now) => db
  .prepare('DELETE FROM taken_slots WHERE created_at <= ?')
  .bind(now - BOOKING_LIFETIME_MS);

const releaseOldest = (db) => db
  .prepare(`DELETE FROM taken_slots WHERE booking_id NOT IN (
    SELECT booking_id FROM taken_slots GROUP BY booking_id ORDER BY MAX(created_at) DESC LIMIT ?)`)
  .bind(BOOKINGS_KEPT);

export const book = async (db, request, now) => {
  const slots = requestedSlots(request, now);
  const id = crypto.randomUUID();
  const { person, day, treatment } = request;
  const takeSlot = (slot) => db
    .prepare('INSERT INTO taken_slots (person, day, hour, booking_id, treatment, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(person, day, slot, id, treatment, now);
  try {
    // A batch is one transaction: a two-slot visit gets both slots or none.
    await db.batch([releaseExpired(db, now), ...slots.map(takeSlot), releaseOldest(db)]);
  } catch (error) {
    if (/UNIQUE constraint failed/.test(error.message)) throw new BookingError('taken', 409);
    throw error;
  }
  return { id, person, day, hour: request.hour, treatment };
};
