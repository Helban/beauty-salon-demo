import { listAvailability } from '../../src/bookings.js';

export const onRequestGet = async ({ env }) => (
  Response.json({ days: await listAvailability(env.DB, Date.now()) }, { headers: { 'Cache-Control': 'no-store' } })
);
