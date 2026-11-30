(() => {
  const storageKey = 'hp-vesper-corridor-v1';
  const routes = {
    freight: {name: '配送通行', destination: '后勤货口', unit: '批货'},
    walk: {name: '避雨通行', destination: '街区雨棚', unit: '人'},
  };

  function initialState() {
    return {night: 1, phase: 'prepare', marks: 0, research: 0, trained: false, preview: null, first: null, second: null, archive: false};
  }

  function estimate(state, id) {
    const route = routes[id];
    const walk = id === 'walk';
    const usedBefore = state.first?.id === id;
    const amount = state.night === 1 ? (walk ? 8 : 4) : walk ? (usedBefore ? 12 : 7) : usedBefore ? 6 : 3;
    const cost = walk && !state.trained ? 3 : 2;
    return {id, name: route.name, destination: route.destination, cost, amount, unit: route.unit};
  }

  function actions(state) {
    if (state.phase === 'prepare') {
      const supply = state.night === 1 ? 3 : 2;
      return [{id: 'collect', label: '收取 ' + supply + ' 标准魔力，充成路标印'}];
    }
    if (state.phase === 'result') {
      if (state.night === 1) {
        const next = {id: 'advance', label: '带着记录和剩余路标印进入第二晚'};
        return state.research
          ? [{id: 'train', label: '与亚瑟复盘 · 1 研习', training: true}, next]
          : [next];
      }
      return state.archive ? [] : [{id: 'check', label: '对照宣传牌与签发簿'}];
    }

    const choices = Object.keys(routes).map(id => {
      const plan = estimate(state, id);
      return {id, label: '试挂「' + plan.name + '」 · ' + plan.cost + ' 印', active: state.preview === id};
    });
    if (state.preview) {
      const plan = estimate(state, state.preview);
      choices.push({id: 'cancel', label: '收回试挂牌'});
      choices.push({id: 'sign', label: '请埃莉诺签发并启用', primary: true, disabled: state.marks < plan.cost});
    }
    return choices;
  }

  function advance(state, id) {
    const action = actions(state).find(item => item.id === id && !item.disabled);
    if (!action) return state;
    if (id === 'collect') {
      return {...state, phase: 'plan', marks: state.marks + (state.night === 1 ? 3 : 2)};
    }
    if (id === 'advance') return {...state, night: 2, phase: 'prepare', preview: null};
    if (id === 'cancel') return {...state, preview: null};
    if (id === 'train') return {...state, research: state.research - 1, trained: true};
    if (id === 'check') return {...state, archive: true};
    if (id !== 'sign') return state.preview === id ? state : {...state, preview: id};
    const result = estimate(state, state.preview);
    const results = state.night === 1 ? {first: result, research: state.research + 1} : {second: result};
    return {...state, ...results, phase: 'result', marks: state.marks - result.cost, preview: null};
  }

  function restore(history) {
    if (!Array.isArray(history)) return {state: initialState(), history: []};
    let state = initialState();
    for (const id of history) {
      const next = advance(state, id);
      if (next === state) return {state: initialState(), history: []};
      state = next;
    }
    return {state, history};
  }

  function carryText(state) {
    if (!state.first) return '连廊两端都有登记落点，每晚只能签发一种用途。';
    return state.first.id === 'freight'
      ? '首晚建立了后勤交接点。今晚继续配送可接 6 批货，改作通行则有 7 人能走雨棚。'
      : '首晚留下晚班员工的通行名册。今晚继续开放雨棚可送 12 人，改作配送可接 3 批货。';
  }

  function scene(state, galaComplete) {
    const result = state.night === 1 ? state.first : state.second;
    if (state.phase === 'result') {
      const who = result.id === 'walk' ? '晚班员工从连廊走进雨棚。' : '后勤打开货口，街边门店开始交接。';
      const achieved = '「' + result.name + '」已启用，实际通过 ' + result.amount + result.unit + '。' + who;
      if (state.night === 1) {
        return {
          title: result.id === 'walk' ? '灯亮了，同事从这边出来' : '侧廊成了街区的交接点',
          text: achieved + (result.id === 'walk' ? ' 给你留过座的同事也跟着这条路出来了。' : ' 晚班员工仍从正门绕行。') +
            ' 工房留下首晚记录。剩余路标印可带进雨夜。' +
            (state.trained ? ' 你和亚瑟已完成复盘，第二晚避雨只要 2 印。' : ' 首晚结算了 1 研习，今晚可以用它和亚瑟复盘。'),
        };
      }
      if (state.archive) {
        return {
          title: '两份记录，两个名字',
          text: '宣传牌写着「长明者城市便利计划」，签发簿写的是你试挂、亚瑟勘查、埃莉诺签发。你把两份记录并排存进档案。打开这道门的人，终于都有可查的名字。',
        };
      }
      return {
        title: '雨夜交班',
        text: achieved + ' 你把两晚的受益人、剩余印和顾问交接记录一并交回工房。',
      };
    }
    if (state.phase === 'prepare') {
      return state.night === 1
        ? {
          title: '这条连廊，今晚给谁用？',
          text: (galaComplete ? '年会给同事送到的纸鸟还在桌上。' : '周末，你来到公司园区一楼。') +
            ' 埃莉诺允许你为这段登记过的连廊试挂用途牌。亚瑟是园区夜间运营师，两边等候的人都由他交接。先从工位领本晚的补给。',
        }
        : {title: '同一条连廊，今晚下雨了', text: '昨晚的牌已按时收回，工位上留着你的记录。' + carryText(state) + ' 先领本晚补给。'};
    }
    if (state.preview) {
      const plan = estimate(state, state.preview);
      const available = state.marks >= plan.cost;
      const blocked = state.night === 2 && plan.id === 'walk' && !state.trained
        ? '今晚没有雨天预检，避雨需要 3 印。现有路标印可开启配送通行。'
        : '印不够，请换一种试挂牌。';
      return {
        title: '预览 · ' + plan.name,
        text: '从园区侧门经同一条连廊通往' + plan.destination + '。预计通过 ' + plan.amount + plan.unit +
          '，签发耗 ' + plan.cost + ' 印。这时只是试挂。' +
          (available ? ' 签发后，另一端今晚继续关闭。' : ' ' + blocked),
      };
    }
    return {
      title: '把用途牌试挂到连廊',
      text: carryText(state) + (state.night === 2
        ? state.trained
          ? ' 亚瑟已经点亮预检灯，打开穿过连廊内门的近路。避雨通行从 3 印降到 2 印。'
          : ' 亚瑟此班负责常规勘查。避雨通行耗 3 印，配送通行耗 2 印。'
        : ' 后勤等着送货，晚班同事也在找一条不必绕路的出口。两种用途都可以先试挂。'),
    };
  }

  const pathPoints = {
    freight: [[12, 52], [46, 52], [46, 20], [86, 20]],
    walk: [[12, 52], [46, 52], [46, 93], [70, 93], [70, 76], [86, 76]],
    shortcut: [[12, 52], [65, 52], [65, 76], [86, 76]],
  };
  const plateNames = {freight: '配送牌', walk: '避雨牌'};

  function pointsFor(state, id) {
    return id === 'walk' && state.night === 2 && state.trained ? pathPoints.shortcut : pathPoints[id];
  }

  function routeTrack(state, id) {
    const track = document.createElement('div');
    track.className = 'corridor-track';
    track.dataset.track = id;
    const points = pointsFor(state, id);
    for (let index = 1; index < points.length; index++) {
      const [x1, y1] = points[index - 1];
      const [x2, y2] = points[index];
      const segment = document.createElement('span');
      segment.className = 'corridor-segment';
      if (x1 === x2) segment.classList.add('is-vertical');
      Object.assign(segment.style, {
        left: Math.min(x1, x2) + '%', top: Math.min(y1, y2) + '%',
        width: Math.abs(x1 - x2) + '%', height: Math.abs(y1 - y2) + '%',
      });
      track.append(segment);
    }
    return track;
  }

  function travelFrames(points, width, height) {
    let distance = 0;
    const cumulative = [0];
    for (let index = 1; index < points.length; index++) {
      const [x1, y1] = points[index - 1];
      const [x2, y2] = points[index];
      distance += Math.hypot((x2 - x1) * width, (y2 - y1) * height);
      cumulative.push(distance);
    }
    const frames = points.map(([x, y], index) => ({
      left: x + '%', top: y + '%', opacity: index === 0 ? 0 : 1,
      offset: distance ? cumulative[index] / distance : index / (points.length - 1),
    }));
    const reveal = Math.min(.045, frames[1].offset / 2);
    const progress = reveal / frames[1].offset;
    const [[x1, y1], [x2, y2]] = points;
    frames.splice(1, 0, {
      left: (x1 + (x2 - x1) * progress) + '%',
      top: (y1 + (y2 - y1) * progress) + '%',
      opacity: 1, offset: reveal,
    });
    return frames;
  }

  function unitFor(route) {
    const unit = document.createElement('span');
    unit.className = 'corridor-unit ' + (route === 'freight' ? 'is-cargo' : 'is-worker');
    return unit;
  }

  function mount(board) {
    const title = board.querySelector('[data-corridor-title]');
    const text = board.querySelector('[data-corridor-text]');
    const controls = board.querySelector('[data-corridor-choices]');
    const report = board.querySelector('[data-corridor-report]');
    const reset = board.querySelector('[data-corridor-reset]');
    const rounds = [...board.querySelectorAll('[data-corridor-night]')];
    const values = [...board.querySelectorAll('[data-corridor-value]')];
    const gates = [...board.querySelectorAll('[data-corridor-gate]')];
    const plates = [...board.querySelectorAll('[data-corridor-plate]')];
    const slot = board.querySelector('[data-corridor-slot]');
    const face = slot.querySelector('[data-corridor-slot-face]');
    const slotHint = slot.querySelector('[data-corridor-slot-hint]');
    const mapHeading = board.querySelector('[data-corridor-map-heading]');
    const mapNote = board.querySelector('[data-corridor-map-note]');
    const paths = board.querySelector('[data-corridor-paths]');
    const flow = board.querySelector('[data-corridor-flow]');
    const carryActors = board.querySelector('[data-corridor-carry-actors]');
    const replay = board.querySelector('[data-corridor-replay]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const gala = document.getElementById('a-paper-bird');
    let state = initialState();
    let history = [];
    let held = null;
    let dragging = null;
    let playback = {result: null, moving: false, arrived: 0, animations: []};

    try {
      const saved = restore(JSON.parse(window.localStorage.getItem(storageKey)));
      state = saved.state;
      history = saved.history;
    } catch {
      // The trial also works when local storage is unavailable.
    }

    function currentResult() {
      return state.night === 1 ? state.first : state.second;
    }

    function persist() {
      try {
        if (history.length) window.localStorage.setItem(storageKey, JSON.stringify(history));
        else window.localStorage.removeItem(storageKey);
      } catch {
        // Storage is optional.
      }
    }

    function drawArrivals(result) {
      const [x, y] = pointsFor(state, result.id).at(-1);
      const group = Array.from({length: Math.min(result.amount, 4)}, (_, index) => {
        const unit = unitFor(result.id);
        unit.classList.add('is-arrived');
        unit.style.left = (x - 12 + index * 5.5) + '%';
        unit.style.top = (y + 11) + '%';
        return unit;
      });
      flow.replaceChildren(...group);
    }

    function clearFlow(result = null) {
      for (const animation of playback.animations) animation.cancel();
      playback = {result, moving: false, arrived: result?.amount ?? 0, animations: []};
      flow.replaceChildren();
    }

    function paintTraffic() {
      const result = currentResult();
      const selected = result?.id ?? state.preview;
      const moving = playback.moving;
      board.dataset.traffic = moving ? 'moving' : result ? 'arrived' : 'idle';
      gates.forEach(gate => {
        const id = gate.dataset.corridorGate;
        const plan = estimate(state, id);
        if (result && id === selected) {
          gate.textContent = moving
            ? '通行中 · 到达 ' + playback.arrived + '/' + result.amount
            : '已通行 · 到达 ' + result.amount + result.unit;
        } else {
          gate.textContent = (id === selected ? '试挂预览' : '关闭') + ' · 预计 ' + plan.amount + plan.unit;
        }
      });
      replay.hidden = !result;
      replay.disabled = moving;
    }

    function updateMapNote() {
      const result = currentResult();
      let note;
      if (result) {
        const carrier = result.id === 'freight' ? '推车上的货物' : '晚班同事';
        note = playback.moving
          ? carrier + '正从园区侧门走向' + result.destination + '。'
          : result.destination + '已接到 ' + result.amount + result.unit + '。';
        const feedback = playback.moving
          ? '埃莉诺已签发。看' + carrier + '沿实线通过连廊，抵达后记入交接簿。'
          : scene(state, gala?.dataset.completed === 'true').text;
        if (text.textContent !== feedback) text.textContent = feedback;
      } else if (held) {
        note = '已拿起' + plateNames[held] + '。点连廊挂点，或把牌拖到挂点。';
      } else if (state.preview) {
        note = '虚线显示试挂走法。签发后，这条路线才会打开。';
      } else if (state.phase === 'prepare') {
        note = '先领本晚的路标印，再从图下方拿起用途牌。';
      } else {
        note = '拿起一张用途牌，再挂到连廊中间的挂点。';
      }
      if (mapNote.textContent !== note) mapNote.textContent = note;
    }

    function playFlow() {
      const result = currentResult();
      if (!result) return;
      clearFlow(result);
      const bounds = flow.getBoundingClientRect();
      if (reduceMotion.matches || typeof Element.prototype.animate !== 'function' || !bounds.width || !bounds.height) {
        drawArrivals(result);
        paintTraffic();
        updateMapNote();
        return;
      }
      playback.moving = true;
      playback.arrived = 0;
      const run = playback;
      paintTraffic();
      updateMapNote();
      const frames = travelFrames(pointsFor(state, result.id), bounds.width, bounds.height);
      const duration = state.night === 2 && state.trained && result.id === 'walk' ? 1750 : 2350;
      for (let index = 0; index < result.amount; index++) {
        const unit = unitFor(result.id);
        flow.append(unit);
        const animation = unit.animate(frames, {
          duration, delay: index * 195, easing: 'linear', fill: 'both',
        });
        run.animations.push(animation);
        animation.onfinish = () => {
          if (playback !== run) return;
          unit.remove();
          run.arrived++;
          if (run.arrived === result.amount) {
            run.moving = false;
            run.animations = [];
            drawArrivals(result);
            updateMapNote();
          }
          paintTraffic();
        };
      }
    }

    function paintCarry() {
      const props = [];
      if (state.night === 2 && state.first.id === 'freight') {
        props.push(['freight', 73, 35], ['freight', 79, 37]);
      }
      if (state.night === 2 && state.first.id === 'walk') {
        props.push(['walk', 9, 71], ['walk', 15, 76], ['walk', 20, 72]);
      }
      const markers = props.map(([route, x, y]) => {
        const marker = unitFor(route);
        marker.classList.add('is-waiting');
        marker.style.left = x + '%';
        marker.style.top = y + '%';
        return marker;
      });
      if (state.night === 2 && state.trained) {
        for (const y of [52, 76]) {
          const light = document.createElement('span');
          light.className = 'corridor-check-lamp';
          light.style.left = '65%';
          light.style.top = y + '%';
          markers.push(light);
        }
      }
      carryActors.replaceChildren(...markers);
    }

    function paintMap() {
      const result = currentResult();
      const selected = result?.id ?? state.preview;
      const planning = state.phase === 'plan';
      const target = held ?? state.preview;
      board.dataset.route = selected ?? '';
      board.dataset.mode = result ? 'open' : state.preview ? 'preview' : 'closed';
      board.dataset.weather = state.night === 1 ? 'dry' : 'rain';
      board.dataset.first = state.night === 2 ? state.first.id : '';
      board.dataset.trained = String(state.night === 2 && state.trained);
      board.dataset.hand = held ?? '';
      slot.disabled = !planning;
      slot.dataset.plate = result?.id ?? state.preview ?? '';
      face.textContent = result || state.preview ? plateNames[result?.id ?? state.preview] : '空挂点';
      slotHint.textContent = result ? '埃莉诺已签发' : held ? '挂上' + plateNames[held] : state.preview ? '已试挂' : '试挂牌落点';
      slot.setAttribute('aria-label', planning && held ? '把' + plateNames[held] + '挂到连廊' : '连廊挂点');
      plates.forEach(button => {
        const route = button.dataset.corridorPlate;
        button.disabled = !planning;
        button.draggable = planning;
        button.setAttribute('aria-pressed', String(target === route && planning));
        button.querySelector('small').textContent = estimate(state, route).cost + ' 印';
      });
      const trackOrder = selected
        ? Object.keys(routes).filter(id => id !== selected).concat(selected)
        : Object.keys(routes);
      paths.replaceChildren(...trackOrder.map(id => routeTrack(state, id)));
      paintCarry();
      if (playback.result !== result) {
        clearFlow(result);
        if (result) drawArrivals(result);
      }
      paintTraffic();
      updateMapNote();
    }

    function focusOn(element, block = 'nearest') {
      element.focus({preventScroll: true});
      element.scrollIntoView({block, behavior: 'instant'});
    }

    function commit(id) {
      const next = advance(state, id);
      if (next === state) return false;
      state = next;
      held = null;
      history.push(id);
      persist();
      render();
      if (id === 'sign' || id === 'advance') focusOn(mapHeading, 'start');
      else focusOn(title);
      if (id === 'sign') playFlow();
      return true;
    }

    function render() {
      const current = scene(state, gala?.dataset.completed === 'true');
      title.textContent = current.title;
      text.textContent = current.text;
      rounds.forEach(step => {
        if (Number(step.dataset.corridorNight) === state.night) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      const ledger = {
        marks: state.marks,
        research: state.research,
        partner: state.trained ? '亚瑟 · 雨天预检' : '亚瑟 · 夜班勘查',
        weather: state.night === 1 ? '晴夜 · 园区下班' : '雨夜 · 晚班散场',
      };
      values.forEach(field => { field.textContent = ledger[field.dataset.corridorValue]; });
      report.hidden = !state.first;
      report.replaceChildren(...[state.first, state.second].flatMap((entry, index) => {
        if (!entry) return [];
        const item = document.createElement('li');
        item.textContent = (index === 0 ? '第一晚' : '第二晚') + ' · ' + entry.name + ' · 通过 ' +
          entry.amount + entry.unit + ' · 用 ' + entry.cost + ' 印';
        return [item];
      }));
      reset.hidden = !history.length;
      controls.replaceChildren(...actions(state).filter(choice => !Object.hasOwn(routes, choice.id)).map(choice => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.label;
        button.dataset.corridorAction = choice.id;
        if (choice.primary) button.classList.add('corridor-confirm');
        if (choice.training) button.classList.add('corridor-training');
        button.disabled = Boolean(choice.disabled);
        const previous = state;
        button.addEventListener('click', () => {
          if (state === previous) commit(choice.id);
        });
        return button;
      }));
      paintMap();
    }

    function placePlate(route) {
      if (!Object.hasOwn(plateNames, route) || state.phase !== 'plan') return;
      if (!commit(route)) {
        held = null;
        paintMap();
        focusOn(title);
      }
    }

    plates.forEach(button => {
      const route = button.dataset.corridorPlate;
      button.addEventListener('click', () => {
        if (state.phase !== 'plan') return;
        held = held === route ? null : route;
        paintMap();
        if (held) focusOn(slot);
      });
      button.addEventListener('dragstart', event => {
        if (state.phase !== 'plan' || !event.dataTransfer) return;
        held = route;
        dragging = route;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', plateNames[route]);
        paintMap();
      });
      button.addEventListener('dragend', event => {
        const routeAtEnd = dragging;
        dragging = null;
        delete slot.dataset.dragOver;
        if (!routeAtEnd || state.phase !== 'plan') return;
        const target = slot.getBoundingClientRect();
        if (event.clientX >= target.left && event.clientX <= target.right &&
            event.clientY >= target.top && event.clientY <= target.bottom) {
          placePlate(routeAtEnd);
        }
      });
    });
    slot.addEventListener('click', () => {
      if (held) placePlate(held);
      else if (state.phase === 'plan') focusOn(plates[0]);
    });
    function allowPlateDrop(event) {
      if (state.phase !== 'plan' || !dragging) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      slot.dataset.dragOver = 'true';
    }
    slot.addEventListener('dragenter', allowPlateDrop);
    slot.addEventListener('dragover', allowPlateDrop);
    slot.addEventListener('dragleave', event => {
      if (!slot.contains(event.relatedTarget)) delete slot.dataset.dragOver;
    });
    slot.addEventListener('drop', event => {
      if (state.phase !== 'plan' || !dragging) return;
      event.preventDefault();
      const route = dragging;
      dragging = null;
      delete slot.dataset.dragOver;
      placePlate(route);
    });
    replay.addEventListener('click', () => {
      focusOn(mapHeading, 'start');
      playFlow();
    });
    reset.addEventListener('click', () => {
      state = initialState();
      held = null;
      dragging = null;
      history = [];
      persist();
      render();
      focusOn(title);
    });
    document.addEventListener('vesper:gala-complete', () => {
      if (state.night === 1 && state.phase === 'prepare') render();
    });
    render();
  }

  if (typeof module !== 'undefined') module.exports = {initialState, estimate, actions, advance, restore, scene};
  if (typeof document !== 'undefined') {
    const board = document.querySelector('[data-corridor-trial]');
    if (board) mount(board);
  }
})();
