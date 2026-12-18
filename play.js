"use strict";
(() => {
  const M = Hoshimi, V = CityView;
  const el = id => document.getElementById(id);
  const field = el("actions"), modal = el("sheet"), content = el("content");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let quiet = false, reduced = motionPreference.matches;
  document.documentElement.classList.toggle("quiet",reduced);
  let game = M.start(Boards[0]);
  const goals = Boards.map(b=>b.target);
  let survival = false;
  const ruleName = id => survival ? "最後の1人まで" : "目標 "+M.money(goals[id]);
  let refreshMap = null;
  let travelReport = false;
  let newsTimer = 0;
  let scheduled = 0, tossing = 0, speed = 1;
  let illustration = 0;
  const human = () => game.players[0];
  const current = () => M.active(game);
  const here = () => game.lots[current().pos];
  const pad = n => String(n).padStart(2,"0");

  function node(tag, css = "", text = "") {
    const e = document.createElement(tag);
    if (css) e.className = css;
    if (text !== "") e.textContent = text;
    return e;
  }
  const paragraph = text => node("p", "", text);
  const small = text => node("small", "subtitle", text);
  function button(label, fn, css = "primary") {
    const e = node("button", css, label);
    e.type = "button";
    e.addEventListener("click", fn);
    return e;
  }
  function row(label, value) {
    const line = node("div","stat");
    line.append(node("span","",label),node("strong","",value));
    return line;
  }
  function group(...buttons) {
    const actions = node("div","ctas");
    actions.append(...buttons);
    content.append(actions);
  }
  function option(label, caption, fn) {
    const b = button(label,fn,"option");
    if (caption) b.append(small(caption));
    return b;
  }
  function swatch(d) {
    const chip = node("canvas","swatch");
    chip.width = chip.height = 16;
    const ctx = chip.getContext("2d");
    ctx.fillStyle = V.colors[d.id];
    ctx.fillRect(0,0,16,16);
    return chip;
  }

  function priceLine(change) {
    const d = game.districts[change.district], up = change.after>change.before;
    const line = node("span","price-line");
    const name = node("strong","",d.name);
    name.prepend(swatch(d));
    line.append(name,node("span","",change.before+" → "+M.money(change.after)),
      node("b",up ? "rise" : "fall",(up ? "▲ +" : "▼ −")+Math.abs(change.after-change.before)));
    return line;
  }

  function pauseNews() {
    clearTimeout(newsTimer);
    newsTimer = 0;
  }
  function showNews(changes) {
    pauseNews();
    V.markPrices(changes);
    const box = el("price-news");
    box.hidden = !changes.length;
    box.replaceChildren(...changes.map(priceLine));
    if (changes.length) {
      const first = changes[0];
      box.prepend(node("small","",M.names[first.turn]+"　"+first.reason));
    }
  }
  function expireNews() {
    if (newsTimer || el("price-news").hidden || !el("dice").hidden) return;
    newsTimer = setTimeout(()=>{
      showNews([]);
      V.paint(game);
    },4200);
  }
  function priceHistory() {
    open("株価の変動履歴");
    content.append(paragraph("新しい順に直近100件まで表示します。地区を押すと株取引に戻ります。"));
    const list = node("div","options");
    for (const change of game.priceHistory) {
      const item = button("",()=>market(change.district),"option");
      item.append(priceLine(change),small("R."+change.round+"　"+M.names[change.turn]+"　"+change.reason));
      list.append(item);
    }
    content.append(list);
  }

  // Choose one cue per action, prioritizing the result over a routine movement.
  function actionSound(before, cash, seals, level) {
    if (game.phase === "finished") return finalSound();
    if (!Sound.enabled) return;
    const p = current(), phase = game.phase, t = here();
    const fast = game.turn !== 0 && speed>1;
    const cue = (name, pitch = 1)=>Sound.play(name,pitch,fast ? .68 : .9);
    if (before === "done") return cue(game.turn ? "rival" : "home");
    if (phase === "rolling") {
      if (!reduced) cue("roll");
      return;
    }
    if (phase === "revealed") return cue("face",2**([0,-5,-3,0,2,4,7][game.face]/12));
    if (phase === "receipt") {
      const move = game.card.move;
      return cue(move.bonus ? "combo" : move.block ? "block" : "card");
    }
    if (before === "choose" && phase === "choose") return cue("ticket",game.steps<game.face ? .84 : 1);
    if (before === "walking") {
      if (p.level>level) return cue("payday");
      if (game.payment) return cue(game.payment.seller===0 ? "receive" : "pay");
      if (seals!==p.seals) return cue(p.seals===15 ? "complete" : "seal");
      if (phase === "market") return cue("bank");
      if (phase === "draw") return cue("shuffle");
      if (phase === "done" && t.kind === "festival") return cue("festival");
      if (!game.path.length || !(reduced || (fast && speed===4)) || game.path.length%2===0)
        cue("step",game.path.length%2 ? 1.12 : .97);
      return;
    }
    if (phase === "done" && (before === "vacant" || before === "take") && t.owner===game.turn)
      return cue("shop");
    if (before === "expand" && phase === "done" && cash>p.cash) return cue("invest");
    if (before === phase && p.cash>cash) return cue("sell");
    if ((before === "ready" || before === "market") && p.cash<cash) cue("buy");
  }

  function finalSound() {
    Sound.setStage(null);
    Sound.play(game.winner===0 ? "win" : "finish");
  }

  function leaveSoundSettings() {
    if (refreshSoundSettings) Sound.stop();
    refreshSoundSettings = null;
  }

  function endIllustration() {
    if (illustration) cancelAnimationFrame(illustration);
    illustration = 0;
  }
  function panorama(player, art) {
    endIllustration();
    const canvas = node("canvas","panorama");
    canvas.setAttribute("aria-hidden","true");
    const draw = (V.diorama ? Diorama : Effects).panorama(canvas,player,art);
    const start = performance.now(), duration = art ? 1980 : 3300;
    let last = start;
    draw(reduced || document.hidden ? 1 : 0);
    function renderFrame(now) {
      illustration = 0;
      if (!modal.open || document.hidden || reduced) return;
      if (now-last>=40) {
        draw((now-start)/1000);
        last = now;
      }
      if (now-start<duration) illustration = requestAnimationFrame(renderFrame);
    }
    if (!reduced && !document.hidden) illustration = requestAnimationFrame(renderFrame);
    return canvas;
  }

  function stop() {
    clearTimeout(scheduled);
    scheduled = 0;
    if (tossing) cancelAnimationFrame(tossing);
    tossing = 0;
  }
  function open(title, wide = false) {
    leaveSoundSettings();
    stop();
    endIllustration();
    V.activity(game,reduced,true);
    pauseNews();
    refreshMap = null;
    el("hover").hidden = true;
    el("heading").textContent = title;
    modal.className = wide ? "wide" : "";
    content.replaceChildren();
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    el("close").focus({preventScroll:true});
  }
  function dismiss() {
    if (!modal.open) return;
    leaveSoundSettings();
    refreshMap = null;
    endIllustration();
    modal.close();
    schedule();
  }
  function restart(board) {
    stop();
    endIllustration();
    refreshSoundSettings = null;
    Sound.stop();
    travelReport = false;
    showNews([]);
    refreshMap = null;
    V.stopMotion();
    modal.close();
    game = M.start({...board,target:goals[board.id],survival});
    Sound.setStage(board.id);
    setZoom(V.layout(game, true));
    V.activity(game,reduced,document.hidden);
    render();
    Sound.play("home");
  }
  function confirmStart(board) {
    if ((game.round === 1 && game.turn === 0 && game.opening && !game.sold) || game.phase === "finished") {
      restart(board);
      return;
    }
    open("新しい対局を始めますか？");
    content.append(paragraph("今の対局を終了して「" + board.name + "」で最初から遊びます。"));
    group(button("対局に戻る",dismiss,"flat"),button("新しく始める",()=>restart(board)));
  }

  function highlightChanges(accounts) {
    if (reduced) return;
    for (const p of game.players) {
      if (p.outRank) continue;
      const previous = accounts[p.id], wallet = el("players").children[p.id];
      if (p.cash!==previous.cash) wallet.querySelector(".cash").classList.add(p.cash>previous.cash ? "received" : "spent");
      const earned = p.seals & ~previous.seals;
      if (earned) Array.from(wallet.querySelector(".marks").children).forEach((icon,i)=>{
        if (earned & (1<<i)) icon.classList.add("earned");
      });
    }
  }
  function signalAction(before, level, seals, added) {
    const p=current(), t=here(), pace=game.turn===0 ? 1 : speed;
    if (game.phase==="finished" || reduced) return;
    if (before==="walking") {
      let kind = "";
      if (p.level>level) kind="payday";
      else if (seals!==p.seals) kind=p.seals===15 ? "complete" : "seal";
      else if (game.payment) kind="pay";
      else if (t.kind==="festival" && game.phase==="done") kind="festival";
      if (kind) V.signal(game,t,kind,pace);
    } else if (before==="expand" && game.phase==="done") {
      const shop=game.lots.find(lot=>lot.added>added[lot.id]);
      if (shop) V.signal(game,shop,"invest",pace);
    } else if ((before==="vacant" || before==="take") && t.owner===p.id && game.phase==="done") {
      V.signal(game,t,"shop",pace);
    }
  }

  function update(fn) {
    const before = game.phase, previousChange = game.priceHistory[0];
    const {seals:sealsBefore, cash, level} = current();
    const accounts = game.players.map(p=>({cash:p.cash,seals:p.seals}));
    const added = before==="expand" ? game.lots.map(t=>t.added) : null;
    if (!fn()) return;
    endIllustration();
    travelReport = game.phase === "walking" &&
      (before === "market" || (before === "walking" && current().seals !== sealsBefore));
    if (game.priceHistory[0] !== previousChange) {
      const end = game.priceHistory.indexOf(previousChange);
      showNews(game.priceHistory.slice(0,end < 0 ? undefined : end));
    }
    refreshMap = null;
    if (modal.open) modal.close();
    const stepTime = game.turn ? 165 / speed : 165;
    if (before === "walking") V.hop(game,game.phase === "finished" ? 0 : stepTime);
    else if (before === "done") V.center(game,320);
    else if (game.phase === "walking") V.center(game,stepTime);
    signalAction(before,level,sealsBefore,added);
    actionSound(before,cash,sealsBefore,level);
    if (game.renewed) Sound.setStage(game.board.id,game.renewal);
    render();
    highlightChanges(accounts);
    if (before === "done" && game.phase === "ready") handoff();
    if (game.phase === "draw" && game.turn === 0) {
      pickCard();
    } else if (game.phase === "receipt") {
      receipt();
    } else if (game.phase === "finished") {
      results();
    } else schedule();
  }

  function rollAnimation(duration,landing) {
    const start=performance.now(), phase=game.phase;
    const draw = now=>{
      tossing = 0;
      if (game.phase!==phase || document.hidden || modal.open || reduced) return;
      const f = Math.max(0,Math.min(1,(now-start)/duration));
      Effects.die(el("face"),game.face,landing ? 1 : f,landing ? f : 1,V.diorama);
      if (f<1) tossing=requestAnimationFrame(draw);
    };
    tossing=requestAnimationFrame(draw);
  }
  function dice() {
    const rolling = game.phase === "rolling", result = game.phase === "revealed";
    el("dice").hidden = !(rolling || result);
    // Leave the full reading time for a quote that coincides with a throw.
    el("price-news").classList.toggle("deferred",rolling || result);
    if (rolling || result) pauseNews();
    if (!rolling && !result) return;
    const spinning = rolling && !reduced;
    el("thrower").textContent = current().name + "のサイコロ";
    el("dice").className = "window team"+game.turn+(spinning?" toss":" landed");
    el("count").textContent = spinning ? "ころころ…" : game.face + " マス";
    Effects.die(el("face"),game.face,spinning ? 0 : 1,1,V.diorama);
  }

  function schedule() {
    stop();
    V.activity(game,reduced,modal.open || document.hidden);
    if (modal.open || document.hidden) {
      pauseNews();
      if (!document.hidden && modal.open && game.turn !== 0 && game.phase === "receipt") {
        const proceed = content.querySelector(".card-next"), card = game.card;
        if (proceed) {
          // Restart the visible countdown together with its timer after returning to the tab.
          proceed.replaceChildren(proceed.textContent,node("span","time-left"));
          const timer = setTimeout(()=>{
            if (scheduled === timer && !document.hidden && modal.open && game.card === card &&
                game.phase === "receipt" && game.turn !== 0) proceed.click();
          },3000);
          scheduled = timer;
        }
      }
      return;
    }
    expireNews();
    if (game.phase === "finished") return;
    const delay = game.turn === 0 ? 1 : speed;
    function later(fn, ms) {
      const timer = setTimeout(() => {
        if (scheduled === timer && !modal.open && !document.hidden) update(fn);
      }, ms / delay);
      scheduled = timer;
    }
    switch (game.phase) {
      case "rolling": {
        if (!reduced) rollAnimation(560/delay,false);
        later(()=>M.reveal(game), reduced ? 35 : 560);
        break;
      }
      case "revealed":
        if (!reduced) rollAnimation(460/delay,true);
        later(()=>M.routes(game),1050);
        break;
      case "walking": later(()=>M.step(game), travelReport ? 1450 : reduced ? 65 : 202); break;
      case "done": later(()=>M.advance(game),game.renewed ? 3200*delay : game.payment ? 2200 : game.turn ? 1650 : 1500); break;
      case "receipt": break;
      default:
        if (game.turn !== 0) {
          const ms = {ready:1350,choose:550,vacant:950,expand:950,market:1250};
          later(()=>Rivals.play(game),game.payment ? 2200 : ms[game.phase] ?? 600);
        }
    }
  }

  function playerWindow(p, rank) {
    const active = current()===p && !p.outRank && game.phase!=="finished";
    const b = button("",()=>assets(p.id),"window player team"+p.id+(active?" current":""));
    if (p.outRank) {
      b.classList.add("eliminated");
      b.setAttribute("aria-label",p.name+"　破産　"+rank+"位");
      b.append(V.sprite("portrait",p.id,72),node("b","name",p.id ? p.name : "あなた"),
        node("span","net",rank+"位"),node("span","cash","破産"));
      return b;
    }
    const total = M.total(game,p);
    const marks = node("span","marks");
    const collected = [];
    M.seals.forEach((name,i)=>{
      const icon = V.sprite("seal",i,40);
      if (p.seals & (1<<i)) collected.push(name);
      else icon.className = "missing";
      marks.append(icon);
    });
    function balance(css, label, value) {
      const line = node("span",css+(value>=1000000 ? " large-value" : ""));
      line.append(node("span","balance-label",label),node("b","",M.fmt(value)),node("span","currency"," G"));
      return line;
    }
    const status = "紋章 " + (collected.join("・") || "なし");
    b.setAttribute("aria-label",(active ? "手番中　" : "")+p.name+"　"+rank+"位　総資産"+M.money(total)+"　現金"+M.money(p.cash)+"　"+status);
    b.title = p.name+"の資産内訳　"+status;
    b.append(V.sprite("portrait",p.id,72,game.winner===p.id ? 2 : 0),node("b","name",p.id ? p.name : "あなた"),marks,
      balance("net","資産",total),balance("cash","現金",p.cash));
    return b;
  }

  function paymentDetails() {
    const bill = game.payment;
    if (!bill) return;
    open(bill.shop+"の明細");
    content.append(row(M.names[bill.payer]+"の支払い","−"+M.money(bill.paid)),
      row(M.names[bill.seller]+"の受け取り","＋"+M.money(bill.paid)));
    if (bill.sales.length) content.append(row("自動で換金",bill.sales.join("・")));
    content.append(node("h3","",bill.district+"の株主配当"));
    bill.dividends.forEach((v,i)=>content.append(row(M.names[i],v ? "＋"+M.money(v) : "—")));
    content.append(small("銀行が買い物料の2割を持ち株の比率で分配します。1 G未満は切り捨てです。"));
    group(button("対局に戻る",dismiss));
  }

  const turnName = p => p.id ? p.name+"の番" : "あなたの番";
  function handoff() {
    const p = current(), box = el("handoff");
    box.className = "window team"+p.id;
    box.replaceChildren(V.sprite("portrait",p.id,80),node("strong","",turnName(p)));
    box.hidden = false;
  }

  function turnDisplay() {
    const phase = game.phase, done = phase==="finished";
    const p = done ? game.players[game.winner] : current();
    el("turn").className = "window team"+p.id;
    el("turn-log").replaceChildren(V.sprite("portrait",p.id,72,done ? 2 : 0));
    el("turn-name").textContent = done ? p.name+"の優勝" : turnName(p);
    el("payment").hidden = !game.payment || done;
    el("handoff").hidden = true;

    let info = "", notice = game.message;
    if (phase==="choose") {
      info = p.tickets ? "切符 "+p.tickets+"枚" : "";
      notice = p.id ? "行き先を選択中" : game.steps===game.face ? "光るマスを選択" : "切符を1枚使用";
    } else if (phase==="rolling") {
      notice = "";
    } else if (phase==="walking" && game.path.length) {
      info = "あと "+game.path.length+" マス";
      if (!travelReport) notice = game.lots[game.path.at(-1)].name+"へ";
    } else if (phase==="vacant" || phase==="take" || phase==="expand") {
      if (phase==="vacant") notice = here().name+"　"+(p.id ? M.money(here().base) : "買い物料 "+M.money(M.fee(game,here(),0,p.id)));
      if (phase==="expand") notice = "増資先を選択中";
    }
    el("phase").textContent = info;
    el("notice").classList.toggle("visually-hidden",phase==="revealed");
    el("notice").textContent = notice;
  }

  let walletKey = "";
  function render() {
    const b = game.board;
    el("game").dataset.renewal = String(game.renewal);
    el("game").classList.toggle("opening-night",game.renewed);
    el("city").textContent = b.name;
    el("rule-caption").textContent = survival ? "勝ち残り" : "目標";
    const remaining = game.players.filter(p=>!p.outRank).length;
    el("goal").textContent = survival ? (game.phase==="finished" ? "最後の1人" : "残り"+remaining+"人") : M.money(goals[b.id]);
    // Reuse the portraits and seals between steps until a visible value changes.
    const key = [game.turn,game.winner,...game.players.map(p=>[p.outRank,p.cash,p.seals,M.total(game,p)].join("/"))].join("|");
    if (walletKey !== key) {
      const ranks = M.ranking(game);
      el("players").replaceChildren(...game.players.map(p=>playerWindow(p,ranks.indexOf(p)+1)));
      walletKey = key;
    }
    turnDisplay();
    el("hover").hidden = true;
    field.replaceChildren();
    dice();
    V.paint(game);
    if (game.phase === "finished") {
      field.append(button("結果を見る",results));
      return;
    }
    if (game.phase === "receipt") {
      field.append(button("カードを見る",receipt));
      return;
    }
    if (game.turn !== 0 || ["rolling","revealed","walking","done"].includes(game.phase)) return;
    const skip = () => update(()=>M.pass(game));
    switch (game.phase) {
      case "ready": {
        const roll = button("サイコロ",()=>update(()=>M.roll(game,1+Math.floor(Math.random()*6))));
        roll.prepend(V.sprite("die",5,48));
        field.append(roll);
        break;
      }
      case "choose": {
        if (human().tickets) {
          const less = button("−1",()=>update(()=>M.routes(game,game.steps===game.face-1?0:-1)),"secondary adjust");
          const more = button("＋1",()=>update(()=>M.routes(game,game.steps===game.face+1?0:1)),"secondary adjust");
          less.disabled = game.face === 1;
          less.title = more.title = "星の切符で歩数を変更。もう一度押すと元に戻ります";
          less.setAttribute("aria-pressed",String(game.steps<game.face));
          more.setAttribute("aria-pressed",String(game.steps>game.face));
          field.append(less,more);
        }
        field.append(button("行き先 "+game.steps+"歩",()=>routes()));
        break;
      }
      case "draw": field.append(button("カードを選ぶ",pickCard)); break;
      case "market": field.append(button("見送る",skip,"secondary"),button("株を買う",()=>market())); break;
      case "vacant":
      case "take": {
        const plan = M.purchasePlan(game), label = game.phase === "take" ? "5倍買い" : "購入";
        const convert = plan.shortage && plan.balance >= 0;
        const buy = button(convert ? "株を売って"+label : label+" "+M.money(plan.charge),
          ()=>convert ? purchaseWithShares() : update(()=>M.acquire(game)));
        buy.disabled = plan.balance < 0;
        if (buy.disabled) el("notice").textContent += "　"+M.money(-plan.balance)+" 不足";
        else if (convert) el("notice").textContent += "　株で "+M.money(plan.shortage)+" 補填";
        field.append(button("見送る",skip,"secondary"),buy);
        break;
      }
      case "expand": {
        if (!game.lots.some(hasRoom)) el("notice").textContent = "全店が増資上限です";
        else if (!human().cash) el("notice").textContent = "増資には現金が必要です";
        else el("notice").textContent = "黄色い番号の店を選択";
        field.append(button("見送る",skip,"secondary"),button("増資する",()=>investments()));
        break;
      }
    }
  }

  function tileSummary(t) {
    if (t.kind !== "shop") return t.name;
    const d = game.districts[t.district];
    const text = t.owner < 0 ? "価格 "+M.money(t.base) :
      M.names[t.owner]+"の店　買い物料 "+M.money(M.fee(game,t));
    return d.name+"・"+t.name+"　"+text;
  }

  function destinationLabel(t) {
    if (t.kind==="shop") {
      if (t.owner<0) return "価格 "+M.money(t.base);
      if (t.owner===0) return "自分の店";
      return M.names[t.owner]+"へ "+M.money(M.fee(game,t));
    }
    if (t.kind==="festival") return "切符か賞金";
    if (t.kind==="seal") return "カード";
    if (t.kind==="bank" || t.kind==="exchange") return "株取引";
    return "";
  }

  function destinationRow(entry, t) {
    const icon = V.sprite(t.kind,t.kind==="seal" ? t.seal : 0,48);
    const name = node("b","route-name",t.name);
    if (t.kind==="shop") name.prepend(swatch(game.districts[t.district]));
    const cost = node("span",t.owner>0 ? "route-cost pay" : "route-cost",destinationLabel(t));
    entry.append(icon,name,cost);
  }

  function routeVia(entry, path) {
    const via = path.slice(0,-1).map(id=>game.lots[id]).filter(t=>t.kind==="bank" || t.kind==="seal");
    if (!via.length) return;
    const marks = node("span","route-via","経由");
    marks.setAttribute("role","img");
    marks.setAttribute("aria-label",via.map(t=>t.name).join("、")+"を経由");
    for (const t of via) marks.append(V.sprite(t.kind,t.seal,36));
    entry.append(marks);
  }

  function routes(destination) {
    if (game.phase !== "choose" || game.turn !== 0) return;
    const paths = game.options;
    const stops = new Map();
    paths.forEach((path,index)=>{
      const end = path.at(-1);
      if (!stops.has(end)) stops.set(end,[]);
      stops.get(end).push(index);
    });
    const choices = stops.get(destination);
    const multiple = choices?.length>1;
    const ticket = game.steps!==game.face ? "　切符 −1" : "";
    open((multiple ? "道を選ぶ" : "行き先")+"　"+game.steps+"マス"+ticket);
    const list = node("div","options route-list");
    const depart = i => {
      if (modal.open && game.options===paths) update(()=>M.depart(game,i));
    };
    const road = i => paths[i].map(id=>game.lots[id].name).join(" → ");
    if (!choices) {
      for (const [id,indices] of stops) {
        const i = indices[0], t = game.lots[id], fork = indices.length>1;
        const entry = button("",()=>fork ? routes(id) : depart(i),"option route-stop");
        destinationRow(entry,t);
        if (fork) entry.append(node("span","route-fork",indices.length+"通り ›"));
        else routeVia(entry,paths[i]);
        entry.title = fork ? tileSummary(t) : road(i);
        list.append(entry);
      }
      content.append(list);
      return;
    }

    const summary = node("div","route-stop destination");
    destinationRow(summary,game.lots[destination]);
    content.append(summary);
    const back = button("行き先一覧",()=>routes(),"flat");
    if (!multiple) {
      routeVia(summary,paths[choices[0]]);
      group(back,button("ここに進む",()=>depart(choices[0])));
      return;
    }
    // Only divergent paths to the same stop need directions. Match the board after rotation.
    const arrows = choices.map(i=>{
      const entry = button("",()=>depart(i),"option route-path");
      const turns = node("b","route-arrows");
      entry.append(turns);
      routeVia(entry,paths[i]);
      entry.title = road(i);
      entry.setAttribute("aria-label",entry.title);
      list.append(entry);
      return turns;
    });
    refreshMap = ()=>arrows.forEach((label,j)=>{label.textContent=V.pathDirections(game,paths[choices[j]]);});
    refreshMap();
    content.append(list);
    group(back);
  }

  function description(t) {
    return {
      bank:"4つの紋章で給料を獲得。通過時に株を買えます。"+(game.board.survival ? "" : "総資産が目標以上でここに戻ると優勝です。"),
      seal:"通過すると紋章を獲得。止まるとチャンスカードも引けます。",
      chance:"チャンスカードを1枚引きます。",
      festival:"星の切符を1枚獲得。3枚持っている場合は代わりに140 Gを受け取ります。",
      exchange:"好きな1地区の株を最大99株まで買えます。"
    }[t.kind];
  }

  function showTile(id) {
    const t = game.lots[id];
    open(t.name);
    if (t.kind === "shop") {
      const d = game.districts[t.district];
      const owner = t.owner < 0 ? "空き店" : game.players[t.owner].name;
      content.append(row("地区",d.name),row("店主",owner),row("店の価値",M.money(M.property(t))));
      if (t.owner >= 0) content.append(row("買い物料",M.money(M.fee(game,t))),row("増資の残り枠",M.money(M.expansionLimit(game,t))));
      else content.append(row("あなたが買った後の買い物料",M.money(M.fee(game,t,0,0))));
      content.append(row("株価",M.money(M.quote(d))));
      group(button("地区の状況",()=>district(d),"flat"));
    } else {
      content.append(paragraph(description(t)));
    }
    const visitors = game.players.filter(p=>!p.outRank && p.pos===id).map(p=>p.name);
    if (visitors.length) content.append(row("このマスにいる人",visitors.join("・")));
  }

  function district(d) {
    open(d.name + "の状況");
    content.append(row("株価",M.money(M.quote(d))));
    for (const p of game.players) content.append(row(p.name,M.owned(d,p.id)+"店 ／ "+p.shares[d.id]+"株"));
    content.append(node("h3","","お店"),storeListing(d));
    group(button("株取引を見る",()=>market(d.id),"flat"));
  }

  function assets(id) {
    const p = game.players[id], a = M.portfolio(game,p);
    open(p.name + "の資産");
    if (p.outRank) {
      content.append(row("破産・順位",p.outRank+"位"));
      group(button("対局に戻る",dismiss));
      return;
    }
    content.append(row("順位・レベル",(M.ranking(game).indexOf(p)+1)+"位　Lv."+p.level));
    content.append(row("総資産",M.money(a.total)),row("現金",M.money(p.cash)),row("持ち店",M.money(a.stores)),row("持ち株",M.money(a.stocks)));
    content.append(row("取得した紋章",M.seals.filter((_,i)=>p.seals & (1<<i)).join("・") || "まだありません"),row("星の切符",p.tickets+"枚"));
    for (const d of game.districts) {
      if (p.shares[d.id] || M.owned(d,p.id)) content.append(row(d.name,M.owned(d,p.id)+"店 ／ "+p.shares[d.id]+"株"));
    }
    group(button("持ち店を見る",()=>shops(id),"flat"));
  }

  function developmentInfo() {
    if (game.renewal === M.renewalLimit)
      return M.renewalNames[game.renewal]+"　増資上限"+M.renewalFactor(game.renewal)+"倍（最終）";
    const {vacant,percent} = M.development(game);
    const stage = M.renewalNames[game.renewal+1]+"へ";
    return stage+"　空き店 "+vacant+"　増資率 "+percent+"% / 95%";
  }

  function shops(id = -1) {
    open(id < 0 ? "お店と施設" : game.players[id].name+"の持ち店");
    const list = node("div","options");
    if (id < 0) list.append(option("自分の持ち店だけ表示","",()=>shops(0)));
    for (const t of game.lots) {
      if (id >= 0 && t.owner !== id) continue;
      const caption = t.kind === "shop" ? tileSummary(t) : "施設の効果を見る";
      const entry = option(t.name,caption,()=>showTile(t.id));
      if (t.kind === "shop") entry.prepend(swatch(game.districts[t.district]));
      list.append(entry);
    }
    if (!list.children.length) list.append(paragraph("持ち店はまだありません。"));
    content.append(list);
    if (id >= 0) group(button("すべてのお店と施設",()=>shops(),"flat"));
  }

  function storeListing(d) {
    const list = node("div","store-list");
    const head = node("div","store-line ledger-head");
    for (const title of ["店名","店主","価格","増資枠","買い物料"]) head.append(node("span","",title));
    list.append(head);
    for (const t of d.shops) {
      const line = button("",()=>showTile(t.id),"store-line");
      const vacant = t.owner < 0;
      line.append(node("span","",t.name),
        node("span",vacant ? "" : "team-label team"+t.owner,vacant ? "空き" : M.names[t.owner]),
        node("b","",M.fmt(M.property(t))),node("span","",vacant ? "—" : M.fmt(M.expansionLimit(game,t))),
        node("b",vacant ? "estimate" : "",M.fmt(vacant ? M.fee(game,t,0,0) : M.fee(game,t))));
      list.append(line);
    }
    list.append(small("金額は G。空き店の買い物料は、あなたが購入した場合の予想額です。"));
    return list;
  }

  function market(selected = 0) {
    open("株取引",true);
    const p = human(), buy = game.turn === 0 && M.canBuy(game), sell = game.turn === 0 && M.canSell(game);
    content.append(row("現金",M.money(p.cash)));
    if (game.priceHistory.length) {
      const entry = button("",priceHistory,"price-link");
      entry.append(node("small","","直近の株価変動"),priceLine(game.priceHistory[0]),node("b","","履歴を見る ›"));
      content.append(entry);
    }
    content.append(small(buy ? "1地区で最大99株まで購入できます。" : sell ? "この手番で1回売れます。" : "現在は売買できません。"));
    const ledger = node("div","ledger"), head = node("div","stock-line ledger-head");
    head.append(node("span","","地区"),node("span","","株価 G"));
    for (const player of game.players) head.append(node("span","team-label team"+player.id,player.name));
    ledger.append(head);
    const detail = node("div","market-detail"), lines = [];
    for (const d of game.districts) {
      const line = button("",()=>select(d),"stock-line");
      const name = node("span","",d.name);
      name.prepend(swatch(d));
      line.append(name,node("b","",M.fmt(M.quote(d))));
      for (const player of game.players) {
        const n = player.shares[d.id];
        line.append(node("span",n ? "stake" : "empty",n ? M.fmt(n) : "—"));
      }
      line.setAttribute("aria-label",d.name+"、株価"+M.money(M.quote(d))+"、"+
        game.players.map(a=>a.name+" "+a.shares[d.id]+"株").join("、"));
      ledger.append(line);
      lines.push(line);
    }
    function select(d) {
      lines.forEach((line,i)=>line.setAttribute("aria-pressed",String(i===d.id)));
      const bar = node("div","trade-row");
      const title = node("div");
      title.append(node("b","",d.name+"　"+M.money(M.quote(d))),
        small("あなたの持ち株 "+p.shares[d.id]+" 株 ／ 持ち店 "+M.owned(d,p.id)+" 軒"));
      bar.append(title);
      if (sell && p.shares[d.id]) bar.append(button("売る",()=>trade(d,false),"minor"));
      if (buy) {
        const b = button("買う",()=>trade(d,true),"minor primary");
        b.disabled = M.quote(d) > p.cash;
        bar.append(b);
      }
      detail.replaceChildren(bar,storeListing(d));
    }
    content.append(ledger,detail);
    select(game.districts[selected] ?? game.districts[0]);
    if (game.phase === "market" && game.turn === 0) group(button("買わずに進む",()=>update(()=>M.pass(game)),"flat"));
  }

  function purchaseWithShares(first = -1) {
    const plan = M.purchasePlan(game,first);
    if (!plan || plan.balance < 0 || !plan.shortage || game.turn !== 0) return;
    const t = here(), p = human();
    const label = game.phase === "take" ? "5倍買い" : "購入";
    open(t.name+"を"+label);
    content.append(row(game.districts[t.district].name+"・"+t.name,M.money(plan.charge)),
      row("現在の現金",M.money(p.cash)),row("不足分",M.money(plan.shortage)));
    const holdings = game.districts.filter(d=>p.shares[d.id]);
    if (holdings.length>1) {
      content.append(node("h3","","先に売る地区"),small("足りない分は、ほかの地区の株で補います。"));
      const choices = node("div","sale-order");
      for (const d of holdings) {
        const choice = button(d.name+" "+M.fmt(p.shares[d.id])+"株",()=>purchaseWithShares(d.id),"flat");
        choice.prepend(swatch(d));
        choice.setAttribute("aria-pressed",String(plan.sales[0].id===d.id));
        choices.append(choice);
      }
      content.append(choices);
    }
    content.append(node("h3","","売却する株"));
    for (const s of plan.sales) {
      const d = game.districts[s.id];
      content.append(row(d.name+" "+s.count+"株 × "+M.money(s.price),"＋"+M.money(s.value)),
        small("残り "+M.fmt(p.shares[s.id]-s.count)+"株"+(s.after!==s.price ? "　"+d.name+"の株価 "+s.price+" → "+M.money(s.after) : "")));
    }
    content.append(row("購入後の現金",M.money(plan.balance)),row("購入後の買い物料",M.money(M.fee(game,t,0,0))));
    group(button("戻る",dismiss,"flat"),button("株を売って"+label,()=>update(()=>M.acquire(game,first))));
  }

  function quantity(unit, limit, preferred, describe, label, confirm, back, panel = content) {
    const form = node("div","amount"), input = node("input"), slider = node("input");
    input.type = "number";
    slider.type = "range";
    for (const control of [input,slider]) {
      control.min = "1";
      control.max = String(limit);
      control.step = "1";
      control.value = String(Math.min(limit,preferred));
      control.setAttribute("aria-label",label+"数量（"+unit+"）");
    }
    const preview = node("div","preview");
    const submit = button(label,()=>update(()=>confirm(Number(input.value))));
    function refresh() {
      const n = Number(input.value);
      submit.disabled = !Number.isInteger(n) || n < 1 || n > limit;
      if (submit.disabled) preview.textContent = "1～"+M.fmt(limit)+"の整数を入力してください。";
      else {
        slider.value = String(n);
        preview.replaceChildren(...describe(n));
      }
    }
    input.addEventListener("input",refresh);
    slider.addEventListener("input",()=>{input.value = slider.value;refresh();});
    const max = button("最大",()=>{input.value = String(limit);refresh();},"minor");
    form.append(node("span","",unit==="株" ? "株数" : "増資額"),input,max,slider);
    const actions = node("div","ctas");
    actions.append(button("戻る",back,"flat"),submit);
    panel.append(form,preview,actions);
    refresh();
  }

  function trade(d, buying) {
    const p = human(), price = M.quote(d);
    const limit = Math.min(99,buying ? Math.floor(p.cash/price) : p.shares[d.id]);
    if (limit < 1) return;
    open(d.name + (buying ? "株を買う" : "株を売る"));
    content.append(row("1株の価格",M.money(price)),row("現在の保有数",p.shares[d.id]+" 株"),row("現金",M.money(p.cash)));
    quantity("株",limit,30,n => {
      const after = n >= 10 ? M.quote(d,0,buying?1:-1) : price;
      const cost = price*n;
      return [row(buying?"購入代金":"売却代金",M.money(cost)),row(d.name+"の株価",price+" → "+M.money(after)),row("残る現金",M.money(p.cash+(buying?-cost:cost)))];
    }, buying?"購入する":"売却する", n=>M.order(game,d.id,buying?n:-n),()=>market(d.id));
  }

  const hasRoom = t => t?.owner === 0 && M.expansionLimit(game,t)>0;
  const canExpand = t => game.turn === 0 && game.phase === "expand" && human().cash > 0 && hasRoom(t);

  function investmentPanel(owned,selected,choosing) {
    const layout = node("div","invest-layout"), locator = node("div","locator");
    const map = node("canvas","invest-map"), focus = node("div","invest-focus");
    const panel = node("div","invest-controls");
    locator.append(map,focus);
    layout.append(locator,panel);
    content.append(layout);
    function highlight(t) {
      selected = t;
      V.investmentMap(map,game,t?.id ?? -1);
      if (!t) {
        focus.textContent = owned.some(hasRoom) ? "現金がありません" : "全店が増資上限です";
        return;
      }
      const d = game.districts[t.district], number = owned.indexOf(t)+1;
      const name = node("strong",""," "+d.name+"・"+t.name);
      name.prepend(swatch(d));
      focus.replaceChildren(node("b","shop-no",number),name,
        small("店の価値 "+M.money(M.property(t))+"　買い物料 "+M.money(M.fee(game,t))));
      map.setAttribute("aria-label","店番号"+number+" "+d.name+"の"+t.name+"を黄色で表示");
      for (const [i,entry] of Array.from(panel.querySelectorAll(".option")).entries())
        entry.setAttribute("aria-current",String(owned[i]===t));
    }
    if (choosing) {
      map.classList.toggle("selectable",true);
      map.addEventListener("click",e=>{
        const t = game.lots[V.investmentHit(map,e)];
        if (canExpand(t)) expansion(t);
      });
    }
    refreshMap = ()=>V.investmentMap(map,game,selected?.id ?? -1);
    return {panel,highlight};
  }

  function investments(preferred = here()) {
    open("増資するお店を選ぶ",true);
    const owned = game.lots.filter(t=>t.owner===0);
    const selected = canExpand(preferred) ? preferred : owned.find(canExpand);
    const {panel,highlight} = investmentPanel(owned,selected,true);
    const list = node("div","options invest-list");
    panel.append(paragraph(developmentInfo()),paragraph("現金 "+M.money(human().cash)),list);
    owned.forEach((t,i)=>{
      const d = game.districts[t.district], cap = M.expansionLimit(game,t);
      const entry = option(d.name+"・"+t.name+(t===here() ? "（現在地）" : ""),
        (cap ? "増資枠 "+M.money(cap) : "増資上限")+"　保有 "+human().shares[d.id]+"株",()=>expansion(t));
      entry.prepend(node("b","shop-no",i+1),swatch(d));
      entry.disabled = !canExpand(t);
      entry.addEventListener("focus",()=>highlight(t));
      entry.addEventListener("pointerenter",e=>{if (!entry.disabled && e.pointerType==="mouse") highlight(t);});
      list.append(entry);
    });
    highlight(selected);
    group(button("増資を見送る",()=>update(()=>M.pass(game)),"flat"));
  }

  function expansion(t) {
    if (!canExpand(t)) return;
    const owned = game.lots.filter(s=>s.owner===0);
    const d = game.districts[t.district], limit = Math.min(human().cash,M.expansionLimit(game,t));
    open((owned.indexOf(t)+1)+"　"+d.name+"・"+t.name+"に増資",true);
    const {panel,highlight} = investmentPanel(owned,t,false);
    highlight(t);
    panel.append(row("残り増資枠",M.money(M.expansionLimit(game,t))),row("現金",M.money(human().cash)));
    quantity("G",limit,limit,n=>{
      const increase = M.quote(d,n) - M.quote(d);
      const rows = [
        row("買い物料",M.fmt(M.fee(game,t))+" → "+M.money(M.fee(game,t,n))),
        row(d.name+"の株価",M.quote(d)+" → "+M.money(M.quote(d,n))),
        row("残る現金",M.money(human().cash-n))
      ];
      for (const p of game.players) {
        if (p.id === 0 || p.shares[d.id]) rows.push(row(p.name+"の株式評価益","＋"+M.money(increase*p.shares[d.id])));
      }
      return rows;
    },t.name+"に増資",n=>M.invest(game,t.id,n),()=>investments(t),panel);
  }

  function pickCard() {
    if (game.phase !== "draw" || game.turn !== 0) return;
    open("カードを1枚選ぶ");
    modal.className = "card-picker";
    const grid = node("div","card-tray"), hint = node("div","preview");
    hint.setAttribute("aria-live","polite");
    function describe(move) {
      const own = move.bonus ? move.line.length+"連 ＋"+M.money(move.bonus) : "";
      const other = move.block;
      const block = other ? M.names[other.id]+"の"+other.length+"連を阻止" : "";
      return [own,block].filter(Boolean).join("　");
    }
    function preview(move) {
      hint.textContent = describe(move) || "連続で賞金　！は阻止";
      Array.from(grid.children).forEach((item,i)=>item.classList.toggle("linked",move.line.includes(i)));
    }
    game.tray.forEach((slot,index)=>{
      if (slot.owner < 0) {
        const move = M.cardMove(game,index);
        const b = button(move.bonus ? move.line.length+"連" : "",()=>update(()=>M.draw(game,index)),
          "sealed"+(move.bonus?" reward":""));
        if (move.block) b.append(node("span","block-mark","!"));
        b.setAttribute("aria-label",(Math.floor(index/M.cardSide)+1)+"行"+(index%M.cardSide+1)+"列。"+(describe(move)||"カードを引く"));
        b.addEventListener("pointerenter",()=>preview(move));
        b.addEventListener("focus",()=>preview(move));
        grid.append(b);
      } else {
        const face = node("div","opened team"+slot.owner);
        face.append(V.sprite("actor",slot.owner,48));
        face.title = M.names[slot.owner]+"　"+slot.title+"　"+slot.effect+"　"+slot.outcome;
        face.setAttribute("role","img");
        face.setAttribute("aria-label",face.title);
        grid.append(face);
      }
    });
    content.append(grid,hint);
    grid.querySelector(".sealed").focus({preventScroll:true});
  }

  function receipt() {
    const c = game.card;
    open((game.turn ? current().name : "あなた")+"のカード");
    modal.className = "card-summary";
    const article = node("article","receipt");
    const mini = node("div","card-mini");
    mini.setAttribute("aria-hidden","true");
    game.tray.forEach((slot,i)=>{
      const cell = node("span",slot.owner<0 ? "" : "team"+slot.owner);
      const order = c.move.line.indexOf(i);
      if (order>=0) {
        cell.classList.add("lit");
        cell.style.animationDelay = (320+order*85)+"ms";
      }
      if (i===c.move.index) cell.textContent = "★";
      mini.append(cell);
    });
    const art=node("div","card-art");
    art.append(panorama(game.turn,c.art),mini);
    article.append(art,node("h3","",c.title),node("strong","",c.effect));
    if (c.outcome) article.append(node("div","bonus",c.outcome));
    content.append(article);
    const proceed = button(game.turn ? "スキップ" : c.market ? "株取引へ" : "OK",()=>{
      if (game.card !== c || game.phase !== "receipt" || !modal.open) return;
      const showMarket = c.market && game.turn===0;
      update(()=>M.acknowledge(game));
      if (showMarket) market();
    },"primary card-next"+(game.turn ? " timed" : ""));
    group(proceed);
    proceed.focus({preventScroll:true});
    schedule();
  }

  function results() {
    open("決算発表");
    const first = game.players[game.winner];
    const title = node("div","podium");
    title.append(panorama(first.id,null),node("b","",first.name+"の優勝！"));
    content.append(title,paragraph(game.message));
    M.ranking(game).forEach((p,i)=>{
      content.append(row((i+1)+"位　"+p.name,p.outRank ? "破産" : M.money(M.total(game,p))));
    });
    group(button("ステージ選択",stages,"flat"),button("もう一度",()=>restart(game.board)));
  }

  function goalSettings() {
    const match = game, id = game.board.id, old = goals[id], ended = game.phase === "finished";
    let last = survival;
    open("勝利条件を設定");
    const modes = node("div","goal-modes");
    const targetMode = button("目標金額",()=>{last=false;refresh();},"flat");
    const lastMode = button("最後の1人まで",()=>{last=true;refresh();},"flat");
    modes.append(targetMode,lastMode);
    const amountPanel = node("div");
    const area = node("div","goal-input"), field = node("input");
    field.type = "text";
    field.inputMode = "numeric";
    field.value = String(old);
    field.setAttribute("aria-label","目標総資産（G）");
    area.append(field,node("b","","G"));
    const presets = node("div","goal-presets");
    for (const value of [5000,10000,20000,Boards[id].target]) {
      const title = presets.children.length===3 ? "標準に戻す" : M.money(value);
      presets.append(button(title,()=>{field.value=String(value);refresh();},"flat"));
    }
    amountPanel.append(area,small("2,001～100,000 G（標準 100,000 G）"),presets);
    const info = node("div","preview");
    info.setAttribute("aria-live","polite");
    const submit = button("設定する",()=>{
      const amount = last ? old : read();
      if (game !== match || !M.validGoal(amount)) return;
      if (amount===old && last===survival) return dismiss();
      if (!ended && !M.setGoal(game,amount,last)) return;
      goals[id] = amount;
      survival = last;
      render();
      if (!ended && game.phase==="finished") {
        finalSound();
        results();
      } else dismiss();
    });
    function read() {
      const digits = field.value.normalize("NFKC").trim();
      return /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(digits) ? Number(digits.replaceAll(",","")) : NaN;
    }
    function refresh() {
      lastMode.setAttribute("aria-pressed",String(last));
      targetMode.setAttribute("aria-pressed",String(!last));
      amountPanel.hidden = last;
      const n = read();
      submit.disabled = !last && !M.validGoal(n);
      field.setAttribute("aria-invalid",String(submit.disabled));
      const wins = !last && !ended && (survival || n!==old) && current().pos===game.board.bank && M.total(game,current())>=n;
      submit.textContent = wins && !submit.disabled ? "変更して決算" : "設定する";
      info.textContent = last ? "破産した人から脱落し、最後に残った1人が優勝。金額・ラウンド制限なし。自分の脱落後は観戦できます。" :
        submit.disabled ? "2,001～100,000 の整数を入力してください。" :
        wins ? "銀行にいる"+current().name+"が目標を満たすため、変更すると優勝が決まります。" :
        "総資産 "+M.money(n)+" 以上で銀行に戻ると優勝。誰かが破産すると決算します。";
    }
    field.addEventListener("input",refresh);
    content.append(modes,amountPanel,info,small((ended ? "次の対局から適用。" : "今の対局から適用。")+
      "勝利条件は全ステージ共通、金額はステージ別です。再読み込みで標準に戻ります。"));
    group(button("キャンセル",dismiss,"flat"),submit);
    refresh();
  }

  function stages() {
    open("ステージ選択",true);
    const grid = node("div","stage-grid");
    for (const b of Boards) {
      const selected = b.id===game.board.id;
      const entry = button("",()=>selected && game.phase!=="finished" ? dismiss() : confirmStart(b),"option");
      if (selected) entry.setAttribute("aria-current","true");
      entry.append(V.thumbnail(b),node("strong","",pad(b.id+1)+" "+b.name),small(ruleName(b.id)+" ／ "+b.districts.length+"地区"));
      grid.append(entry);
    }
    content.append(grid);
  }

  function help() {
    open("星見商会の遊び方");
    const entries = [
      ["都市再開発","空き店ゼロで街全体の増資率が95%以上になるたび、増資上限が通常の1.5倍、2倍、2.5倍、最大3倍へと上がります。給料は最初の再開発時の金額で各自固定。進み具合はメニューで確認できます。"],
      ["勝つには",game.board.survival ? "破産した人から脱落。最後に残った1人が優勝です。目標金額やラウンドの上限はありません。自分が破産したら観戦できます。" :
        "あなたは白猫のシロです。店と株と現金の合計を "+M.money(game.board.target)+" 以上にして、一番早く銀行へ戻ると優勝。誰かが破産したら残りの人の総資産で決算します。"],
      ["行き先を選ぶ","光るマスか「行き先」の一覧から選びます。一覧の「経由」は途中の紋章や銀行です。同じマスに着く道が複数あるときは、進みたい矢印の列を押します。直前のマスには戻れません。"],
      ["盤面を拡大する","右上の虫眼鏡で拡大すると駒を追って地図が動きます。ドラッグや右上の小地図で表示位置を変えられます。小地図の白枠は表示範囲、黄枠は行き先です。"],
      ["星の切符","出目のあとに「−1」「＋1」を押して歩数を調整できます。もう一度押すと元の出目に戻ります。行き先決定時に1枚消費。給料や星祭りで入手し、3枚まで持てます。"],
      ["4つの紋章","太陽・月・葉・雪を通り、銀行へ戻ると給料を受け取ってレベルアップ。基本給680 Gにレベル×110 Gと持ち店の価値の1割が加わります。そろうまで紋章を持ち越せます。"],
      ["勝利条件","左上の★で勝利条件を切り替えられます。目標金額はステージ別です。手番の人が銀行で変更後の目標に達している場合はその場で優勝です。破産した人は復帰しません。"],
      ["チャンスカード","紋章かチャンスのマスに止まると、4人で共有する64枚から1枚を引きます。CPUの結果は3秒で自動的に閉じます。手番の顔を押すと対局の記録で確認できます。"],
      ["連続ボーナス","自分の色を縦・横・斜めにそろえると賞金が出ます。今回置いたマスを含む最長の1列が対象です。2連から8連の順に "+M.awards.slice(2).map(M.fmt).join("、")+" G。！は相手の3連以上を阻止できる場所です。64枚を開くと次回は新しい盤になります。"],
      ["店と買い物料","空き店には価格、色つきの値札には買い物料が出ます。拡大すると、空き店の下段に購入後の買い物料も表示されます。同じ地区に店を集めると買い物料と増資の上限が上がります。相手の店は支払い後に価値の5倍で買い取れます。"],
      ["先に株を買ってから増資","出発前・銀行通過時・取引所に止まったときに、1地区を選んで最大99株買えます。自分の店に止まると、離れた場所を含む好きな持ち店1軒に増資できます。地区の増資が合計32 G増えるごとに1株あたり1 G値上がりします。"],
      ["増資先の選び方","黄色い番号札の店を直接押すか、一覧で店を選びます。一覧の番号は地図と共通です。金額の入力中も選択した店が黄色く表示されます。"],
      ["株価の変動","株価が上がった地区の店には緑の▲、下がった地区には赤の▼が付きます。株取引の「履歴を見る」で変動した地区・金額・理由を確認できます。"],
      ["相乗りと売却","買い物料の2割相当を銀行がその地区の株主へ持ち株に応じて配ります。10株以上の売買で株価は1 G動きます（下限4 G）。株取引からの売却は自分の手番で1回まで。買い物料が足りないときは株、店の順に自動で換金します。"],
      ["株を売って店を買う","購入や5倍買いで現金が不足すると、必要な株数を計算します。先に売る地区を選べます。足りない分は購入後の持ち店が少ない地区から補います。確定時の換金は通常の売却とは別枠です。"],
      ["操作と記録","手番は自動で交代します。各人の小窓を押すと資産や紋章、支払い時の「明細」で配当を確認できます。右上の倍率でCPUの速さを変更できます。メニューを開くと一時停止します。手番の顔を押すと直近150件の記録を読めます。再読み込みで新しい対局になります。"]
    ];
    for (const [title,desc] of entries) content.append(node("h3","",title),paragraph(desc));
  }

  function journal() {
    open("対局の記録");
    let group = null, previous = "";
    for (const line of game.history) {
      const [round,name,...parts] = line.split("　");
      const id = M.names.indexOf(name);
      if (id<0 || !parts.length) {
        content.append(node("div","record",line));
        previous = "";
        continue;
      }
      if (previous !== round+name) {
        previous = round+name;
        group = node("section","play-record team"+id);
        const head = node("div","record-head");
        head.append(V.sprite("actor",id,40),node("strong","",name+(id ? "" : "（あなた）")),node("small","",round));
        group.append(head);
        content.append(group);
      }
      group.append(node("div","record",parts.join("　")));
    }
  }
  let refreshSoundSettings = null;
  function soundSettings() {
    open("サウンド設定");
    const controls = node("div","sound-controls");
    const toggle = button("",toggleSound,"secondary");
    toggle.setAttribute("aria-label","すべての音");
    const level = node("strong");
    const slider = node("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "100";
    slider.step = "1";
    slider.setAttribute("aria-label","効果音の音量");
    slider.addEventListener("input",()=>{
      Sound.setVolume(Number(slider.value));
      refreshSoundSettings?.();
    });
    const music = slider.cloneNode();
    music.min = "0";
    music.setAttribute("aria-label","BGMの音量");
    const musicLevel = node("strong");
    music.addEventListener("input",()=>{
      Sound.setMusicVolume(Number(music.value));
      refreshSoundSettings?.();
    });
    controls.append(toggle,level,slider,node("strong","","BGM"),musicLevel,music);
    const hint = small("");
    hint.setAttribute("role","status");
    const grid = node("div","sound-samples");
    const samples = [
      ["roll","サイコロ"],["shop","店舗購入"],["invest","増資"],["pay","買い物料"],
      ["buy","株の購入"],["sell","株の売却"],["card","チャンスカード"],
      ["combo","連続ボーナス"],["payday","給料"],["win","優勝"]
    ];
    for (const [name,title] of samples) {
      const sample = button(title,()=>{
        if (Sound.enabled && !Sound.unavailable) Sound.preview(name);
      },"flat");
      sample.setAttribute("aria-label",title+"の効果音を試聴");
      grid.append(sample);
    }
    refreshSoundSettings = ()=>{
      const on = Sound.enabled && !Sound.unavailable;
      toggle.textContent = on ? "音 オン" : "音 オフ";
      music.disabled = Sound.unavailable;
      music.value = String(Sound.musicVolume);
      musicLevel.textContent = Sound.musicVolume ? Sound.musicVolume+"%" : "オフ";
      toggle.setAttribute("aria-pressed",String(on));
      toggle.disabled = slider.disabled = Sound.unavailable;
      slider.value = String(Sound.volume);
      slider.setAttribute("aria-valuetext",Sound.volume+"%");
      level.textContent = "効果音 "+Sound.volume+"%";
      hint.textContent = Sound.unavailable ? "この環境では効果音を利用できません。" :
        !on ? "音をオンにすると試聴できます。" :
        !Sound.volume ? "効果音の音量を上げると試聴できます。" : "聞きたい場面を選んでください。";
      for (const sample of grid.children) sample.disabled = !on || !Sound.volume;
    };
    refreshSoundSettings();
    content.append(controls,node("h3","","試聴"),hint,grid,
      node("p","","音源の取り出し・ゲーム外での利用は禁止です。利用条件を守ってお楽しみください。"));
    group(button("メニューへ",menu,"flat"),button("対局に戻る",dismiss));
  }

  function syncMotion() {
    reduced = quiet || motionPreference.matches;
    document.documentElement.classList.toggle("quiet",reduced);
    if (reduced) endIllustration();
    V.activity(game,reduced,modal.open || document.hidden);
    if (game.phase==="rolling" || game.phase==="revealed") {
      dice();
      if (!modal.open) schedule();
    }
    if (modal.open && content.querySelector(".motion-option")) menu();
  }
  motionPreference.addEventListener?.("change",syncMotion);

  function shortcuts() {
    for (const [id,kind] of [["stock","exchange"],["property","shop"]]) {
      const canvas=el(id).querySelector("canvas");
      canvas.replaceWith(V.sprite(kind,0,V.diorama?80:36));
    }
  }

  function graphicsPicker() {
    const choices=node("div","graphics-picker");
    choices.setAttribute("role","group");
    choices.setAttribute("aria-label","グラフィック");
    for (const [mode,title] of [["diorama","星灯りのジオラマ"],["classic","クラシック"]]) {
      const modern=mode==="diorama";
      const choice=button("",()=>{
        if (modern!==V.diorama) {
          V.setGraphics(mode);
          walletKey="";
          shortcuts();
          render();
        }
        dismiss();
      },"graphics-choice");
      choice.setAttribute("aria-pressed",String(modern===V.diorama));
      choice.append(V.sample(modern),node("span","",title));
      choices.append(choice);
    }
    return choices;
  }
  function menu() {
    open("星見商会　ラウンド "+game.round);
    content.append(node("h3","","グラフィック"),graphicsPicker());
    const list = node("div","options");
    const motion = option("演出を控えめに",motionPreference.matches ? "端末の設定に合わせています" : quiet ? "オン" : "オフ",()=>{
      quiet=!quiet;
      syncMotion();
      content.querySelector(".motion-option")?.focus({preventScroll:true});
    });
    motion.classList.add("motion-option");
    motion.disabled = motionPreference.matches;
    motion.setAttribute("aria-pressed",String(reduced));
    list.append(option("遊び方","",help),option("お店と施設",developmentInfo(),()=>shops()),option("ステージ選択",game.board.name,stages),
      option("勝利条件を設定",ruleName(game.board.id),goalSettings),
      option("サウンド設定",Sound.unavailable ? "利用できません" : Sound.enabled ? "BGM "+Sound.musicVolume+"%　効果音 "+Sound.volume+"%" : "オフ",soundSettings),
      motion,option("対局の記録","",journal),option("最初から遊ぶ","",()=>confirmStart(game.board)));
    content.append(list);
    group(button("対局に戻る",dismiss));
  }

  function setZoom(on) {
    el("zoom").setAttribute("aria-pressed",String(on));
    el("zoom").title = on ? "全体を表示" : "盤面を拡大";
    el("zoom").setAttribute("aria-label",el("zoom").title);
  }

  function syncSound() {
    el("sound").setAttribute("aria-pressed",String(Sound.enabled));
    el("sound").disabled = Sound.unavailable;
    el("sound").title = Sound.unavailable ? "この環境では効果音を利用できません" :
      Sound.enabled ? "音をオフにする" : "音をオンにする";
    refreshSoundSettings?.();
  }
  function toggleSound() {
    Sound.setEnabled(!Sound.enabled).then(syncSound);
    syncSound();
  }

  function closeSheet() {
    if (game.phase === "receipt" && content.querySelector(".receipt")) update(()=>M.acknowledge(game));
    else dismiss();
  }
  el("close").onclick = closeSheet;
  modal.addEventListener("cancel",event=>{event.preventDefault();closeSheet();});
  modal.addEventListener("click",event=>{
    if (event.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) closeSheet();
  });
  el("menu").onclick = menu;
  el("stage").onclick = stages;
  el("goal-settings").onclick = goalSettings;
  el("turn-log").onclick = journal;
  el("stock").onclick = ()=>market();
  el("payment").onclick = paymentDetails;
  el("property").onclick = ()=>shops();
  el("zoom").onclick = ()=>setZoom(V.zoom(game));
  Sound.onError = syncSound;
  el("score").addEventListener("load",Sound.syncMusic);
  el("sound").onclick = toggleSound;
  el("pace").onclick = ()=>{
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    el("pace").textContent = speed+"×";
    el("pace").classList.toggle("fast",speed>1);
    if (game.turn > 0) schedule();
  };
  if (!document.fullscreenEnabled) el("full").hidden = true;
  el("full").onclick = async()=>{
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      if (modal.open) return;
      open("全画面表示");
      content.append(paragraph("この環境では全画面表示を利用できません。"));
    }
  };
  document.addEventListener("visibilitychange",()=>{
    Sound.syncMusic();
    if (document.hidden) {
      endIllustration();
      Sound.stop();
    }
    schedule();
  });
  V.attach(()=>game,id=>{
    if (modal.open) return;
    if (game.turn===0 && game.phase==="choose" && game.options.some(path=>path.at(-1)===id)) routes(id);
    else if (canExpand(game.lots[id])) expansion(game.lots[id]);
    else showTile(id);
  }, id=>{
    el("hover").hidden = id < 0 || modal.open;
    if (id >= 0) el("hover").textContent = tileSummary(game.lots[id]);
  });
  shortcuts();
  const observer = new ResizeObserver(()=>{
    V.layout(game);
    if (modal.open) refreshMap?.();
  });
  observer.observe(el("playfield"));
  observer.observe(el("world"));
  V.layout(game);
  render();
})();
