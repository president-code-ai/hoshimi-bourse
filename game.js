"use strict";

// A match owns its mutable economy. The map can be reused for the next game.
const Hoshimi = (() => {
  const names = ["シロ", "ポンタ", "ミミ", "コハク"];
  const seals = ["太陽", "月", "葉", "雪"];
  const active = game => game.players[game.turn];
  const fmt = value => value.toLocaleString("ja-JP");
  const money = value => fmt(value) + " G";
  const bit = seal => 1 << seal;
  const cardSide = 8;
  const awards = [0,0,60,150,270,420,600,810,1050];
  const validGoal = n => Number.isInteger(n) && n > 2000 && n <= 100000;

  function cardTray(random) {
    const cards = Array.from({length:cardSide*cardSide}, (_, i) => ({number:i+1, owner:-1}));
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }

  function start(board, random = Math.random) {
    const players = names.map((name, id) => ({
      name, id, cash: 2000, pos: board.bank, prev: -1, seals: 0, level: 1, outRank: 0,
      tickets: 1, shares: board.districts.map(() => 0)
    }));
    const lots = board.tiles.map((tile, id) => ({ ...tile, id, owner: -1, added: 0 }));
    const districts = board.districts.map((name, id) => {
      const shops = lots.filter(t => t.kind === "shop" && t.district === id);
      const initial = Math.round(shops.reduce((sum, t) => sum + t.base, 0) / shops.length / 18);
      return { id, name, shops, initial, pressure: 0 };
    });
    return {
      board, players, lots, districts, turn: 0, round: 1, phase: "ready", face: 0,
      options: [], path: [], sold: false, opening: true, winner: null, card: null,
      payment: null, tray: cardTray(random), random, priceHistory: [],
      renewal: 0, renewed: false, fixedPay: null,
      message: "出発前に株を買えます",
      history: [board.name + "で開幕。" + (board.survival ? "最後の1人まで対戦。" : "目標は "+money(board.target)+"。")]
    };
  }

  function announce(g, message, record = message) {
    g.message = message;
    g.history.unshift("R." + g.round + "　" + active(g).name + "　" + record);
    if (g.history.length > 150) g.history.pop();
  }

  const property = t => t.base + t.added;
  const owned = (district, id) => district.shops.filter(t => t.owner === id).length;
  const countMarks = p => seals.filter((_, i) => p.seals & bit(i)).length;

  function quote(d, extra = 0, pressureChange = 0) {
    const expansion = d.shops.reduce((total, t) => total + t.added, extra);
    return Math.max(4, d.initial + d.pressure + pressureChange + Math.floor(expansion / 32));
  }

  function prices(g) {
    return g.districts.map(d => quote(d));
  }
  // Record the net change per district, including sales of several assets at once.
  function recordPrices(g, previous, reason) {
    for (const d of g.districts) {
      const before = previous[d.id], after = quote(d);
      if (after === before) continue;
      g.priceHistory.unshift({district:d.id, before, after, reason, turn:g.turn, round:g.round});
    }
    if (g.priceHistory.length > 100) g.priceHistory.length = 100;
  }

  function portfolio(g, p) {
    const stores = g.lots.reduce((v, t) => v + (t.owner === p.id ? property(t) : 0), 0);
    const stocks = p.shares.reduce((v, q, i) => v + q * quote(g.districts[i]), 0);
    return { stores, stocks, total: p.cash + stores + stocks };
  }

  const total = (g, p) => portfolio(g, p).total;
  function ranking(g) {
    return g.players.slice().sort((a, b) => {
      if (a === b) return 0;
      if (a.id === g.winner) return -1;
      if (b.id === g.winner) return 1;
      return a.outRank - b.outRank || total(g, b) - total(g, a) || b.cash - a.cash || a.id - b.id;
    });
  }

  const renewalNames = Object.freeze(["通常","再開発Ⅰ","再開発Ⅱ","再開発Ⅲ","再開発Ⅳ"]);
  const renewalLimit = renewalNames.length - 1;
  const renewalFactor = stage => 1 + stage / 2;

  function capacity(g, t) {
    if (t.owner < 0) return 0;
    const district = g.districts[t.district];
    const count = owned(district, t.owner);
    const multiplier = count === district.shops.length ? 6 : [0, .75, 1.75, 3, 4.5][count];
    return Math.floor(t.base * multiplier * renewalFactor(g.renewal));
  }

  function expansionLimit(g, t) {
    return Math.max(0, capacity(g,t) - t.added);
  }

  function development(g) {
    let vacant = 0, invested = 0, limit = 0;
    for (const d of g.districts) for (const t of d.shops) {
      if (t.owner < 0) { vacant++; continue; }
      const cap = capacity(g,t);
      // A takeover can leave a shop above its new owner's limit.
      invested += Math.min(t.added,cap);
      limit += cap;
    }
    return {vacant, percent:limit ? Math.floor(100*invested/limit) : 0};
  }

  function checkDevelopment(g) {
    if (g.renewal >= renewalLimit) return;
    const {vacant,percent} = development(g);
    if (vacant || percent < 95) return;
    if (!g.fixedPay) g.fixedPay = g.players.map(p=>payDay(g,p));
    g.renewal++;
    g.renewed = true;
    announce(g, renewalNames[g.renewal]+"　増資上限"+renewalFactor(g.renewal)+"倍"+
      (g.renewal===1 ? "・給料固定" : g.renewal===renewalLimit ? "（最終）" : ""));
  }

  function fee(g, t, extra = 0, owner = t.owner) {
    if (owner < 0) return 0;
    const d = g.districts[t.district];
    const count = owned(d, owner) + (t.owner === owner ? 0 : 1);
    const factor = count === d.shops.length ? 3.2 : 1 + (count - 1) * .48;
    return Math.round((t.base * .16 + (t.added + extra) * .38) * factor);
  }

  function finish(g, winner, reason) {
    g.phase = "finished";
    g.winner = winner.id;
    g.path = [];
    g.options = [];
    announce(g, reason + "　" + winner.name + "が優勝！");
  }

  function reachedTarget(g,p) {
    return !g.board.survival && !p.outRank && total(g,p)>=g.board.target;
  }

  function checkGoal(g) {
    const p = active(g);
    if (p.pos !== g.board.bank || !reachedTarget(g,p)) return false;
    finish(g, p, "目標総資産を達成して銀行に帰還。");
    return true;
  }

  function setGoal(g, value, survival = g.board.survival) {
    if (!validGoal(value) || typeof survival!=="boolean" || g.phase==="finished" ||
        (value===g.board.target && survival===g.board.survival)) return false;
    g.board = {...g.board, target:value, survival};
    const rule = survival ? "最後の1人まで対戦します。" : "目標総資産を "+money(value)+" に設定しました。";
    g.history.unshift("R." + g.round + "　" + rule);
    if (g.history.length > 150) g.history.pop();
    if (!checkGoal(g) && g.phase === "ready") {
      g.message = reachedTarget(g,active(g)) ? "目標達成！ 銀行に戻れば優勝です。" : rule;
    }
    return true;
  }

  function routings(g, steps) {
    const routes = [];
    const p = active(g);
    function walk(here, from, route) {
      if (route.length === steps) {
        routes.push(route);
        return;
      }
      for (const next of g.board.links[here]) {
        if (next !== from) walk(next, here, route.concat(next));
      }
    }
    walk(p.pos, p.prev, []);
    return routes;
  }

  function roll(g, face) {
    if (g.phase !== "ready" || !Number.isInteger(face) || face < 1 || face > 6) return false;
    g.phase = "rolling";
    g.opening = false;
    g.face = face;
    g.steps = face;
    announce(g, "サイコロを振っています…");
    return true;
  }

  function reveal(g) {
    if (g.phase !== "rolling") return false;
    g.phase = "revealed";
    announce(g, "出目は " + g.face + "！");
    return true;
  }

  function routes(g, change = 0) {
    if (!["revealed", "choose"].includes(g.phase) || ![-1, 0, 1].includes(change)) return false;
    if (change && (!active(g).tickets || g.face + change < 1)) return false;
    g.steps = g.face + change;
    g.options = routings(g, g.steps);
    g.phase = "choose";
    announce(g, g.steps + " マス先の行き先を選びます。" + (change ? " 移動時に星の切符を1枚使います。" : ""));
    return true;
  }

  function depart(g, index) {
    if (g.phase !== "choose" || !Number.isInteger(index) || !g.options[index]) return false;
    if (g.steps !== g.face) {
      if (!active(g).tickets) return false;
      active(g).tickets--;
    }
    g.path = g.options[index].slice();
    g.options = [];
    g.phase = "walking";
    announce(g, g.lots[g.path.at(-1)].name + "へ " + g.steps + " マス進みます。");
    return true;
  }

  function canBuy(g) {
    return g.phase === "market" || (g.phase === "ready" && g.opening);
  }
  function canSell(g) {
    return !g.sold && ["ready", "vacant", "expand", "take"].includes(g.phase);
  }
  function afterMarket(g) {
    g.phase = g.path.length ? "walking" : "done";
  }
  function sellStock(p, d, quantity) {
    const proceeds = quantity * quote(d);
    p.cash += proceeds;
    p.shares[d.id] -= quantity;
    if (quantity >= 10 && quote(d) > 4) d.pressure--;
    return proceeds;
  }
  function order(g, id, amount) {
    const p = active(g), d = g.districts[id];
    if (!Number.isInteger(id) || !d || !Number.isInteger(amount) || !amount || Math.abs(amount) > 99) return false;
    const value = quote(d) * Math.abs(amount);
    const previous = prices(g);
    if (amount > 0) {
      if (!canBuy(g) || p.cash < value) return false;
      p.cash -= value;
      p.shares[id] += amount;
      if (amount >= 10) d.pressure++;
      g.opening = false;
      if (g.phase === "market") afterMarket(g);
    } else {
      if (!canSell(g) || p.shares[id] < -amount) return false;
      sellStock(p, d, -amount);
      g.sold = true;
    }
    recordPrices(g, previous, amount > 0 ? "株の購入" : "株の売却");
    announce(g, d.name + "株を " + Math.abs(amount) + " 株" + (amount > 0 ? "購入" : "売却") + "（" + money(value) + "）。");
    checkGoal(g);
    return true;
  }

  function pass(g) {
    const t = g.lots[active(g).pos];
    const messages = {
      market:"株の購入を見送りました。",
      vacant:t.name + "の購入を見送りました。",
      expand:"今回は増資を見送りました。",
      take:g.payment ? names[g.payment.seller]+"に "+money(g.payment.paid)+" 支払い。5倍買いは見送りました。" : "5倍買いを見送りました。"
    };
    const message = messages[g.phase];
    if (g.phase === "market") afterMarket(g);
    else if (["expand", "vacant", "take"].includes(g.phase)) g.phase = "done";
    else return false;
    g.payment = null;
    announce(g, message);
    return true;
  }

  // A purchase and its funding are one transaction. Previewing it never sells stock.
  function purchasePlan(g, first = -1) {
    const p = active(g), t = g.lots[p.pos];
    const takeover = g.phase === "take";
    if ((!takeover && g.phase !== "vacant") || t.kind !== "shop" ||
        (takeover ? t.owner < 0 || t.owner === p.id : t.owner >= 0)) return null;
    if (!Number.isInteger(first) || (first !== -1 && !(p.shares[first] > 0))) return null;
    const charge = takeover ? 5 * property(t) : t.base;
    const sales = [], shortage = Math.max(0,charge-p.cash);
    let balance = p.cash - charge;
    if (shortage) {
      const holdings = g.districts.filter(d => p.shares[d.id] > 0);
      const priority = d => d.id === first ? -1 : owned(d,p.id) + Number(d.id === t.district);
      holdings.sort((a,b) => priority(a)-priority(b) || quote(b)-quote(a));
      for (const d of holdings) {
        if (balance >= 0) break;
        const price = quote(d), count = Math.min(p.shares[d.id], Math.ceil(-balance / price));
        const value = count * price;
        sales.push({id:d.id, count, price, value, after:count >= 10 ? quote(d,0,-1) : price});
        balance += value;
      }
    }
    return {charge, shortage, sales, balance};
  }

  function acquire(g, first = -1) {
    const plan = purchasePlan(g,first);
    if (!plan || plan.balance < 0) return false;
    const p = active(g), t = g.lots[p.pos], takeover = g.phase === "take";
    const {charge, sales} = plan;
    if (sales.length) {
      const previous = prices(g);
      for (const sale of sales) sellStock(p,g.districts[sale.id],sale.count);
      recordPrices(g,previous,"店舗購入の換金");
    }
    if (takeover) g.players[t.owner].cash += charge;
    p.cash -= charge;
    t.owner = p.id;
    g.payment = null;
    g.phase = "done";
    const d = g.districts[t.district];
    const bought = t.name + "を " + money(charge) + " で取得。" + (owned(d, p.id) === d.shops.length ? d.name + "を独占！" : "");
    const sold = sales.map(s => g.districts[s.id].name + " " + s.count + "株（" + money(s.value) + "）");
    announce(g, (sales.length ? "株を " + money(sales.reduce((sum,s)=>sum+s.value,0)) + " 換金。" : "") + bought,
      (sales.length ? sold.join("・") + "を売却。" : "") + bought);
    checkDevelopment(g);
    return true;
  }

  function invest(g, id, amount) {
    const t = g.lots[id], p = active(g);
    if (g.phase !== "expand" || !Number.isInteger(id) || !t || t.owner !== p.id ||
        !Number.isInteger(amount) || amount < 1 || amount > p.cash || amount > expansionLimit(g, t)) return false;
    const d = g.districts[t.district], previous = prices(g);
    p.cash -= amount;
    t.added += amount;
    g.phase = "done";
    recordPrices(g,previous,"増資");
    announce(g, d.name + "・" + t.name + "に " + money(amount) + " 増資。株価 " + previous[d.id] + " → " + money(quote(d)) + "。");
    checkDevelopment(g);
    return true;
  }

  function collect(g, t) {
    const p = active(g), merchant = g.players[t.owner], due = fee(g, t);
    const previous = prices(g);
    const d = g.districts[t.district];
    const sales = [];
    // Convert only the assets needed to settle the bill, starting with shares.
    for (const market of g.districts) {
      if (p.cash >= due) break;
      const n = Math.min(p.shares[market.id], Math.ceil((due - p.cash) / quote(market)));
      if (n) {
        sellStock(p, market, n);
        sales.push(market.name + "株" + n + "株");
      }
    }
    for (const shop of g.lots) {
      if (p.cash >= due) break;
      if (shop.owner !== p.id) continue;
      sales.push(shop.name);
      p.cash += property(shop);
      shop.owner = -1;
      shop.added = 0;
      // A liquidation can remove the capital that supported a previous price drop.
      const market = g.districts[shop.district];
      const capital = market.shops.reduce((sum, lot) => sum + lot.added, 0);
      market.pressure = Math.max(market.pressure, 4 - market.initial - Math.floor(capital / 32));
    }
    recordPrices(g,previous,"買い物料の換金");
    const paid = Math.min(due, p.cash);
    p.cash -= paid;
    merchant.cash += paid;
    const dividends = g.players.map(() => 0);
    g.payment = {shop:t.name, district:d.name, payer:p.id, seller:merchant.id, paid, due, dividends, sales};
    const liquidation = sales.length ? sales.join("・") + "を換金。" : "";
    const bill = liquidation + t.name + "で " + p.name + " −" + money(paid) + "、" + merchant.name + " ＋" + money(paid) + "。";
    if (paid < due) {
      // All shares and stores have already been liquidated. Keep player IDs
      // stable for ownership, payment history and the shared card grid.
      const remaining = ranking(g).filter(other=>other!==p && !other.outRank);
      p.outRank = remaining.length+1;
      const reason = bill+"買い物料 "+money(due)+" に届かず破産。";
      if (!g.board.survival || remaining.length===1) {
        finish(g,remaining[0],reason);
      } else {
        g.phase = "done";
        announce(g,p.name+"が破産。残り"+remaining.length+"人"+(p.id===0?"　観戦に移ります":""),reason);
      }
      return;
    }
    const outstanding = g.players.reduce((sum, other) => sum + other.shares[d.id], 0);
    if (outstanding) for (const other of g.players) {
      const bonus = Math.floor(paid * other.shares[d.id] / (5 * outstanding));
      dividends[other.id] = bonus;
      other.cash += bonus;
    }
    g.phase = p.cash + portfolio(g, p).stocks >= 5 * property(t) ? "take" : "done";
    const payouts = g.players.filter(other => dividends[other.id])
      .map(other => other.name + " ＋" + money(dividends[other.id]));
    announce(g, (sales.length ? "自動換金　" : "") +
      merchant.name + "に " + money(paid) + " 支払い" +
      (dividends[0] ? "　あなたの配当 ＋" + money(dividends[0]) : ""),
      bill + d.name + "の配当 " + (payouts.join("、") || "なし") + "。");
  }

  function payDay(g, p = active(g)) {
    if (g.fixedPay) return g.fixedPay[p.id];
    return 680 + 110 * p.level + Math.floor(portfolio(g, p).stores / 10);
  }

  function step(g) {
    if (g.phase !== "walking" || !g.path.length) return false;
    const p = active(g);
    p.prev = p.pos;
    p.pos = g.path.shift();
    const t = g.lots[p.pos];
    if (t.kind === "bank") {
      let report = "銀行を通過。";
      if (p.seals === 15) {
        const salary = payDay(g);
        p.cash += salary;
        p.level++;
        p.seals = 0;
        p.tickets = Math.min(3, p.tickets + 1);
        report = "4つの紋章を納めてレベル " + p.level + "！ 給料 ＋" + money(salary) + "。";
      }
      if (!checkGoal(g)) {
        g.phase = "market";
        announce(g, report, report + "1地区の株を購入できます。");
      }
      return true;
    }
    if (t.kind === "seal" && !(p.seals & bit(t.seal))) {
      p.seals |= bit(t.seal);
      announce(g, seals[t.seal] + "の紋章を獲得！ " + countMarks(p) + " / 4");
    }
    if (g.path.length) return true;
    switch (t.kind) {
      case "shop":
        if (t.owner === -1) {
          g.phase = "vacant";
          announce(g, t.name + "は " + money(t.base) + "。購入後の買い物料は " + money(fee(g,t,0,p.id)) + "。");
        } else if (t.owner === p.id) {
          g.phase = "expand";
          announce(g, t.name + "に到着。好きな持ち店1軒に増資できます。");
        } else collect(g, t);
        break;
      case "exchange":
        g.phase = "market";
        announce(g, "証券取引所に到着", "証券取引所へ到着。好きな1地区の株を購入できます。");
        break;
      case "festival":
        if (p.tickets < 3) {
          p.tickets++;
          announce(g, "星祭りで星の切符を1枚獲得！ 残り " + p.tickets + " 枚。");
        } else {
          p.cash += 140;
          announce(g, "星の切符が満杯。代わりに 140 G を受け取りました。");
        }
        g.phase = "done";
        break;
      default:
        if (g.tray.every(slot => slot.owner >= 0)) g.tray = cardTray(g.random);
        g.phase = "draw";
        announce(g, t.name + "でチャンスカードを引きます。");
    }
    return true;
  }

  // Test both ends of each straight line without reading any face-down card value.
  function cardMove(g, index, player = g.turn) {
    if (!Number.isInteger(index) || g.tray[index]?.owner !== -1 || !Number.isInteger(player) || !g.players[player]) return null;
    const x = index % cardSide, y = Math.floor(index / cardSide);
    let line = [index], block = null;
    for (const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
      const sides = [];
      for (const dir of [-1,1]) {
        const cells = [];
        let owner = -1, u = x + dx*dir, v = y + dy*dir;
        while (u >= 0 && u < cardSide && v >= 0 && v < cardSide) {
          const k = v*cardSide + u, id = g.tray[k].owner;
          if (id < 0 || (cells.length && id !== owner)) break;
          owner = id;
          cells.push(k);
          u += dx*dir;
          v += dy*dir;
        }
        sides.push({owner,cells});
      }
      const [a,b] = sides;
      for (const id of new Set([a.owner,b.owner])) {
        if (id < 0 || g.players[id].outRank) continue;
        const run = [...(a.owner === id ? a.cells.slice().reverse() : []),index,...(b.owner === id ? b.cells : [])];
        if (id === player && run.length > line.length) line = run;
        if (id !== player && run.length >= 3 && (!block || run.length > block.length))
          block = {id,length:run.length,bonus:awards[run.length]};
      }
    }
    return {index,line,bonus:awards[line.length],block};
  }

  function draw(g, index) {
    if (g.phase !== "draw") return false;
    const move = cardMove(g,index);
    if (!move) return false;
    const slot = g.tray[index], n = (slot.number - 1) % 8;
    const p = active(g);
    let title, effect, detail, art = {kind:"coins"};
    if (n === 0 && p.seals !== 15) {
      const mark = seals.findIndex((_, i) => !(p.seals & bit(i)));
      p.seals |= bit(mark);
      art = {kind:"seal",variant:mark};
      title = "旅人からの手紙";
      effect = seals[mark] + "の紋章を獲得";
      detail = countMarks(p) === 4 ? "4種類がそろいました。銀行に戻ると給料がもらえます。" : "残り " + (4-countMarks(p)) + " 種類で給料の準備が整います。";
    } else if (n === 1 && p.tickets < 3) {
      p.tickets++;
      art = {kind:"ticket"};
      title = "流れ星の夜";
      effect = "星の切符 ＋1枚";
      detail = "出目を見てから歩数を1つ増減できます。手持ちは " + p.tickets + " 枚です。";
    } else if (n === 2) {
      art = {kind:"exchange"};
      title = "出張取引所";
      effect = "株を買うチャンス";
      detail = "今いる場所で好きな1地区の株を最大99株まで購入できます。";
    } else if (n === 3 || n === 4) {
      const d = g.districts[(g.round + p.pos + n) % g.districts.length];
      const old = quote(d), previous = prices(g);
      d.pressure += 2;
      recordPrices(g,previous,"チャンスカード");
      art = {kind:"exchange"};
      title = d.name + "の観光ブーム";
      effect = "株価 " + old + " → " + money(quote(d));
      const gain = g.players[0].shares[d.id] * (quote(d) - old);
      detail = "この地区の株を持つ全員に値上がり益。あなたの評価額は ＋" + money(gain) + "。";
    } else {
      const stores = g.lots.filter(t => t.owner === g.turn).length;
      const amount = n === 5 ? 60 + stores * 25 : n === 6 ? 200 : 120;
      title = n === 5 ? "商店会の還元祭" : n === 6 ? "天文台の大発見" : "夜市の大入り";
      effect = "現金 ＋" + money(amount);
      detail = (n === 5 ? "基本の60 Gと持ち店1軒につき25 G。" : "") + "現金 " + fmt(p.cash) + " → " + money(p.cash + amount + move.bonus) + (move.bonus ? "（連続ボーナス込み）" : "");
      p.cash += amount;
    }
    p.cash += move.bonus;
    const combo = move.bonus ? move.line.length+"連ボーナス ＋"+money(move.bonus) : "";
    const stop = move.block ? names[move.block.id]+"の"+move.block.length+"連を阻止" : "";
    const outcome = [combo,stop].filter(Boolean).join(" ／ ");
    Object.assign(slot, {owner:p.id, title, effect, outcome});
    g.card = { number:slot.number, title, effect, detail, art, market: n === 2, move, outcome };
    g.phase = "receipt";
    const summary = "「" + title + "」" + effect + (outcome ? "。"+outcome : "");
    announce(g,effect,"No." + slot.number + " " + summary + "。 " + detail);
    return true;
  }

  function acknowledge(g) {
    if (g.phase !== "receipt") return false;
    g.phase = g.card.market ? "market" : "done";
    g.card = null;
    return true;
  }

  function advance(g) {
    if (g.phase !== "done") return false;
    g.payment = null;
    do {
      g.turn = (g.turn + 1) % g.players.length;
      if (g.turn === 0) g.round++;
    } while (active(g).outRank);
    g.face = 0;
    g.steps = 0;
    g.renewed = false;
    g.phase = "ready";
    g.sold = false;
    g.opening = g.round === 1;
    const p = active(g);
    if (checkGoal(g)) return true;
    if (reachedTarget(g,p)) g.message = "目標達成！ 銀行に戻れば優勝です。";
    else if (p.seals === 15) g.message = "紋章がそろいました。銀行に戻って給料を受け取ろう。";
    else g.message = g.opening ? "出発前に株を買えます" : "";
    return true;
  }

  return { start, names, seals, active, countMarks, money, fmt, property, owned, quote, fee,
    validGoal, setGoal, reachedTarget, cardSide, awards, cardMove,
    renewalNames, renewalLimit, renewalFactor,
    portfolio, total, ranking, expansionLimit, development, roll, reveal, routings, routes, depart, step,
    canBuy, canSell, order, purchasePlan, acquire, invest, pass, draw, acknowledge, advance, payDay };
})();
