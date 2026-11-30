(() => {
  "use strict";

  const mount = document.getElementById("a-studio");
  const model = window.hpStudioModel;
  if (!mount || !model) return;
  const key = "hp-studio-v34";
  const glyphs = {source:"源",lamp:"灯",sound:"声",door:"门",seat:"椅",exit:"出口",relay:"继"};
  const toolGlyph = {wire:"─",lamp:"✧",sound:"≈",erase:"×"};
  const action = (type, id, beat) => ({ type, id, beat });
  let state;
  let origin;
  let moves = [];
  let timers = [];

  const dom = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (!saved || !["light","sound"].includes(saved.trace) || !["first","last"].includes(saved.order) ||
          !Array.isArray(saved.moves)) return;
      origin = {trace:saved.trace,order:saved.order};
      state = model.initial(origin.trace,origin.order);
      moves = saved.moves.slice(0,3000);
      for (const move of moves) state = model.advance(state,move);
    } catch {
      state = undefined;
      moves = [];
    }
  }

  function save() {
    try {
      if (!state) localStorage.removeItem(key);
      else localStorage.setItem(key,JSON.stringify({...origin,moves}));
    } catch {
      // The current workshop remains playable without storage.
    }
  }

  function start(trace,order) {
    if (state && trace === origin.trace && order === origin.order) return;
    origin = {trace,order};
    state = model.initial(trace,order);
    moves = [];
    mount.querySelector(".workshop-welcome")?.remove();
    save();
    render();
  }

  function button(label,className,operation,{disabled = false,detail = "",pressed} = {}) {
    const control = dom("button",className,label);
    control.type = "button";
    control.disabled = disabled;
    if (detail) control.append(dom("small","",detail));
    if (pressed !== undefined) control.setAttribute("aria-pressed",String(pressed));
    if (operation) {
      control.dataset.operation = JSON.stringify(operation);
      control.addEventListener("click",() => apply(operation));
    }
    return control;
  }

  function apply(operation) {
    const isTest = operation.type === "command" && operation.id === "test";
    if (timers.length) return;
    const next = model.advance(state,operation);
    if (next === state) return;
    state = next;
    if (moves.length < 3000) moves.push(operation);
    save();
    render(operation);
    if (isTest && state.report) playReport(state.report);
  }

  function welcome() {
    const panel = dom("div","workshop-welcome");
    const img = dom("img");
    img.src = "assets/hp34-a-studio.webp";
    img.alt = "周宁、主角和林澈各自操作幻灯、地面术式和声筒";
    const block = dom("div","welcome-copy");
    block.append(
      dom("h3","","借到两晚，做一场自己的幻境"),
      dom("p","","试映的收获会带进这里。可以从楼上的年会接着玩，也可以直接用周宁借出的排灯图开一个试作。"),
    );
    const buttons = dom("div","welcome-actions");
    const prologue = dom("a","action","从年会开始");
    prologue.href = "#a-story";
    const demo = button("用排灯图开始试作","workshop-button is-main");
    demo.addEventListener("click",() => start("light","first"));
    buttons.append(prologue,demo);
    block.append(buttons);
    panel.append(img,block);
    return panel;
  }

  function stageBoard(view) {
    const panel = dom("div","workshop-floor");
    const floor = dom("div","floor-grid");
    floor.setAttribute("role","group");
    floor.setAttribute("aria-label","幻境工房布线图");
    const wires = new Set(view.wiring);
    const powered = new Set(view.powered);
    const connected = new Set([5,...view.wiring]);
    const edit = view.stage === "build" || view.stage === "night2";

    for (const tile of view.board) {
      const module = view.lamps.includes(tile.id) ? "lamp" : view.sounds.includes(tile.id) ? "sound" : null;
      const canWire = ["rail","lamp","sound"].includes(tile.kind);
      const command = action("tile",tile.id);
      const tileButton = button(glyphs[tile.kind] || "", "floor-tile tile-" + tile.kind,command,{disabled:!edit || !canWire});
      tileButton.dataset.cell = tile.id;
      tileButton.setAttribute("aria-label",[
        tile.label,
        module ? glyphs[module] + "已放置" : "",
        wires.has(tile.id) ? (powered.has(tile.id) ? "有电" : "已接线，无电") : "",
      ].filter(Boolean).join("，"));
      tileButton.title = tileButton.getAttribute("aria-label");
      if (connected.has(tile.id)) {
        tileButton.dataset.wire = powered.has(tile.id) ? "powered" : "off";
        const neighbours = {
          u:tile.row ? tile.id - view.width : -1,
          d:tile.row < view.height - 1 ? tile.id + view.width : -1,
          l:tile.col ? tile.id - 1 : -1,
          r:tile.col < view.width - 1 ? tile.id + 1 : -1,
        };
        for (const [direction,id] of Object.entries(neighbours)) {
          if (connected.has(id)) tileButton.classList.add("line-" + direction);
        }
      }
      if (module) tileButton.dataset.module = module;
      if (tile.kind === "walk" && tile.id === 12) tileButton.textContent = "过道";
      floor.append(tileButton);
    }
    for (const id of ["commuter","late"]) {
      const visitor = dom("span","stage-visitor visitor-" + id,id === "commuter" ? "换" : "晚");
      visitor.dataset.visitor = id;
      visitor.hidden = true;
      visitor.setAttribute("aria-hidden","true");
      floor.append(visitor);
    }
    const legend = dom("div","floor-legend");
    legend.append(dom("span","live-key","已通电"),dom("span","dark-key","尚未通电"),dom("span","","换 · 换乘人"),dom("span","","晚 · 晚班客"));
    panel.append(floor,legend);
    return panel;
  }

  function tools(view) {
    const bar = dom("div","workshop-tools");
    bar.setAttribute("role","group");
    bar.setAttribute("aria-label","布线工具");
    for (const tool of view.tools) {
      const control = button(toolGlyph[tool.id] + " " + tool.label,"tool-button",action("tool",tool.id),{disabled:tool.disabled,pressed:view.tool === tool.id});
      control.title = tool.detail;
      bar.append(control);
    }
    if (view.stage === "build" || view.stage === "night2") {
      bar.append(button("收回全部","tool-button clear-tool",action("command","clear")));
    }
    return bar;
  }

  function controls(view) {
    const panel = dom("div","workshop-controls");
    panel.append(dom("p","workshop-clock",view.clock),dom("h3","workshop-title",view.title));
    const story = dom("div","workshop-story");
    for (const paragraph of view.text) story.append(dom("p","",paragraph));
    panel.append(story);
    if (view.stage === "night2" && view.relayRead) {
      const cues = dom("div","cue-timing");
      cues.append(dom("p","","每拍最多 3 格功率。灯、声各用 2 格。"));
      for (const [id, name] of [["lamp","幻灯"],["sound","声筒"]]) {
        const row = dom("div","cue-row");
        row.setAttribute("role","group");
        row.setAttribute("aria-label",name + "触发时间");
        row.append(dom("span","",name));
        for (let beat = 0; beat < 2; beat++) {
          row.append(button("第 " + (beat + 1) + " 拍","cue-button",action("cue",id,beat),{pressed:view.cues[id] === beat}));
        }
        cues.append(row);
      }
      panel.append(cues);
    }
    const actions = dom("div","workshop-actions");
    for (const command of view.commands) {
      const prominent = ["test","night2","launch"].includes(command.id);
      actions.append(button(command.label,"workshop-button" + (prominent ? " is-main" : ""),action("command",command.id),command));
    }
    panel.append(actions);
    return panel;
  }

  function ledger(view) {
    const panel = dom("div","workshop-ledger");
    const carry = dom("div","ledger-carry");
    carry.append(dom("h4","","试映带来的东西"),dom("p","",view.starter));
    if (view.outcome) carry.append(dom("h4","","下一场放映"),dom("p","",view.outcome.reward));
    const collaborators = dom("div","ledger-crew");
    collaborators.append(dom("h4","","制作小组"));
    for (const member of view.crew) {
      const info = dom("div");
      info.append(dom("strong","",member.name + " · " + member.trade),dom("span","",member.status),dom("small","",member.terms));
      collaborators.append(info);
    }
    panel.append(carry,collaborators);
    return panel;
  }

  function render(operation) {
    mount.dataset.stage = state?.stage || "welcome";
    if (!state) {
      mount.replaceChildren(welcome());
      return;
    }
    const view = model.view(state);
    const surface = dom("div","workshop-surface");
    const bench = dom("div","workshop-bench");
    const bar = dom("div","bench-title");
    bar.append(dom("h3","","工房联调台"),dom("p","","余线 " + view.cableLeft + " / " + view.cableLimit + " 段"));
    const playing = dom("p","workshop-feedback",view.feedback);
    playing.setAttribute("role","status");
    playing.setAttribute("aria-atomic","true");
    const recent = dom("div","report-beats");
    recent.hidden = !view.report?.beats.some(beat => beat.visitors.length);
    if (!recent.hidden) for (const beat of view.report.beats) {
      const step = dom("div","report-beat");
      step.append(dom("strong","","第 " + (beat.beat + 1) + " 拍"));
      for (const visitor of beat.visitors) step.append(dom("span","",visitor.name + " · " + visitor.label));
      recent.append(step);
    }
    bench.append(bar,stageBoard(view),tools(view),playing,recent);
    surface.append(bench,controls(view));

    const foot = dom("div","workshop-foot");
    const reset = button("重开制作", "workshop-reset");
    reset.addEventListener("click",() => {
      stopPlayback();
      state = model.initial(origin.trace,origin.order);
      moves = [];
      save();
      render();
      const heading = mount.querySelector(".workshop-title");
      heading.tabIndex = -1;
      heading.focus();
    });
    foot.append(reset);
    if (view.report) {
      const replay = button("重看走台","workshop-button");
      replay.classList.add("replay-test");
      replay.addEventListener("click",() => playReport(view.report));
      foot.append(replay);
    }
    const props = [surface,ledger(view),foot];
    if (view.outcome) {
      const premiere = dom("figure","workshop-premiere");
      const shot = dom("img");
      shot.src = "assets/hp34-a-show.webp";
      shot.alt = "首映现场，幻境电车的门打开，两位观众来到站台";
      shot.width = 1672;
      shot.height = 941;
      premiere.append(shot,dom("figcaption","",view.outcome.name));
      props.unshift(premiere);
    }
    mount.replaceChildren(...props);

    if (operation) {
      const previous = [...mount.querySelectorAll("[data-operation]")]
        .find(control => control.dataset.operation === JSON.stringify(operation) && !control.disabled);
      const target = previous || mount.querySelector(".workshop-title");
      if (!previous) target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
  }

  function placeVisitor(node,id) {
    node.style.setProperty("--col",id % model.width);
    node.style.setProperty("--row",Math.floor(id / model.width));
  }

  function stopPlayback() {
    for (const timer of timers) window.clearTimeout(timer);
    timers = [];
    mount.removeAttribute("data-playing");
  }

  function playReport(report) {
    if (timers.length) return;
    const floor = mount.querySelector(".floor-grid");
    const status = mount.querySelector(".workshop-feedback");
    const bounds = floor.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) floor.scrollIntoView({block:"center",behavior:"instant"});
    const delayed = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 460 : 1200;
    const inputs = [...mount.querySelectorAll("button:not(:disabled)")];
    inputs.forEach(control => control.disabled = true);
    mount.dataset.playing = "true";
    const getVisitor = ({id}) => floor.querySelector("[data-visitor=" + id + "]");
    for (const visitor of report.beats[0]?.visitors || []) {
      const person = getVisitor(visitor);
      person.hidden = false;
      placeVisitor(person,visitor.from);
    }

    for (const beat of report.beats) {
      timers.push(window.setTimeout(() => {
        floor.querySelectorAll("[data-effect]").forEach(tile => tile.removeAttribute("data-effect"));
        floor.toggleAttribute("data-overload",Boolean(beat.overload));
        for (const effect of beat.effects) floor.querySelector("[data-cell='" + effect.cell + "']").dataset.effect = effect.kind;
        for (const visitor of beat.visitors) placeVisitor(getVisitor(visitor),visitor.to);
        status.textContent = beat.overload ? "过载，灯和声同时熄掉。" :
          beat.visitors.map(visitor => visitor.name + " · " + visitor.label).join("。") || report.summary;
      },90 + beat.beat * delayed));
    }
    timers.push(window.setTimeout(() => {
      stopPlayback();
      inputs.forEach(control => control.disabled = false);
      status.textContent = report.summary;
    },90 + report.beats.length * delayed));
  }

  document.addEventListener("hp-studio-start",event => {
    if (timers.length) {
      stopPlayback();
      render();
    }
    start(event.detail.trace,event.detail.order);
  });
  restore();
  render();
})();
