// Which slot to offer when the visitor's own choice is not free, and why it is not.
import { slotsFrom, startsOn, worksOn } from './booking-rules.js';
import { PEOPLE } from './treatments.js';

export const startsOfTreatment = (treatment, people, availability) => (
  availability.flatMap(({ day, free }) => startsOn(day, treatment, people, free).map(({ hour }) => ({ day, hour })))
);

const timeOf = ({ day, hour }) => Date.parse(`${day}T${hour.padStart(5, '0')}:00Z`);

// Without a wish the nearest start is simply the first one.
export const nearestStart = (starts, wish) => {
  if (!wish.day || !wish.hour) return starts[0];
  const distance = (start) => Math.abs(timeOf(start) - timeOf(wish));
  return starts.reduce((nearest, start) => (distance(start) < distance(nearest) ? start : nearest));
};

export const reasonAgainst = (wish, treatment, people) => {
  const [name] = people.map((person) => PEOPLE[person].name);
  if (!people.some((person) => worksOn(person, wish.day))) return `${name} nie pracuje w wybranym dniu.`;
  if (!slotsFrom(wish.hour, wish.day, treatment)) return `Ten zabieg trwa ${treatment.minutes} minut i o ${wish.hour} się nie zmieści.`;
  return people.length === 1 ? `${name} ma o ${wish.hour} zajęte.` : `O ${wish.hour} jest już zajęte.`;
};
