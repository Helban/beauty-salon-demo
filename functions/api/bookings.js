import { book, BookingError } from '../../src/bookings.js';
import { jsonResponse } from '../../src/json-response.js';

const MAX_BODY_BYTES = 1000;

// Counted while reading: the declared length may be missing or false.
const readLimited = async (request) => {
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) throw new BookingError('invalid', 400);
    text += decoder.decode(chunk, { stream: true });
  }
  return text;
};

const readRequest = async (request) => {
  const body = await readLimited(request);
  try {
    const { treatment, person, day, hour } = JSON.parse(body);
    return { treatment, person, day, hour };
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) throw new BookingError('invalid', 400);
    throw error;
  }
};

export const onRequestPost = async ({ request, env }) => {
  try {
    if (request.headers.get('Origin') !== new URL(request.url).origin) throw new BookingError('invalid', 403);
    return jsonResponse(await book(env.DB, await readRequest(request), Date.now()), 201);
  } catch (error) {
    if (error instanceof BookingError) return jsonResponse({ error: error.code }, error.status);
    console.error('Booking failed', error);
    return jsonResponse({ error: 'failed' }, 500);
  }
};
