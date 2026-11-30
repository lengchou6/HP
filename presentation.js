const header = document.querySelector('.top');
const tabs = [...document.querySelectorAll('.tabs a')];
const chapterNav = document.querySelector('.chapter-nav');
const quickNav = document.querySelector('.quick-nav');
const chapterMenu = document.querySelector('.chapter-menu');
const primarySections = {
  a: ['a-story', 'a-opening', 'a-dossier', 'a-long'],
  b: ['b-story', 'b-try', 'b-dossier', 'b-opening'],
  c: ['c-story', 'c-try', 'c-dossier', 'c-opening'],
  d: ['d-story', 'd-try', 'd-dossier', 'd-opening'],
};

chapterMenu.addEventListener('click', event => {
  if (event.target.closest('a')) {
    chapterMenu.open = false;
    chapterMenu.querySelector('summary').focus({preventScroll: true});
  }
});
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && chapterMenu.open) {
    chapterMenu.open = false;
    chapterMenu.querySelector('summary').focus();
  }
});
chapterMenu.closest('.page-navigation').hidden = false;
const panels = [...document.querySelectorAll('.direction')];
let currentPanel;

new ResizeObserver(() => {
  document.documentElement.style.setProperty('--top-height', header.offsetHeight + 'px');
}).observe(header);

function setActiveChapter(id) {
  for (const anchor of header.querySelectorAll('.quick-nav a, .chapter-nav a')) {
    if (anchor.hash === '#' + id) anchor.setAttribute('aria-current', 'location');
    else anchor.removeAttribute('aria-current');
  }
}

function syncActiveChapter() {
  if (!currentPanel) return;
  const scrollLine = header.getBoundingClientRect().bottom + 28;
  const visible = [...currentPanel.querySelectorAll('[data-nav]')]
    .filter(section => section.getBoundingClientRect().top <= scrollLine);
  setActiveChapter(visible.at(-1)?.id);
}

function selectDirection(key) {
  const panel = document.getElementById('dir-' + key);
  if (currentPanel === panel) return;
  currentPanel = panel;
  document.body.dataset.theme = key;
  for (const tab of tabs) {
    if (tab.dataset.key === key) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  for (const item of panels) item.hidden = item !== panel;

  chapterNav.replaceChildren(...[...panel.querySelectorAll('[data-nav]')].map(section => {
    const link = document.createElement('a');
    link.href = '#' + section.id;
    link.textContent = section.dataset.nav;
    return link;
  }));
  quickNav.replaceChildren(...primarySections[key].map((id, index) => {
    const link = document.createElement('a');
    link.href = '#' + id;
    link.textContent = ['开场', '试玩', '图册', '成长'][index];
    return link;
  }));
  chapterMenu.open = false;
}

function showLocation() {
  const fragment = location.hash.slice(1);
  const target = document.getElementById(fragment);
  const owner = target?.closest('.direction');
  const key = tabs.some(tab => tab.dataset.key === fragment)
    ? fragment
    : owner?.id.slice(4) ?? 'a';

  selectDirection(key);
  if (!owner) {
    window.scrollTo({top: 0, behavior: 'instant'});
    setActiveChapter('');
    return;
  }

  const enclosingDetails = target.closest('details');
  if (enclosingDetails) enclosingDetails.open = true;
  requestAnimationFrame(() => {
    target.scrollIntoView({block: 'start', behavior: 'instant'});
    syncActiveChapter();
  });
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    if (location.hash === tab.hash) window.scrollTo({top: 0, behavior: 'instant'});
  });
}
window.addEventListener('hashchange', showLocation);
window.addEventListener('scroll', syncActiveChapter, {passive: true});
showLocation();

const gallery = document.querySelector('.lightbox');
const largeImage = gallery.querySelector('img');
const galleryCaption = gallery.querySelector('figcaption');
let opener;
let images = [];
let position = 0;

function renderGallery() {
  const image = images[position];
  largeImage.src = image.currentSrc || image.src;
  largeImage.alt = image.alt;
  const label = image.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
  galleryCaption.textContent = label + ' · ' + (position + 1) + ' / ' + images.length;
}

function moveGallery(offset) {
  position = (position + offset + images.length) % images.length;
  renderGallery();
}

const imageSelector = '.opening-hero figure img, .chapter figure img, .people img';
for (const image of document.querySelectorAll(imageSelector)) {
  image.tabIndex = 0;
  image.setAttribute('role', 'button');
  image.setAttribute('aria-label', '放大：' + image.alt);

  function openImage() {
    opener = image;
    images = [...image.closest('.direction').querySelectorAll(imageSelector)];
    position = images.indexOf(image);
    renderGallery();
    gallery.showModal();
  }

  image.addEventListener('click', openImage);
  image.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openImage();
    }
  });
}

gallery.querySelector('[data-gallery="previous"]').onclick = () => moveGallery(-1);
gallery.querySelector('[data-gallery="next"]').onclick = () => moveGallery(1);
gallery.querySelector('[data-gallery="close"]').onclick = () => gallery.close();
gallery.addEventListener('click', event => {
  if (event.target === gallery) gallery.close();
});
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') moveGallery(-1);
  if (event.key === 'ArrowRight') moveGallery(1);
});
gallery.addEventListener('close', () => {
  largeImage.removeAttribute('src');
  opener?.focus({preventScroll: true});
});
