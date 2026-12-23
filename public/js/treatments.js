// One list for the price tables and the booking. A visit takes one or two consecutive 75-minute
// slots of the calendar; its last quarter of an hour is for cleaning and airing the room.
export const SLOT_MINUTES = 75;
const CLEANING_MINUTES = 15;

export const PEOPLE = {
  iga: { name: 'Iga', at: 'u Igi', days: 'w poniedziałki, wtorki, czwartki i piątki' },
  marta: { name: 'Marta', at: 'u Marty', days: 'od wtorku do soboty' },
};

const IGA = ['iga'];
const MARTA = ['marta'];
const BOTH = ['iga', 'marta'];

export const TREATMENTS = [
  { key: 'oczyszczanie', group: 'Twarz', name: 'Oczyszczanie z maską z zielonej glinki', minutes: 60, price: 180, people: IGA },
  { key: 'peeling', group: 'Twarz', name: 'Peeling kwasowy', minutes: 45, price: 220, people: IGA },
  { key: 'mezoterapia', group: 'Twarz', name: 'Mezoterapia mikroigłowa', minutes: 60, price: 380, people: IGA },
  { key: 'kobido', group: 'Masaż i ciało', name: 'Masaż twarzy Kobido', minutes: 60, price: 200, people: IGA },
  { key: 'cialo', group: 'Masaż i ciało', name: 'Peeling i masaż ciała', minutes: 60, price: 240, people: IGA },
  { key: 'hybryda', group: 'Paznokcie', name: 'Manicure hybrydowy', minutes: 60, price: 120, people: MARTA },
  { key: 'japonski', group: 'Paznokcie', name: 'Manicure japoński', minutes: 60, price: 130, people: MARTA },
  { key: 'zel', group: 'Paznokcie', name: 'Przedłużanie paznokci żelem', minutes: 135, price: 220, people: MARTA },
  { key: 'zel_uzupelnienie', group: 'Paznokcie', name: 'Uzupełnienie żelu', minutes: 60, price: 160, people: MARTA },
  { key: 'laminacja', group: 'Brwi i rzęsy', name: 'Laminacja brwi z henną', minutes: 60, price: 150, people: BOTH },
  { key: 'lifting', group: 'Brwi i rzęsy', name: 'Lifting rzęs', minutes: 60, price: 170, people: BOTH },
  { key: 'rzesy', group: 'Brwi i rzęsy', name: 'Przedłużanie rzęs 1:1', minutes: 135, price: 250, people: MARTA },
  { key: 'rzesy_uzupelnienie', group: 'Brwi i rzęsy', name: 'Uzupełnienie rzęs 1:1', minutes: 60, price: 160, people: MARTA },
  { key: 'permanentny', group: 'Brwi i rzęsy', name: 'Makijaż permanentny brwi', minutes: 135, price: 650, people: MARTA },
  { key: 'pachy', group: 'Depilacja', name: 'Depilacja pach woskiem', minutes: 15, price: 60, people: BOTH },
  { key: 'lydki', group: 'Depilacja', name: 'Depilacja łydek woskiem', minutes: 30, price: 110, people: BOTH },
];

export const findTreatment = (key) => TREATMENTS.find((treatment) => treatment.key === key);

export const slotsNeeded = ({ minutes }) => Math.ceil((minutes + CLEANING_MINUTES) / SLOT_MINUTES);
