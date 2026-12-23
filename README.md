# Kosmetyka na Lipowej: a salon website with online booking (demo)

A six-page site for a fictional beauty salon in Warsaw where a client books a visit herself:
she picks a treatment, a person, a free day and an hour, and the slot is really gone for
everybody else. The salon, the people and the prices are invented, and every page says so.

**Live demo:** https://salon.helban.dev (in Polish)

![First screen: the visitor picks an hour and sees the room in that light](preview.jpg)

## What it shows

- **The first screen is the booking.** "O której przyjdziesz?" ("What time will you come?") sits
  over a photo of the treatment room. Pick an evening hour and the lamp goes on.
- **A slot cannot be booked twice.** Every taken slot is one row whose primary key is person, day
  and hour, so of two simultaneous requests the database accepts exactly one.
- **The calendar knows the salon.** Working days per person, Polish public holidays including the
  movable ones, a shorter Saturday, an afternoon break, and treatments that need two slots in a row.
- **No personal data.** Name and phone never leave the browser. The server stores the treatment,
  the person, the day and the hour.

## Stack

Hand-written HTML, one stylesheet and ES modules, no framework and no build step at deploy time.
Cloudflare Pages serves `public/`; two Pages Functions and a D1 (SQLite) database keep the bookings.

## Run it locally

Needs Node 22.13 or newer (the tests use its built-in SQLite).

```bash
npm ci
npm run dev    # applies the database migration locally, serves http://localhost:8790
npm test       # node:test: calendar, booking rules, API, agreement between the pages
npm run lint
```

After changing `public/css/` or `partials/`, run `npm run sync`. It copies the styles, the header
and the footer into every page, so that the first paint needs a single request. A test
fails when it was forgotten.

## Directories

| Path | Contents |
|---|---|
| `public/` | what is served: pages, styles, scripts, photos, fonts, `_headers` |
| `functions/api/` | `GET /api/availability`, `POST /api/bookings` |
| `src/` | server logic: storing a booking, sample occupancy |
| `public/js/schedule.js`, `treatments.js`, `booking-rules.js` | working calendar, price list and booking rules, shared by the page and the server |
| `migrations/` | database schema |
| `partials/` | header and footer copied into the pages by `scripts/sync-pages.js` |
| `test/` | tests |

## Rules of the demo

- About a third of the slots is occupied from the start; an empty calendar would not look like a salon.
- A booking is released after 48 hours, or earlier once 25 newer ones exist, so nobody can fill the
  calendar for good.
- Booking opens with the next working day and covers twelve of them.
- Not built, because a demo has nobody to notify: text messages, cancelling a visit, a calendar
  view for the staff.

## Photos

The room, the manicure table and the trolley are generated images. Photos of treatments come from
[Unsplash](https://unsplash.com/license).
