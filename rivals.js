"use strict";
const Rivals = (() => {
  const M = Hoshimi;
  // Count the shortest legal route. Arriving from another street changes the next move.
  function distance(g, here, from, marks, home) {
    const seen = new Set();
    const queue = [[here, from, 0]];
    for (let i = 0; i < queue.length; i++) {
      const [tile, prev, length] = queue[i];
      const key = tile * g.lots.length + prev;
      if (seen.has(key)) continue;
      seen.add(key);
      const t = g.lots[tile];
      if (home || marks === 15) {
        if (tile === g.board.bank) return length;
      } else if (t.kind === "seal" && !(marks & (1 << t.seal))) return length;
      for (const dest of g.board.links[tile]) {
        if (dest !== prev) queue.push([dest, tile, length + 1]);
      }
    }
    return g.lots.length;
  }

  function journey(g) {
    const p = M.active(g), home = M.total(g, p) >= g.board.target;
    const scores = new Map();
    let best = { score: -Infinity };
    function evaluate(path) {
      let marks = p.seals, bonus = 0;
      const end = path.at(-1);
      for (const i of path) {
        const t = g.lots[i];
        if (t.kind === "seal" && !(marks & (1 << t.seal))) {
          marks |= 1 << t.seal;
          bonus += 360;
        }
        if (i === g.board.bank) {
          if (home) return 1e6;
          if (marks === 15) {
            bonus += 1300;
            marks = 0;
          }
        }
      }
      const prev = path.length === 1 ? p.pos : path.at(-2);
      const key = [end, prev, marks].join("/");
      if (!scores.has(key)) scores.set(key, distance(g, end, prev, marks, home));
      const t = g.lots[end];
      let landing = 45;
      if (t.kind === "shop") {
        if (t.owner === p.id) landing = p.cash > 150 ? 155 : 20;
        else if (t.owner < 0) {
          const chain = M.owned(g.districts[t.district], p.id);
          landing = p.cash + M.portfolio(g,p).stocks >= t.base ? (g.turn === 1 ? 128 : 90) + chain * 68 : 0;
        } else landing = -M.fee(g, t) * (g.turn === 3 ? 1.12 : .84);
      }
      return bonus + landing - scores.get(key) * (home ? 440 : 79);
    }
    for (const adjustment of [0, -1, 1]) {
      if (adjustment && (!p.tickets || g.face + adjustment < 1)) continue;
      const choices = adjustment ? M.routings(g, g.face + adjustment) : g.options;
      choices.forEach((path, index) => {
        const score = evaluate(path) - (adjustment ? 165 : 0);
        if (score > best.score) best = { score, index, adjustment };
      });
    }
    if (best.adjustment) M.routes(g, best.adjustment);
    return M.depart(g, best.index);
  }

  function buyShares(g) {
    const p = M.active(g);
    let chosen = null, top = -Infinity;
    for (const d of g.districts) {
      const reserve = [0, 850, 470, 700][p.id];
      const quantity = Math.min(99, Math.floor((p.cash - reserve) / M.quote(d)));
      if (quantity < 1) continue;
      const growth = d.shops.reduce((sum, t) => {
        if (t.owner < 0) return sum + 65;
        const mine = t.owner === p.id;
        return sum + M.expansionLimit(g, t) * (mine ? 2.5 : p.id === 2 ? 1.65 : .9);
      }, 0);
      const score = growth / M.quote(d) + ((d.id + p.id) % g.districts.length) * 3;
      if (score > top) {
        top = score;
        chosen = { district: d.id, quantity };
      }
    }
    return chosen && M.order(g, chosen.district, chosen.quantity);
  }

  function divest(g, need) {
    const p = M.active(g);
    if (p.cash >= need || !M.canSell(g)) return;
    const holdings = g.districts.filter(d => p.shares[d.id] > 0);
    holdings.sort((a, b) => M.owned(a, p.id) - M.owned(b, p.id));
    const d = holdings[0];
    if (d) M.order(g, d.id, -Math.min(99, p.shares[d.id], Math.ceil((need - p.cash) / M.quote(d))));
  }

  function expand(g) {
    const p = M.active(g);
    let best = null, top = 0;
    for (const t of g.lots) {
      if (t.owner !== p.id) continue;
      const amount = Math.min(M.expansionLimit(g, t), p.cash - 90);
      if (amount < 1) continue;
      const d = g.districts[t.district];
      const rival = Math.max(...g.players.filter(other => other !== p).map(other => other.shares[d.id]));
      const profit = (M.quote(d, amount) - M.quote(d)) * (p.shares[d.id] - rival * .65);
      const score = profit + (M.fee(g, t, amount) - M.fee(g, t)) * (p.id === 1 ? 2 : 1);
      if (score > top) {
        top = score;
        best = { id: t.id, amount };
      }
    }
    return best ? M.invest(g, best.id, best.amount) : M.pass(g);
  }

  function play(g, random = Math.random) {
    const p = M.active(g), tile = g.lots[p.pos];
    switch (g.phase) {
      case "ready":
        if (M.canBuy(g) && buyShares(g)) return true;
        if (M.canSell(g) && p.cash < 370) {
          divest(g, 370);
          if (g.sold) return true;
        }
        return M.roll(g, 1 + Math.floor(random() * 6));
      case "choose": return journey(g);
      case "vacant":
        return M.acquire(g) || M.pass(g);
      case "expand": return expand(g);
      case "take":
        if (M.owned(g.districts[tile.district], p.id) >= 2 && p.cash >= M.property(tile) * 5 + 400)
          return M.acquire(g);
        return M.pass(g);
      case "market": return buyShares(g) || M.pass(g);
      case "draw": {
        const defense = [.65,.32,1.1,.72][g.turn];
        let best = -1, choices = [];
        for (let i=0; i<g.tray.length; i++) {
          const move = M.cardMove(g,i);
          if (!move) continue;
          const score = move.bonus + defense * (move.block?.bonus ?? 0);
          if (score > best) { best = score; choices = []; }
          if (score === best) choices.push(i);
        }
        return M.draw(g, choices[Math.floor(random() * choices.length)]);
      }
      case "done": return M.advance(g);
      default: return false;
    }
  }
  return { play };
})();
