import { startsOn } from './booking-rules.js';
import { describeShortDay } from './schedule.js';
import { TREATMENTS } from './treatments.js';

export const startsOfTreatment = (treatment, people, availability) => (
  availability
    .map(({ day, free }) => ({ day, hours: startsOn(day, treatment, people, free).map(({ hour }) => hour) }))
    .filter(({ hours }) => hours.length > 0)
);

const describeOpening = (treatment, availability, wish) => {
  const starts = startsOfTreatment(treatment, treatment.people, availability);
  if (starts.length === 0) return 'brak wolnych terminów';
  const wishedDay = starts.find(({ day }) => day === wish.day);
  if (wishedDay?.hours.includes(wish.hour)) return `wolne o ${wish.hour}`;
  return `najbliżej ${describeShortDay(starts[0].day)}, ${starts[0].hours[0]}`;
};

const createSpan = (className, text) => {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
};

const createRow = (treatment, availability, wish) => {
  const row = document.createElement('button');
  row.type = 'button';
  row.value = treatment.key;
  const opening = describeOpening(treatment, availability, wish);
  row.append(
    createSpan('price-name', treatment.name), ' ',
    createSpan('price-amount', `${treatment.price} zł`), ' ',
    createSpan('choice-opening', `${treatment.minutes} min, ${opening}`),
  );
  if (opening.startsWith('wolne')) row.classList.add('fits-wish');
  return row;
};

// Rows grouped as in the price list; each says when the treatment can be had.
export const createTreatmentList = (availability, wish) => (
  [...Map.groupBy(TREATMENTS, ({ group }) => group)].map(([title, treatments]) => {
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = title;
    group.append(heading, ...treatments.map((treatment) => createRow(treatment, availability, wish)));
    return group;
  })
);
