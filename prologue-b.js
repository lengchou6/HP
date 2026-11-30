(() => {
  const art = {
    estate: {
      art: "b-estate",
      alt: "雪夜电车窗外的石砌庄园，门前积着新雪",
      caption: "长明之城 · 去自己家的末班车"
    },
    platform: {
      art: "b-platform",
      alt: "雪站站台边的羽灯与照看旧灯的卢西恩",
      caption: "雪站 · 夜班羽灯"
    },
    rooms: {
      art: "b-rooms",
      alt: "庄园里尚待启用的工作台、木柜和厨房",
      caption: "庄园 · 留给今夜的房间"
    }
  };

  const jobs = {
    calibration: {
      title: "梅芙在工作台上摆开校验片",
      art: "rooms",
      variant: "cold",
      action: "装上三枚校验片，启动工作台",
      text: [
        "「我能教你做。验收那一栏让我自己签。」梅芙把笔放在工作台外沿，留出你能伸手的地方。",
        "你拥有庄园工作台的使用权。梅芙有设备校验资格，这份验收由她署名。"
      ],
      reward: "工作台验收签注 · 可接器具校验",
      room: "校验工作台",
      ledger: "带编号的校验回执"
    },
    branch: {
      title: "卢西恩把纸图铺在老灯座上",
      art: "platform",
      variant: "cold",
      action: "对照纸图，接通东侧备用灯座",
      text: [
        "他用拇指按着纸角。「这个灯座接上以后，东线这段就能照常交班。我的名字按刚才说的写。」",
        "你和卢西恩做现场维护。站方值班人核对路测并签发复用许可。"
      ],
      reward: "北线支线图 · 开庄园旧设备间",
      room: "旧设备间",
      ledger: "本名工单和站方复用许可"
    },
    home: {
      title: "最先恢复运转的是你自己的房间",
      art: "rooms",
      variant: "cold",
      action: "打开旧风阀，把备用暖芯移到厨房",
      text: [
        "你把早班留给自己，循房契附页找到一枚备用暖芯。打开风阀以后，这间屋终于能慢慢暖到桌边。",
        "房契包含住用和日常修整权限。这一早班记在庄园自己的账簿。"
      ],
      reward: "暖屋改造记录 · 可启用厨房",
      room: "厨房",
      ledger: "庄园自修记录"
    }
  };

  const initial = () => ({
    scene: "keys",
    warmthFor: null,
    job: null,
    eveningUse: null
  });

  function view(state) {
    switch (state.scene) {
      case "keys":
        return {
          ...art.estate, time: "19:48", stage: 0, variant: "cold",
          title: "最后一班车能送你到自己家吗",
          text: [
            "冬夜庆典刚散场，电车里还挤着戴纸冠的人。你揣着一把钥匙、一张房契附页，和交房时领的一枚入住暖芯。",
            "房子归你使用，设备还等着修。你今晚最想做的事是找一间暖房坐下来。"
          ],
          facts: [["随身", "庄园钥匙 · 入住暖芯"], ["目的地", "北线末站"]],
          actions: [{id: "board", label: "拿好钥匙，搭末班电车"}]
        };
      case "platform":
        return {
          ...art.platform, time: "20:00", stage: 1, variant: "cold",
          title: "雪站的备用羽灯灭了",
          text: [
            "电车在雪站停了。外廊能挡雪，室内候车室的备用羽灯还需要一枚暖芯。你拿起自己的入住暖芯，问能不能接在这盏灯上。",
            "修灯的人叫卢西恩。他看了眼你的暖芯，让你扶稳灯座，自己去松外扣。「沿槽推到底。等它亮稳再松手。」"
          ],
          facts: [["随身", "庄园钥匙"], ["羽灯", "检查到接驳槽旧扣松脱"]],
          actions: [{id: "steady", label: "扶稳内环，把灯芯推回导槽"}]
        };
      case "repair":
        return {
          ...art.platform, time: "20:03", stage: 1, variant: "cold",
          title: "掌心的羽灯芯开始回暖",
          text: [
            "卢西恩合上外扣。你数到第三下，手指下面的微光稳住了。你的暖芯和这座灯匹配，接在庄园的灯座上也能用。",
            "芯里存着今晚可用的一小时。站长还在等迟到的人，你家的工作台也需要启动。"
          ],
          facts: [["修复", "内环已稳，外扣已合"], ["暖芯", "可用 1 小时"]],
          actions: [{id: "remove", label: "取出暖芯，和站长核对两个灯座"}]
        };
      case "allocate":
        return {
          ...art.platform, time: "20:06", stage: 2, variant: "cold",
          title: "一枚暖芯，两盏灯",
          text: [
            "灯座靠这一小时供应暖气和工位。雪站可以开室内候车室，庄园可以起动你的工作台。",
            "站长负责登记公共用灯。用在家里，由你决定这一个钟点留给哪一间房。"
          ],
          facts: [["可用暖芯", "1 小时"], ["庄园工作台", "待启用"], ["雪站候车室", "待供暖"]],
          actions: [
            {id: "light-manor", label: "带暖芯回庄园", detail: "灯亮后起动工作台，明早可请梅芙校验。"},
            {id: "light-station", label: "把暖芯装进雪站羽灯", detail: "打开候车室。签过的交班记录能换明早一张站务工单。"}
          ]
        };
      case "night-result":
        if (state.warmthFor === "manor") {
          return {
            ...art.rooms, time: "20:18", stage: 2, variant: "workbench-warm",
            title: "你开了自己家第一盏灯",
            text: [
              "门锁转了两圈。暖芯推入以后，工作台下的银线逐段亮起来。你把电车票和钥匙放在桌角。",
              "旧工台有了初次启动记录。梅芙回消息说，早班可以来一趟，请你留出台面和签名栏。"
            ],
            facts: [["暖芯去处", "庄园 · 工作台已启动"], ["可接早班", "梅芙的器具校验"], ["候车", "雪站外廊"]],
            actions: [{id: "morning", label: "把启动记录带到第二天"}]
          };
        }
        return {
          ...art.platform, time: "20:09", stage: 2, variant: "station-warm",
          title: "站长把候车室的门重新打开",
          text: [
            "你推上暖芯，灯线沿地砖亮到玻璃门。刚从支路赶来的一位乘客收了伞，在门内抖掉肩上的雪。",
            "站长给你联单，卢西恩在自己一栏写了本名。「明早我能带你走旧支线。九点过后我另有事。」"
          ],
          facts: [["暖芯去处", "雪站 · 候车室供暖 1 小时"], ["收到", "两人署名的交班联单"], ["庄园工作台", "待启用"]],
          actions: [{id: "morning", label: "揣着交班联单回庄园"}]
        };
      case "morning": {
        const manor = state.warmthFor === "manor";
        return {
          ...art.rooms, time: "次日 08:00", stage: 3, variant: "cold",
          title: "早班只能安排一件事",
          text: [
            manor ? "你拿着昨晚的启动记录打开工单。梅芙九点后去学院，今晚回不来。" : "你把交班联单摊在桌上。站上给了一个早班，卢西恩九点就得交接给下一班人。",
            "你也可以放下工单，利用这个钟点打开庄园的旧暖气阀。"
          ],
          facts: [["早班", "08:00—09:00 · 一格"], ["昨晚留下", manor ? "工作台启动记录" : "雪站交班联单"]],
          actions: [
            manor ? {id: "calibration", label: "和梅芙做工作台校验", detail: "消耗早班。开放器具校验委托，验收由梅芙签字。"} :
              {id: "branch", label: "和卢西恩走一趟北线旧灯座", detail: "消耗早班。带回支线图和可查的本名工单。"},
            {id: "home", label: "留在庄园修厨房", detail: "消耗早班。接通自家的旧暖气，留好一枚备用暖芯。"}
          ]
        };
      }
      case "work": {
        const job = jobs[state.job];
        return {
          ...art[job.art], time: "次日 08:30", stage: 3, variant: job.variant,
          title: job.title,
          text: job.text,
          facts: [["早班", "已排定"], ["预期验收", job.reward]],
          actions: [{id: "finish-work", label: job.action}]
        };
      }
      case "evening": {
        const job = jobs[state.job];
        return {
          ...art.rooms, time: "次日 18:00", stage: 3, variant: job.room === "厨房" ? "kitchen-warm" : "workbench-warm",
          title: job.room + "亮起来了",
          text: [
            state.job === "calibration" ? "你用校验费领了一枚新暖芯。梅芙把回执压在工作台尺下，以后这里可以接器具校验。" :
              state.job === "branch" ? "站长结给你一枚新暖芯。你随支线图找到庄园里那间旧设备间，接通以后，台边的灯亮了。" :
                "暖气第一次走到桌下。你把找到的备用暖芯放在茶壶旁。以后收工时可以先留一处亮着。",
            "账上余一小时。你想过邀卢西恩来喝茶。早上的工单已经结清，是否来由他另答。"
          ],
          facts: [["可用房间", job.room], ["回流", job.reward], ["晚间可用", "1 小时"]],
          actions: [
            {id: "tea", label: "预留一小时，给卢西恩发私人茶约", detail: "这段留给厨房，晚单另排。"},
            {id: "keep-hour", label: "把一小时留给下一张晚单", detail: "保留夜间用量，照常开放后续工作。"}
          ]
        };
      }
      case "done": {
        const job = jobs[state.job];
        const tea = state.eveningUse === "tea";
        return {
          ...art.rooms, time: "次日 21:00", stage: 3,
          variant: tea ? "kitchen-warm" : "cold",
          title: tea ? "他敲门时已经过了上班的钟点" : "你把暖芯装回抽屉",
          text: [
            tea ? "卢西恩回了一句「九点可以」。敲门时，他手里提了一袋面包，里面还有余温。你拉开桌下那把空椅子。" :
              "你把今天的回执归档，留着这一小时给下一张晚单。卢西恩把自己的签名写回站上的交接簿，来说下回见。",
            tea ? "夜里的这一小时在家庭账上。早班的许可、署名和回执已经各归各位。" :
              "家里有一处已经修好的房间。下一次有人来约工作，你手上有一小时能用。"
          ],
          facts: [["已开放", job.room], ["留档", job.ledger], ["夜间用量", tea ? "厨房茶约 · 1 小时" : "可派下一晚 · 1 小时"]],
          actions: []
        };
      }
    }
  }

  function advance(state, id) {
    if (!view(state).actions.some(action => action.id === id && !action.disabled)) return state;
    switch (id) {
      case "board":
        return {...state, scene: "platform"};
      case "steady":
        return {...state, scene: "repair"};
      case "remove":
        return {...state, scene: "allocate"};
      case "light-manor":
      case "light-station":
        return {...state, scene: "night-result", warmthFor: id === "light-manor" ? "manor" : "station"};
      case "morning":
        return {...state, scene: "morning"};
      case "calibration":
      case "branch":
      case "home":
        return {...state, scene: "work", job: id};
      case "finish-work":
        return {...state, scene: "evening"};
      case "tea":
      case "keep-hour":
        return {...state, scene: "done", eveningUse: id};
    }
    return state;
  }

  window.hpPrologues ??= {};
  window.hpPrologues.b = {initial, view, advance};
})();