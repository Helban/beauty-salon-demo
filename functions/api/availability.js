import { listAvailability } from '../../src/bookings.js';
import { jsonResponse } from '../../src/json-response.js';

export const onRequestGet = async ({ env }) => {
  try {
    return jsonResponse({ days: await listAvailability(env.DB, Date.now()) });
  } catch (error) {
    console.error('Availability failed', error);
    return jsonResponse({ error: 'failed' }, 500);
  }
};
