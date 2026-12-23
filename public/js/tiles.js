// A radio button drawn as a tile. A taken tile stays visible and says so to a screen reader.
export const createTile = ({ name, value, content, takenNote, disabled = false }) => {
  const tile = document.createElement('label');
  const input = document.createElement('input');
  Object.assign(input, { type: 'radio', name, value, disabled, required: true });
  const face = document.createElement('span');
  face.append(...content);
  if (disabled && takenNote) face.append(createHidden(takenNote));
  tile.append(input, face);
  return tile;
};

export const createHidden = (text) => {
  const note = document.createElement('span');
  note.className = 'visually-hidden';
  note.textContent = text;
  return note;
};
