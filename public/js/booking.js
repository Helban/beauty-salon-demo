import { fetchAvailability, sendBooking } from './api.js';
import { startsOn } from './booking-rules.js';
import { createCalendar } from './calendar.js';
import { showConfirmation } from './confirmation.js';
import { nearestStart, reasonAgainst, startsOfTreatment } from './nearest-start.js';
import { showLight } from './room-light.js';
import { describeDay, hoursOn } from './schedule.js';
import { createTile } from './tiles.js';
import { createTreatmentList } from './treatment-list.js';
import { findTreatment, PEOPLE } from './treatments.js';

const ANYONE = 'dowolna';
const MESSAGES = {
  taken: 'Ktoś przed chwilą zajął ten termin.',
  invalid: 'Tego terminu nie można już umówić.',
  failed: 'Nie udało się zapisać wizyty. Sprawdź połączenie i spróbuj jeszcze raz.',
  offline: 'Nie udało się pobrać wolnych terminów. Odśwież stronę za chwilę.',
  full: 'Na najbliższe dni nie ma już miejsca na ten zabieg. Wybierz inny.',
};

const form = document.querySelector('[data-booking]');
const fields = form.elements;
const part = (name) => document.querySelector(`[data-${name}]`);
const addressed = new URLSearchParams(window.location.search);

// The slot the visitor wants: first from the address, then whatever she picks. It survives a
// change of treatment or person, so that a detour does not lose it.
const wish = { day: addressed.get('dzien'), hour: addressed.get('godzina') };
let availability = [];
let treatment = null;

const say = (text) => { part('message').textContent = text; };
const checked = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value;
const check = (name, value) => {
  [...form.querySelectorAll(`input[name="${name}"]`)].find((tile) => tile.value === value).checked = true;
};

const chosenPeople = () => (checked('osoba') === ANYONE ? treatment.people : [checked('osoba')]);
const slotText = (day, hour) => `${describeDay(day)}, ${hour}`;

// With "Bez różnicy" the first free person takes the visit; the page names her before the booking,
// because the hour may stay open for the other one.
const personFor = (day, hour) => {
  const { free } = availability.find((entry) => entry.day === day);
  return startsOn(day, treatment, chosenPeople(), free).find((start) => start.hour === hour).people[0];
};

const showSummary = () => {
  const [day, hour] = [checked('dzien'), checked('godzina')];
  part('summary-time').textContent = slotText(day, hour);
  part('summary-treatment').textContent = `${treatment.name} ${PEOPLE[personFor(day, hour)].at}, ${treatment.minutes} min, ${treatment.price} zł`;
  showLight(hour);
};

const showSlot = (starts, { day, hour }) => {
  part('days').replaceChildren(...createCalendar(availability.map((entry) => entry.day), new Set(starts.map((start) => start.day))));
  check('dzien', day);
  const open = new Set(starts.filter((start) => start.day === day).map((start) => start.hour));
  part('hours').replaceChildren(...hoursOn(day).map((slot) => createTile({
    name: 'godzina', value: slot, content: [slot], takenNote: ', zajęte', disabled: !open.has(slot),
  })));
  check('godzina', hour);
  showSummary();
};

const isWish = ({ day, hour }) => !wish.day || !wish.hour || (day === wish.day && hour === wish.hour);

// Selects the wish or the start nearest to it and says why it is not the wish.
const showOpenSlots = (reason) => {
  const starts = startsOfTreatment(treatment, chosenPeople(), availability);
  part('slots').hidden = starts.length === 0;
  if (starts.length === 0) {
    say(MESSAGES.full);
    return;
  }
  const slot = nearestStart(starts, wish);
  showSlot(starts, slot);
  if (reason || !isWish(slot)) {
    say(`${reason ?? reasonAgainst(wish, treatment, chosenPeople())} Najbliższy wolny: ${slotText(slot.day, slot.hour).toLowerCase()}.`);
  }
};

const showDay = (day) => {
  const starts = startsOfTreatment(treatment, chosenPeople(), availability);
  const hour = wish.hour ?? checked('godzina');
  const slot = nearestStart(starts.filter((start) => start.day === day), { day, hour });
  if (wish.hour && slot.hour !== hour) {
    say(`${reasonAgainst({ day, hour }, treatment, chosenPeople())} Zaznaczona jest najbliższa wolna godzina, ${slot.hour}.`);
  }
  wish.day = day;
  showSlot(starts, slot);
  form.querySelector('input[name="dzien"]:checked').focus();
};

const showPeople = () => {
  const { people } = treatment;
  const options = people.map((person) => [person, PEOPLE[person].name]);
  if (people.length > 1) options.unshift([ANYONE, 'Bez różnicy']);
  part('people').replaceChildren(...options.map(([value, name]) => createTile({ name: 'osoba', value, content: [name] })));
  check('osoba', options[0][0]);
  part('people-note').textContent = people.map((person) => `${PEOPLE[person].name} przyjmuje ${PEOPLE[person].days}.`).join(' ');
};

const showTreatments = () => {
  treatment = null;
  say('');
  part('wish').textContent = wish.day && wish.hour ? slotText(wish.day, wish.hour) : '';
  part('treatments').replaceChildren(...createTreatmentList(availability, wish));
  part('choice').hidden = false;
  part('steps').hidden = true;
};

const chooseTreatment = (key) => {
  treatment = findTreatment(key);
  say('');
  part('chosen-treatment').textContent = `${treatment.name}, ${treatment.price} zł`;
  part('choice').hidden = true;
  part('steps').hidden = false;
  showPeople();
  showOpenSlots();
};

const refreshAfterRefusal = async (reason) => {
  availability = await fetchAvailability();
  showOpenSlots(reason);
};

const submitBooking = async () => {
  const [day, hour] = [checked('dzien'), checked('godzina')];
  Object.assign(wish, { day, hour });
  try {
    const booking = await sendBooking({ treatment: treatment.key, person: personFor(day, hour), day, hour });
    showConfirmation(booking, fields.imie.value.trim());
  } catch (error) {
    console.error('Booking refused', error);
    if (error.code === 'taken' || error.code === 'invalid') await refreshAfterRefusal(MESSAGES[error.code]);
    else say(MESSAGES.failed);
  }
};

part('treatments').addEventListener('click', (event) => {
  const row = event.target.closest('button');
  if (!row) return;
  chooseTreatment(row.value);
  part('chosen-treatment').focus({ preventScroll: true });
  part('booking-panel').scrollIntoView({ behavior: 'instant' });
});

part('change').addEventListener('click', () => {
  const { key } = treatment;
  showTreatments();
  part('treatments').querySelector(`button[value="${key}"]`).focus();
});

form.addEventListener('change', ({ target }) => {
  say('');
  if (target.name === 'osoba') showOpenSlots();
  if (target.name === 'dzien') showDay(target.value);
  if (target.name === 'godzina') {
    Object.assign(wish, { day: checked('dzien'), hour: target.value });
    showSummary();
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  say('');
  fields.wyslij.disabled = true;
  fields.wyslij.textContent = 'Zapisuję wizytę…';
  try {
    await submitBooking();
  } catch (error) {
    console.error('Availability could not be refreshed', error);
    say(MESSAGES.offline);
  } finally {
    fields.wyslij.disabled = false;
    fields.wyslij.textContent = 'Umów wizytę';
    // A disabled button loses the focus; after a refusal the keyboard has to stay in the form.
    if (!part('booking-panel').hidden) fields.wyslij.focus({ preventScroll: true });
  }
});

const start = async () => {
  try {
    availability = await fetchAvailability();
  } catch (error) {
    console.error('Availability is unknown', error);
    say(MESSAGES.offline);
    return;
  } finally {
    part('loading').hidden = true;
  }
  if (!availability.some(({ day }) => day === wish.day) || !hoursOn(wish.day).includes(wish.hour)) {
    Object.assign(wish, { day: null, hour: null });
  }
  form.hidden = false;
  if (wish.hour) showLight(wish.hour);
  if (findTreatment(addressed.get('zabieg'))) chooseTreatment(addressed.get('zabieg'));
  else showTreatments();
};

start();
