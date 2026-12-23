// The rules of booking, shared by the page and the server.
import { hoursOn, weekdayOf, WORKING_WEEKDAYS } from './schedule.js';
import { SLOT_MINUTES, slotsNeeded } from './treatments.js';

export const DAYS_OFFERED = 12;

const minutesOf = (hour) => {
  const [hours, minutes] = hour.split(':').map(Number);
  return hours * 60 + minutes;
};

export const worksOn = (person, day) => WORKING_WEEKDAYS[person].includes(weekdayOf(day));

// The slots a visit occupies, or null when it would run into a break or past closing time.
export const slotsFrom = (hour, day, treatment) => {
  const open = hoursOn(day);
  const first = open.indexOf(hour);
  const slots = open.slice(first, first + slotsNeeded(treatment));
  if (first === -1 || slots.length < slotsNeeded(treatment)) return null;
  const consecutive = slots.every((slot, index) => minutesOf(slot) === minutesOf(hour) + index * SLOT_MINUTES);
  return consecutive ? slots : null;
};

// `free` maps a person to the hours still open on that day. The answer lists every hour at which
// the treatment can start, with the people who could take it.
export const startsOn = (day, treatment, people, free) => (
  hoursOn(day).flatMap((hour) => {
    const slots = slotsFrom(hour, day, treatment);
    const available = slots ? people.filter((person) => slots.every((slot) => free[person]?.includes(slot))) : [];
    return available.length > 0 ? [{ hour, people: available }] : [];
  })
);
