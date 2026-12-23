import { fetchAvailability, sendBooking } from './api.js';
import { startsOn } from './booking-rules.js';
import { createCalendar } from './calendar.js';
import { showLight } from './room-light.js';
import { describeDay, hoursOn } from './schedule.js';
import { createTile } from './tiles.js';
import { findTreatment, PEOPLE, TREATMENTS } from './treatments.js';

const ANYONE = 'dowolna';
const SECOND_TAP_MS = 700;
const MESSAGES = {
  taken: 'Ktoś przed chwilą zajął ten termin. Wybierz inny.',
  invalid: 'Tego terminu nie można już umówić. Wybierz inny.',
  failed: 'Nie udało się zapisać wizyty. Sprawdź połączenie i spróbuj jeszcze raz.',
  offline: 'Nie udało się pobrać wolnych terminów. Odśwież stronę za chwilę.',
};

const form = document.querySelector('[data-booking]');
const fields = form.elements;
const part = (name) => document.querySelector(`[data-${name}]`);
const addressed = new URLSearchParams(window.location.search);
// The day and hour the visitor wants: first from the address, then whatever she picks. They
// survive a change of treatment or person, which redraws the tiles.
const wish = { day: addressed.get('dzien'), hour: addressed.get('godzina') };
let availability = [];

const checked = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value;
const check = (name, value) => {
  const input = [...form.querySelectorAll(`input[name="${name}"]:enabled`)].find((tile) => tile.value === value);
  if (input) input.checked = true;
  return Boolean(input);
};
const say = (text) => { part('message').textContent = text; };

const chosenTreatment = () => findTreatment(fields.zabieg.value);
const chosenPeople = () => (checked('osoba') === ANYONE ? chosenTreatment().people : [checked('osoba')]);
const startsOnDay = ({ day, free }) => startsOn(day, chosenTreatment(), chosenPeople(), free);

const showSummary = () => {
  const treatment = chosenTreatment();
  const [day, hour] = [checked('dzien'), checked('godzina')];
  part('summary-treatment').textContent = treatment ? `${treatment.name}, ${treatment.minutes} min, ${treatment.price} zł` : 'Wybierz zabieg';
  part('summary-time').textContent = day && hour ? `${describeDay(day)}, ${hour}` : '';
  if (hour) showLight(hour);
};

const showHours = () => {
  const day = checked('dzien');
  part('hours-step').hidden = !day;
  if (!day) {
    part('hours').replaceChildren();
    return;
  }
  const starts = new Set(startsOnDay(availability.find((entry) => entry.day === day)).map(({ hour }) => hour));
  part('hours').replaceChildren(...hoursOn(day).map((hour) => createTile({
    name: 'godzina', value: hour, content: [hour], takenNote: ', zajęte', disabled: !starts.has(hour),
  })));
  if (wish.hour && !check('godzina', wish.hour)) {
    say(`O ${wish.hour} nie ma miejsca na ten zabieg. Wybierz inną godzinę.`);
  }
};

const showDays = () => {
  const openDays = new Set(availability.filter((entry) => startsOnDay(entry).length > 0).map(({ day }) => day));
  part('days').replaceChildren(...createCalendar(availability.map(({ day }) => day), openDays));
  if (wish.day && !check('dzien', wish.day)) {
    say('W wybranym dniu nie ma miejsca na ten zabieg. Wybierz inny dzień.');
  }
  showHours();
};

const showPeople = () => {
  const { people } = chosenTreatment();
  const options = people.map((person) => [person, PEOPLE[person].name]);
  if (people.length > 1) options.unshift([ANYONE, 'Bez różnicy']);
  part('people').replaceChildren(...options.map(([value, name]) => createTile({ name: 'osoba', value, content: [name] })));
  check('osoba', options[0][0]);
};

const showTreatment = () => {
  const treatment = chosenTreatment();
  part('steps').hidden = !treatment;
  if (treatment) {
    showPeople();
    showDays();
  }
  showSummary();
};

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

const showConfirmation = ({ person, day, hour, treatment: key }) => {
  const treatment = findTreatment(key);
  const confirmation = part('confirmation');
  confirmation.querySelector('[data-confirmed-time]').textContent = `${describeDay(day)}, ${hour}`;
  confirmation.querySelector('[data-confirmed-visit]').textContent = `${treatment.name} ${PEOPLE[person].at}, ${treatment.minutes} min, ${treatment.price} zł`;
  confirmation.querySelector('[data-confirmed-name]').textContent = fields.imie.value.trim();
  part('booking-panel').hidden = true;
  confirmation.hidden = false;
  confirmation.querySelector('h2').focus();
  ignoreSecondTap(confirmation.querySelector('h2'));
  window.history.replaceState(null, '', window.location.pathname);
};

const refreshAfterRefusal = async (reason) => {
  availability = await fetchAvailability();
  wish.hour = null;
  showDays();
  showSummary();
  say(MESSAGES[reason]);
  part('steps').scrollIntoView();
};

const submitBooking = async () => {
  const [day, hour] = [checked('dzien'), checked('godzina')];
  const start = startsOnDay(availability.find((entry) => entry.day === day)).find((entry) => entry.hour === hour);
  try {
    showConfirmation(await sendBooking({ treatment: fields.zabieg.value, person: start.people[0], day, hour }));
  } catch (error) {
    console.error('Booking refused', error);
    if (error.code in MESSAGES && error.code !== 'failed') await refreshAfterRefusal(error.code);
    else say(MESSAGES.failed);
  }
};

const fillTreatments = () => {
  const groups = Map.groupBy(TREATMENTS, ({ group }) => group);
  fields.zabieg.append(...[...groups].map(([label, treatments]) => {
    const group = document.createElement('optgroup');
    group.label = label;
    group.append(...treatments.map(({ key, name, price }) => new Option(`${name}, ${price} zł`, key)));
    return group;
  }));
  if (findTreatment(addressed.get('zabieg'))) fields.zabieg.value = addressed.get('zabieg');
};

form.addEventListener('change', ({ target }) => {
  say('');
  if (target.name === 'zabieg' && availability.length > 0) showTreatment();
  if (target.name === 'osoba') showDays();
  if (target.name === 'dzien') {
    Object.assign(wish, { day: target.value, hour: null });
    showHours();
  }
  if (target.name === 'godzina') wish.hour = target.value;
  showSummary();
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
  fillTreatments();
  form.hidden = false;
  try {
    availability = await fetchAvailability();
  } catch (error) {
    console.error('Availability is unknown', error);
    say(MESSAGES.offline);
    return;
  } finally {
    part('loading').hidden = true;
  }
  if (!availability.some(({ day }) => day === wish.day)) Object.assign(wish, { day: null, hour: null });
  showTreatment();
};

start();
