(() => {
  const tabs = [...document.querySelectorAll('[data-world-tab]')];
  const panels = [...document.querySelectorAll('[data-world-panel]')];
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  const storySkip = document.querySelector('.skip-link');
  const header = document.querySelector('.site-header');
  const defaultAnchors = {'a-try':'a-story', 'a-studio':'a-story', 'a-gov-demo':'a-systems', 'b-opening':'b-story', 'b-try':'b-story', 'b-long':'b-story'};

  function followLocation() {
    const fragment = location.hash.slice(1);
    const target = document.getElementById(fragment) || document.getElementById(defaultAnchors[fragment]);
    const world = target?.closest('[data-world-panel]')?.dataset.worldPanel || 'a';
    if (!target && /^(?:c|d)(?:-[a-z0-9-]+)?$|^(?:a|b)-[a-z0-9-]+$/.test(fragment)) {
      location.replace('archive-v32.html' + location.hash);
      return;
    }
    document.body.dataset.world = world;
    for (const panel of panels) panel.hidden = panel.dataset.worldPanel !== world;
    for (const tab of tabs) {
      if (tab.dataset.worldTab === world) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    for (const chapter of chapters) chapter.href = '#' + world + '-' + chapter.dataset.chapter;
    document.querySelector('.brand').href = '#' + world;
    storySkip.href = '#' + world + '-story';
    if (target) requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
    else if (!fragment) window.scrollTo({top:0});
  }

  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--site-header', header.offsetHeight + 'px');
  }).observe(header);
  window.addEventListener('hashchange', followLocation);

  const dialog = document.querySelector('.plate-dialog');
  const detailImage = dialog.querySelector('img');
  const detailCaption = dialog.querySelector('figcaption');
  for (const plate of document.querySelectorAll('[data-plate]')) {
    plate.addEventListener('click', () => {
      const image = plate.querySelector('img');
      detailImage.src = image.currentSrc || image.src;
      detailImage.alt = image.alt;
      detailCaption.textContent = plate.dataset.caption;
      dialog.showModal();
    });
  }
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  followLocation();
})();