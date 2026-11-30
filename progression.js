(() => {
  const storageKey = 'hp-longming-shifts-v29';
  const initialState = () => ({
    step: 'lamp', contract: '未约出勤', dew: 0, beacons: 0, starlight: 0,
    trained: false, route: null, lamp: '雪站羽灯熄灭', manor: '门厅空置',
    invitation: null, privateReply: null,
  });

  const option = (id, label, step, changes) => ({id, label, step, changes});
  const blocked = (id, label, hint) => ({id, label, hint});
  const retry = (id, label, message) => ({id, label, message});
  const first = (title, text, actions) => ({round: '第一轮 · 雪站羽灯', title, text, actions});
  const second = (title, text, actions) => ({round: '第二轮 · 夜车北线', title, text, actions});
  const routes = {
    lucien: {
      partner: '卢西恩', time: '21:00', cost: 1, dew: 2, starlight: 2,
      lamp: '首班前点亮，旧备线恢复', manor: '旧灯芯与雪站线路图',
      invitation: '雪站夜巡续约',
      invitationText: '站务员把夜巡钥匙和下周时段写上工单。你可以负责仍使用旧接口的雪站回路，按实际出勤者署名。',
    },
    maeveEarly: {
      partner: '梅芙', time: '21:00', cost: 1, dew: 2, starlight: 1,
      lamp: '首班前点亮，标准新线通过早窗校验', manor: '旧灯芯与学院温控台',
      invitation: '学院冬季照明验收',
      invitationText: '梅芙把通过校验的记录交给学院。验收单要求沿用温控流程，可以带准备过的搭档复测下一站。',
    },
    maeveLate: {
      partner: '梅芙', time: '22:00', cost: 2, dew: 3, starlight: 1,
      lamp: '第二班前点亮，首班乘客经暖廊绕行', manor: '旧灯芯与夜车校验册',
      invitation: '北线夜班维护',
      invitationText: '站务员递来标准线路的夜班维护表。这份委托多给一份夜班补给，出勤窗口仍从 22:00 开始。',
    },
  };

  function order(state, key, label, unavailable) {
    const route = routes[key];
    if (unavailable) return blocked(key, label, unavailable);
    if (state.beacons < route.cost) return blocked(key, label, '还差 1 枚信标，可用庄园月露配制。');
    return option(key, label, 'inspect', {route: key, beacons: state.beacons - route.cost});
  }

  function dispatch(state) {
    return second(
      '决定谁和你出勤',
      '北线照明断开，站务员先把人引到有暖气的等候厅。21:00 完工能赶上首班电车，22:00 完工仍能恢复第二班。你可以在庄园培养伙伴或用月露配制信标。',
      [
        option('prepare', '回庄园准备', 'prepare'),
        order(state, 'lucien', '约卢西恩走旧备线 · 21:00／1 信标',
          state.contract === '本名试签' ? null : '雪站只约定了一次合作，卢西恩今晚另有行程。'),
        ...(state.trained ? [order(state, 'maeveEarly', '带梅芙走标准新线 · 21:00／1 信标')] : []),
        order(state, 'maeveLate', '带梅芙走标准新线 · 22:00／2 信标'),
      ]
    );
  }

  function preparation(state) {
    return second(
      '庄园的出勤台',
      '旧灯芯陈列在门厅。梅芙愿意按公开规程做温控校验。和她先走一遍流程，现场就能少用一枚信标，并在首班前进场。',
      [
        state.trained
          ? blocked('train', '温控校验已培养', '梅芙下一次出勤仍保有这项能力。')
          : option('train', '和梅芙练温控校验 · 消耗 1 星辉', 'prepare', {trained: true, starlight: state.starlight - 1}),
        state.dew >= 2
          ? option('craft', '配制 1 枚信标 · 消耗 2 月露', 'prepare', {dew: state.dew - 2, beacons: state.beacons + 1})
          : blocked('craft', '配制 1 枚信标 · 消耗 2 月露', '目前的月露不足。'),
        option('return', '返回出勤名单', 'dispatch'),
      ]
    );
  }

  function inspect(state) {
    const route = routes[state.route];
    return second(
      route.time + ' · ' + route.partner + '到站',
      state.route === 'lucien'
        ? '卢西恩认得灯房里废弃的铜接头。他在站务表上写下自己的名字，请你拿着信标沿检修板找哪根线仍能回到站台。'
        : '梅芙按公开规程接手标准线路。站务室公开了风雪负荷参数，你们要依据参数确认两端的限温档。',
      state.route === 'lucien'
        ? [
          retry('watch', '只检查已经点亮的街灯', '街灯和站台分属不同回路。北线需要沿检修板核验。'),
          option('trace', '沿检修板核对旧铜接头', 'repair'),
        ]
        : [
          retry('guess', '照抄晴天的温度档', '风雪负荷较高，晴天参数不足以让整条北线通过检查。'),
          option('calibrate', '按公示参数校验两端限温', 'repair'),
        ]
    );
  }

  function repair(state) {
    const route = routes[state.route];
    const early = route.time === '21:00';
    return second(
      early ? '首班电车驶进有光的站台' : '第二班电车停进站台',
      state.route === 'lucien'
        ? '你合上检修板，卢西恩接通旧回路。两排灯依次亮起，值夜班的人从等候厅走回原来的站台。站务员请你们留下旧回路的实测图。'
        : early
          ? '你和梅芙按演练顺序接上新回路，点灯检验一次通过。等候的人赶上原本的首班，梅芙把温控表留作后续验收依据。'
          : '梅芙逐段确认温控，第二班电车前全线通过检验。首班的人已沿暖廊绕行，站务员给这次深夜交付补了一份月露。',
      [option('deliver', '核验交付 · ＋' + route.dew + ' 月露／＋' + route.starlight + ' 星辉', 'result', {
        dew: state.dew + route.dew, starlight: state.starlight + route.starlight,
        lamp: route.lamp, manor: route.manor, invitation: route.invitation,
      })]
    );
  }

  const scenes = {
    lamp: () => first('灯还没亮', '雪站快关门，廊下还有人在等家人。羽灯快灭了，卢西恩的双手都扶着松动的外环。', [
      retry('flood', '直接往灯里注入魔力', '火星从松开的环缝里散了。先稳住灯芯，等他合拢外环。'),
      option('steady', '护住灯芯，等卢西恩接好外环', 'ignite'),
    ]),
    ignite: () => first('借你一只手', '外环合拢。卢西恩示意你一起数到三。孩子搓着冻红的手，站务员把门留在半开。', [
      option('close', '等他说「三」，一起合上灯罩', 'agreement', {
        lamp: '雪站羽灯亮起', beacons: 1, dew: 2, starlight: 1,
      }),
    ]),
    agreement: () => first('灯照到了门外', '修好的灯照到站外。站务员给你 1 信标、2 月露和 1 星辉，捎上退役的旧芯。卢西恩说，他明晚 21:00 可以同行，会用本名写上出勤表，晚些还有别的约。', [
      option('sign', '同意以本名试签一班', 'manor', {contract: '本名试签'}),
      option('once', '这次先算一次合作', 'manor', {contract: '一次合作'}),
    ]),
    manor: state => first('把共同做过的事带回庄园',
      (state.contract === '本名试签' ? '卢西恩确认了时段。' : '卢西恩收起值班表，保留他原定的安排。') +
      '你把旧灯芯放进自己庄园的门厅。天黑后，工位可再领 1 份月露。魔镜响了一下，雪城夜车运营组发来北线照明调度单。', [
        option('next', '收取 1 月露，打开北线调度单', 'dispatch', {manor: '门厅陈列旧灯芯', dew: state.dew + 1}),
      ]),
    dispatch,
    prepare: preparation,
    inspect,
    repair,
    result: state => second('北线恢复了通行', state.lamp + '。你把现场资料带回庄园，接到下一份邀请。', [
      option('open', '打开「' + state.invitation + '」', 'invitation'),
    ]),
    invitation: state => second(state.invitation, routes[state.route].invitationText +
      ' 手机里还有一条私人消息。卢西恩问，你周末愿不愿回到雪站喝一杯热茶。', [
        option('accept', '答应周末喝茶', 'complete', {privateReply: '应下私人邀约'}),
        option('defer', '等闲下来再另约', 'complete', {privateReply: '保留私人行程'}),
      ]),
    complete: state => second('庄园有了下一份活', '工作邀请已放进庄园委托簿，' + state.privateReply + '。两张出勤单分别按参与者的名字归档。门厅的旧灯芯还亮着。', []),
  };

  const view = state => scenes[state.step](state);
  function advance(state, id) {
    const choice = view(state).actions.find(item => item.id === id);
    if (!choice || choice.hint) return {state};
    if (choice.message) return {state, message: choice.message};
    return {state: {...state, ...choice.changes, step: choice.step}};
  }

  function restore(history) {
    if (!Array.isArray(history) || history.length > 20) return {state: initialState(), history: []};
    let state = initialState();
    for (const id of history) {
      const transition = advance(state, id);
      if (transition.state === state) return {state: initialState(), history: []};
      state = transition.state;
    }
    return {state, history};
  }

  function mount(board) {
    const title = board.querySelector('[data-trial-title]');
    const phase = board.querySelector('[data-snow-phase]');
    const feedback = board.querySelector('[data-trial-feedback]');
    const choices = board.querySelector('[data-trial-choices]');
    const reset = board.querySelector('[data-trial-reset]');
    const fields = [...board.querySelectorAll('[data-trial-value]')];
    let state = initialState();
    let history = [];
    try {
      ({state, history} = restore(JSON.parse(window.localStorage.getItem(storageKey))));
    } catch {
      // The trial can run without persistent storage.
    }
    function save() {
      try {
        if (history.length) window.localStorage.setItem(storageKey, JSON.stringify(history));
        else window.localStorage.removeItem(storageKey);
      } catch {
        // Progress for this visit remains in memory.
      }
    }
    function render(moveFocus = false) {
      const current = view(state);
      const shownState = state;
      phase.textContent = current.round;
      title.textContent = current.title;
      feedback.textContent = current.text;
      for (const field of fields) field.textContent = state[field.dataset.trialValue];
      choices.replaceChildren(...current.actions.map(choice => {
        const group = document.createElement('div');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.label;
        group.append(button);
        if (choice.hint) {
          const hint = document.createElement('p');
          hint.textContent = choice.hint;
          hint.className = 'snow-hint';
          group.append(hint);
          button.disabled = true;
        }
        button.addEventListener('click', () => {
          if (state !== shownState) return;
          const update = advance(state, choice.id);
          if (update.message) feedback.textContent = update.message;
          if (update.state === state) return;
          state = update.state;
          if (choice.id === 'return' && history.at(-1) === 'prepare') history.pop();
          else history.push(choice.id);
          save();
          render(true);
        });
        return group;
      }));
      reset.hidden = state.step === 'lamp';
      if (moveFocus) title.focus({preventScroll: true});
    }
    reset.addEventListener('click', () => {
      state = initialState();
      history = [];
      save();
      render(true);
    });
    render();
  }

  if (typeof module !== 'undefined') module.exports = {initialState, view, advance, restore};
  if (typeof document !== 'undefined') {
    const board = document.querySelector('[data-progress-trial="snow"]');
    if (board) mount(board);
  }
})();
