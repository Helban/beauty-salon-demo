// The headers of public/_headers apply to static files only, so answers of the API carry their own.
const HEADERS = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

export const jsonResponse = (body, status = 200) => Response.json(body, { status, headers: HEADERS });
