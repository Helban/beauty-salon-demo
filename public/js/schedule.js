// The salon's working calendar. Days are ISO strings ("2026-12-28") so that they compare,
// travel in a URL and never shift with the visitor's time zone.

const WEEKDAY_HOURS = ['9:00', '10:15', '11:30', '12:45', '14:00', '15:15', '17:30', '18:45'];
const SATURDAY_HOURS = ['9:00', '10:15', '11:30', '12:45', '14:00'];
const SUNDAY = 0;
const SATURDAY = 6;
const DAY_MS = 86_400_000;

// getUTCDay() numbers: 1 is Monday, 6 is Saturday.
export const WORKING_WEEKDAYS = {
  iga: [1, 2, 4, 5],
  marta: [2, 3, 4, 5, 6],
};

const FIXED_HOLIDAYS = new Set([
  '01-01', '01-06', '05-01', '05-03', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26',
]);
const EASTER_MONDAY_OFFSET = 1;
const CORPUS_CHRISTI_OFFSET = 60;

const toDate = (day) => new Date(`${day}T00:00:00Z`);
const toDay = (date) => date.toISOString().slice(0, 10);

export const addDays = (day, count) => toDay(new Date(toDate(day).getTime() + count * DAY_MS));

export const weekdayOf = (day) => toDate(day).getUTCDay();

// Anonymous Gregorian algorithm (Meeus/Jones/Butcher).
export const easterSunday = (year) => {
  const golden = year % 19;
  const century = Math.floor(year / 100);
  const yearOfCentury = year % 100;
  const leapSkip = century - Math.floor(century / 4) - Math.floor((8 * century + 13) / 25);
  const moon = (19 * golden + leapSkip + 15) % 30;
  const moonShift = moon - Math.floor((golden + 11 * moon) / 319);
  const weekday = (2 * (century % 4) + 2 * Math.floor(yearOfCentury / 4) - (yearOfCentury % 4) - moonShift + 32) % 7;
  const month = Math.floor((moonShift + weekday + 90) / 25);
  const dayOfMonth = (moonShift + weekday + month + 19) % 32;
  return toDay(new Date(Date.UTC(year, month - 1, dayOfMonth)));
};

const isHoliday = (day) => {
  const easter = easterSunday(Number(day.slice(0, 4)));
  return FIXED_HOLIDAYS.has(day.slice(5))
    || day === addDays(easter, EASTER_MONDAY_OFFSET)
    || day === addDays(easter, CORPUS_CHRISTI_OFFSET);
};

export const hoursOn = (day) => {
  const weekday = weekdayOf(day);
  if (weekday === SUNDAY || isHoliday(day)) return [];
  return weekday === SATURDAY ? SATURDAY_HOURS : WEEKDAY_HOURS;
};

export const todayInWarsaw = (now = new Date()) => (
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(now)
);

// Online booking opens with the next day: nobody can prepare for a visit in ten minutes.
export const upcomingDays = (today, count) => {
  const days = [];
  for (let day = addDays(today, 1); days.length < count; day = addDays(day, 1)) {
    if (hoursOn(day).length > 0) days.push(day);
  }
  return days;
};

export const describeDay = (day) => {
  const text = new Intl.DateTimeFormat('pl-PL', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  }).format(toDate(day));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const describeShortDay = (day) => new Intl.DateTimeFormat('pl-PL', {
  weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
}).format(toDate(day)).replace(',', '');
