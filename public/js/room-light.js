// Shows the room in the light of the chosen hour.
const EVENING_FROM_HOUR = 16;
const eveningPhoto = document.querySelector('[data-evening-photo]');
let chosenHour = null;

export const isEvening = (hour) => Number.parseInt(hour, 10) >= EVENING_FROM_HOUR;

// The evening photo costs as much as the opening one, so it waits for a sign that it is wanted.
export const loadEveningPhoto = () => {
  eveningPhoto.querySelectorAll('[data-srcset]').forEach((source) => {
    source.srcset = source.dataset.srcset;
    source.removeAttribute('data-srcset');
  });
};

export const showLight = async (hour) => {
  chosenHour = hour;
  const evening = isEvening(hour);
  if (evening) {
    loadEveningPhoto();
    try {
      await eveningPhoto.querySelector('img').decode();
    } catch (error) {
      console.error('Evening photo failed, the room stays in daylight', error);
      return;
    }
    if (chosenHour !== hour) return;
  }
  document.documentElement.dataset.light = evening ? 'evening' : 'day';
};
