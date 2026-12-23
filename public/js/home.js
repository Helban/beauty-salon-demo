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
let openHoursByDay = new Map(upcomingDays(todayInWarsaw(), DAYS_OFFERED).map((day) => [day, new Set(hoursOn(day))]));

const chooseHour = (hour) => {
  submitButton.textContent = `Umów wizytę na ${hour}`;
  showLight(hour);
};

const showDay = (day, preferredHour) => {
  const open = openHoursByDay.get(day);
  hourGrid.replaceChildren(...hoursOn(day).map((hour) => createTile({
    name: 'godzina', value: hour, content: [hour], takenNote: ', zajęte', disabled: !open.has(hour),
  })));
  const tiles = [...hourGrid.querySelectorAll('input:enabled')];
  const chosen = tiles.find(({ value }) => value === preferredHour) ?? tiles[0];
  submitButton.disabled = !chosen;
  if (!chosen) {
    submitButton.textContent = 'Brak wolnych terminów';
    return;
  }
  chosen.checked = true;
  chooseHour(chosen.value);
};

const showDays = (preferredDay, preferredHour) => {
  const options = [...openHoursByDay].map(([day, open]) => {
    const option = new Option(open.size > 0 ? describeDay(day) : `${describeDay(day)}, brak miejsc`, day);
    option.disabled = open.size === 0;
    return option;
  });
  daySelect.replaceChildren(...options);
  const chosen = options.find(({ value, disabled }) => value === preferredDay && !disabled)
    ?? options.find(({ disabled }) => !disabled) ?? options[0];
  daySelect.value = chosen.value;
  showDay(chosen.value, preferredHour);
};

const showAvailability = async () => {
  const days = await fetchAvailability();
  openHoursByDay = new Map(days.map(({ day, free }) => [day, new Set(Object.values(free).flat())]));
  const focusedHour = hourGrid.contains(document.activeElement);
  showDays(daySelect.value, hourGrid.querySelector('input:checked').value);
  if (focusedHour) hourGrid.querySelector('input:checked')?.focus();
};

showDays();

daySelect.addEventListener('change', () => showDay(daySelect.value));
hourGrid.addEventListener('change', (event) => chooseHour(event.target.value));
hourGrid.addEventListener('pointerenter', loadEveningPhoto, { once: true });
hourGrid.addEventListener('focusin', loadEveningPhoto, { once: true });

showAvailability().catch((error) => console.error('Availability is unknown, all hours look open', error));
