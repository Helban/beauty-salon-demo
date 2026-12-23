import { describeDay, hoursOn, todayInWarsaw, upcomingDays } from './schedule.js';

const DAYS_OFFERED = 12;
const EVENING_FROM_HOUR = 16;

// Sample occupancy until the booking API answers this question.
const SAMPLE_TAKEN_HOURS = new Set(['10:15', '12:45']);

const booking = document.querySelector('[data-hero-booking]');
const daySelect = booking.querySelector('select');
const hourGrid = booking.querySelector('[data-hours]');
const submitButton = booking.querySelector('button');
const eveningPhoto = document.querySelector('[data-evening-photo]');

const isEvening = (hour) => Number.parseInt(hour, 10) >= EVENING_FROM_HOUR;

// The evening photo costs as much as the hero itself, so it waits for a sign that it is wanted.
const loadEveningPhoto = () => {
  eveningPhoto.querySelectorAll('[data-srcset]').forEach((source) => {
    source.srcset = source.dataset.srcset;
    source.removeAttribute('data-srcset');
  });
};

const showLight = async (hour) => {
  const evening = isEvening(hour);
  if (evening) {
    loadEveningPhoto();
    try {
      await eveningPhoto.querySelector('img').decode();
    } catch (error) {
      console.error('Evening photo failed, the room stays in daylight', error);
      return;
    }
    if (hourGrid.querySelector('input:checked')?.value !== hour) return;
  }
  document.documentElement.dataset.light = evening ? 'evening' : 'day';
};

const chooseHour = (hour) => {
  submitButton.textContent = `Umów wizytę na ${hour}`;
  showLight(hour);
};

const createHourTile = (hour) => {
  const tile = document.createElement('label');
  const input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'godzina', value: hour, disabled: SAMPLE_TAKEN_HOURS.has(hour) });
  const text = document.createElement('span');
  text.textContent = hour;
  tile.append(input, text);
  if (input.disabled) {
    const note = document.createElement('span');
    note.className = 'visually-hidden';
    note.textContent = ', zajęte';
    text.append(note);
  }
  return tile;
};

const showDay = (day) => {
  hourGrid.replaceChildren(...hoursOn(day).map(createHourTile));
  const firstFree = hourGrid.querySelector('input:enabled');
  firstFree.checked = true;
  chooseHour(firstFree.value);
};

daySelect.replaceChildren(...upcomingDays(todayInWarsaw(), DAYS_OFFERED).map((day) => new Option(describeDay(day), day)));
showDay(daySelect.value);

daySelect.addEventListener('change', () => showDay(daySelect.value));
hourGrid.addEventListener('change', (event) => chooseHour(event.target.value));
hourGrid.addEventListener('pointerenter', loadEveningPhoto, { once: true });
hourGrid.addEventListener('focusin', loadEveningPhoto, { once: true });
