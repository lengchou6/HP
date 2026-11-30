const firstTrials = {
  workshop: {
    initial: {material: 0, record: 0, permit: '跟台试作'},
    scenes: {
      start: {
        title: '第一次试飞',
        text: '年会上那条指令还在。先看它在院子里怎么飞。',
        actions: [['照原来的设定试飞', 'diagnose']],
      },
      diagnose: {
        title: '纸鸟每次都偏向同一边',
        text: '它认得院门，却总被风推向右边。埃莉诺指给你看试飞记录上的落点，等你说出原因。',
        actions: [
          ['认错了门牌', 'diagnose', '纸鸟每次都朝着同一块门牌起飞。看它在哪一段开始偏离。'],
          ['穿堂风推偏了落点', 'supply'],
        ],
      },
      supply: {
        title: '为纸鸟做一枚定向符',
        text: '你在练习台上画出风向。跟台试作有一份备用符材，正好能用来重做落点。',
        actions: [['领取 1 份备用符材', 'rebuild', null, {material: 1}]],
      },
      rebuild: {
        title: '你准备怎么改？',
        text: '门边有一块挡风的矮墙，墙后的取货托盘从外面就够得着。',
        actions: [
          ['保留路线，让纸鸟飞快一点', 'rebuild', '加速仍要穿过同一股风。先在图上改路线，备用符材还没用。'],
          ['借矮墙挡风，落到托盘 · 1 份符材', 'deliver', null, {material: 0}],
        ],
      },
      deliver: {
        title: '这次落稳了',
        text: '纸鸟贴着矮墙绕过风口。面包房老板从托盘上取走了单子。埃莉诺检查定向符，你把能复现的走法写进试作簿。',
        actions: [['登记第一份交付', 'commission', null, {record: 1, permit: '可接低风险委托'}]],
      },
      commission: {
        title: '隔壁洗衣铺递来了新委托',
        text: '洗衣铺的风符总把湿衣吹成一团。凭这份记录，你现在可以接下这件低风险委托，先去观察风从哪里过。',
        actions: [['接下洗衣铺的风符委托', 'complete', null, {permit: '已接风符委托'}]],
      },
      complete: {
        title: '你有了自己的下一件活',
        text: '你带走第一份交付记录，也学会了用实际环境校正落点。后续试作可以反复用到这项本事，公共设施仍需由持证者审核。',
      },
    },
  },
  snow: {
    initial: {reminder: '无', contract: '初次见面', room: '空'},
    scenes: {
      start: {
        title: '灯还没亮',
        text: '灯芯快被风卷出去了。卢西恩的双手都扶着松动的外环。',
        actions: [
          ['直接往灯里注入魔力', 'start', '火星从松开的环缝里散了。先稳住灯芯，等他把外环合上。'],
          ['护住灯芯，等卢西恩接好外环', 'ignite'],
        ],
      },
      ignite: {
        title: '借你一只手',
        text: '外环合拢。卢西恩示意你一起数到三。门廊里，等人的孩子搓着冻红的手。',
        actions: [['等他说「三」，一起合上灯罩', 'agreement', null, {reminder: '旧灯芯'}]],
      },
      agreement: {
        title: '灯照到了门外',
        text: '站务员换好了灯芯，把退役的旧芯交给你留念。卢西恩从站务簿上撕下一张纸：「今晚就算一次。以后你若还想搭手，我也愿意谈。」',
        actions: [
          ['邀他签下一份可续的职业契约', 'sign', null, {contract: '双方同意试签'}],
          ['今天先算一次合作', 'once', null, {contract: '一次出勤'}],
        ],
      },
      sign: {
        title: '签下名字之前',
        text: '他把「长明者」划掉，写下卢西恩。你们只约定共同出勤的事，谁都可以在下次任务前重新商量。',
        actions: [['把旧灯芯带回庄园', 'display']],
      },
      once: {
        title: '下一次见面再谈',
        text: '他把一张雪站值班表递给你。你们留下一次共同出勤的记录，是否继续合作可以以后再定。',
        actions: [['把旧灯芯带回庄园', 'display']],
      },
      display: {
        title: '门厅还空着一个位置',
        text: '旧灯芯是一件共同经历留下的东西。陈列它以后，可以在庄园重温这晚。',
        actions: [['把旧灯芯放进门厅', 'memory', null, {room: '雪站旧灯芯'}]],
      },
      memory: {
        title: '门厅里亮起第一段回忆',
        text: '再碰到那只灯芯，你记起的会是他在风里数到三的声音。',
        actions: [['回看雪站的那盏灯', 'recall']],
      },
      recall: {
        title: '回忆 · 数到三',
        text: '你护着将灭的灯芯。他把松动的环一点点合拢，才朝你点了点头。那一刻，你们都在等对方准备好。',
      },
    },
  },
};

for (const board of document.querySelectorAll('[data-progress-trial]')) {
  const {initial, scenes} = firstTrials[board.dataset.progressTrial];
  const title = board.querySelector('[data-trial-title]');
  const feedback = board.querySelector('[data-trial-feedback]');
  const choices = board.querySelector('[data-trial-choices]');
  const reset = board.querySelector('[data-trial-reset]');
  const fields = [...board.querySelectorAll('[data-trial-value]')];
  let values = {...initial};

  function show(step, message, moveFocus = true) {
    const scene = scenes[step];
    title.textContent = scene.title;
    feedback.textContent = message || scene.text;
    for (const field of fields) field.textContent = values[field.dataset.trialValue];

    choices.replaceChildren(...(scene.actions ?? []).map(([label, next, response, updates]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        Object.assign(values, updates);
        show(next, response);
      });
      return button;
    }));
    reset.hidden = step === 'start';
    if (moveFocus) title.focus({preventScroll: true});
  }

  reset.addEventListener('click', () => {
    values = {...initial};
    show('start');
  });
  show('start', null, false);
}
