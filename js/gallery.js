const viewer = document.querySelector('.photo-viewer');
const enlarged = viewer.querySelector('img');

document.querySelectorAll('[data-photo]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    enlarged.src = link.href;
    enlarged.alt = link.querySelector('img').alt;
    viewer.showModal();
  });
});

// A click on the dark surround lands on the dialog itself, a click on the photo does not.
viewer.addEventListener('click', (event) => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => enlarged.removeAttribute('src'));
