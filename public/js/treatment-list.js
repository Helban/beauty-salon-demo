import { nearestStart, startsOfTreatment } from './nearest-start.js';
import { describeShortDay } from './schedule.js';
import { TREATMENTS } from './treatments.js';

const describeOpening = (treatment, availability, wish) => {
  const starts = startsOfTreatment(treatment, treatment.people, availability);
  if (starts.length === 0) return 'brak wolnych terminów';
  const { day, hour } = nearestStart(starts, wish);
  if (day === wish.day && hour === wish.hour) return `wolne o ${hour}`;
  return `najbliższy termin: ${describeShortDay(day)}, ${hour}`;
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
  [...new Set(TREATMENTS.map(({ group }) => group))].map((title) => {
    const treatments = TREATMENTS.filter(({ group }) => group === title);
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = title;
    group.append(heading, ...treatments.map((treatment) => createRow(treatment, availability, wish)));
    return group;
  })
);
