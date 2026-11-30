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
          ? ' 亚瑟已整理出雨天测点，可以提前校验避雨出口。避雨通行已从 3 印降到 2 印。'
          : ' 亚瑟此班负责常规勘查。避雨通行耗 3 印，配送通行耗 2 印。'
        : ' 后勤等着送货，晚班同事也在找一条不必绕路的出口。两种用途都可以先试挂。'),
    };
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
    const gala = document.getElementById('a-paper-bird');
    let state = initialState();
    let history = [];
    try {
      const saved = restore(JSON.parse(window.localStorage.getItem(storageKey)));
      state = saved.state;
      history = saved.history;
    } catch {
      // The trial also works when local storage is unavailable.
    }

    function persist() {
      try {
        if (history.length) window.localStorage.setItem(storageKey, JSON.stringify(history));
        else window.localStorage.removeItem(storageKey);
      } catch {
        // Storage is optional.
      }
    }

    function render(focus = false) {
      const current = scene(state, gala?.dataset.completed === 'true');
      const result = state.night === 1 ? state.first : state.second;
      const selected = result?.id ?? state.preview;
      const selectedMode = result ? 'open' : state.preview ? 'preview' : 'closed';
      board.dataset.route = selected ?? '';
      board.dataset.mode = selectedMode;
      board.dataset.weather = state.night === 1 ? 'dry' : 'rain';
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
      gates.forEach(gate => {
        const id = gate.dataset.corridorGate;
        const plan = estimate(state, id);
        const flag = id === selected ? result ? '已通行' : '试挂预览' : '关闭';
        gate.textContent = flag + ' · ' + (result && id === selected
          ? '已通过 ' + result.amount + result.unit
          : '预计 ' + plan.amount + plan.unit);
      });
      report.hidden = !state.first;
      report.replaceChildren(...[state.first, state.second].flatMap((entry, index) => {
        if (!entry) return [];
        const item = document.createElement('li');
        item.textContent = (index === 0 ? '第一晚' : '第二晚') + ' · ' + entry.name + ' · 通过 ' +
          entry.amount + entry.unit + ' · 用 ' + entry.cost + ' 印';
        return [item];
      }));
      reset.hidden = !history.length;
      controls.replaceChildren(...actions(state).map(choice => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.label;
        button.dataset.corridorAction = choice.id;
        if (choice.active !== undefined) button.setAttribute('aria-pressed', String(choice.active));
        if (choice.primary) button.classList.add('corridor-confirm');
        if (choice.training) button.classList.add('corridor-training');
        button.disabled = Boolean(choice.disabled);
        const previous = state;
        button.addEventListener('click', () => {
          if (state !== previous) return;
          const next = advance(state, choice.id);
          if (next === state) return;
          state = next;
          history.push(choice.id);
          persist();
          render(true);
        });
        return button;
      }));
      if (focus) {
        title.focus({preventScroll: true});
        title.scrollIntoView({block: 'nearest'});
      }
    }

    reset.addEventListener('click', () => {
      state = initialState();
      history = [];
      persist();
      render(true);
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
