import { addDays, describeDay, weekdayOf } from './schedule.js';
import { createHidden, createTile } from './tiles.js';

const SUNDAY = 0;
const monthName = new Intl.DateTimeFormat('pl-PL', { month: 'short', timeZone: 'UTC' });

const mondayOf = (day) => addDays(day, 1 - weekdayOf(day));

const createDayTile = (day, isOpen) => {
  const number = document.createElement('b');
  number.textContent = Number(day.slice(8));
  number.ariaHidden = 'true';
  const month = document.createElement('small');
  month.textContent = monthName.format(new Date(`${day}T00:00:00Z`));
  month.ariaHidden = 'true';
  return createTile({
    name: 'dzien', value: day, content: [number, month, createHidden(describeDay(day))], takenNote: ', brak terminów', disabled: !isOpen,
  });
};

// Starts on a Monday, so that the tiles read like a wall calendar.
export const createCalendar = (offeredDays, openDays) => {
  const tiles = [];
  const last = offeredDays.at(-1);
  for (let day = mondayOf(offeredDays[0]); day <= last; day = addDays(day, 1)) {
    if (weekdayOf(day) === SUNDAY) continue;
    tiles.push(createDayTile(day, openDays.has(day)));
  }
  return tiles;
};
