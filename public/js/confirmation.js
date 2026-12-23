import { fetchAvailability } from './api.js';
import { describeDay, hoursOn } from './schedule.js';
import { findTreatment, PEOPLE } from './treatments.js';

const SECOND_TAP_MS = 700;
const panel = document.querySelector('[data-confirmation]');

// The page gets shorter under the finger: the second tap of a quick double tap would land on
// whatever slid there, for example a link that leaves the confirmation.
const ignoreSecondTap = (heading) => {
  const swallow = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener('click', swallow, { capture: true });
  setTimeout(() => {
    document.removeEventListener('click', swallow, { capture: true });
    heading.focus();
  }, SECOND_TAP_MS);
};

// The day as the next visitor sees it, read back from the server and not from what was sent.
const showDayAfterBooking = async (person, day) => {
  const free = (await fetchAvailability()).find((entry) => entry.day === day)?.free[person] ?? [];
  panel.querySelector('[data-proof-person]').textContent = PEOPLE[person].at;
  panel.querySelector('[data-proof-hours]').replaceChildren(...hoursOn(day).map((hour) => {
    const tile = document.createElement('li');
    const isFree = free.includes(hour);
    tile.className = isFree ? 'is-on' : 'is-taken';
    tile.textContent = hour;
    const note = document.createElement('span');
    note.className = 'visually-hidden';
    note.textContent = isFree ? ', wolne' : ', zajęte';
    tile.append(note);
    return tile;
  }));
  panel.querySelector('[data-proof]').hidden = false;
};

export const showConfirmation = ({ person, day, hour, treatment: key }, visitorName) => {
  const treatment = findTreatment(key);
  panel.querySelector('[data-confirmed-time]').textContent = `${describeDay(day)}, ${hour}`;
  panel.querySelector('[data-confirmed-visit]').textContent = `${treatment.name} ${PEOPLE[person].at}, ${treatment.minutes} min, ${treatment.price} zł`;
  panel.querySelector('[data-confirmed-name]').textContent = visitorName;
  document.querySelector('[data-booking-panel]').hidden = true;
  panel.hidden = false;
  const heading = panel.querySelector('h2');
  heading.focus();
  ignoreSecondTap(heading);
  window.history.replaceState(null, '', window.location.pathname);
  showDayAfterBooking(person, day).catch((error) => console.error('The day could not be read back', error));
};
