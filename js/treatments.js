// One list for the price tables and the booking. A visit takes one or two consecutive 75-minute
// slots of the calendar; its last quarter of an hour is for cleaning and airing the room.
export const SLOT_MINUTES = 75;
const CLEANING_MINUTES = 15;

export const PEOPLE = {
  iga: { name: 'Iga', at: 'U Igi' },
  marta: { name: 'Marta', at: 'U Marty' },
};

export const TREATMENTS = [
  { key: 'oczyszczanie', name: 'Oczyszczanie z maską z zielonej glinki', minutes: 60, price: 180, person: 'iga' },
  { key: 'peeling', name: 'Peeling kwasowy', minutes: 45, price: 220, person: 'iga' },
  { key: 'mezoterapia', name: 'Mezoterapia mikroigłowa', minutes: 60, price: 380, person: 'iga' },
  { key: 'kobido', name: 'Masaż twarzy Kobido', minutes: 60, price: 200, person: 'iga' },
  { key: 'cialo', name: 'Peeling i masaż ciała', minutes: 60, price: 240, person: 'iga' },
  { key: 'pachy', name: 'Depilacja pach woskiem', minutes: 15, price: 60, person: 'iga' },
  { key: 'lydki', name: 'Depilacja łydek woskiem', minutes: 30, price: 110, person: 'iga' },
  { key: 'hybryda', name: 'Manicure hybrydowy', minutes: 60, price: 120, person: 'marta' },
  { key: 'japonski', name: 'Manicure japoński', minutes: 60, price: 130, person: 'marta' },
  { key: 'zel', name: 'Przedłużanie paznokci żelem', minutes: 135, price: 220, person: 'marta' },
  { key: 'zel_uzupelnienie', name: 'Uzupełnienie żelu', minutes: 60, price: 160, person: 'marta' },
  { key: 'laminacja', name: 'Laminacja brwi z henną', minutes: 60, price: 150, person: 'marta' },
  { key: 'lifting', name: 'Lifting rzęs', minutes: 60, price: 170, person: 'marta' },
  { key: 'rzesy', name: 'Przedłużanie rzęs 1:1', minutes: 135, price: 250, person: 'marta' },
  { key: 'rzesy_uzupelnienie', name: 'Uzupełnienie rzęs 1:1', minutes: 60, price: 160, person: 'marta' },
  { key: 'permanentny', name: 'Makijaż permanentny brwi', minutes: 135, price: 650, person: 'marta' },
];

export const slotsNeeded = ({ minutes }) => Math.ceil((minutes + CLEANING_MINUTES) / SLOT_MINUTES);
