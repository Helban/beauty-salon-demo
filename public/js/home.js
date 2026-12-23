import { fetchAvailability } from './api.js';
import { DAYS_OFFERED } from './booking-rules.js';
import { loadEveningPhoto, showLight } from './room-light.js';
import { describeDay, hoursOn, todayInWarsaw, upcomingDays } from './schedule.js';
import { createTile } from './tiles.js';

const booking = document.querySelector('[data-hero-booking]');
const daySelect = booking.querySelector('select');
const hourGrid = booking.querySelector('[data-hours]');
const submitButton = booking.querySelector('button');

// Until the server answers, every hour looks open; the booking page checks again anyway.
let freeHoursByDay = new Map();

const chooseHour = (hour) => {
  submitButton.textContent = `Umów wizytę na ${hour}`;
  showLight(hour);
};

const showDay = (day, preferredHour) => {
  const free = freeHoursByDay.get(day);
  hourGrid.replaceChildren(...hoursOn(day).map((hour) => createTile({
    name: 'godzina', value: hour, content: [hour], takenNote: ', zajęte', disabled: Boolean(free) && !free.has(hour),
  })));
  const open = [...hourGrid.querySelectorAll('input:enabled')];
  const chosen = open.find(({ value }) => value === preferredHour) ?? open[0];
  chosen.checked = true;
  chooseHour(chosen.value);
};

const showAvailability = async () => {
  const days = await fetchAvailability();
  freeHoursByDay = new Map(days.map(({ day, free }) => [day, new Set(Object.values(free).flat())]));
  const focusedHour = hourGrid.contains(document.activeElement);
  showDay(daySelect.value, hourGrid.querySelector('input:checked').value);
  if (focusedHour) hourGrid.querySelector('input:checked').focus();
};

daySelect.replaceChildren(...upcomingDays(todayInWarsaw(), DAYS_OFFERED).map((day) => new Option(describeDay(day), day)));
showDay(daySelect.value);

daySelect.addEventListener('change', () => showDay(daySelect.value));
hourGrid.addEventListener('change', (event) => chooseHour(event.target.value));
hourGrid.addEventListener('pointerenter', loadEveningPhoto, { once: true });
hourGrid.addEventListener('focusin', loadEveningPhoto, { once: true });

showAvailability().catch((error) => console.error('Availability is unknown, all hours stay open', error));
