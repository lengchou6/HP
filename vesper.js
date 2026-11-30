(() => {
  const storageKey = 'hp-vesper-corridor-v1';
  const routes = {
    freight: {name: '配送通行', destination: '后勤货口', unit: '批货'},
    walk: {name: '避雨通行', destination: '街区雨棚', unit: '人'},
  };

  function initialState() {
    return {night: 1, phase: 'prepare', marks: 0, research: 0, trained: false, preview: null, first: null, second: null, archive: false};
  }

  const marketTimes = ['21:35 提前交接', '22:00 末班接驳'];
  const marketRoutes = {
    freight: {plate: '清货牌', name: '檐廊清货', destination: '冷链交接台', unit: '批货'},
    walk: {plate: '接驳牌', name: '檐廊接驳', destination: '末班车站', unit: '人'},
    ordinary: {plate: '留空', name: '沿普通出口交接', destination: '普通出口'},
  };

  function marketQueues(state) {
    if (state.window === 0) {
      return {freight: state.second.id === 'freight' ? 5 : 4, walk: state.second.id === 'walk' ? 6 : 4};
    }
    const previous = state.marketReports[0].remaining;
    return {freight: previous.freight + 2, walk: previous.walk + 8};
  }

  function marketPlan(state, id) {
    const route = marketRoutes[id];
    const queues = marketQueues(state);
    const late = state.window === 1;
    const repeat = late && state.marketReports[0].id === id;
    const discounted = repeat || (id === 'walk' && state.trained);
    const cost = id === 'ordinary' ? 0 : discounted ? 1 : 2;
    const delivered = {
      freight: Math.min(queues.freight, id === 'freight' ? (late ? 3 : 4) : 1),
      walk: Math.min(queues.walk, id === 'walk' ? (late ? 8 : 5) + Number(state.trained) : late ? 3 : 2),
    };
    const flows = Object.keys(routes).flatMap(kind => delivered[kind] ? [{
      kind, path: id === kind ? kind : 'ordinary', amount: delivered[kind],
    }] : []);
    return {
      id, ...route, cost, repeat, queues, delivered, flows,
      remaining: {freight: queues.freight - delivered.freight, walk: queues.walk - delivered.walk},
    };
  }

  function marketActions(state) {
    if (state.phase === 'result') {
      if (state.window === 0) return [{id: 'market-next', label: '交还早班签章，开启 22:00 换班'}];
      return state.marketArchive ? [] : [{id: 'market-check', label: '用收货回执核对长明者的签发记录'}];
    }
    const choices = [{id: 'market-ordinary', label: '试走普通出口 · 0 印', active: state.preview === 'ordinary'}];
    if (state.preview) {
      const plan = marketPlan(state, state.preview);
      choices.push({id: 'cancel', label: '取消当前预演'});
      choices.push({
        id: 'sign', label: state.preview === 'ordinary' ? '确认以普通出口交班' : '请埃莉诺签发，按这条路走',
        primary: true, disabled: state.marks < plan.cost,
      });
    }
    return choices.concat(Object.keys(routes).map(id => ({id})));
  }

  function advanceMarket(state, id) {
    if (id === 'cancel') return {...state, preview: null};
    if (id === 'market-next') return {...state, window: 1, phase: 'plan', preview: null};
    if (id === 'market-check') return {...state, marketArchive: true};
    if (id === 'sign') {
      const report = marketPlan(state, state.preview);
      return {
        ...state, phase: 'result', preview: null, marks: state.marks - report.cost,
        marketReports: [...state.marketReports, report],
      };
    }
    const preview = id === 'market-ordinary' ? 'ordinary' : id;
    return state.preview === preview ? state : {...state, preview};
  }

  function marketScene(state) {
    if (state.phase === 'result') {
      const entry = state.marketReports[state.window];
      if (state.window === 0) return {
        title: '早班回执已签收',
        text: '交了 ' + entry.delivered.freight + ' 批货，送走 ' + entry.delivered.walk + ' 人。' +
          (entry.remaining.walk ? entry.remaining.walk + ' 人没赶上提前接驳，转入末班队伍。' : '等提前接驳的人都已离场。') +
          ' 剩下 ' + entry.remaining.freight + ' 批货留给换班。22:00 还会新到 2 批货和 8 人。',
      };
      const first = state.marketReports[0];
      const freight = first.delivered.freight + entry.delivered.freight;
      const walk = first.delivered.walk + entry.delivered.walk;
      const backlog = entry.remaining.freight ? entry.remaining.freight + ' 批暂存货转入次晨补送。' : '全部货物已交接。';
      const wait = entry.remaining.walk ? ' ' + entry.remaining.walk + ' 人错过末班，工房登记补接名单。' : ' 剩下的乘客都搭上了末班车。';
      return state.marketArchive ? {
        title: '宣传牌上的人没签这两班',
        text: '货口的宣传牌写着「长明者保障夜市接驳」。纸本的公共通行许可盖着埃莉诺的专用章。' +
          (state.trained ? '侧门预检的工位记录签着亚瑟。' : '普通出口的交接记录签着亚瑟。') +
          '摊主说，每周来签字的都是埃莉诺。她让你保留这两班的回执，再去找这条街早年的许可档案。',
      } : {
        title: '夜市熄灯，交接簿留下两笔',
        text: '两班共交 ' + freight + ' 批货，送走 ' + walk + ' 人。' + backlog + wait,
      };
    }
    if (state.preview) {
      const plan = marketPlan(state, state.preview);
      const ordinary = plan.flows.filter(flow => flow.path === 'ordinary')
        .map(flow => flow.amount + routes[flow.kind].unit).join('和');
      return {
        title: '预演 · ' + plan.name,
        text: '预计 ' + plan.delivered.freight + ' 批货进冷链，' + plan.delivered.walk + ' 人到车站。普通出口承担 ' +
          ordinary + '，共用 ' + plan.cost + ' 印。' + (plan.repeat && plan.id !== 'ordinary' ? '保留上一班的落点，续签用 1 印。' : '') +
          (state.marks < plan.cost ? ' 路标印不足，可换牌或走普通出口。' : ''),
      };
    }
    const queues = marketQueues(state);
    return {
      title: state.window === 0 ? '给夜市檐廊排两班用途' : '末班前，决定延用还是换牌',
      text: (state.window === 0
        ? '工房追加 3 印，连廊剩余的印照常带入。' + (state.second.id === 'freight' ? '园区后勤已把 5 批需要冷藏的货集到檐廊。' : '一起走过雨棚的同事带了通行名册，首班有 6 人要接驳。')
        : '早班交接已入账。续用同牌只用 1 印，换牌按新用途签发。') +
        ' 眼下有 ' + queues.freight + ' 批货和 ' + queues.walk + ' 人。' +
        (state.trained ? ' 亚瑟用雨夜的预检法打开了侧门，挂接驳牌只用 1 印，还能多送 1 人。' : ' 侧门需工房预检，今晚仍上锁。'),
    };
  }


  function estimate(state, id) {
    if (state.night === 3) return marketPlan(state, id);
    const route = routes[id];
    const walk = id === 'walk';
    const usedBefore = state.first?.id === id;
    const amount = state.night === 1 ? (walk ? 8 : 4) : walk ? (usedBefore ? 12 : 7) : usedBefore ? 6 : 3;
    const cost = walk && !state.trained ? 3 : 2;
    return {id, name: route.name, destination: route.destination, cost, amount, unit: route.unit};
  }

  function actions(state) {
    if (state.night === 3) return marketActions(state);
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
      const next = {id: 'market-open', label: '带着交接簿接第三单 · 夜市换班', primary: true};
      return state.archive ? [next] : [{id: 'check', label: '对照宣传牌与签发簿'}, next];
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
    if (state.night === 3) return advanceMarket(state, id);
    if (id === 'market-open') return {
      ...state, night: 3, phase: 'plan', window: 0, marks: state.marks + 3,
      marketReports: [], marketArchive: false, preview: null,
    };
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
    if (state.night === 3) return marketScene(state);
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
  const marketPoints = {
    freight: [[12, 52], [46, 52], [46, 20], [86, 20]],
    walk: [[12, 52], [46, 52], [46, 89], [67, 89], [67, 76], [86, 76]],
    shortcut: [[12, 52], [63, 52], [63, 76], [86, 76]],
    ordinary: [[12, 52], [27, 52], [27, 95], [96, 95], [96, 48], [86, 48]],
  };
  const plateNames = {freight: '配送牌', walk: '避雨牌'};

  function plateName(state, id) {
    return state.night === 3 ? marketRoutes[id].plate : plateNames[id];
  }

  function flowGroups(result) {
    return result.flows ?? [{kind: result.id, path: result.id, amount: result.amount}];
  }

  function pointsFor(state, id) {
    if (state.night === 3) return marketPoints[id === 'walk' && state.trained ? 'shortcut' : id];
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
    const mapName = mapHeading.querySelector('strong');
    const diagram = slot.parentElement;
    const ordinaryGate = document.createElement('div');
    const ordinaryName = document.createElement('b');
    const ordinaryStatus = document.createElement('small');
    ordinaryGate.className = 'corridor-node corridor-node-gate market-ordinary-gate';
    ordinaryGate.hidden = true;
    ordinaryName.textContent = '普通出口';
    ordinaryGate.append(ordinaryName, ordinaryStatus);
    diagram.append(ordinaryGate);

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
      if (state.night === 3) return state.phase === 'result' ? state.marketReports[state.window] : null;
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
      const occupied = {};
      const group = flowGroups(result).flatMap(({kind, path, amount}) => {
        const [x, y] = pointsFor(state, path).at(-1);
        return Array.from({length: Math.min(amount, path === 'ordinary' ? 2 : 4)}, () => {
          const index = occupied[path] ?? 0;
          occupied[path] = index + 1;
          const unit = unitFor(kind);
          unit.classList.add('is-arrived');
          unit.style.left = (x - 12 + index * 5.5) + '%';
          unit.style.top = (y + (state.night === 3 ? 14 : 11)) + '%';
          return unit;
        });
      });
      flow.replaceChildren(...group);
    }

    function clearFlow(result = null) {
      for (const animation of playback.animations) animation.cancel();
      playback = {result, moving: false, arrived: 0, byPath: {}, animations: []};
      flow.replaceChildren();
    }

    function paintTraffic() {
      const result = currentResult();
      const selected = result?.id ?? state.preview;
      const moving = playback.moving;
      const market = state.night === 3;
      board.dataset.traffic = moving ? 'moving' : result ? 'arrived' : 'idle';
      gates.forEach(gate => {
        const id = gate.dataset.corridorGate;
        if (market) {
          const plan = result ?? (selected ? marketPlan(state, selected) : null);
          gate.textContent = result && id === selected
            ? moving ? '到达 ' + (playback.byPath[id] ?? 0) + '/' + plan.delivered[id] : '已到 ' + plan.delivered[id] + routes[id].unit
            : plan ? (id === selected ? '预演 · ' : '改道 ') + plan.delivered[id] + routes[id].unit
              : '等候 ' + marketQueues(state)[id] + routes[id].unit;
          return;
        }
        const plan = estimate(state, id);
        if (result && id === selected) {
          gate.textContent = moving
            ? '通行中 · 到达 ' + playback.arrived + '/' + result.amount
            : '已通行 · 到达 ' + result.amount + result.unit;
        } else {
          gate.textContent = (id === selected ? '试挂预览' : '关闭') + ' · 预计 ' + plan.amount + plan.unit;
        }
      });
      if (market) {
        const fallback = result?.flows.filter(group => group.path === 'ordinary')
          .reduce((sum, group) => sum + group.amount, 0);
        ordinaryStatus.textContent = result
          ? moving ? '抵达 ' + (playback.byPath.ordinary ?? 0) + '/' + fallback : '绕行完成'
          : '保持开放';
      }
      replay.hidden = !result;
      replay.disabled = moving;
      for (const button of controls.querySelectorAll('[data-corridor-action="market-open"], [data-corridor-action="market-next"]')) {
        button.disabled = moving;
      }
    }

    function updateMapNote() {
      const result = currentResult();
      let note;
      if (state.night === 3) {
        const feedback = playback.moving
          ? '已提交当班方案。看推车和乘客分别经过实线路径。'
          : scene(state, gala?.dataset.completed === 'true').text;
        if (text.textContent !== feedback) text.textContent = feedback;
        if (result) note = playback.moving ? '两路分别通行，位置和到达数实时更新。' : '交接与接驳名单已记入当班回执。';
        else if (held) note = '已拿起' + plateName(state, held) + '。点檐廊挂点或把牌拖过去。';
        else if (state.preview) note = '虚线显示正在预演的走法，普通出口始终开放。';
        else note = '把用途牌试挂到檐廊，再查看两路的交接量。';
      } else if (result) {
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
      const market = state.night === 3;
      const groups = flowGroups(result);
      const total = groups.reduce((sum, group) => sum + group.amount, 0);
      for (const {kind, path, amount} of groups) {
        const frames = travelFrames(pointsFor(state, path), bounds.width, bounds.height);
        const shortcut = state.trained && path === 'walk' && state.night > 1;
        const duration = shortcut ? 1750 : path === 'ordinary' ? 2650 : 2350;
        for (let index = 0; index < amount; index++) {
          const unit = unitFor(kind);
          flow.append(unit);
          const animation = unit.animate(frames, {
            duration, delay: index * (market ? 160 : 195) + (market && kind === 'walk' ? 300 : 0), easing: 'linear', fill: 'both',
          });
          run.animations.push(animation);
          animation.onfinish = () => {
            if (playback !== run) return;
            unit.remove();
            run.arrived++;
            run.byPath[path] = (run.byPath[path] ?? 0) + 1;
            if (run.arrived === total) {
              run.moving = false;
              run.animations = [];
              drawArrivals(result);
              updateMapNote();
            }
            paintTraffic();
          };
        }
      }
    }

    function paintCarry() {
      const props = [];
      if (state.night === 3) {
        const wait = currentResult()?.remaining ?? marketQueues(state);
        for (let index = 0; index < Math.min(wait.freight, 3); index++) props.push(['freight', 9 + index * 5, 33]);
        for (let index = 0; index < Math.min(wait.walk, 3); index++) props.push(['walk', 9 + index * 5, 69]);
      }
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
      if (state.night > 1 && state.trained) {
        for (const y of [52, 76]) {
          const light = document.createElement('span');
          light.className = 'corridor-check-lamp';
          light.style.left = state.night === 3 ? '63%' : '65%';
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
      const market = state.night === 3;
      board.dataset.market = String(market);
      board.dataset.route = selected ?? '';
      board.dataset.mode = result ? 'open' : state.preview ? 'preview' : 'closed';
      board.dataset.weather = state.night === 1 ? 'dry' : 'rain';
      board.dataset.first = state.night === 2 ? state.first.id : '';
      board.dataset.trained = String(state.night > 1 && state.trained);
      board.dataset.hand = held ?? '';
      mapName.textContent = market ? '社区夜市檐廊' : '园区一楼连廊';
      slot.closest('.corridor-map').setAttribute('aria-label', market ? '夜市檐廊两班交接图' : '两轮共用的园区连廊图');
      const entry = diagram.querySelector('.corridor-node-entry');
      entry.querySelector('b').textContent = market ? '夜市入口' : '园区侧门';
      entry.querySelector('small').textContent = market ? '清货与等车' : '共同入口';
      ordinaryGate.hidden = !market;
      for (const gate of gates) {
        const id = gate.dataset.corridorGate;
        gate.previousElementSibling.textContent = (market ? marketRoutes : routes)[id].destination;
      }
      const inspection = diagram.querySelector('.corridor-inspection');
      inspection.textContent = market ? '亚瑟预检 · 侧门已开' : '亚瑟预检 · 内门已开';
      slot.disabled = !planning;
      slot.dataset.plate = result?.id ?? state.preview ?? '';
      face.textContent = selected ? plateName(state, selected) : '空挂点';
      slotHint.textContent = result ? (selected === 'ordinary' ? '普通出口交班' : '埃莉诺已签发') :
        held ? '挂上' + plateName(state, held) : state.preview ? (selected === 'ordinary' ? '已试走' : '已试挂') : '试挂牌落点';
      const site = market ? '夜市檐廊' : '连廊';
      slot.setAttribute('aria-label', planning && held ? '把' + plateName(state, held) + '挂到' + site : site + '挂点');
      plates.forEach(button => {
        const route = button.dataset.corridorPlate;
        button.disabled = !planning;
        button.draggable = planning;
        button.setAttribute('aria-pressed', String(target === route && planning));
        button.querySelector('b').textContent = plateName(state, route);
        button.querySelector('small').textContent = (result && market ? (result.id === route ? result.cost + ' 印' : '未启用') :
          estimate(state, route).cost + ' 印');
      });
      const allRoutes = market ? Object.keys(marketRoutes) : Object.keys(routes);
      const trackOrder = selected ? allRoutes.filter(id => id !== selected).concat(selected) : allRoutes;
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
      if (playback.moving && (id === 'market-open' || id === 'market-next')) return false;
      const next = advance(state, id);
      if (next === state) return false;
      state = next;
      held = null;
      history.push(id);
      persist();
      render();
      if (['sign', 'advance', 'market-open', 'market-next'].includes(id)) focusOn(mapHeading, 'start');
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
        partner: state.trained ? (state.night === 3 ? '亚瑟 · 预检侧门' : '亚瑟 · 雨天预检') : '亚瑟 · 夜班勘查',
        weather: state.night === 3 ? marketTimes[state.window] : state.night === 1 ? '晴夜 · 园区下班' : '雨夜 · 晚班散场',
      };
      values.forEach(field => { field.textContent = ledger[field.dataset.corridorValue]; });
      report.hidden = !state.first;
      const corridorSummary = [state.first, state.second].flatMap((entry, index) => {
        if (!entry) return [];
        const item = document.createElement('li');
        item.textContent = (index === 0 ? '第一晚' : '第二晚') + ' · ' + entry.name + ' · 通过 ' +
          entry.amount + entry.unit + ' · 用 ' + entry.cost + ' 印';
        return [item];
      });
      const marketSummary = (state.marketReports ?? []).map((entry, index) => {
        const item = document.createElement('li');
        item.textContent = marketTimes[index] + ' · ' + entry.name + ' · 交货 ' + entry.delivered.freight +
          ' 批 · 接驳 ' + entry.delivered.walk + ' 人 · 用 ' + entry.cost + ' 印';
        return item;
      });
      report.replaceChildren(...corridorSummary, ...marketSummary);
      reset.hidden = !history.length;
      controls.replaceChildren(...actions(state).filter(choice => !Object.hasOwn(routes, choice.id)).map(choice => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.label;
        button.dataset.corridorAction = choice.id;
        if (choice.primary) button.classList.add('corridor-confirm');
        if (choice.training) button.classList.add('corridor-training');
        if (choice.active !== undefined) button.setAttribute('aria-pressed', String(choice.active));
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
        event.dataTransfer.setData('text/plain', plateName(state, route));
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

  if (typeof module !== 'undefined') module.exports = {initialState, estimate, actions, advance, restore, scene, pointsFor};
  if (typeof document !== 'undefined') {
    const board = document.querySelector('[data-corridor-trial]');
    if (board) mount(board);
  }
})();
