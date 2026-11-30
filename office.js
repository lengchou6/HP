(() => {
    const rent = 12;
    const first = ["clinic", "academy", "house"];
    const orders = {
      clinic: {
        name: "修好夜诊所的封印", skill: "force", threshold: 3, cost: 2, coins: 6, street: 1, next: "clinicNext",
        terms: "镇住封印以后，诊所肯先替你签一份街坊联署，也会转来药房的维保邀约。",
        reply: "医生把第一份联署夹进你的回执，说药房也在找能长期上门的事务所。",
      },
      academy: {
        name: "查出学院档案的缺页", skill: "study", threshold: 3, cost: 3, coins: 7, evidence: 1, next: "academyNext",
        terms: "档案室会给你一份可用于下期资质复核的案卷证物。若追查缺页，还能接第二晚的修复单。",
        reply: "档案员把缺页的留档副本交给诺尔。凭它可以申请复核，也可以回来查完整卷案。",
      },
      house: {
        name: "替白栎家族运送密匣", skill: "force", threshold: 2, cost: 4, coins: 12, deposit: 3, next: "houseNext",
        terms: "12 金镑包含 3 金镑订金。白栎要求次日唯一班次优先为他们出勤，改派则退还订金。",
        reply: "白栎把订金另写一行。次日履约才出正式担保；如果改派，退还 3 金镑即可。",
      },
      clinicNext: {
        name: "街区药房的常驻维护单", skill: "force", threshold: 4, cost: 5, coins: 5, insight: 2, pharmacy: true,
        terms: "药房许诺月结。有余料和熟练顾问才能接，解决现金流之后还要留一个班次维护。",
        reply: "药房验收后把月结协议递给你。签了，就得把下期一个班次留给他们。",
      },
      academyNext: {
        name: "学院的档案修复单", skill: "study", threshold: 3, cost: 2, coins: 5, insight: 2, evidence: 1,
        terms: "修回原卷会再留一份证物。下期可以递交其中一份申请复核，留另一份继续查。",
        reply: "诺尔把原卷补齐。学院愿意受理资质复核，证物是否递交由你决定。",
      },
      houseNext: {
        name: "白栎家族的优先续约", skill: "force", threshold: 2, cost: 2, coins: 3, insight: 2, surety: true,
        terms: "保留订金并完成优先班次，白栎才会具名担保。诊所的急修只能交给别人。",
        reply: "白栎签了担保书，也写明条件。下期若接受新一笔预付，第一班仍要给他们。",
      },
      urgent: {
        name: "街区急修 · 夜诊所外廊", skill: "force", threshold: 2, cost: 1, coins: 2, street: 1,
        terms: "外廊封印今晚就要修。医生只凑到 2 金镑，但街坊会给你一份联署。这一班会占掉原续单的时段。",
        reply: "医生把外廊交还给等候的人，街坊在回执后面又添了一份联署。",
      },
    };
    const nextTerms = {
      independent: {name: '独立维保 · 自己报价'},
      trial: {name: '街坊试办巡检 · 凭 1 份联署'},
      surety: {name: '白栎担保委托 · 商量预付和档期'},
      review: {name: '学院资质复核 · 递交 1 份证物'},
      pharmacy: {name: '药房月结维保 · 留 1 份符材'},
      open: {name: '保留两个班次 · 接公开短单'},
    };
    const offers = {
      surety: [
        {name: '6 金镑预付 · 锁定高峰班', slot: 1, advance: 6, pay: 3, cost: 1, skill: 'force', threshold: 2,
          description: '白栎先付 6 金镑，交付再付 3 金镑。诊所只能在同一高峰时段交接。'},
        {name: '还价 · 2 金镑预付，改到早班', slot: 0, advance: 2, pay: 3, cost: 1, skill: 'force', threshold: 2,
          description: '白栎同意提前交接，预付降到 2 金镑。留出的高峰班可另接诊所。'},
      ],
      independent: [
        {name: '报价 4 金镑 · 基础维保', slot: 0, advance: 0, pay: 4, cost: 1, skill: 'force', threshold: 3,
          description: '街坊接受基础报价。早班用 1 份符材做独立维保，高峰仍能接急件。'},
        {name: '报价 6 金镑 · 加设联动封护', slot: 0, advance: 0, pay: 6, cost: 2, skill: 'force', threshold: 4,
          description: '街坊同意为联动封护多付 2 金镑。要投入 2 份符材，并派术力达到 4 的顾问。'},
      ],
      trial: [{name: '早班试办', slot: 0, pay: 2, street: 1, skill: 'force', threshold: 2,
        description: '早班交付巡检，验收后可补一份联署。'}],
      review: [{name: '早班复核', slot: 0, pay: 2, skill: 'study', threshold: 3,
        description: '交一份证物，早班由能读原卷的顾问到场。验收后计入续照履历。'}],
      pharmacy: [{name: '早班月结维保', slot: 0, pay: 0, description: '预留 1 份符材，早班交付后记为月结应收 5 金镑。'}],
      open: [{name: '保留两个班次', slot: null, pay: 0, description: '可自行接单，本期无预付款。'}],
      landlord: [{name: '房东宽限条件', slot: 0, pay: 0, description: '先为房东巡检。之后继续接单偿还租金。'}],
    };
    const shiftJobs = {
      errands: {name: '代送回执 · 2 金镑与 1 符材', pay: 2, supply: 1},
      nightClinic: {name: '诊所急修 · 5 金镑与 1 联署', pay: 5, cost: 1, street: 1, skill: 'force', threshold: 3},
    };
    const shiftLabels = ['早班 · 17:00', '高峰班 · 19:00'];
    const advisors = { iris: { name: "伊芙", force: 3, study: 1 }, noel: { name: "诺尔", force: 2, study: 3 } };
    const section = document.getElementById("d-try");
    const get = (name) => section.querySelector("#d-trial-" + name);
    const contract = get("contract");
    const advisor = get("advisor");
    const dispatch = get("dispatch");
    const advance = get("advance");
    const reset = get("reset");
    const collect = get("collect");
    const craft = get("craft");
    const train = get("train");
    const purchase = get("purchase");
    const nextSelector = get("next-contract");
    const openNext = get("open-next");
    const file = get("file");
    const grace = get("grace");
    const offerSelector = get('offer');
    const assignment = get('assignment');
    const assignee = get('assignee');
    const runShift = get('run-shift');
    const reserveMaterials = get('reserve');
    const enterPeriod = get('enter-period');
    let state;

    function setOptions(select, keys, entries) {
      select.replaceChildren(...keys.map((key) => new Option(entries[key].name, key)));
    }

    function ledger() {
      get("coins").textContent = state.coins;
      get("materials").textContent = state.materials;
      const nextPeriod = ['filing', 'booking', 'schedule', 'complete'].includes(state.phase);
      get('slot-label').textContent = nextPeriod ? '未排班时段' : '当晚可派';
      const stillReserved = state.offer?.slot != null && state.offer.slot >= state.shift;
      get('slots').textContent = nextPeriod ? 2 - state.shift - Number(stillReserved) : Number(state.phase === 'order');
      get('debt-line').hidden = !nextPeriod || (!state.debt && !state.supplyDebt);
      get('debt').textContent = state.debt + state.supplyDebt;
      get("street").textContent = state.street;
      get("evidence").textContent = state.evidence;
      get("surety").textContent = state.surety ? "已具名" : state.deposit ? "订金待履约" : "无";
    }

    function receipt(heading, body) {
      const title = document.createElement("strong");
      const line = document.createElement("p");
      title.textContent = heading;
      line.textContent = body;
      get("receipt").replaceChildren(title, line);
    }

    function rating(skill, key) {
      return advisors[key][skill] + (skill === "force" ? state.training[key] : 0);
    }

    function updatePrep() {
      const canPrepare = state.day === 2 && state.phase === "order";
      get("prep").hidden = !canPrepare;
      get("prep-status").textContent = "研习凭证 " + state.notes + " · 墨料 " + state.ink +
        " · 伊芙术力 " + rating("force", "iris") + " · 诺尔术力 " + rating("force", "noel");
      collect.disabled = !canPrepare || state.collected;
      craft.disabled = !canPrepare || state.ink < 2;
      train.disabled = !canPrepare || state.notes < 2;
      purchase.disabled = !canPrepare || state.purchased || state.coins < 2;
    }

    function orderAllowed(key) {
      return state.day === 1 ? first.includes(key) : key === state.renewal || key === "urgent";
    }

    function previewOrder() {
      const order = orders[contract.value];
      if (!order || state.phase !== "order") return;
      const value = rating(order.skill, advisor.value);
      const label = order.skill === "force" ? "术力" : "学识";
      const gaps = [];
      if (value < order.threshold) gaps.push("还差 " + (order.threshold - value) + " 点" + label);
      if (state.materials < order.cost) gaps.push("还差 " + (order.cost - state.materials) + " 份符材");
      const refund = contract.value === "urgent" ? state.deposit : 0;
      const after = state.coins + order.coins - refund;
      let text = advisors[advisor.value].name + " " + label + " " + value + "／要求 " +
        order.threshold + " · " + (gaps.length ? gaps.join("，") : "可以出勤") +
        "。耗 " + order.cost + " 符材，收 " + order.coins + " 金镑。";
      if (state.day === 2) {
        if (refund) text += " 退还 " + refund + " 金镑订金。";
        text += " 预计交租前 " + after + "／" + rent + " 金镑" +
          (after < rent ? "，仍差 " + (rent - after) + "。" : "，可缴租。");
      }
      get("terms").textContent = order.terms;
      get("preview").textContent = text;
      dispatch.disabled = gaps.length > 0;
      updatePrep();
    }

    function settle() {
      const key = contract.value;
      if (state.phase !== "order" || !orderAllowed(key)) return;
      const order = orders[key];
      if (rating(order.skill, advisor.value) < order.threshold || state.materials < order.cost) return;
      const refund = key === "urgent" ? state.deposit : 0;
      state.coins += order.coins - refund;
      state.materials -= order.cost;
      state.notes += order.insight || 0;
      state.street += order.street || 0;
      state.evidence += order.evidence || 0;
      state.surety = Boolean(state.surety || order.surety);
      state.pharmacy = Boolean(state.pharmacy || order.pharmacy);
      state.phase = "settled";
      contract.disabled = advisor.disabled = true;
      dispatch.hidden = true;
      reset.hidden = false;
      get("status-title").textContent = "委托已交付";
      if (state.day === 1) {
        state.renewal = order.next;
        state.deposit = order.deposit || 0;
        receipt("解锁「" + orders[order.next].name + "」", order.reply);
        advance.hidden = false;
        advance.focus();
      } else {
        state.deposit = 0;
        const paid = state.coins >= rent;
        const feeText = refund ? "已退回白栎 " + refund + " 金镑订金。" : "";
        get("status-title").textContent = paid ? "本期房租已付" : "房租还差 " + (rent - state.coins) + " 金镑";
        if (paid) {
          state.coins -= rent;
          state.phase = "paid";
          receipt("扣除 12 金镑房租", feeText + order.reply + " 打开案卷，看看你能用什么条件办下一期。");
          openNext.hidden = false;
          openNext.focus();
        } else {
          state.phase = "short";
          receipt("房东给出宽限条款", feeText + order.reply + " 把现款先用于交租，余款挂账。" +
            " 下一期第一班要替房东巡检，训练过的顾问和所有案卷保留。");
          grace.hidden = false;
          grace.focus();
        }
      }
      ledger();
      updatePrep();
    }

    function nextDay() {
      if (state.day !== 1 || state.phase !== "settled") return;
      state.day = 2;
      state.phase = "order";
      state.materials += 2;
      get("overline").textContent = "第二晚";
      get("day-title").textContent = "续单和诊所急修撞在一起";
      get("day-intro").textContent = "今晚也只有一个出勤班次。可以先领取产出、备货、培养，再看哪份条件值得签。";
      get("status-title").textContent = "第二晚待签章";
      setOptions(contract, [state.renewal, "urgent"], orders);
      contract.disabled = advisor.disabled = false;
      receipt("工坊交付 2 份已排产符材", state.deposit
        ? "家族续单可保留订金并取得担保。改接诊所急修要退 3 金镑，换街坊联署。"
        : "续单和诊所急修共用一个班次。确认前可在委托簿中对比条件与交租余额。");
      advance.hidden = true;
      dispatch.hidden = false;
      ledger();
      previewOrder();
      contract.focus();
    }

    function nextChoices() {
      const keys = [];
      if (state.street >= 2) keys.push("independent");
      else if (state.street === 1) keys.push("trial");
      if (state.surety) keys.push("surety");
      if (state.evidence > 0) keys.push("review");
      if (state.pharmacy && state.materials > 0) keys.push("pharmacy");
      keys.push("open");
      return keys;
    }

    function draftOffer() {
      return offers[nextSelector.value][Number(offerSelector.value || 0)];
    }

    function previewNext() {
      const offer = draftOffer();
      const opening = '签后现金 ' + (state.coins + (offer.advance || 0)) + ' 金镑。';
      const clash = offer.slot === 1 ? ' 诊所高峰急修将交给别家。' : ' 高峰仍可自行接单。';
      const needsSpecialist = offer.skill && !Object.keys(advisors).some(key => rating(offer.skill, key) >= offer.threshold);
      get('next-terms').textContent = offer.description + ' ' + opening + clash +
        (needsSpecialist ? ' 现有顾问尚达不到这份报价的术力要求。' : '');
      file.disabled = Boolean(needsSpecialist);
    }

    function refreshOffers() {
      const options = offers[nextSelector.value];
      offerSelector.replaceChildren(...options.map((offer, index) => new Option(offer.name, index)));
      get('offer-row').hidden = options.length < 2;
      previewNext();
    }

    function showNext() {
      if (state.phase !== "paid") return;
      state.phase = "filing";
      get("overline").textContent = "下一期 · 案卷与排班";
      get("day-title").textContent = "现在能用什么条件谈";
      get("day-intro").textContent = "白栎愿意就预付和档期还价。拿到两份街坊联署，也能自行择价。选择前核对现金和余下班次。";
      get("order-form").hidden = true;
      get("next-form").hidden = false;
      openNext.hidden = true;
      file.hidden = false;
      setOptions(nextSelector, nextChoices(), nextTerms);
      nextSelector.disabled = false;
      refreshOffers();
      ledger();
      nextSelector.focus();
    }

    function bookPeriod(key, offer) {
      state.nextPact = key;
      state.offer = offer;
      state.phase = 'booking';
      file.hidden = grace.hidden = true;
      nextSelector.disabled = offerSelector.disabled = true;
      enterPeriod.hidden = false;
      get('status-title').textContent = offer.slot === null ? '两个班次仍开放' : shiftLabels[offer.slot] + '已锁定';
      receipt(offer.name, offer.description + ' 带着账本进入下一期实做。');
      ledger();
      enterPeriod.focus();
    }

    function fileNext() {
      const key = nextSelector.value;
      if (state.phase !== 'filing' || file.disabled || !nextChoices().includes(key)) return;
      const offer = draftOffer();
      state.coins += offer.advance || 0;
      if (key === 'review') state.evidence -= 1;
      if (key === 'pharmacy') state.materials -= 1;
      bookPeriod(key, offer);
    }

    function acceptGrace() {
      if (state.phase !== 'short') return;
      state.debt = rent - state.coins;
      state.coins = 0;
      bookPeriod('landlord', offers.landlord[0]);
    }

    function renderSchedule() {
      const active = state.phase === 'schedule';
      const rows = shiftLabels.map((label, index) => {
        const row = document.createElement('li');
        const time = document.createElement('strong');
        const status = document.createElement('span');
        row.dataset.slotState = state.results[index] ? 'done' : index === state.shift ? 'active' : 'waiting';
        time.textContent = label;
        status.textContent = state.results[index] || (state.offer.slot === index
          ? state.offer.name + (index === 1 ? '，诊所急修已转单' : '')
          : index === 1 ? '空档 · 可接诊所急修' : '空档 · 可接回执短单');
        row.append(time, status);
        return row;
      });
      get('shift-board').replaceChildren(...rows);
      get('shift-controls').hidden = !active;
      get('schedule').hidden = false;
      ledger();
      if (!active) {
        get('day-title').textContent = '两班已交付';
        get('day-intro').textContent = state.street >= 2
          ? '街坊联署累积到 2 份，可带着现有记录继续自己报价。'
          : '已履约的回执和顾问训练可以带进新的委托。';
        get('status-title').textContent = '本期收讫';
        reset.focus();
        return;
      }
      get('day-title').textContent = shiftLabels[state.shift];
      get('status-title').textContent = (shiftLabels.length - state.shift) + ' 班待交付';
      const held = state.offer.slot === state.shift;
      const jobs = held ? {held: state.offer} : state.shift === 1 ? shiftJobs : {errands: shiftJobs.errands};
      setOptions(assignment, Object.keys(jobs), jobs);
      assignment.disabled = held;
      previewShift();
      (held ? assignee : assignment).focus();
    }

    function currentJob() {
      return state.offer.slot === state.shift ? state.offer : shiftJobs[assignment.value];
    }

    function previewShift() {
      if (state.phase !== 'schedule') return;
      const job = currentJob();
      const skilled = !job.skill || rating(job.skill, assignee.value) >= job.threshold;
      const cost = job.cost || 0;
      const supplied = state.materials >= cost;
      get('shift-preview').textContent =
        (skilled ? '可派 ' + advisors[assignee.value].name : '顾问须有 ' + job.threshold + (job.skill === 'force' ? ' 术力' : ' 学识')) +
        ' · 用 ' + cost + ' 符材 · 交付收 ' + job.pay + ' 金镑' +
        (job.street ? '，再得 1 份联署' : '') + (supplied ? '。' : '。符材不足，可按缺口领用。');
      runShift.disabled = !skilled || !supplied;
      reserveMaterials.hidden = supplied;
    }

    function startPeriod() {
      if (state.phase !== 'booking') return;
      state.phase = 'schedule';
      get('overline').textContent = '下一期 · 排班与交付';
      get('day-intro').textContent = '按约交付已锁定班次。空档可以自己派顾问，到点验收再入账。';
      get('order-form').hidden = true;
      get('next-form').hidden = true;
      enterPeriod.hidden = true;
      receipt('新一期开始', '前两晚剩下的符材、钱和训练都已带入。');
      renderSchedule();
    }

    function settleShift() {
      if (state.phase !== 'schedule' || runShift.disabled) return;
      const job = currentJob();
      const title = assignment.value === 'nightClinic' ? '夜诊所急修' : assignment.value === 'errands' ? '回执短单' : job.name;
      state.materials += (job.supply || 0) - (job.cost || 0);
      state.street += job.street || 0;
      const lease = Math.min(state.debt, job.pay);
      const supplyPayment = Math.min(state.supplyDebt, job.pay - lease);
      state.supplyDebt -= supplyPayment;
      state.coins += job.pay - lease - supplyPayment;
      state.debt -= lease;
      const returned = job.supply ? '，收 1 符材' : '';
      const signed = job.street ? '，收 1 联署' : '';
      const rest = (lease ? '，其中 ' + lease + ' 金镑抵房租' : '') +
        (supplyPayment ? '，' + supplyPayment + ' 金镑偿还领用欠款' : '');
      state.results.push(title + ' · ' + advisors[assignee.value].name + '已交付' + signed);
      const note = state.nextPact === 'pharmacy' && state.shift === 0 ? '。另记月结应收 5 金镑。' : '。';
      receipt(title, '本班收 ' + job.pay + ' 金镑' + returned + signed + rest + note);
      state.shift += 1;
      if (state.shift === shiftLabels.length) state.phase = 'complete';
      renderSchedule();
    }

    reserveMaterials.addEventListener('click', () => {
      if (state.phase !== 'schedule') return;
      const missing = (currentJob().cost || 0) - state.materials;
      if (missing <= 0) return;
      const paid = Math.min(missing, state.coins);
      state.materials += missing;
      state.coins -= paid;
      state.supplyDebt += missing - paid;
      receipt('工坊领用 ' + missing + ' 份符材', '当场支付 ' + paid + ' 金镑' +
        (missing > paid ? '，余款从本期新收入中归还。' : '。'));
      ledger();
      previewShift();
      (runShift.disabled ? assignee : runShift).focus();
    });

    function restart(restoreFocus = false) {
      state = {
        day: 1, phase: "order", coins: 4, materials: 4, notes: 0, ink: 0, street: 0, evidence: 0,
        deposit: 0, surety: false, pharmacy: false, collected: false, purchased: false,
        training: { iris: 0, noel: 0 }, renewal: null, nextPact: null, debt: 0, supplyDebt: 0,
        offer: null, shift: 0, results: [],
      };
      get("overline").textContent = "第一晚";
      get("order-form").hidden = false;
      get("next-form").hidden = true;
      get('schedule').hidden = true;
      enterPeriod.hidden = true;
      offerSelector.disabled = false;
      assignee.selectedIndex = 0;
      get("day-title").textContent = "日落前，只能签一单";
      get("day-intro").textContent = "工坊已备 4 份符材。挑一张委托，再派一位顾问。结算前可以换人换单。";
      get("status-title").textContent = "尚未签章";
      setOptions(contract, first, orders);
      contract.disabled = advisor.disabled = false;
      advisor.selectedIndex = 0;
      dispatch.hidden = false;
      advance.hidden = reset.hidden = openNext.hidden = file.hidden = grace.hidden = true;
      receipt("房租还差 8 金镑", "第二晚结束后交租。账簿也会留下经营下期能用到的联署、证物和担保。");
      ledger();
      previewOrder();
      if (restoreFocus) contract.focus();
    }

    collect.addEventListener("click", () => {
      if (state.day !== 2 || state.phase !== "order" || state.collected) return;
      state.collected = true;
      state.notes += 2;
      state.ink += 2;
      updatePrep();
      craft.focus();
    });
    craft.addEventListener("click", () => {
      if (state.day !== 2 || state.phase !== "order" || state.ink < 2) return;
      state.ink -= 2;
      state.materials += 2;
      ledger();
      previewOrder();
      (train.disabled ? contract : train).focus();
    });
    train.addEventListener("click", () => {
      if (state.day !== 2 || state.phase !== "order" || state.notes < 2) return;
      state.notes -= 2;
      state.training[advisor.value] += 1;
      previewOrder();
      (dispatch.disabled ? contract : dispatch).focus();
    });
    purchase.addEventListener("click", () => {
      if (state.day !== 2 || state.phase !== "order" || state.purchased || state.coins < 2) return;
      state.purchased = true;
      state.coins -= 2;
      state.materials += 2;
      ledger();
      previewOrder();
      contract.focus();
    });
    contract.addEventListener("change", previewOrder);
    advisor.addEventListener("change", previewOrder);
    nextSelector.addEventListener('change', refreshOffers);
    offerSelector.addEventListener('change', previewNext);
    assignment.addEventListener('change', previewShift);
    assignee.addEventListener('change', previewShift);
    runShift.addEventListener('click', settleShift);
    enterPeriod.addEventListener('click', startPeriod);
    dispatch.addEventListener("click", settle);
    advance.addEventListener("click", nextDay);
    openNext.addEventListener("click", showNext);
    file.addEventListener("click", fileNext);
    grace.addEventListener("click", acceptGrace);
    reset.addEventListener("click", () => restart(true));
    restart();
  })();
