(() => {
  const storageKey = 'hp-longming-shifts-v29';
  const initialState = () => ({
    step: 'lamp', contract: '未约出勤', dew: 0, beacons: 0, starlight: 0,
    trained: false, route: null, lamp: '雪站羽灯熄灭', manor: '门厅空置',
    invitation: null, privateReply: null, siteIndex: 0,
  });

  const option = (id, label, step, changes) => ({id, label, step, changes});
  const blocked = (id, label, hint) => ({id, label, hint});
  const retry = (id, label, message) => ({id, label, message});
  const first = (title, text, actions) => ({round: '第一轮 · 雪站羽灯', title, text, actions});
  const second = (title, text, actions) => ({round: '第二轮 · 夜车北线', title, text, actions});
  const third = (title, text, actions) => ({round: '第三轮 · 庄园续约', title, text, actions});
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

  const followups = {
    lucien: {
      title: '雪站旧线夜巡',
      brief: '卢西恩在 21:00 带着夜巡钥匙来。他答应在这一班查完旧线，交班后另有安排。庄园留下的旧线路图能定位东支线，本站可复用既有信标。',
      cost: 0, dew: 2, starlight: 1, lamp: '东站台重新接进旧线',
      manor: '旧灯芯与实测夜巡图',
      arrival: '图上写着「旧室仍通东站台」。先把图纸摊到站务板上，核对之后再决定接哪个端口。',
      stops: [
        {id: 'map', label: '站务板', detail: '有图纸夹口', use: '摊开旧线路图', feedback: '图纸已经展开。实测线从这里指向旧铜室。'},
        {id: 'east', label: '旧铜室', detail: '连接东站台', use: '按图接通东支线', feedback: '东站台的灯依次亮起。卢西恩在自己的时段内完成交班。'},
        {id: 'sign', label: '广告灯箱', detail: '外壳较新', message: '它接的是店铺线路。沿庄园带来的旧图找东站台端口。'},
      ],
      returnText: '站务员同意将你们的实测图放进庄园资料架。下次再巡东线，可以先按图准备接头。',
      use: '按夜巡图预配旧线接头 · ＋1 信标',
      ready: '旧线接头已备好。下一张东线工单可以直接领用这枚信标，卢西恩另确认自己可来的时间。',
      bonus: {beacons: 1}, rewards: '＋2 月露／＋1 星辉',
    },
    maeveEarly: {
      title: '学院早班照明复验',
      brief: '学院同意让梅芙在 21:00 主持一次复验。她用庄园的温控台制备基准样本，免去现场的备用信标。',
      cost: 0, dew: 2, starlight: 2, lamp: '新线照明通过学院复验',
      manor: '温控台与学院复验签注',
      arrival: '梅芙把两端的实测交给你。先在样本柜复测基准，再去公共灯组验灯，旁边有开着的备用接口。',
      stops: [
        {id: 'sample', label: '样本柜', detail: '存放温控基准', use: '用温控台样本复测', feedback: '基准已校正。现在可用同一档位检验公共灯组。'},
        {id: 'lamp', label: '公共灯组', detail: '学院要求复验', use: '按基准接通并读表', feedback: '两端读数落在公示区间，梅芙以自己的名字签了复验单。'},
        {id: 'bypass', label: '备用接口', detail: '可临时点亮', message: '这处可应急。复验需要能看见公共灯组的实际读数。'},
      ],
      returnText: '学院把可复用的低温基准留给庄园。往后直接用这个标准复测，不必再占用现场的备制时间。',
      use: '把低温基准列入温控工位 · ＋1 信标',
      ready: '温控工位按新基准备出一枚信标。梅芙可以向学院申请下一个早窗。',
      bonus: {beacons: 1}, rewards: '＋2 月露／＋2 星辉',
    },
    maeveLate: {
      title: '北线晚班暖廊',
      brief: '站务员把暖廊最晚的一班留给你们。梅芙到 22:00 才能到场。备用柜可从庄园领一枚信标，完成交接会补发月露。',
      cost: 1, dew: 3, starlight: 1, lamp: '暖廊持续照明，夜班完成交接',
      manor: '旧灯芯与暖廊补给架',
      arrival: '居民等着从暖廊穿过。先在廊口点灯，让人走到对面，再到补给架和梅芙交接。',
      stops: [
        {id: 'shelter', label: '暖廊入口', detail: '有人候行', use: '把备制信标装入灯座', feedback: '暖廊开启，等候的人沿灯带通行。'},
        {id: 'supply', label: '补给架', detail: '梅芙负责交班', use: '核对夜班补给并封存', feedback: '最后一位晚班乘客已通行。梅芙交给你今天余下的补给。'},
        {id: 'freight', label: '设备门', detail: '窄口只放设备', message: '设备门供运料，乘客需要暖廊照明。先去廊口。'},
      ],
      returnText: '暖廊补给送回庄园，下一次出勤前能备出一枚新的信标。也可以先用星辉练温控，再找早一点的工单。',
      use: '用 2 月露配制下一班信标',
      ready: '暖廊带回的补给用进了下一班信标。梅芙可以继续接晚班，也可以另外约温控训练。',
      bonus: {beacons: 1, dew: -2}, rewards: '＋3 月露／＋1 星辉',
    },
  };

  function nextAssignment(state) {
    const job = followups[state.route];
    const actions = [];
    if (job.cost > state.beacons) {
      actions.push(option('next-beacon', '用 2 月露配制出勤信标', 'assignment', {
        beacons: state.beacons + 1, dew: state.dew - 2,
      }));
    } else {
      actions.push(option('take', '接单并前往现场', 'site', {beacons: state.beacons - job.cost}));
    }
    return third(job.title, job.brief, actions);
  }

  function workSite(state) {
    const job = followups[state.route];
    const complete = state.siteIndex === 2;
    const siteActions = job.stops.map((stop, index) => {
      const action = stop.message
        ? retry(stop.id, '试查' + stop.label, stop.message)
        : index < state.siteIndex
          ? blocked(stop.id, stop.use, '已完成')
          : index > state.siteIndex
            ? retry(stop.id, stop.use, '先完成现场准备，再操作这一处。')
            : option(stop.id, stop.use, 'site', {siteIndex: state.siteIndex + 1});
      return {...action, onSite: true};
    });
    const actions = complete
      ? [...siteActions, option('finish-work', '交接并回庄园 · ' + job.rewards, 'job-return', {
        dew: state.dew + job.dew, starlight: state.starlight + job.starlight, lamp: job.lamp, manor: job.manor,
      })]
      : siteActions;
    return {
      ...third(job.title, state.siteIndex ? job.stops[state.siteIndex - 1].feedback : job.arrival, actions),
      panel: {stops: job.stops, progress: state.siteIndex},
    };
  }

  function homeAgain(state) {
    const job = followups[state.route];
    const changes = Object.fromEntries(Object.entries(job.bonus).map(([key, amount]) => [key, state[key] + amount]));
    const actions = [option('apply-asset', job.use, 'week', changes)];
    if (state.route === 'maeveLate' && !state.trained) {
      actions.push(option('learn-after', '先和梅芙练温控校验 · 消耗 1 星辉', 'week', {
        trained: true, starlight: state.starlight - 1, focusedOnTraining: true,
      }));
    }
    return third('把这班的成果带回庄园', job.returnText, actions);
  }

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
    complete: state => third('翻开庄园委托簿', '工作邀请已放进庄园委托簿，' + state.privateReply + '。按上一班带回来的物件与资料，下一次出勤有自己的安排。', [
      option('open-third', '查看第三张出勤单', 'assignment'),
    ]),
    assignment: nextAssignment,
    site: workSite,
    'job-return': homeAgain,
    week: state => third('下一班已经可以准备', state.focusedOnTraining
      ? '梅芙练会了温控校验。暖廊补给留在架上，下一班可以商量用新专长改约早窗。'
      : followups[state.route].ready, []),
  };

  const view = state => scenes[state.step](state);
  function advance(state, id) {
    const choice = view(state).actions.find(item => item.id === id);
    if (!choice || choice.hint) return {state};
    if (choice.message) return {state, message: choice.message};
    return {state: {...state, ...choice.changes, step: choice.step}};
  }

  function restore(history) {
    if (!Array.isArray(history) || history.length > 48) return {state: initialState(), history: []};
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
    const site = document.createElement('section');
    site.className = 'snow-site-panel';
    site.hidden = true;
    site.setAttribute('aria-label', '现场工位');
    choices.before(site);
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
      const makeChoice = choice => {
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
      };
      choices.replaceChildren(...current.actions.filter(choice => !choice.onSite).map(makeChoice));
      site.hidden = !current.panel;
      if (current.panel) {
        const positions = document.createElement('ol');
        positions.className = 'snow-site-positions';
        for (const [index, stop] of current.panel.stops.entries()) {
          const position = document.createElement('li');
          const label = document.createElement('strong');
          const detail = document.createElement('small');
          position.dataset.plug = index < current.panel.progress ? 'on' : 'off';
          label.textContent = stop.label;
          detail.textContent = stop.detail;
          const choice = current.actions.find(action => action.id === stop.id);
          position.append(label, detail, makeChoice(choice));
          positions.append(position);
        }
        site.replaceChildren(positions);
      } else {
        site.replaceChildren();
      }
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
