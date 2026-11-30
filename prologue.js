(() => {
  const tabs = [...document.querySelectorAll('[data-world-tab]')];
  const panels = [...document.querySelectorAll('[data-world-panel]')];
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  const storySkip = document.querySelector('.skip-link');
  const header = document.querySelector('.site-header');
  const stageNames = {
    a: ['班车', '硬币', '年会', '试映'],
    b: ['钥匙', '雪站', '暖灯', '约定'],
  };
  const defaultAnchors = {'a-try':'a-story', 'b-opening':'b-story'};

  function followLocation() {
    const fragment = location.hash.slice(1);
    const id = defaultAnchors[fragment] || fragment;
    const target = document.getElementById(id);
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
    for (const chapter of chapters) {
      chapter.href = '#' + world + '-' + chapter.dataset.chapter;
      chapter.hidden = Boolean(chapter.dataset.onlyWorld && chapter.dataset.onlyWorld !== world);
      const label = world === 'a' ? chapter.dataset.labelA : chapter.dataset.labelB;
      if (label) chapter.textContent = label;
    }
    document.querySelector('.brand').href = '#' + world;
    storySkip.href = '#' + world + '-story';
    if (target) requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
    else if (!fragment) window.scrollTo({top:0});
  }

  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--site-header', header.offsetHeight + 'px');
  }).observe(header);
  window.addEventListener('hashchange', followLocation);

  function element(name, className, text) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function mountPrologue(root, config, world) {
    const storageKey = 'hp-prologue-v33-' + world;
    const maxHistory = 100;
    let history = [];
    let state = config.initial();
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(saved) && saved.length <= maxHistory) {
        for (const id of saved) {
          if (!config.view(state).actions.some(choice => !choice.disabled && choice.id === id)) break;
          const next = config.advance(state, id);
          if (next === state) break;
          state = next;
          history.push(id);
        }
      }
    } catch {
      // Play remains available when storage is blocked or an older session is invalid.
    }

    function save() {
      try {
        if (history.length <= maxHistory) localStorage.setItem(storageKey, JSON.stringify(history));
      } catch {
        // The current playthrough does not depend on storage.
      }
    }

    root.className = 'prologue-shell';
    const toolbar = element('div', 'scene-toolbar');
    const steps = element('ol', 'scene-steps');
    steps.setAttribute('aria-label', '序章进度');
    const markers = stageNames[world].map(label => element('li', '', label));
    steps.append(...markers);
    const reset = element('button', 'scene-reset', '重玩序章');
    reset.type = 'button';
    toolbar.append(steps, reset);

    const stage = element('div', 'scene-stage');
    const art = element('figure', 'scene-visual');
    const frame = element('div', 'scene-frame');
    const picture = element('img');
    picture.loading = 'lazy';
    picture.width = 1672;
    picture.height = 941;
    const intertitle = element('p', 'shot-subtitle');
    intertitle.hidden = true;
    intertitle.setAttribute('aria-live', 'polite');
    frame.append(picture, intertitle);
    const caption = element('figcaption');
    const board = element('div', 'storyboard');
    board.hidden = true;
    art.append(frame, caption, board);
    const copy = element('div', 'scene-copy');
    const time = element('p', 'scene-time');
    const title = element('h3', 'scene-title');
    title.tabIndex = -1;
    const body = element('div', 'scene-narration');
    body.setAttribute('aria-live', 'polite');
    const facts = element('dl', 'scene-facts');
    facts.setAttribute('aria-label', '当前记录');
    const actions = element('div', 'scene-actions');
    copy.append(time, title, body, facts, actions);
    stage.append(art, copy);
    root.append(toolbar, stage);

    const artFor = key => world === 'a'
      ? 'assets/hp34-' + (key === 'a-projection' ? 'a-studio' : key) + '.webp'
      : 'assets/hp33-' + key + '.webp';

    let playbackTimers = [];

    function stopPlayback() {
      playbackTimers.forEach(timer => window.clearTimeout(timer));
      playbackTimers = [];
    }

    function renderStoryboard(storyboard) {
      stopPlayback();
      board.hidden = !storyboard;
      board.replaceChildren();
      intertitle.hidden = true;
      if (!storyboard) return;

      const seek = element('div', 'storyboard-seek');
      seek.setAttribute('role', 'group');
      seek.setAttribute('aria-label', '八秒分镜');
      const play = element('button', 'storyboard-play', '播放八秒分镜');
      play.type = 'button';
      const shots = storyboard.map((shot, index) => {
        const button = element('button', 'shot-choice');
        button.type = 'button';
        button.append(element('span', 'shot-time', index === 0 ? '00–04 秒' : '04–08 秒'));
        button.append(element('span', 'shot-label', shot.label));
        button.addEventListener('click', () => {
          stopPlayback();
          play.textContent = '播放八秒分镜';
          select(index);
        });
        return button;
      });
      function select(index) {
        const shot = storyboard[index];
        frame.dataset.variant = 'storyboard-' + shot.effect;
        picture.src = artFor(shot.art);
        picture.alt = '分镜概念 · ' + shot.label;
        intertitle.textContent = shot.label;
        intertitle.hidden = false;
        shots.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      }
      play.addEventListener('click', () => {
        if (playbackTimers.length) {
          stopPlayback();
          play.textContent = '播放八秒分镜';
          return;
        }
        play.textContent = '暂停播放';
        select(0);
        playbackTimers.push(window.setTimeout(() => select(1),4000));
        playbackTimers.push(window.setTimeout(() => {
          stopPlayback();
          play.textContent = '重播八秒分镜';
        },8000));
      });
      seek.append(...shots);
      board.append(seek, play);
      select(0);
    }

    function render(focusTitle = false) {
      const shot = config.view(state);
      root.dataset.stage = String(shot.stage);
      frame.dataset.variant = shot.variant || '';
      const src = artFor(shot.art);
      if (picture.getAttribute('src') !== src) picture.src = src;
      picture.alt = shot.alt;
      caption.textContent = shot.storyboard ? '分镜预演 · 概念图及字幕' : shot.caption;
      renderStoryboard(shot.storyboard);
      time.textContent = shot.time;
      title.textContent = shot.title;
      body.replaceChildren(...shot.text.map(part => element('p', '', part)));
      facts.hidden = !shot.facts.length;
      facts.replaceChildren(...shot.facts.map(([label, value]) => {
        const item = element('div');
        item.append(element('dt', '', label), element('dd', '', value));
        return item;
      }));
      markers.forEach((mark, index) => {
        mark.toggleAttribute('data-done', index < shot.stage);
        if (index === shot.stage) mark.setAttribute('aria-current', 'step');
        else mark.removeAttribute('aria-current');
      });
      reset.hidden = !history.length;
      actions.replaceChildren(...shot.actions.map(choice => {
        const button = element('button', 'choice');
        button.type = 'button';
        button.dataset.choice = choice.id;
        button.disabled = Boolean(choice.disabled);
        button.append(element('strong', '', choice.label));
        if (choice.detail) button.append(element('span', 'choice-detail', choice.detail));
        return button;
      }));
      if (world === 'a' && state.step === 'result') {
        const continueLink = element('a','action workroom-next','带上试映收获，打开工房');
        continueLink.href = '#a-long';
        continueLink.addEventListener('click',() => {
          document.dispatchEvent(new CustomEvent('hp-studio-start',{detail:{trace:state.trace,order:state.order}}));
        });
        actions.append(continueLink);
      }
      if (focusTitle) title.focus({preventScroll: true});
    }

    actions.addEventListener('click', event => {
      const button = event.target.closest('button[data-choice]');
      if (!button || button.disabled) return;
      const id = button.dataset.choice;
      const next = config.advance(state,id);
      if (next === state) return;
      state = next;
      history.push(id);
      save();
      render(true);
    });
    reset.addEventListener('click', () => {
      history = [];
      state = config.initial();
      save();
      render(true);
    });
    render();
  }

  for (const root of document.querySelectorAll('[data-prologue]')) {
    const world = root.dataset.prologue;
    const config = window.hpPrologues?.[world];
    if (config) mountPrologue(root, config, world);
  }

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