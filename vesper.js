(() => {
  const storageKey = 'hp-vesper-work-orders-v1';
  const stages = {
    bread: {
      label: '第一单 · 面包房的取货单',
      source: 'assets/vesper-bakery-courtyard.webp',
      alt: '面包房后院的取货托盘和纸鸟',
      caption: '面包房后院 · 取货托盘',
    },
    laundry: {
      label: '第二单 · 洗衣铺照常开门',
      source: 'assets/vesper-laundry-airflow.webp',
      alt: '洗衣铺开着门，挂起的湿衣被穿堂风带向衣架一侧',
      caption: '洗衣铺 · 开门时的风路',
    },
    book: {
      label: '第三单 · 雨天书铺的取书窗',
      source: 'assets/vesper-bookshop-rain.webp',
      alt: '雨水沿书铺门廊滴落，取书窗旁有一处有盖的木架',
      caption: '雨天书铺 · 取书窗',
    },
  };

  const initialState = () => ({
    step: 'arrive',
    ink: 0,
    research: 0,
    material: 0,
    record: 0,
    plan: null,
    partner: 'none',
    slot: null,
    review: null,
    advanceSurvey: false,
    renewed: false,
  });

  function action(id, label, next, changes = {}) {
    return {id, label, next, changes};
  }

  function retry(id, label, message) {
    return {id, label, message};
  }

  function scene(order, title, text, actions = []) {
    return {order, stage: stages[order].label, title, text, actions};
  }

  function prepare(state, count) {
    return {ink: state.ink - count, material: count};
  }

  function settle(state, ink) {
    return {ink: state.ink + ink, research: state.research + 1, record: state.record + 1};
  }

  const partnerLabels = {
    none: '未约出勤',
    team: '卢西恩 · 随队协作',
    trained: '卢西恩 · 独立勘查',
  };

  function getSchedule(state) {
    if (state.plan === 'temporary') {
      const schedules = [];
      if (state.partner === 'trained') {
        schedules.push(action(
          'split', '卢西恩复检，我去书铺 · 早段',
          'book-arrive', {slot: 'early', review: 'delegated'},
        ));
      }
      const label = state.partner === 'none' ? '我去复检' : '我带卢西恩去复检';
      schedules.push(action('review', label + '，晚段去书铺', 'review-load', {slot: 'late'}));
      return schedules;
    }
    const schedules = [
      action('early', '早段去书铺', 'book-arrive', {slot: 'early'}),
      action('late', '晚段去书铺', 'book-arrive', {slot: 'late'}),
    ];
    if (state.partner === 'trained') {
      schedules.splice(1, 0, action(
        'survey', '卢西恩先测雨线，我随后到 · 早段',
        'book-arrive', {slot: 'early', advanceSurvey: true},
      ));
    }
    return schedules;
  }

  const scenes = {
    arrive: (state, galaComplete) => scene('bread', '第一次到工房',
      (galaComplete ? '你的手机里还存着年会合影。' : '散场时，埃莉诺留给你一个周末试作的地址。') +
      '隔壁面包房想让纸鸟把取货单送到院门托盘，客人就能在外侧取单。埃莉诺把这只纸鸟的路线和落点交给你，验收由她负责。',
      [action('start', '接下面包房的试作', 'bread-test')]),
    'bread-test': () => scene('bread', '先照年会的设定试一次',
      '院门、木托盘和搬货的小路标在试作图上。纸鸟已经认得院门，把它放出去看看。',
      [action('fly', '照原来的设定试飞', 'bread-diagnose')]),
    'bread-diagnose': () => scene('bread', '纸鸟每次都偏向同一边',
      '纸鸟每次都朝着正确的门牌起飞，到两扇窗中间开始偏向右边。窗间挂布也被吹向右边。埃莉诺把上两次落点放在一起，等你说出原因。',
      [
        retry('wrong', '认错了门牌', '看它开始偏离的位置。门牌认对了，纸鸟是在穿过两扇窗之间时才被推偏。'),
        action('wind', '穿堂风推偏了落点', 'bread-supply'),
      ]),
    'bread-supply': () => scene('bread', '领一份跟台试作符材',
      '你画出风向。练习台上有一份专为这次试作准备的备用符材，够你重做一枚定向符。',
      [action('claim', '领取 1 份备用符材', 'bread-route', {material: 1})]),
    'bread-route': () => scene('bread', '改飞行路线和落点',
      '门边有一块挡风的矮墙，墙后的托盘从院外也够得着。先把路线画在试作图上，再试飞。',
      [
        retry('fast', '保持路线，让纸鸟飞快一点', '纸鸟加速后依然穿过风口，还是偏出托盘。可以重画路线，符材尚未使用。'),
        action('wall', '借矮墙挡风，预演落到托盘', 'bread-fit'),
      ]),
    'bread-fit': state => scene('bread', '这次落稳了',
      '纸鸟贴矮墙绕过风口。面包房老板从外侧取走试验用的取货单，搬货的路一直空着。',
      [action('install', '确认重做定向符 · 1 符材', 'bread-sign', {material: state.material - 1})]),
    'bread-sign': state => scene('bread', '登记首单',
      '你记下「两扇窗同时打开，直飞会偏，沿矮墙可落稳」。老板按新路线取到了正式单子。埃莉诺检查后说：「原因你写。我只签我看过的。」\n处理人写你的名字，签发人写埃莉诺。',
      [action('settle', '登记交付 · 2 墨料／1 研习／1 记录', 'workbench', settle(state, 2))]),
    workbench: state => scene('laundry', '工作台和委托板开放',
      '面包房的回款已经到账。工作台每个出勤日可领 1 份墨料。委托需要用到的符材在工房配制，每份符材用 1 份墨料。',
      [action('collect', '领取今日工作台产出 · 1 墨料', 'laundry-offer', {ink: state.ink + 1})]),
    'laundry-offer': () => scene('laundry', '洗衣铺递来一张委托',
      '隔壁洗衣铺的风符总把湿衣吹成一团。你可以自己先去观察，再请埃莉诺复核方案。店主说，今天还得照常开门。',
      [action('accept', '接下洗衣铺的风符委托', 'laundry-open')]),
    'laundry-open': () => scene('laundry', '看看店主平时怎么晾衣服',
      '顾客进门时，吊着的围裙卷在一起。店主把湿衣重新摊开，请你看着风符再试一次。',
      [action('open', '开门测试，观察湿衣往哪边卷', 'laundry-closed')]),
    'laundry-closed': () => scene('laundry', '对照关门时的风',
      '开着门时，门口横风一直推到衣架前。你记下衣角的方向，准备做一次对照。',
      [action('close', '关门测试，对照两次落点', 'laundry-diagnosis')]),
    'laundry-diagnosis': () => scene('laundry', '判断故障发生在哪一步',
      '一关门，湿衣便散开了。两次试验的风符档位相同，差别在门口横风和衣架的位置。',
      [
        retry('power', '提高风符档位', '加大风量会把开门时的横风更快卷进衣架。可以先改风经过的地方。'),
        action('airflow', '圈出横风卷回衣架的位置', 'laundry-sketch'),
      ]),
    'laundry-sketch': () => scene('laundry', '把现在的铺面画到图上',
      '卢西恩来取工作衣，顺手扶住被风推歪的衣架。他按旧铺面的尺寸画了一条线。你圈出当下的衣架，让他再量一遍。\n卢西恩把转折箭头改成一个小回钩：「这面墙往外挪过。把原图也留着，下次才知道是哪儿变了。」',
      [action('compare', '对照两个交付方案', 'laundry-plan')]),
    'laundry-plan': () => scene('laundry', '你打算怎么交付？',
      '临时分流用 1 份符材，今天恢复营业，明早要回来做满架复检。\n重布风路用 2 份符材，今天完成空架、满架验收，店主会留下后续定期检查的机会。',
      [
        action('temporary', '临时分流 · 1 符材，明早复检', 'laundry-prep', {plan: 'temporary'}),
        action('full', '重布风路 · 2 符材，今天验收', 'laundry-prep', {plan: 'full'}),
      ]),
    'laundry-prep': state => {
      const cost = state.plan === 'temporary' ? 1 : 2;
      return scene('laundry', '回工房配齐这张单的符材',
        '工作台把这张单需要的 ' + cost + ' 份墨料配成 ' + cost + ' 份符材。材料会在确认施工时使用。',
        [action('prepare', '配齐 ' + cost + ' 份符材 · ' + cost + ' 墨料',
          state.plan === 'temporary' ? 'laundry-temp-test' : 'laundry-full-empty', prepare(state, cost))]);
    },
    'laundry-temp-test': () => scene('laundry', '把风先引出湿衣堆',
      '你移开最挡风的衣架，在原有风符上预演一道低档导向。埃莉诺站在店门边，请店主按平时的方式出入。',
      [action('test', '开门试运行，检查衣架和过道', 'laundry-fit')]),
    'laundry-full-empty': () => scene('laundry', '在两处重布风路',
      '埃莉诺和你设了一处导风、一处限风。你摆好空架，把门留在营业时的位置。',
      [action('test', '开门测试空架', 'laundry-full-test')]),
    'laundry-full-test': () => scene('laundry', '按满架的情况再试一遍',
      '空架测试通过。店主把围裙一件件挂满。埃莉诺在图上留下第二个测点，等你确认门开着时衣角仍旧分开。',
      [action('test', '开门测试满架并记录两处测点', 'laundry-fit')]),
    'laundry-fit': state => scene('laundry', '确认洗衣铺施工',
      state.plan === 'temporary'
        ? '预演中湿衣分开，过道也能通过。店主同意明早挂满湿衣，等工房回来复检。'
        : '开门时，两组试验都通过。店主把后续定期检查的机会留给工房。',
      [action('install', '确认施工 · ' + state.material + ' 符材', 'laundry-sign', {material: 0})]),
    'laundry-sign': state => scene('laundry', '写下这张单的下一步',
      (state.plan === 'temporary'
        ? '埃莉诺签发临时方案。把「次日早段复检」写进工单。'
        : '埃莉诺签发现场验收。把空架和满架的测点归档，店主等你另约定期维保。'),
      [action('settle', '登记交付 · 1 墨料／1 研习／1 记录', 'invite', {
        ...settle(state, 1),
        review: state.plan === 'temporary' ? 'due' : null,
      })]),
    invite: () => scene('laundry', '约卢西恩来帮一班',
      '卢西恩愿意明天来测风或帮你复检。他要在出发前看测点和交接方式，也希望工单上写清谁实际来过。签发仍由埃莉诺负责。这次只约明天的一班。',
      [
        action('accept', '同意约班 · 卢西恩可随队协作', 'register', {partner: 'team'}),
        action('later', '这次先自己安排', 'register'),
      ]),
    register: () => scene('laundry', '归档时翻到几份旧报名记录',
      '你把第二张工单放进「跟台试作登记」。前几页，不同报名人收到的邀约都有这一句。\n「下周有张空的练习台，你想再试一次吗？」\n你把旧登记和手机上长明者的消息并排留在手账里。',
      [action('note', '保存登记，结束当天出勤', 'morning')]),
    morning: state => scene('book', '次日下雨，书铺有一张新单',
      '书铺门廊的纸鸟送到架上的取书单被雨淋湿了。店主留了早、晚两个验收时段。早段赶得上第一拨预约客，可以当场谈下周固定服务。晚段照常验收和结账。',
      [action('collect', '领取今日工作台产出 · 1 墨料',
        state.partner === 'team' ? 'train' : 'book-prep', {ink: state.ink + 1})]),
    train: () => scene('book', '要和卢西恩练一遍交接吗？',
      '卢西恩已经会测风。你们可以把这片街区的测点、记录格式和复检范围对一遍。练过这次，他能按工单单人勘查，再把结果传回工房。',
      [
        action('practice', '一起做交接练习 · 完成后耗 2 研习', 'training-map'),
        action('save', '保留研习，让他先随队协作', 'book-prep'),
      ]),
    'training-map': () => scene('book', '给下一位出勤的人选测点',
      '把洗衣铺的记录放到模拟盘上。你要写出在营业状态下能重现故障的两个测点，卢西恩才能照图复测。',
      [
        retry('wrong', '关门后测风符出风口', '洗衣铺在开门、挂满湿衣时才容易出问题。复检要能检查营业时的两处风向。'),
        action('mark', '标出满架开门时的两个测点', 'training-read'),
      ]),
    'training-read': state => scene('book', '核对卢西恩传回来的结果',
      '卢西恩在模拟盘上照图复测，把两处读数写进同一张工单。你可以据此确认他从哪里量、发现了什么、有无异常。',
      [action('train', '确认交接 · 2 研习，解锁独立勘查', 'book-prep', {
        research: state.research - 2,
        partner: 'trained',
      })]),
    'book-prep': state => scene('book', '备齐书铺需要的两份符材',
      '书铺的取书单需要绕开雨线，门廊风路也要重新限位。各准备一份符材，开工前先勘查。',
      [action('prepare', '配齐 2 份符材 · 2 墨料', 'schedule', prepare(state, 2))]),
    schedule: state => scene('book', '安排这两个出勤时段',
      (state.plan === 'temporary'
        ? '早段有一份洗衣铺复检承诺。书铺的早段和它撞上了，现场可以分给会独立勘查的伙伴。'
        : '洗衣铺昨天已经验收。早段空出来了，书铺也仍保留晚段。') +
      '\n早段书铺可拿固定服务邀约，晚段照常结算。',
      getSchedule(state)),
    'review-load': () => scene('book', '洗衣铺复检 · 挂起湿衣',
      '老板把早上第一批围裙拿给你。按昨天的记录，衣架要挂满，才能重现最常见的使用情况。',
      [action('load', '挂满衣架', 'review-open')]),
    'review-open': () => scene('book', '洗衣铺复检 · 营业状态',
      '湿衣已经挂齐。店主把入口腾出来，招呼客人照常进出。',
      [action('open', '打开店门', 'review-measure')]),
    'review-measure': () => scene('book', '洗衣铺复检 · 对照测点',
      '按昨天留下的图，你能在门边和衣架后各测一次。围裙没有再次卷成团，过道也通着。',
      [action('measure', '测两处风向', 'review-record')]),
    'review-record': () => scene('book', '洗衣铺复检 · 回填工单',
      '记下满架开门的结果。店主过来确认，也看到你履行了昨天答应的复检。',
      [action('record', '回填结果，晚段去书铺', 'book-arrive', {review: 'done'})]),
    'book-arrive': state => scene('book', '先看雨沿着哪里落',
      (state.advanceSurvey
        ? '卢西恩先在书铺标出了棚边滴水线，你到场后核对标记。'
        : '书铺店员掀开取书窗，让你看纸鸟按旧路线飞过一遍。') +
      '架子在屋檐下，纸鸟中途却穿过一段滴水区。门廊里的送风也把湿气推向架前。',
      [action('observe', '标出滴水线，开窗看风向', 'book-part')]),
    'book-part': () => scene('book', '找出眼前风符的接口',
      '你在术具外壳上找到维修编号。工房档案里有同一型号的旧图，可以核对这次要限制的风路。',
      [action('lookup', '按编号调出两份旧维修图', 'book-archive')]),
    'book-archive': state => scene('book', '两份旧图，一个名字',
      '旧图隔了多年，公开署名都写「长明者」，实际签发印记却不同。其中一份的转折箭头旁，留着一个和卢西恩在洗衣铺改图时相似的小回钩。' +
      (state.partner !== 'none' && state.review !== 'delegated'
        ? '\n卢西恩看了你一眼：「你要找的是那一笔怎么改的。把原图留下。」'
        : '') + '\n你把两份旧图留在手账里，继续核对风符接口。',
      [action('check', '保存旧图并标出适用接口', 'book-wind')]),
    'book-wind': () => scene('book', '先把风留在门廊里',
      '开窗时，原来的风路会把湿气推向取书架。你准备在最靠近窗边的支路加一道限风。',
      [action('wind', '设置门廊风路 · 预留 1 符材', 'book-route')]),
    'book-route': () => scene('book', '再让纸鸟绕过滴水区',
      '风路已经画好。纸鸟的落点在遮雨架上，从旧路线过去仍会经过滴水线。',
      [
        retry('landing', '只改落点，沿旧路线飞', '落点是干的，旧路线中途还要穿过滴水区。试着沿棚内侧绕过去。'),
        action('cover', '沿棚内侧行进，落到干架 · 预留 1 符材', 'book-closed'),
      ]),
    'book-closed': () => scene('book', '关窗先送一张',
      '两项改动都已放进预演。把试验用的取书单夹在纸鸟上，先按安静时的条件测试。',
      [action('closed', '关窗测试一次', 'book-open')]),
    'book-open': () => scene('book', '开窗有人经过，再送一张',
      '关窗时试单落在干架上。店员现在打开取书窗，请一位同事从架前经过，复现营业中的情况。',
      [action('open', '开窗测试一次', 'book-fit')]),
    'book-fit': state => scene('book', '两组测试都通过了',
      '开窗时，纸鸟仍从棚内侧绕过，取书单完整干燥。埃莉诺核对了关窗、开窗和安全记录，允许按图施工。',
      [action('install', '确认书铺施工 · 2 符材',
        state.review === 'delegated' ? 'book-review' : 'book-sign', {material: state.material - 2})]),
    'book-review': () => scene('book', '卢西恩传回复检记录',
      '报告写着「衣架挂满、门已打开」，列了昨天约好的两个测点。围裙没有再次卷起，店主已经看过现场。你按约定的格式核对并勾销洗衣铺的复检承诺。',
      [action('record', '确认记录，结清复检承诺', 'book-sign', {review: 'done'})]),
    'book-sign': state => scene('book', '以后出了问题，店主该找谁？',
      '埃莉诺签发后，店员按新路线拿到一张干的取书单。老板把它夹到窗边：「下次碰上大雨，它又偏了，我找谁？」\n' +
      '你在交付与回访联系人一栏写自己的名字，埃莉诺留在签发栏。' +
      (state.partner !== 'none'
        ? state.plan === 'temporary' && state.slot === 'early'
          ? '复检栏另外写明卢西恩和他交回的两处读数。'
          : '卢西恩在协作栏留下本名和实际测量的工作。'
        : ''),
      [action('settle', '保存具名工单并结算 · 2 墨料／1 研习／1 记录',
        state.partner === 'none' ? 'company-note' : 'close-shift', settle(state, 2))]),
    'close-shift': () => scene('book', '下次还按今天的办法出勤吗？',
      '卢西恩对照这次的工单，把用完的测风尺放回挂钩。只要下次也能提前讲清任务、交接和签名，他愿意再来帮一班。',
      [
        action('renew', '和卢西恩约下一班', 'company-note', {renewed: true}),
        action('later', '接到新单再约', 'company-note'),
      ]),
    'company-note': state => scene('book', '三份工单已经验收',
      (state.slot === 'early'
        ? '你赶上书铺第一轮预约，店主递来下周固定服务的邀约。'
        : '书铺晚段照常结款。店主想让店员先照新流程用一轮。') +
      (state.plan === 'full' ? '洗衣铺的定期检查机会也留在委托板上。' : '洗衣铺的复检承诺已经结清。') +
      (state.renewed ? '\n卢西恩已应约，下一单接到后再确定具体分工。' : '') +
      '\n公司试作台发来一个请求：「这份修订能复现吗？请附可以交给下一位试作者的版本。」',
      [action('save', '在工房留下具名原稿', 'complete')]),
    complete: () => scene('book', '下次下雨，书铺知道找谁',
      '桌上有三样东西。别的试作者也收到的那句邀约，两张公开名字相同却由不同人签发的旧图，以及你刚刚和埃莉诺分栏具名的新工单。\n你把原稿和复查方式一起存档。现在，你可以自行安排低风险出勤，再把完成的方案提交埃莉诺审核。'),
  };

  function getScene(state, galaComplete = false) {
    return scenes[state.step](state, galaComplete);
  }

  function advance(state, id) {
    const choice = getScene(state).actions.find(item => item.id === id);
    if (!choice) return {state};
    if (!choice.next) return {state, message: choice.message};
    return {state: {...state, ...choice.changes, step: choice.next}};
  }

  function restore(actions) {
    let state = initialState();
    if (!Array.isArray(actions) || actions.length > 64) return {state, actions: []};
    for (const id of actions) {
      const next = advance(state, id).state;
      if (next === state) return {state: initialState(), actions: []};
      state = next;
    }
    return {state, actions};
  }

  function mount(board) {
    const stage = board.querySelector('[data-vesper-stage]');
    const title = board.querySelector('[data-vesper-title]');
    const text = board.querySelector('[data-vesper-text]');
    const feedback = board.querySelector('[data-vesper-feedback]');
    const choices = board.querySelector('[data-vesper-choices]');
    const reset = board.querySelector('[data-vesper-reset]');
    const fields = [...board.querySelectorAll('[data-vesper-value]')];
    const orders = [...board.querySelectorAll('[data-vesper-order]')];
    const sceneImage = board.querySelector('[data-vesper-scene-image]');
    const sceneCaption = board.querySelector('[data-vesper-scene-caption]');
    const gala = document.getElementById('a-paper-bird');
    let state = initialState();
    let history = [];
    let visibleOrder;

    try {
      const saved = restore(JSON.parse(window.localStorage.getItem(storageKey)));
      state = saved.state;
      history = saved.actions;
    } catch {
      // The whole trial also works without persistent storage.
    }

    function store() {
      try {
        if (history.length) window.localStorage.setItem(storageKey, JSON.stringify(history));
        else window.localStorage.removeItem(storageKey);
      } catch {
        // Storage is optional for the playable sequence.
      }
    }

    function render(moveFocus = false) {
      const current = getScene(state, gala?.dataset.completed === 'true');
      if (current.order !== visibleOrder) {
        visibleOrder = current.order;
        board.dataset.order = visibleOrder;
        const {source, alt, caption} = stages[visibleOrder];
        if (sceneImage) {
          sceneImage.alt = alt;
          if (sceneImage.getAttribute('src') !== source) sceneImage.src = source;
        }
        if (sceneCaption) sceneCaption.textContent = caption;
      }
      orders.forEach((order, index) => {
        if (order.dataset.vesperOrder === visibleOrder) order.setAttribute('aria-current', 'step');
        else order.removeAttribute('aria-current');
        if (index < state.record) order.dataset.complete = 'true';
        else delete order.dataset.complete;
      });
      stage.textContent = current.stage;
      title.textContent = current.title;
      text.textContent = current.text;
      if (feedback) {
        feedback.textContent = '';
        feedback.hidden = true;
      }

      const slotLabels = {early: '早段', late: '晚段'};
      const values = {
        ...state,
        partner: partnerLabels[state.partner],
        slot: slotLabels[state.slot] ?? '待安排',
      };
      for (const field of fields) field.textContent = values[field.dataset.vesperValue];
      reset.hidden = state.step === 'arrive';

      const sourceStep = state.step;
      choices.replaceChildren(...current.actions.map(choice => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.label;
        button.dataset.vesperAction = choice.id;
        button.addEventListener('click', () => {
          if (state.step !== sourceStep) return;
          const result = advance(state, choice.id);
          if (result.state === state) {
            if (!result.message) return;
            if (feedback) {
              feedback.hidden = false;
              feedback.textContent = result.message;
            } else {
              text.textContent = current.text + '\n' + result.message;
            }
            return;
          }
          state = result.state;
          history.push(choice.id);
          store();
          render(true);
        });
        return button;
      }));
      if (moveFocus) {
        title.focus({preventScroll: true});
        title.scrollIntoView({block: 'nearest'});
      }
    }

    reset.addEventListener('click', () => {
      state = initialState();
      history = [];
      store();
      render(true);
    });
    document.addEventListener('vesper:gala-complete', () => {
      if (state.step === 'arrive') render();
    });
    render();
  }

  if (typeof module !== 'undefined') module.exports = {initialState, getScene, advance, restore};
  if (typeof document !== 'undefined') {
    const board = document.querySelector('[data-vesper-trial]');
    if (board) mount(board);
  }
})();
