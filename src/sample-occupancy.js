// A demo calendar with nobody in it would not look like a salon, so about a third of the slots
// is taken from the start. The choice depends only on the slot: it never changes on a refresh.
const TAKEN_OUT_OF_TEN = 3;
const FNV_OFFSET = 2_166_136_261;
const FNV_PRIME = 16_777_619;

export const isTakenBySample = (person, day, hour) => {
  let hash = FNV_OFFSET;
  for (const character of `${hour}|${person}|${day}`) {
    hash = Math.imul(hash ^ character.codePointAt(0), FNV_PRIME) >>> 0;
  }
  return (hash >>> 8) % 10 < TAKEN_OUT_OF_TEN;
};
