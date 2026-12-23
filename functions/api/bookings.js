import { book, BookingError } from '../../src/bookings.js';

const MAX_BODY_BYTES = 1000;

const readRequest = async (request) => {
  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) throw new BookingError('invalid', 400);
  try {
    const { treatment, person, day, hour } = JSON.parse(body);
    return { treatment, person, day, hour };
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) throw new BookingError('invalid', 400);
    throw error;
  }
};

export const onRequestPost = async ({ request, env }) => {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    if (request.headers.get('Origin') !== new URL(request.url).origin) throw new BookingError('invalid', 403);
    const booking = await book(env.DB, await readRequest(request), Date.now());
    return Response.json(booking, { status: 201, headers });
  } catch (error) {
    if (error instanceof BookingError) return Response.json({ error: error.code }, { status: error.status, headers });
    console.error('Booking failed', error);
    return Response.json({ error: 'failed' }, { status: 500, headers });
  }
};
