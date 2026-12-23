const TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  constructor(code) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
  }
}

const request = async (path, options = {}) => {
  const answer = await fetch(path, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (answer.ok) return answer.json();
  const { error } = await answer.json().catch(() => ({ error: 'failed' }));
  throw new ApiError(error);
};

export const fetchAvailability = async () => (await request('/api/availability')).days;

export const sendBooking = (booking) => request('/api/bookings', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(booking),
});
