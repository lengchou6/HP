(() => {
    const get = id => document.getElementById('c-trial-' + id);
    const firstNotice = get('outcome').textContent;
    const initial = () => ({
      stage: 'arrival',
      stock: 4,
      trained: false,
      bridge: null,
      tide: null,
      preview: null,
      logChecked: false,
      filing: null,
      registered: false,
      third: null,
      notice: firstNotice
    });
    let state = initial();

    const board = get('prototype');
    const third = document.createElement('section');
    third.className = 'rival-case';
    third.hidden = true;
    third.setAttribute('aria-labelledby', 'c-trial-third-title');
    third.innerHTML = `
      <h3 id="c-trial-third-title" tabindex="-1">第三轮 · 破晓争签</h3>
      <p class="rival-case-intro" id="c-trial-third-intro"></p>
      <div class="rival-sluice-map" aria-label="破晓潮闸控制图">
        <div class="rival-gate" data-gate="main">
          <strong>主闸</strong>
          <p id="c-trial-main-status"></p>
          <button type="button" id="c-trial-main-gate"></button>
        </div>
        <div class="rival-gate" data-gate="side">
          <strong>副闸</strong>
          <p id="c-trial-side-status"></p>
          <button type="button" id="c-trial-side-gate"></button>
        </div>
      </div>
      <div class="choices rival-case-options">
        <button type="button" id="c-trial-third-train">补做稳锚训练 · 1 印料</button>
        <button type="button" id="c-trial-choose-recheck">安排桥工独立复验</button>
        <button type="button" id="c-trial-choose-patrol">提出联合夜巡</button>
        <button type="button" id="c-trial-choose-hearing">带三份记录进入听证</button>
        <button type="button" id="c-trial-propose-academy">提案由学院指定停闸负责人</button>
        <button type="button" id="c-trial-propose-local">提案由渡口值班队应急停闸</button>
      </div>
      <p class="rival-case-status" id="c-trial-third-status" aria-live="polite" tabindex="-1"></p>`;
    const startThird = document.createElement('button');
    startThird.type = 'button';
    startThird.id = 'c-trial-start-third';
    startThird.className = 'action';
    startThird.textContent = '打开第三轮 · 破晓争签';
    startThird.hidden = true;
    get('ledger').append(startThird);
    get('restart').before(third);

    function patrolCost() {
      return state.tide === 'joint' ? 0 : 1;
    }

    function renderThird() {
      const task = state.third;
      startThird.hidden = !state.registered || Boolean(task);
      third.hidden = !task;
      if (!task) return;
      const race = task.phase === 'race';
      const read = task.phase === 'read';
      const choose = task.phase === 'follow';
      const check = task.phase === 'recheck';
      const patrol = task.phase === 'patrol';
      const hearing = task.phase === 'hearing';
      const main = task.lead === 'player';
      const side = task.lead === 'vera';
      const registeredTogether = state.tide === 'joint';
      third.dataset.phase = task.phase;

      get('third-intro').textContent = race
        ? '学院开放一个主签席位。先稳住主闸并留下一份有效读数的队伍取得席位。两闸同时回水，你先去哪一边？薇拉已经校好副闸的备用碑。'
        : (main ? '你占住了主闸的查验窗口。' : '薇拉已抢到主签席位。') +
          (task.phase === 'done' ? '本轮工作已归档。' : '另一份现场读数同样能写进下一轮的案卷。');
      third.querySelector('[data-gate="main"]').dataset.crew = side ? 'vera' : main ? 'player' : 'none';
      third.querySelector('[data-gate="side"]').dataset.crew = side ? 'player' : 'vera';
      get('main-status').textContent = race ? '外侧回水 · 定位销松动'
        : side ? '薇拉的队已稳闸 · 她提交了独立读数'
          : (read ? '你的桥工已稳住主闸 · 等待复读' : '你的主闸读数已归档');
      get('side-status').textContent = race ? '薇拉已接备用碑 · 仍需有人核对副刻度'
        : side ? (read ? '你稳住了副闸 · 等待读尺' : '你的副闸读数已归档')
          : '薇拉稳住了副闸 · 备用碑正常';

      const mainGate = get('main-gate');
      const sideGate = get('side-gate');
      mainGate.hidden = !(race || (read && main) || check);
      mainGate.disabled = race && !state.trained;
      mainGate.textContent = race ? '派桥工锁主闸' : check ? '压紧内侧定位销并复测' : '读取主闸潮尺';
      sideGate.hidden = !(race || (read && side) || patrol);
      sideGate.textContent = race ? '先去副闸稳住回水' : patrol ? '在副闸挂上夜巡灯' : '读取副闸潮尺';
      get('third-train').hidden = !race || state.trained || state.stock < 1;
      get('choose-recheck').hidden = !choose || !state.trained;
      const patrolButton = get('choose-patrol');
      patrolButton.hidden = !choose;
      patrolButton.textContent = registeredTogether ? '沿用联署提出夜巡 · 无需补印' : '新署联合夜巡 · 1 印料';
      patrolButton.disabled = state.stock < patrolCost();
      get('choose-hearing').hidden = !choose || state.filing !== 'evidence';
      get('propose-academy').hidden = !hearing;
      get('propose-local').hidden = !hearing;
      const carry = registeredTogether
        ? '潮闸查验的联署让两队能直接交叉读尺。薇拉仍会以自己的名义提交她的主闸发现。'
        : '你们各自登记现场结果。若先稳副闸，薇拉会趁你分身时转去主闸抢先测读。';
      const training = race && !state.trained
        ? (state.stock >= 1 ? '桥工还不会锁主锚，可以补训，也可以先保副闸。' : '桥工尚未受训且印料已用尽。先保副闸仍可取得你自己的现场记录。')
        : '';
      get('third-status').textContent = (task.notice || carry) + training;
    }

    function updateThird(changes, focus) {
      Object.assign(state.third, changes);
      render(focus);
    }

    function bindThird() {
      bind('start-third', () => {
        if (!state.registered || state.third) return;
        state.third = {phase: 'race', lead: null, notice: ''};
        render('third-title');
      });
      bind('third-train', () => {
        if (state.third?.phase !== 'race' || state.trained || state.stock < 1) return;
        state.stock -= 1;
        state.trained = true;
        updateThird({notice: '桥工练会了在回水时锁定主锚。现在可以抢主签，也可以保留这项训练做复验。'}, 'main-gate');
      });
      bind('main-gate', () => {
        const task = state.third;
        if (!task) return;
        if (task.phase === 'race' && state.trained) {
          updateThird({phase: 'read', lead: 'player', notice: '桥工抢在回水前锁住主闸。薇拉把协力留在副闸，朝你喊：「快，趁主尺还稳，把值读完。」'}, 'main-gate');
        } else if (task.phase === 'read' && task.lead === 'player') {
          updateThird({phase: 'follow', notice: '你把主闸 4 格的读数直接写进入册单，先拿到下一班主签。薇拉递来自己的副闸记录，申请单独注明她负责的点位。'}, 'third-status');
        } else if (task.phase === 'recheck') {
          updateThird({phase: 'done', notice: '内侧定位销复验通过。你的队留下 1 份独立复验记录，可带去下一次资格查核。主签席位按本轮抢先结果保留。'}, 'third-status');
        }
      });
      bind('side-gate', () => {
        const task = state.third;
        if (!task) return;
        if (task.phase === 'race') {
          updateThird({phase: 'read', lead: 'vera', notice: '你稳住副闸，保住了正在通过的船。薇拉带自己的班底转去主闸，把她的读数先递给登记员，拿到下一班主签。'}, 'side-gate');
        } else if (task.phase === 'read' && task.lead === 'vera') {
          updateThird({phase: 'follow', notice: '你测得副闸回水 3 格。虽由薇拉主签，你仍握有副闸读数，可以安排复验或请求共巡。'}, 'third-status');
        } else if (task.phase === 'patrol') {
          updateThird({phase: 'done', notice: '夜巡灯亮起来。你查副闸的回水，薇拉按约回查主闸并各自署名。两队获得 1 份共同履历，可用于再申请跨队出勤。'}, 'third-status');
        }
      });
      bind('choose-recheck', () => {
        if (state.third?.phase !== 'follow' || !state.trained) return;
        updateThird({phase: 'recheck', notice: '值班员认可你的桥工资格，腾出短窗允许独立复验。完成时在自己的记录上签名。'}, 'main-gate');
      });
      bind('choose-patrol', () => {
        if (state.third?.phase !== 'follow' || state.stock < patrolCost()) return;
        state.stock -= patrolCost();
        updateThird({phase: 'patrol', notice: state.tide === 'joint'
          ? '她认得上次联署的分工，安排你查副闸，自己回查主闸。'
          : '她同意夜巡，但先写明两人各查哪一侧，避免一队独占另一队的记录。'}, 'side-gate');
      });
      bind('choose-hearing', () => {
        if (state.third?.phase !== 'follow' || state.filing !== 'evidence') return;
        updateThird({phase: 'hearing', notice: '潮尺读数、检修簿签发空白与刚才的复测都摆到桌上。薇拉认可记录：「险情要如实归档。撤离时，谁有权自己落闸？」'}, 'propose-academy');
      });
      bind('propose-academy', () => {
        if (state.third?.phase !== 'hearing') return;
        updateThird({phase: 'done', notice: '院方登记你的学院主责提案，并附上薇拉的保留意见。她同意复核读数，主张把紧急停闸权留给最先到场的渡口队。下一次复核由院方召集。'}, 'third-status');
      });
      bind('propose-local', () => {
        if (state.third?.phase !== 'hearing') return;
        updateThird({phase: 'done', notice: '你们联名申请让渡口队保有撤离停闸权，同时要把每次动作提交学院复核。学院登记试行安排，下次基层值班队可发起复验。'}, 'third-status');
      });
    }


    function route(mode) {
      const bridgeRound = state.stage === 'bridge';
      const main = mode === 'main';
      const linked = state.bridge === 'joint';
      if (bridgeRound && main) return {
        name: '独立过桥', cost: 2, crew: true,
        detail: '训练好的桥工修主锚。由你独立交付，留下资格试炼记录。'
      };
      if (bridgeRound) return {
        name: '请薇拉加签', cost: 1, crew: false,
        detail: '薇拉启备用碑，把你们两人的责任写进交接记录。'
      };
      if (main) return {
        name: '独立查验', cost: 1, crew: true,
        detail: '桥工稳住主闸，你单独测读、签发并承担复验责任。'
      };
      return {
        name: linked ? '沿用联署' : '与薇拉新签', cost: linked ? 1 : 2, crew: false,
        detail: linked
          ? '沿用送药时校过的接法，省下 1 份印料。你们一人守副闸，一人接备用碑，共负签发责任。'
          : '上轮留的是独立记录。这次联署要重新校接，耗 2 份印料。你们一人守副闸，一人接备用碑，共负签发责任。'
      };
    }

    function availability(selected) {
      if (selected.crew && !state.trained) return '需要先花 1 份印料训练桥工。';
      if (state.stock < selected.cost) return '当前印料不足。';
      return '';
    }

    function authorization() {
      if (state.filing === 'evidence') return state.tide === 'main'
        ? {button: '登记个人举证', result: '已提交个人举证申请。你的独立查验和两份证物已入听证案卷，可在复核中陈述。'}
        : {button: '登记共同举证', result: '已提交共同举证申请。两人的签名和两份证物已入听证案卷，院方会传唤你们共同陈述。'};
      return state.tide === 'main'
        ? {button: '登记独立复验', result: '你的桥工队获准明晨单独复验主闸。临时通行已登记，封存旧账仍可申请复核。'}
        : {button: '登记联合夜巡', result: '你和薇拉获准今晚共查副闸。两人通行均已登记，封存旧账仍可申请复核。'};
    }

    function render(focus) {
      if (replaying) return;
      const {stage, stock, trained, bridge, tide, preview, logChecked, filing, registered, notice} = state;
      const planning = stage === 'bridge' || stage === 'tide';
      get('job').textContent = state.third ? (state.third.phase === 'done' ? '三轮已归档' : '第三轮 · 破晓争签') : stage === 'done' ? '两轮已结案' : tide || stage === 'tide' ? '第二轮 · 潮闸查验' : '第一轮 · 送药过桥';
      get('stock').textContent = stock;
      get('worker').textContent = trained ? '已训练' : '未训练';
      get('handoff').textContent = bridge === 'main' ? '独立交付' : bridge === 'joint' ? '已有联署' : '待送药';
      get('outcome').textContent = notice;
      get('survey').hidden = stage !== 'arrival';
      get('routes').hidden = !planning;
      get('next').hidden = stage !== 'bridge-result';
      get('work').hidden = stage !== 'work';
      get('file').hidden = stage !== 'file';
      get('ledger').hidden = stage !== 'done';
      get('restart').hidden = stage === 'arrival';
      if (planning) {
        get('routes-title').textContent = stage === 'bridge' ? '选一条送药路线' : '同一座潮闸，本班由谁签？';
        get('train').hidden = trained;
        get('train').disabled = trained || stock < 1;
        for (const mode of ['main', 'joint']) {
          const selected = route(mode);
          const button = get(mode + '-route');
          button.textContent = '预览' + selected.name + ' · ' + selected.cost + ' 印料';
          button.className = preview === mode ? 'action' : '';
          button.setAttribute('aria-pressed', String(preview === mode));
        }
        const selected = preview ? route(preview) : null;
        const blocked = selected ? availability(selected) : '';
        get('sign').hidden = !selected;
        get('sign').disabled = !selected || Boolean(blocked);
        get('precondition').textContent = selected
          ? selected.detail + (blocked || '确认后会扣 ' + selected.cost + ' 份印料，剩 ' + (stock - selected.cost) + ' 份。')
          : '可以先比较路线。确认出勤才扣除路线费用。';
      }
      if (stage === 'work') get('work').textContent = tide === 'main'
        ? '派桥工稳住主闸，实测潮位'
        : '守住副闸，和薇拉交叉读潮尺';
      if (stage === 'file') {
        get('notes').textContent = logChecked
          ? '已记录潮尺实测和检修簿空白。失修原因待查，案卷保留两份原始材料。'
          : '已记录潮尺实测。院方托管箱里还有一份旧检修簿。';
        get('read-log').disabled = logChecked;
        get('file-full').disabled = !logChecked;
      }
      if (stage === 'done') {
        const permit = authorization();
        get('summary').textContent =
          (bridge === 'main' ? '第一轮独立送药' : '第一轮与薇拉联署送药') + '。' +
          (tide === 'main' ? '第二轮由你的桥工稳闸，独立签发' : '第二轮和薇拉共同稳闸、共同签发') + '。' +
          (filing === 'evidence' ? '完整证据已提交，旧渡口维护权暂缓重签。' : '险情已申报，旧账封存。') +
          '结余 ' + stock + ' 份印料。';
        get('use-permit').textContent = permit.button;
        get('use-permit').disabled = registered;
        get('permit').textContent = registered ? permit.result : '等待登记。';
      }
      renderThird();
      if (focus) get(focus).focus();
    }

    function inPlanning() {
      return state.stage === 'bridge' || state.stage === 'tide';
    }

    const moves = new Map();
    const storageKey = 'hp-rival-trial-v1';
    let history = [];
    let replaying = false;

    function apply(id) {
      const move = moves.get(id);
      if (!move) return false;
      const previous = JSON.stringify(state);
      move();
      return previous !== JSON.stringify(state);
    }

    function save() {
      try {
        if (history.length) localStorage.setItem(storageKey, JSON.stringify(history));
        else localStorage.removeItem(storageKey);
      } catch (_) {
        // Play remains available when storage is blocked.
      }
    }

    function bind(id, move) {
      moves.set(id, move);
      get(id).addEventListener('click', () => {
        if (!apply(id)) return;
        if (id.endsWith('-route') && history.at(-1)?.endsWith('-route')) history.pop();
        history.push(id);
        save();
      });
    }

    function restore() {
      replaying = true;
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (Array.isArray(saved) && saved.length <= 40 && saved.every(apply)) {
          history = saved;
          return;
        }
      } catch (_) {
        // Invalid history should never strand a player on a partial stage.
      } finally {
        replaying = false;
      }
      state = initial();
    }

    bind('survey', () => {
      if (state.stage !== 'arrival') return;
      state.stage = 'bridge';
      state.notice = '主锚可由桥工修复。你也可以接下薇拉的备用碑。两种方法都赶得上镇上的药。';
      render('main-route');
    });
    bind('train', () => {
      if (!inPlanning() || state.trained || state.stock < 1) return;
      state.stock -= 1;
      state.trained = true;
      state.notice = '桥工已完成一次稳锚训练。即使用备用碑，这次培养也会保留。';
      render('main-route');
    });
    for (const mode of ['main', 'joint']) {
      bind(mode + '-route', () => {
        if (!inPlanning()) return;
        state.preview = mode;
        render();
      });
    }
    bind('sign', () => {
      if (!inPlanning() || !state.preview) return;
      const mode = state.preview;
      const selected = route(mode);
      if (availability(selected)) return;
      state.stock -= selected.cost;
      state.preview = null;
      if (state.stage === 'bridge') {
        state.bridge = mode;
        state.stage = 'bridge-result';
        state.notice = mode === 'main'
          ? '药送到了。薇拉把你的独立记录别到案卷前面：「算你赢。这道渡口，我还要争回来。」'
          : '药送到了。她在自己的签名旁空出一格等你落笔，再把备用碑的接法抄进两人的案卷。';
        render('return');
        return;
      }
      state.tide = mode;
      state.stage = 'work';
      state.notice = mode === 'main'
        ? '薇拉带着自己的队转向副闸：「我验我的。谁先交齐记录，谁拿主签。」你的桥工等你指明固定主闸的位置。'
        : '薇拉把副闸交给你，自己去接备用碑。她抬头等你读数，这次错误会记在你们两人名下。';
      render('work');
    });
    bind('return', () => {
      if (state.stage !== 'bridge-result') return;
      state.stage = 'tide';
      state.stock += 1;
      state.notice = '次日退潮前，副闸开始回水。学院补发 1 份印料。薇拉先把备用碑扛进来：「老渡口是我家，重签维护权我一定争。想赢我就在闸门前赢，或者今天我们一起签。」';
      render('main-route');
    });
    bind('work', () => {
      if (state.stage !== 'work') return;
      state.stage = 'file';
      state.notice = '闸门稳住了。潮尺显示回水超过旧警戒线。值班员递来一把陶瓷钥匙，旧检修簿封存在旁边的托管箱里。';
      render('read-log');
    });
    bind('read-log', () => {
      if (state.stage !== 'file' || state.logChecked) return;
      state.logChecked = true;
      state.notice = '检修簿有一段签发空白，和实测一起提交可能让薇拉家乡的维护权延期。她看完合上簿子：「该写什么就写什么。别替我填那一格。」';
      render('file-full');
    });
    function submit(filing) {
      if (state.stage !== 'file' || (filing === 'evidence' && !state.logChecked)) return;
      state.filing = filing;
      state.stage = 'done';
      state.notice = filing === 'evidence'
        ? '学院收到实测和检修簿，先开听证。你可以凭此次签发登记举证。'
        : '学院收到真实潮位和应急处置结果，先发临时通行。旧账原件封存，待另一轮复核。';
      render('use-permit');
    }
    bind('file-urgent', () => submit('urgent'));
    bind('file-full', () => submit('evidence'));
    bind('use-permit', () => {
      if (state.stage !== 'done' || state.registered) return;
      state.registered = true;
      render('start-third');
    });
    get('restart').addEventListener('click', () => {
      state = initial();
      history = [];
      save();
      render('survey');
    });
    bindThird();
    restore();
    render();
  })();