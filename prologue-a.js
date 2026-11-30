(() => {
  "use strict";

  const emptyShot = "空厅和刚停下的雪";
  const materials = {
    light: {
      label: "排灯单上最后一盏灯",
      credit: "周宁 · 灯位测试",
      colleague: "周宁",
      setup: "周宁认出了你记下的灯位。那晚给台下留灯的是她。她带你照原来的排灯单重做了一次，同意你在公司试映里使用这段新录的亮灯镜头。",
      clip: "后台留下的一盏灯亮起",
      input: "排灯测试片段",
      result: {
        first: {
          text: "试映从工作台亮起开始。观众先看见有人还在忙，然后才看见已经散场的大厅。周宁把她标过的排灯图递给你。",
          carry: "周宁愿意一起试下一段。带回一张可再次使用的排灯图。",
        },
        last: {
          text: "大厅先静下来。最后一盏灯亮起时，几个人才注意到台边还有工位。周宁说，下次可以在散场后一起看实地灯位。",
          carry: "周宁留了一个散场后的勘灯时段。下次可以再用空厅现场。",
        },
      },
    },
    sound: {
      label: "回放里那句留灯提醒",
      credit: "林澈 · 授权补录",
      colleague: "林澈",
      setup: "音效组的林澈听你复述那句提醒，说那是后台的收尾口令。旧录音留在设备里，林澈另外录了一遍，允许你在这次试映里用。",
      clip: "听见林澈说「给后台留一盏」",
      input: "本人补录的提醒",
      result: {
        first: {
          text: "声音先响，观众循着它去找后台的人。看完片段，林澈说她可以帮你再录两种声音距离，下次试试让观众从更远的地方听见。",
          carry: "林澈愿意继续录音。下一段可用近处和远处两种补录。",
        },
        last: {
          text: "空厅先放了几秒，那句提醒才从幕后传来。有人看完问，刚刚是谁在说话。林澈在你的素材单上签了这个版本。",
          carry: "林澈授权保留这一版录音。下次可用带署名的素材回看此幕。",
        },
      },
    },
  };

  function initial() {
    return { step: "shuttle", cut: null, sawOfficial: false, sawWork: false, trace: null, order: null };
  }

  function action(id, label, detail) {
    return detail ? { id, label, detail } : { id, label };
  }

  function frame(stage, art, alt, caption, time, title, text, actions, facts = [], variant = "") {
    return { stage, art, alt, caption, time, title, text, actions, facts, variant };
  }

  function viewShuttle() {
    return frame(0, "a-bus", "年会班车开过亮着节庆灯的街道，普通公司同事坐在车厢里", "概念场景 · 年会班车", "18:02", "还是平常那辆班车", [
      "车开过几个熟悉的站。今天没人催你回消息，群里都在问几点抽奖。你把玻璃上的雾擦开一小块，看见会场门口挂了灯。",
      "你在一家幻境公司上班。今天借同事的充电线还在外套里，等下找个机会还。",
    ], [action("get-off", "在会场门口下车")]);
  }

  function viewCollision(state) {
    if (state.step === "collision") {
      return frame(1, "a-coin", "年会入口的路灯下，一枚旧硬币落在被脚步踩湿的地面上", "概念场景 · 会场外", "18:17", "有人撞了一下你的肩", [
        "「抱歉。」你回头时，只瞥见灰外套和一只空着的手。",
        "硬币在地上转了两圈，沿着一条浅浅的接缝倒下。摸起来比外面的空气暖。那人已经走过了排队的人群。",
      ], [action("pick-up", "捡起来，叫住那个人")]);
    }
    return frame(1, "a-coin", "年会入口的路灯下，一枚旧硬币落在被脚步踩湿的地面上", "概念场景 · 会场外", "18:18", "你找不到要还给谁", [
      "你朝进门的人看了一圈。保安问是在找同事吗，你说可能也不是。",
      "你把硬币揣进口袋。有人喊拍合影，你就在最后一排找了个空位。",
    ], [action("enter-gala", "跟着同事进场")], [["口袋里", "一枚找不到主人的旧硬币"]]);
  }

  function viewGala(state) {
    if (state.step === "speech") {
      return frame(2, "a-gala", "节庆布置的公司年会，台上正在讲话，坐席旁有一台旧试映机", "概念场景 · 幻境公司的年会", "19:04", "老板开始说今年", [
        "老板翻到下一页，还是那句「谢谢在座的每一位」。你把没拆的抽奖券移到杯垫下面。去年好像也是这一句。",
        "年终片结束时，台边一台旧试映机还亮着。它的检片槽和你兜里那枚硬币大小一样。槽边的小牌写着「观众版」「工位记录」。",
      ], [action("try-rack", "到台边试试把硬币放进检片槽")]);
    }

    const actions = [
      action("official", "听观众版", "台前成片 · 同一段八秒"),
      action("work", "听工位记录", "本机检片 · 同一段八秒"),
    ];
    const compared = state.sawOfficial && state.sawWork;
    actions.push(
      { id: "take-light", label: "记下灯位，明天问一问", disabled: !compared },
      { id: "take-sound", label: "记住那句提醒，明天问一问", disabled: !compared },
    );
    const tracks = {
      official: ["雪落在空厅。字幕上是老板刚讲过的那句感谢，后面几秒只听得见音乐。"],
      work: ["音乐从监听里退开，最后几秒听见有人说「给后台留一盏，我还在里面」。你认出了会场门口那个人的声音。灯位号在这台机器上闪了一下。"],
    };
    const facts = [
      ["回放", state.cut === "work" ? "工位记录" : state.cut === "official" ? "观众版" : "待听"],
      ["查验范围", "只在配套试映机上查阅"],
      ["已听", `${Number(state.sawOfficial) + Number(state.sawWork)} / 2 条声轨`],
    ];
    return frame(2, "a-gala", "公司年会的舞台与后台旧试映机构成两个观看位置", "概念场景 · 留在本机的工位记录", "19:09", "同一段八秒", [
      "硬币落进槽里，机器亮起。你可以在这台机器上切换同一段年终片的两份记录。",
      ...(tracks[state.cut] || ["先听两份，再决定明天凭哪条线索找人。你把硬币取出来时，想起还要去值班台登记。"]),
    ], actions, facts, state.cut || "");
  }

  function scheduleFacts(state, material) {
    const first = state.order === "first" ? material.clip : emptyShot;
    const last = state.order === "first" ? emptyShot : material.clip;
    return [[ "00–04 秒", first ], [ "04–08 秒", last ], ["素材署名", material.credit]];
  }

  function storyboard(state, material) {
    const empty = { art: "a-gala", label: emptyShot, effect: "empty" };
    const recorded = {
      art: "a-projection",
      label: material.clip,
      effect: state.trace,
    };
    return state.order === "first" ? [recorded, empty] : [empty, recorded];
  }

  function viewProjection(state) {
    const material = materials[state.trace];
    const alt = "幻境公司的试映间，员工围在小型投影机旁看刚剪过的短片";
    const caption = "概念场景 · 公司试映间";
    if (state.step === "result") {
      const result = material.result[state.order];
      const shot = frame(3, "a-projection", alt, caption, "次日 · 18:25", "你签了自己的名字", [
        result.text,
        "散场前，值班同事给你发消息，说拾得的硬币已经有人来取。你今天做的八秒留在自己名下。",
      ], [], [
        ...scheduleFacts(state, material),
        ["下次能用", result.carry],
      ], `cut-${state.trace}-${state.order}`);
      return { ...shot, storyboard: storyboard(state, material) };
    }
    if (state.step === "preview") {
      const shot = frame(3, "a-projection", alt, caption, "次日 · 18:19", "预演这八秒", [
        state.order === "first"
          ? "观众会先遇到后台的细节，再看见空厅。开头那四秒决定他们在画面里找什么。"
          : "观众先以为演出已经结束，末尾才注意到有人留下过声音或灯光。",
        "这是一次部门内的试映。按素材单上的授权放映，或把两段调换再看。",
      ], [
        action("screen", "署上名字并开始试映"),
        action("revise", "回编辑台调整顺序"),
      ], scheduleFacts(state, material), `cut-${state.trace}-${state.order}`);
      return { ...shot, storyboard: storyboard(state, material) };
    }
    if (state.step === "arrange") {
      return frame(3, "a-projection", alt, caption, "次日 · 18:13", "安排两段素材的顺序", [
        "试映台空着八秒。空厅镜头加上同事刚同意使用的片段，可以各占四秒。",
        state.order === "first"
          ? "你把获准的片段放到了开头。"
          : state.order === "last" ? "你把获准的片段放到了末尾。" : "选你想让观众先看见的那一段。",
      ], [
        action("first", "先放同事的片段"),
        action("last", "先放空厅镜头"),
        { id: "preview", label: "预演当前剪法", disabled: state.order === null },
      ], state.order ? scheduleFacts(state, material) : [["可用镜头", emptyShot], ["同事许可", material.input]],
      `cut-${state.trace}-arrange`);
    }
    return frame(3, "a-projection", alt, caption, "次日 · 18:07", "你把硬币送回值班台", [
      "值班同事认出了旧制试映凭证，收下硬币，给你留了一张拾得回执。你顺便问起昨晚记住的那件事。",
      material.setup,
      "你本来要赶班车。看了一眼时刻表，还能留下来做一次八秒的试映。",
    ], [action("arrange", "借一下公司的试映台")], [
      ["带来的线索", material.label],
      ["愿意合作的人", material.colleague],
      ["获准使用", material.input],
    ], `cut-${state.trace}-arrange`);
  }

  function view(state) {
    switch (state.step) {
      case "shuttle":
        return viewShuttle();
      case "collision":
      case "outside":
        return viewCollision(state);
      case "speech":
      case "compare":
        return viewGala(state);
      default:
        return viewProjection(state);
    }
  }

  function advance(state, id) {
    const available = view(state).actions.some(action => action.id === id && !action.disabled);
    if (!available) return state;

    switch (id) {
      case "get-off":
        return { ...state, step: "collision" };
      case "pick-up":
        return { ...state, step: "outside" };
      case "enter-gala":
        return { ...state, step: "speech" };
      case "try-rack":
        return { ...state, step: "compare" };
      case "official":
        return { ...state, cut: "official", sawOfficial: true };
      case "work":
        return { ...state, cut: "work", sawWork: true };
      case "take-light":
      case "take-sound":
        return { ...state, step: "return", trace: id === "take-light" ? "light" : "sound" };
      case "arrange":
      case "revise":
        return { ...state, step: "arrange" };
      case "first":
      case "last":
        return { ...state, order: id };
      case "preview":
        return { ...state, step: "preview" };
      case "screen":
        return { ...state, step: "result" };
      default:
        return state;
    }
  }

  window.hpPrologues ??= {};
  window.hpPrologues.a = { initial, view, advance };
})();
