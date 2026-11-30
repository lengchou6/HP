(() => {
  "use strict";

  const width = 5;
  const height = 4;
  const tiles = [
    ["rail","北线起点"], ["rail","北线接点"], ["lamp","北侧灯座"], ["rail","顶梁接点"], ["sound","出口扬声座"],
    ["source","许可电源"], ["rail","检修接点"], ["walk","车内"], ["walk","车内"], ["relay","旧分时继电器"],
    ["rail","南线起点"], ["door","车门"], ["walk","站台过道"], ["seat","长椅"], ["exit","换乘口"],
    ["rail","南线转角"], ["lamp","车门灯座"], ["rail","南线接点"], ["sound","长椅扬声座"], ["rail","南线末端"],
  ];
  const board = tiles.map(([kind,label], id) => ({ id, row: Math.floor(id / width), col: id % width, kind, label }));
  const railKinds = new Set(["rail", "lamp", "sound"]);
  const tools = [
    { id:"wire", label:"接线", detail:"在相邻线槽铺线。再次点击收回。" },
    { id:"lamp", label:"放幻灯", detail:"放入任一灯座，自带一节短线。" },
    { id:"sound", label:"放声筒", detail:"放入任一扬声座，自带一节短线。" },
    { id:"erase", label:"拆除", detail:"取下术具并收回本格线段。" },
  ];
  const colleagues = {
    light: { name:"周宁", trade:"灯位", device:"lamp", terms:"灯图要留可编辑源档，现场保留我的熄灯开关。", motive:"她画过的接线图在交班后常被覆盖。她想用这间工房试出一份下一班人能照着检修的图。" },
    sound: { name:"林澈", trade:"声音", device:"sound", terms:"给我一条能单独关的人声线路，外放要再找我确认。", motive:"她有一段为末班乘客录的低声报站，总被公司宣传片的配乐盖过去。她想在自己的声道里试试，有人能不能只凭这句话找到位置。" },
  };
  const starters = {
    "light-first": {
      reward:"周宁的排灯图先铺好两格北线", reason:"八秒样片里，灯先亮的时候，有观众问是谁还在干活。周宁想试试光能不能自己把人领到门边。她照排灯图先给你铺了两格。", wiring:[0,1], lamps:[], sounds:[], extraCable:0,
      nearFar:false,
    },
    "light-last": {
      reward:"散场后勘灯，提前借到已校过的车门灯座", reason:"最后亮起的那盏灯，让观众看见了台边原本没人理会的工位。散场后周宁带你量了车门台阶。她想做一盏能照清脚下、也让人敢在门边停留的灯。", wiring:[10,15,16], lamps:[16], sounds:[], extraCable:0,
      nearFar:false,
    },
    "sound-first": {
      reward:"林澈的远近补录让北侧声筒也能覆盖长椅", reason:"那句提醒一开场，试映的人就循声转头。林澈想试试声音放轻一点时，隔着几步的人会不会停下来听。她为工房各录了一条远声和近声。", wiring:[], lamps:[], sounds:[], extraCable:0,
      nearFar:true,
    },
    "sound-last": {
      reward:"带签名的取用单换到两段备用线", reason:"片尾那句提醒一落，有人回头问是谁在说话。林澈希望这次说话的人也能在片尾找到自己的名字。她签了参考取用单，和你一起去借备用线。", wiring:[], lamps:[], sounds:[], extraCable:2,
      nearFar:false,
    },
  };

  function initial(trace = "light", order = "first") {
    trace = trace === "sound" ? "sound" : "light";
    order = order === "last" ? "last" : "first";
    const starter = starters[trace + "-" + order];
    return {
      stage:"build", trace, order, night:1, tool:"wire",
      wiring:[...starter.wiring], lamps:[...starter.lamps], sounds:[...starter.sounds],
      credit:false, scope:false, relayRead:false,
      cues:{lamp:0,sound:0}, report:null, outcome:null,
      feedback:"先把今晚借来的术具接通，跑一次单项校验。",
    };
  }

  function partner(state) {
    return colleagues[state.trace === "light" ? "sound" : "light"];
  }

  function cableLimit(state) {
    return 8 + (state.night === 2 ? 2 : 0) + starters[state.trace + "-" + state.order].extraCable;
  }

  function reached(wiring) {
    const connected = [5];
    for (let cursor = 0; cursor < connected.length; cursor++) {
      const origin = board[connected[cursor]];
      for (const id of wiring) {
        const tile = board[id];
        if (!connected.includes(id) && Math.abs(tile.col - origin.col) + Math.abs(tile.row - origin.row) === 1) {
          connected.push(id);
        }
      }
    }
    return connected;
  }

  function canEdit(state) {
    return state.stage === "build" || state.stage === "night2";
  }

  function labelDevice(kind) {
    return kind === "lamp" ? "幻灯" : "声筒";
  }

  function command(id, label, disabled = false, detail = "") {
    return { id, label, disabled, detail };
  }

  function commands(state) {
    if (state.stage === "done") return [];
    if (state.stage === "crew") return [command("night2","接过第二晚的工位钥匙")];
    if (state.stage === "build") {
      const name = partner(state).name;
      return [
        command("test","按下单路校验"),
        command("credit",state.credit ? "✓ 新素材留有作者和原档" : "在制作单记下作者与原档"),
        command("scope",state.scope ? "✓ 外放与转交需作者另签" : "限定使用范围，保留撤回开关"),
        command("invite","请" + name + "加入",!(state.report?.ok && state.credit && state.scope),partner(state).terms),
      ];
    }
    return [
      command("inspect",state.relayRead ? "已读旧继电器工位签" : "翻开旧继电器上的工位签",state.relayRead),
      command("test","放两拍，看看观众怎么走"),
      command("launch","开放六座独立试映",!state.report?.ok,"上线前使用最近一次走台检查。"),
    ];
  }

  function update(state, changes, feedback) {
    return { ...state, ...changes, feedback };
  }

  function updateTile(state, id) {
    if (!Number.isInteger(id) || !railKinds.has(board[id]?.kind) || !canEdit(state)) return state;
    const tile = board[id];
    const { tool } = state;
    const alreadyWired = state.wiring.includes(id);
    const hasLamp = state.lamps.includes(id);
    const hasSound = state.sounds.includes(id);
    if (tool === "erase" || (tool === "wire" && alreadyWired)) {
      if (!alreadyWired && !hasLamp && !hasSound) return state;
      if (tool === "wire" && (hasLamp || hasSound)) return update(state,{},"线段压在术具下。用拆除工具，或把术具移走。");
      return update(state,{
        wiring:state.wiring.filter(cell => cell !== id),
        lamps:state.lamps.filter(cell => cell !== id),
        sounds:state.sounds.filter(cell => cell !== id),
        report:null,
      },"收回这格的材料，走台记录清空。");
    }
    if (tool !== "wire" && tile.kind !== tool) return update(state,{},"找一个对应的灯座或扬声座，再放术具。");
    if ((tool === "lamp" && hasLamp) || (tool === "sound" && hasSound)) return state;
    if (!alreadyWired && state.wiring.length >= cableLimit(state)) return update(state,{},"线段用完。先拆掉绕远或没有接通的线段。");
    const changes = { wiring:alreadyWired ? state.wiring : [...state.wiring,id], report:null };
    if (tool === "lamp") changes.lamps = [id];
    if (tool === "sound") changes.sounds = [id];
    return update(state,changes,tool === "wire" ? "线段已铺好。连到电源才会亮。" : "术具已落位。先连到电源，再试一拍。");
  }

  function showVisitors(commuter, late, toA, toB, labelA, labelB) {
    return [
      { id:"commuter", name:"换乘人", from:commuter, to:toA, label:labelA },
      { id:"late", name:"晚班客", from:late, to:toB, label:labelB },
    ];
  }

  function firstTest(state) {
    const main = colleagues[state.trace].device;
    const cell = (main === "lamp" ? state.lamps : state.sounds)[0];
    const ok = reached(state.wiring).includes(cell);
    const summary = ok
      ? labelDevice(main) + "能单独工作。用两条记录约好合作，再请" + partner(state).name + "来。"
      : "没收到" + labelDevice(main) + "信号。把线段从左侧许可电源接到术具所在的格子。";
    const report = { ok, summary, name:"单路校验", beats:[{ beat:0, effects:ok ? [{ kind:main,cell }] : [], visitors:[] }] };
    return update(state,{ report },summary);
  }

  function rehearsal(state) {
    const lit = reached(state.wiring);
    const lamp = state.lamps[0];
    const sound = state.sounds[0];
    const lampReady = lit.includes(lamp);
    const soundReady = lit.includes(sound);
    const transfer = lamp === 2 && sound === 4 && state.cues.lamp === 0 && state.cues.sound === 1;
    const linger = lamp === 16 && sound === 18 && state.cues.sound === 0 && state.cues.lamp === 1;
    let commuter = 11;
    let late = 11;
    const beats = [0,1].map(beat => {
      const effects = [];
      if (lampReady && state.cues.lamp === beat) effects.push({kind:"lamp",cell:lamp});
      if (soundReady && state.cues.sound === beat) effects.push({kind:"sound",cell:sound});
      if (effects.length === 2) return {
        beat, effects:[], overload:true,
        visitors:showVisitors(commuter,late,commuter,late,"继电器过载保护，原地停下","灯和声同时落空"),
      };
      let nextA = commuter;
      let nextB = late;
      let labelA = "等下一处提示";
      let labelB = "还在车门边";
      if (effects[0]?.kind === "lamp") {
        nextA = lamp === 2 && commuter === 11 ? 12 : commuter;
        nextB = lamp === 16 ? (late === 13 ? 13 : 12) : late;
        labelA = lamp === 2 ? "循灯找到站台入口" : "回身看见原来的车门";
        labelB = lamp === 16 ? "门灯亮稳，可以在原地等" : "知道过道在哪";
      }
      if (effects[0]?.kind === "sound") {
        nextA = sound === 4 && commuter === 12 ? 14 : (sound === 18 && commuter === 11 ? 12 : commuter);
        nextB = sound === 18 ? 13 : (starters[state.trace + "-" + state.order].nearFar ? 13 : late);
        labelA = nextA === 14 ? "听见放行，从换乘口出去" : "听到声音，从车门探出一步";
        labelB = nextB === 13 ? "听清提示，在长椅坐下" : "声音落在远处，先等一班";
      }
      const visitors = showVisitors(commuter,late,nextA,nextB,labelA,labelB);
      commuter = nextA;
      late = nextB;
      return { beat, effects, visitors };
    });
    const ready = state.relayRead && lampReady && soundReady;
    const ok = ready && (transfer || linger);
    const name = transfer ? "换乘版 · 把人送到出口" : linger ? "停留版 · 给夜归的人留位置" : "未定稿";
    let summary;
    if (!lampReady || !soundReady) summary = "有一件术具没有通电。沿亮起的线检查断点，或掉头重新布线。";
    else if (beats.some(beat => beat.overload)) summary = "同一拍要用 4 格功率，柜里只许 3 格。把灯和声拆在前后两拍。";
    else if (!state.relayRead) summary = "先看继电器的工位签，把两路按可交接的顺序登记。";
    else if (!ok) summary = "人有反应，提示还没接上。北线先照过道再报换乘。南线先报等候，再把车门灯接回来。";
    else summary = transfer ? "换乘人先看见过道，再听见放行，确实走到了出口。" : "晚班客先跟着声音坐下。后亮的门灯告诉他可以安心等。";
    return update(state,{ report:{ ok,summary,beats,name,ending: ok ? (transfer ? "transfer" : "linger") : null } },summary);
  }

  function advance(state, action) {
    if (!action || state.stage === "done") return state;
    const { type,id,beat } = action;
    if (type === "tile") return updateTile(state,id);
    if (type === "tool" && canEdit(state)) {
      if (!tools.some(tool => tool.id === id)) return state;
      if (state.night === 1 && ["lamp","sound"].includes(id) && id !== colleagues[state.trace].device) {
        return update(state,{},partner(state).name + "还没有把第二件术具带来。");
      }
      return id === state.tool ? state : update(state,{ tool:id },tools.find(tool => tool.id === id).detail);
    }
    if (type === "cue" && state.stage === "night2" && state.relayRead) {
      if (!["lamp","sound"].includes(id) || ![0,1].includes(beat) || state.cues[id] === beat) return state;
      return update(state,{ cues:{ ...state.cues,[id]:beat },report:null },labelDevice(id) + "已安排在第 " + (beat + 1) + " 拍。");
    }
    if (type !== "command") return state;
    if (id === "clear" && canEdit(state)) {
      return update(state,{ wiring:[],lamps:[],sounds:[],report:null },"已经收回所有术具和线段。");
    }
    if (!commands(state).some(action => action.id === id && !action.disabled)) return state;
    switch (id) {
      case "credit":
        return update(state,{ credit:!state.credit },state.credit ? "制作单取消签名。" : "新做的灯样与新录的人声各有自己的署名，原档交回作者。");
      case "scope":
        return update(state,{ scope:!state.scope },state.scope ? "使用约定撤下。" : "本次只给在场六人放映。旧年终片始终留在原设备，参与者可切断自己的线路。");
      case "test":
        return state.night === 1 ? firstTest(state) : rehearsal(state);
      case "invite":
        return update(state,{ stage:"crew",report:null },partner(state).name + "确认了校验和制作单，同意带第二件术具来。");
      case "night2":
        return update(state,{ stage:"night2",night:2,report:null,tool:"wire" },"现在有两件术具。先查旧继电器，再让它们分拍运行。");
      case "inspect":
        return update(state,{ relayRead:true,report:null },"工位签上写着「先让人知道往哪去，灯和话分两拍」。签背有半月形的压痕，你在年会旧试映机的检片槽上也见过。");
      case "launch": {
        const transfer = state.report.ending === "transfer";
        const outcome = {
          name:state.report.name, ending:state.report.ending,
          audience:transfer ? "六位观众都看懂了换乘路线，社区小剧场想借用一晚。" : "有人在长椅上把片尾看完，晚班社群约了一场收工后的放映。",
          reward:transfer ? "社区剧场 · 一个晚场时段" : "晚班社群 · 一场收工后放映",
        };
        return update(state,{ stage:"done",outcome },outcome.audience);
      }
      default:
        return state;
    }
  }

  function view(state) {
    const starter = starters[state.trace + "-" + state.order];
    const first = colleagues[state.trace];
    const second = partner(state);
    const base = {
      ...state, width,height,board,powered:reached(state.wiring), starter:starter.reward,
      tools:tools.map(tool => ({ ...tool, disabled:!canEdit(state) || (state.night === 1 && ["lamp","sound"].includes(tool.id) && tool.id !== first.device) })),
      commands:commands(state), cableLimit:cableLimit(state), cableLeft:cableLimit(state) - state.wiring.length,
      devices:{ lamp:"幻灯 · 每拍 2 格功率", sound:"声筒 · 每拍 2 格功率" },
      crew:[
        { name:first.name, trade:first.trade, status:"带来首晚的设备", terms:first.terms },
        { name:second.name, trade:second.trade, status:state.stage === "build" ? "等校验与制作单" : "已加入，第二晚一起走台", terms:second.terms },
      ],
      clock:state.night === 1 ? "第一晚 · 单路校验" : "第二晚 · 公开试映前",
      facts:[["许可电源","每拍上限 3 格功率"],["线段",state.wiring.length + " / " + cableLimit(state)],["首映", "到场六人 · 外发另签"]],
    };
    if (state.stage === "build") return {
      ...base, title:"借来的这间房，今晚要通一次电",
      text:[
        "八秒样片换到两晚空置工房。你想做《末班车开门以后》，让观众亲自走过那四步，再决定赶去换乘还是坐一会儿。",
        starter.reason,
        "今晚先接通" + first.name + "借来的术具。拿到单路校验结果和新素材合作单，就可以找" + second.name + "试第二路。旧年终片和原始工位录音继续留在原机。",
      ],
    };
    if (state.stage === "crew") return {
      ...base, title:second.name + "把明晚的工位给你留了",
      text:[
        second.name + "自己按了一次断路开关。制作单上写着「" + second.terms + "」",
        second.motive,
        "两份新素材锁了署名。管理员收下校验记录，借你两段新线，让你把工房用到明晚。",
      ],
    };
    if (state.stage === "night2") return {
      ...base, title:"灯和声音得在不同的拍子里接上",
      text:[
        "上电前，看清灯座和扬声座朝向哪里。你可以做一版让赶车的人找到出口，也可以做一版给夜归的人留下等候的位置。",
        state.relayRead ? "签角写着「先照台阶，再报换乘。有人等车，先报留座，再暖门边。」你把它当作走台提示，另拍下背面的压痕和旧工位号。两拍错开，观众也不会同时找两个方向。" : "有人用这只继电器做过一样的事，签还夹在检修盒背面。",
      ],
    };
    return {
      ...base, title:"《末班车开门以后》第一次独立试映",
      text:[
        state.outcome.audience,
        "墙上贴着你、周宁和林澈的制作署名。来试映的老站务员看见你用两拍，翻出一份开放查阅的夜班候车室维修单。经手栏是旧工位签上同一个编号。单页边还有卢米纳剪报的链接。回顾短片借用了这个站台的画面，片头那位主持署名「长明者」。你把单页和图纸收进同一个夹子。",
      ],
    };
  }

  window.hpStudioModel = { width,height,board,tools,initial,advance,view };
})();
