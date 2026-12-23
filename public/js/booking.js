import { fetchAvailability, sendBooking } from './api.js';
import { startsOn, worksOn } from './booking-rules.js';
import { createCalendar } from './calendar.js';
import { showConfirmation } from './confirmation.js';
import { showLight } from './room-light.js';
import { describeDay, hoursOn } from './schedule.js';
import { createTile } from './tiles.js';
import { createTreatmentList, startsOfTreatment } from './treatment-list.js';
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

const showSummary = () => {
  const [day, hour] = [checked('dzien'), checked('godzina')];
  part('summary-time').textContent = slotText(day, hour);
  part('summary-treatment').textContent = `${treatment.name}, ${treatment.minutes} min, ${treatment.price} zł`;
  showLight(hour);
};

const showSlot = (starts, { day, hour }) => {
  part('days').replaceChildren(...createCalendar(availability.map((entry) => entry.day), new Set(starts.map((entry) => entry.day))));
  check('dzien', day);
  const open = starts.find((entry) => entry.day === day).hours;
  part('hours').replaceChildren(...hoursOn(day).map((slot) => createTile({
    name: 'godzina', value: slot, content: [slot], takenNote: ', zajęte', disabled: !open.includes(slot),
  })));
  check('godzina', hour);
  showSummary();
};

const slotNearestToWish = (starts) => {
  const wishedDay = starts.find(({ day }) => day === wish.day);
  const { day, hours } = wishedDay ?? starts[0];
  return { day, hour: hours.includes(wish.hour) ? wish.hour : hours[0] };
};

const explainOtherSlot = ({ day, hour }) => {
  const people = chosenPeople();
  const dayOff = people.length === 1 && !worksOn(people[0], wish.day);
  const reason = dayOff ? `${PEOPLE[people[0]].name} nie pracuje w wybranym dniu.` : 'Wybrany termin nie pasuje do tego zabiegu.';
  return `${reason} Najbliższy wolny: ${slotText(day, hour).toLowerCase()}.`;
};

const showOpenSlots = () => {
  const starts = startsOfTreatment(treatment, chosenPeople(), availability);
  part('slots').hidden = starts.length === 0;
  if (starts.length === 0) {
    say(MESSAGES.full);
    return;
  }
  const slot = slotNearestToWish(starts);
  showSlot(starts, slot);
  const wished = wish.day && wish.hour;
  if (wished && (slot.day !== wish.day || slot.hour !== wish.hour)) say(explainOtherSlot(slot));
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
  showOpenSlots();
  const slot = checked('godzina') ? ` Najbliższy wolny: ${slotText(checked('dzien'), checked('godzina')).toLowerCase()}.` : '';
  say(MESSAGES[reason] + slot);
};

const submitBooking = async () => {
  const [day, hour] = [checked('dzien'), checked('godzina')];
  Object.assign(wish, { day, hour });
  const { free } = availability.find((entry) => entry.day === day);
  const { people } = startsOn(day, treatment, chosenPeople(), free).find((start) => start.hour === hour);
  try {
    const booking = await sendBooking({ treatment: treatment.key, person: people[0], day, hour });
    showConfirmation(booking, fields.imie.value.trim());
  } catch (error) {
    console.error('Booking refused', error);
    if (error.code === 'taken' || error.code === 'invalid') await refreshAfterRefusal(error.code);
    else say(MESSAGES.failed);
  }
};

part('treatments').addEventListener('click', (event) => {
  const row = event.target.closest('button');
  if (!row) return;
  chooseTreatment(row.value);
  part('change').focus({ preventScroll: true });
  part('booking-panel').scrollIntoView({ behavior: 'instant' });
});

part('change').addEventListener('click', () => {
  showTreatments();
  part('treatments').querySelector('button').focus();
});

form.addEventListener('change', ({ target }) => {
  say('');
  if (target.name === 'osoba') showOpenSlots();
  if (target.name === 'dzien') {
    wish.day = target.value;
    const starts = startsOfTreatment(treatment, chosenPeople(), availability);
    showSlot(starts, slotNearestToWish(starts));
    form.querySelector('input[name="dzien"]:checked').focus();
  }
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
