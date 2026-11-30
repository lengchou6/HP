(() => {
  "use strict";

  const demo = document.querySelector("#a-gov-demo");
  if (!demo) return;
  const warden = demo.querySelector("[data-gov-warden]");
  const attributes = demo.querySelector("[data-gov-attributes]");
  const nodeText = demo.querySelector("[data-gov-node]");
  const log = demo.querySelector(".game-log");
  const buttons = Object.fromEntries([...demo.querySelectorAll("[data-gov-action]")]
    .map(button => [button.dataset.govAction, button]));
  const chapterNodes = [
    {name:"旧站的修缮档案", baseCost:12, story:"亚瑟在值班室找到了旧站维修单，上面有一处反复覆写的工位号。"},
    {name:"末班候车室", baseCost:14, story:"埃莉诺核准了试映素材的使用范围。罗宾在附页找到相同的工位号。"},
  ];
  const bossPower = 26;
  const upgradeCost = 18;
  let state;

  function initial() {
    return {
      study:10, magic:2, passes:3, prestige:0,
      charges:{study:2,magic:2,recruit:2}, node:0, won:false,
      wardens:{
        arthur:{name:"亚瑟",level:1,strength:12,allure:5,intellect:6,spirit:8,power:22},
        eleanor:{name:"埃莉诺",level:1,strength:6,allure:10,intellect:9,spirit:5,power:17},
      },
    };
  }

  function total(stat) {
    return Object.values(state.wardens).reduce((sum, person) => sum + person[stat], 0);
  }

  function cost(node) {
    return Math.max(1,node.baseCost - Math.floor(total("strength") / 6));
  }

  function draw(message) {
    for (const counter of demo.querySelectorAll("[data-gov-value]")) {
      counter.textContent = state[counter.dataset.govValue];
    }
    const person = state.wardens[warden.value];
    attributes.textContent = [
      "等级 " + person.level, "个人战力 " + person.power, "力量 " + person.strength,
      "魅力 " + person.allure, "智力 " + person.intellect, "精神 " + person.spirit,
    ].join(" · ");
    buttons.study.textContent = `收研习券 +${total("allure")} · 余 ${state.charges.study} 次`;
    buttons.magic.textContent = `收标准魔力 +${total("intellect")} · 余 ${state.charges.magic} 次`;
    buttons.recruit.textContent = `消耗 ${total("spirit")} 魔力，征集等量凭证 · 余 ${state.charges.recruit} 次`;
    for (const name of ["study","magic","recruit"]) buttons[name].disabled = state.charges[name] === 0;
    const node = chapterNodes[state.node];
    nodeText.textContent = node ? `第 ${state.node + 1} 节 · ${node.name} · 预计消耗 ${cost(node)} 凭证` :
      state.won ? "章节已结算 · 获得社区小剧场的首映时段" :
        `章末首领 · 所选签约魔法师个人战力须达 ${bossPower}`;
    buttons.explore.hidden = !node;
    buttons.boss.hidden = Boolean(node) || state.won;
    if (message) log.textContent = message;
  }

  const operations = {
    study() {
      state.charges.study -= 1;
      state.study += total("allure");
      return "领到研习券。可以去签约魔法师名册培养一人。";
    },
    magic() {
      state.charges.magic -= 1;
      state.magic += total("intellect");
      return "领到标准魔力。可以把一部分划给试作凭证。";
    },
    recruit() {
      const amount = total("spirit");
      if (state.magic < amount) return "标准魔力不足。先去账台收取魔力。";
      state.charges.recruit -= 1;
      state.magic -= amount;
      state.passes += amount;
      return `消耗 ${amount} 标准魔力，获得 ${amount} 试作凭证。`;
    },
    train() {
      if (state.study < upgradeCost) return "研习券不足。可以先领取，或用探索奖励再培养。";
      state.study -= upgradeCost;
      const person = state.wardens[warden.value];
      person.level += 1;
      person.power += 5;
      for (const stat of ["strength","allure","intellect","spirit"]) person[stat] += 2;
      return person.name + "升了一级。账台产出和探索消耗已按当前四维更新。";
    },
    explore() {
      const node = chapterNodes[state.node];
      if (!node) return "";
      const spending = cost(node);
      if (state.passes < spending) return "试作凭证不足。请去账台用标准魔力征集。";
      state.passes -= spending;
      state.study += 8;
      state.prestige += 2;
      state.node += 1;
      return node.story + ` 获得 8 研习券、2 威望，消耗 ${spending} 凭证。`;
    },
    boss() {
      const person = state.wardens[warden.value];
      if (state.won || state.node !== chapterNodes.length) return "";
      if (person.power < bossPower) return person.name + "的个人战力不足。培养后重试，也可以换一名出战。";
      state.won = true;
      state.prestige += 8;
      state.study += 16;
      return person.name + "通过章末考核。结算 16 研习券、8 威望。罗宾拿到了首映时段。";
    },
    reset() {
      state = initial();
      warden.value = "arthur";
      return "演示已重开。去工房账台收取资源。";
    },
  };

  for (const [name,button] of Object.entries(buttons)) {
    button.addEventListener("click", () => draw(operations[name]()));
  }
  warden.addEventListener("change", () => draw());
  state = initial();
  draw();
})();
