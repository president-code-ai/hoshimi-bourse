"use strict";

const CityView = (() => {
  const colors = ["#f38179", "#73c7f3", "#95cf70", "#c8a3f0", "#ffc352", "#59d1bf", "#f6a0ce", "#c2b589"];
  const teams = ["#d6423b", "#2566c5", "#16834a", "#8045b5"];
  const ink = "#243354";
  const boardCanvas = document.getElementById("world");
  const area = document.getElementById("playfield");
  const overview = document.getElementById("overview");
  const unit = 24;
  const ctx = boardCanvas.getContext("2d");
  const backdrop = document.createElement("canvas");
  const cache = backdrop.getContext("2d");
  let view = null, board = null, zoomed = false, pointing = -1;
  let panX = 0, panY = 0;
  const priceMoves = new Map();
  function markPrices(changes) {
    priceMoves.clear();
    for (const change of changes) priceMoves.set(change.district, change.after > change.before);
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let animation = 0, moving = null, glide = null, drag = null;
  let hideHover = () => {};

  function orient(b, width, height) {
    const normal = Math.min(width / b.cols, height / b.rows);
    const turned = Math.min(width / b.rows, height / b.cols);
    if (turned <= normal * 1.1) return b;
    // Rotate the streets for tall screens. The signs and characters stay upright.
    return { ...b, cols: b.rows, rows: b.cols,
      tiles: b.tiles.map(t => ({...t, x: b.rows - 1 - t.y, y: t.x})) };
  }

  function sprite(kind, id, size, pose = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d"), mid = size / 2;
    if (kind === "actor") Sprites.actor(context, id, mid, mid, size, pose);
    else if (kind === "die") Sprites.die(context, id, mid, mid, size);
    else Sprites.icon(context, kind, mid, mid, size, id);
    canvas.setAttribute("aria-hidden", "true");
    return canvas;
  }

  function layout(g, reset = false) {
    stopMotion();
    drag = null;
    boardCanvas.classList.toggle("dragging",false);
    clearHover();
    if (board?.id !== g.board.id || reset) {
      zoomed = false;
    }
    const rect = area.getBoundingClientRect(), canvasRect = boardCanvas.getBoundingClientRect();
    board = orient(g.board,rect.width,rect.height);
    overview.hidden = !zoomed;
    if (zoomed) {
      overview.width = (board.cols + 1) * unit;
      overview.height = (board.rows + 1) * unit;
    }
    // Keep every square reachable to the left of the map, even at the limits of panning.
    const width = zoomed ? Math.max(1, rect.width - overview.getBoundingClientRect().width - 10) : rect.width;
    const w = Math.max(1, canvasRect.width), h = Math.max(1, canvasRect.height);
    const ratio = Math.min(2, window.devicePixelRatio || 1, 4096 / Math.max(w,h));
    boardCanvas.width = Math.round(w * ratio);
    boardCanvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const fit = Math.min(rect.width / board.cols, rect.height / board.rows);
    const step = Math.max(14, zoomed ? Math.max(96, fit * 1.65) : fit);
    const cx = rect.left - canvasRect.left + width / 2;
    const cy = rect.top - canvasRect.top + rect.height / 2;
    const x = cx - (board.cols - 1) * step / 2;
    const y = cy - (board.rows - 1) * step / 2;
    const padX = zoomed ? Math.ceil(Math.max(0, (step * board.cols - width) / 2) + 8) : 0;
    const padY = zoomed ? Math.ceil(Math.max(0, (step * board.rows - rect.height) / 2) + 8) : 0;
    view = { w, h, step, x, y, cx, cy, padX, padY, width, height:rect.height };
    backdrop.width = Math.ceil(w + 2 * padX);
    backdrop.height = Math.ceil(h + 2 * padY);
    Landscape.draw(cache, backdrop.width, backdrop.height, board, {x:x + padX, y:y + padY, step});
    panX = panY = 0;
    center(g,0);
    paint(g);
    return zoomed;
  }

  function clearHover() {
    pointing = -1;
    hideHover();
  }
  const clampPan = (value, limit) => Math.max(-limit, Math.min(limit, value));
  const ease = f => f*f*(3-2*f);
  function panTo(g, x, y, ms) {
    if (!zoomed || drag) return;
    const endX = clampPan(x,view.padX), endY = clampPan(y,view.padY);
    glide = null;
    if (endX === panX && endY === panY) return;
    clearHover();
    if (reduced || !ms) {
      panX = endX;
      panY = endY;
    } else {
      glide = {x:panX, y:panY, endX, endY, start:performance.now(), ms};
      requestPaint(g);
    }
  }
  function center(g, ms = 300) {
    const point = board.tiles[Hoshimi.active(g).pos];
    panTo(g,view.cx - view.x - point.x * view.step,view.cy - view.y - point.y * view.step,ms);
  }
  function zoom(g) {
    zoomed = !zoomed;
    return layout(g);
  }
  function pathDirections(g, path) {
    let from = board.tiles[Hoshimi.active(g).pos];
    return path.map(id => {
      const to = board.tiles[id];
      const arrow = to.x > from.x ? "→" : to.x < from.x ? "←" : to.y > from.y ? "↓" : "↑";
      from = to;
      return arrow;
    }).join("");
  }
  function location(t) {
    const point = board.tiles[t.id] ?? t;
    return [view.x + point.x * view.step + panX, view.y + point.y * view.step + panY];
  }
  function hit(event) {
    if (!view) return -1;
    const rect = boardCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    return board.tiles.findIndex(t => {
      const [u, v] = location(t);
      return Math.abs(x - u) <= view.step * .445 && Math.abs(y - v) <= view.step * .445;
    });
  }

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function label(text, x, y, size, color, maxWidth) {
    ctx.fillStyle = color;
    ctx.font = "900 " + size + "px 'Yu Gothic UI', Meiryo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y, maxWidth);
  }
  function frame(x, y, side, color, thickness) {
    const left = x - side / 2, top = y - side / 2;
    box(left, top, side, thickness, color);
    box(left, top + side - thickness, side, thickness, color);
    box(left, top, thickness, side, color);
    box(left + side - thickness, top, thickness, side, color);
  }

  function street(g, t, selected, focus) {
    const [x,y] = location(t);
    const size = view.step * .86, half = size / 2;
    if (x < -size || y < -size || x > view.w+size || y > view.h+size) return;
    const left = x - half, top = y - half;
    const store = t.kind === "shop", occupied = t.owner >= 0;
    const rim = store ? colors[t.district] : t.kind === "bank" ? "#e4ac3f" : "#f3ce87";
    const thin = Math.max(1, size * .029);
    box(left + thin, top + thin * 2, size, size, "#22365299");
    box(left, top, size, size, ink);
    box(left + thin, top + thin, size - 2 * thin, size - 2 * thin, rim);
    const inset = size * .079;
    box(left + inset, top + inset, size - 2 * inset, size - 2 * inset, store ? "#fff7de" : "#fff1be");
    const hasPawn = g.players.some(p => p.pos === t.id);
    if (store) {
      // Keep a single large price when the district strip would be covered by a marker.
      const investing = g.phase === "expand" && g.turn === 0 && t.owner === 0;
      const detailed = zoomed && size >= 80 && !hasPawn && !investing && !priceMoves.has(t.district);
      if (detailed) {
        box(left + thin, top + thin, size - 2*thin, size*.21, rim);
        label(g.districts[t.district].name, x, top + size * .137, size * .18, ink, size * .87);
      }
      const variant = t.added >= 500 ? 3 : t.added >= 200 ? 2 : t.added > 0 ? 1 : 0;
      if (detailed && !occupied) {
        Sprites.icon(ctx, "shop", x, y - size*.126, size*.29, variant);
        label(String(t.base), x, y + size*.146, size*.26, ink, size*.81);
        box(left + inset, y + size*.257, size - 2*inset, size*.195, "#ffe4a3");
        label(String(Hoshimi.fee(g,t,0,0)), x, y + size*.362, size*.19, "#814220", size*.8);
      } else {
        const compact = size < 22.5 && !hasPawn;
        Sprites.icon(ctx, "shop", x, y - size * (detailed ? .066 : compact ? .2 : .145), size * (detailed || compact ? .38 : .53), variant);
        const band = compact ? .46 : .36;
        if (occupied) box(left + thin, y + size*(.47-band), size - 2*thin, size*band, teams[t.owner]);
        const amount = occupied ? Hoshimi.fee(g, t) : t.base;
        const priceSize = compact ? Math.min(9,size*.5) : Math.min(size*.4, Math.max(13, size*.315));
        label(String(amount), x, y + size*(.475-band/2), priceSize, occupied ? "#ffffff" : ink, size * .84);
      }
    } else {
      const titles = {bank:"銀行", seal:Hoshimi.seals[t.seal], exchange:"取引所", festival:"星祭り", chance:"チャンス"};
      const captions = size >= 66 && !hasPawn;
      Sprites.icon(ctx, t.kind, x, y - (captions ? size*.1 : 0), size * (captions ? .55 : .74), t.seal);
      if (captions) label(titles[t.kind], x, y + size*.287, size * .22, ink, size * .82);
    }
    if (selected || focus) {
      frame(x,y,size+thin*3,focus ? "#fff" : "#ffdc47",thin*2);
      frame(x,y,size-thin,selected ? "#e34926" : "#3d76a1",thin*1.4);
    }
  }

  function merchants(g, t, ids) {
    const [x,y] = location(t), step = view.step;
    const count = ids.length;
    const atBank = t.kind === "bank";
    const shop = t.kind === "shop";
    // Shop pawns reserve the bottom third of the tile for the price.
    const scale = shop ? [0,.58,.47,.32,.32][count] : [0,.63,.47,.39,.39][count];
    const lift = shop ? [0,.205,.16,.365,.365][count] : (count > 2 ? .24 : .12);
    const side = step * (atBank ? .37 : scale);
    ids.forEach((id, i) => {
      const column = count > 2 ? i % 2 : i;
      const row = count > 2 ? Math.floor(i / 2) : 0;
      const single = count === 1 || (count === 3 && row === 1);
      const px = atBank ? x + (id % 2 ? .35 : -.35)*step : x + (single ? 0 : (column - .5) * side);
      const py = atBank ? y + (id < 2 ? -.32 : .25)*step : y - step * lift + row * side * .91;
      const active = g.turn === id && g.phase !== "finished";
      box(px - side * .39, py + side * .32, side * .78, side * .16, teams[id]);
      const pose = g.winner === id ? 2 : active && g.phase === "walking" ? g.path.length % 2 : 0;
      Sprites.actor(ctx,id,px,py,side,pose);
      if (active) {
        const top = py - side * .65;
        box(px - side*.18, top, side*.36, side*.08, ink);
        box(px - side*.13, top + side*.02, side*.26, side*.08, "#ffdc51");
        box(px - side*.06, top + side*.1, side*.12, side*.07, "#ffdc51");
      }
    });
  }

  function drawOverview(g, available) {
    const c = overview.getContext("2d");
    c.clearRect(0, 0, overview.width, overview.height);
    c.imageSmoothingEnabled = false;
    for (const [id, t] of board.tiles.entries()) {
      const x = (t.x + 1) * unit, y = (t.y + 1) * unit;
      if (available.has(id)) {
        c.fillStyle = "#ffdf47";
        c.fillRect(x-12, y-12, 24, 24);
        c.fillStyle = "#ba3518";
        c.fillRect(x-9, y-9, 18, 18);
      }
      if (t.kind === "shop") {
        if (!available.has(id) && priceMoves.has(t.district)) {
          c.fillStyle = priceMoves.get(t.district) ? "#49ff9e" : "#ff89a2";
          c.fillRect(x-11,y-11,22,22);
        }
        c.fillStyle = teams[g.lots[id].owner] ?? "#cad8d5";
        c.fillRect(x-7, y-7, 14, 14);
      } else Sprites.icon(c, t.kind, x, y, 20, t.seal);
    }
    for (const p of g.players) {
      const t = board.tiles[p.pos], shared = g.players.some(q => p !== q && p.pos === q.pos);
      const x = (t.x + 1) * unit + (shared ? (p.id % 2 ? 6 : -6) : 0);
      const y = (t.y + 1) * unit + (shared ? (p.id > 1 ? 6 : -6) : 0);
      const r = shared ? 6 : 10;
      c.fillStyle = g.turn === p.id ? "#ffcf39" : "#fff";
      c.fillRect(x-r, y-r, r*2, r*2);
      c.fillStyle = teams[p.id];
      c.fillRect(x-r+2, y-r+2, r*2-4, r*2-4);
    }
    // Project the unobscured play area onto the map using the current pan offset.
    const scale = unit / view.step;
    const cx = (view.cx - view.x - panX) * scale + unit;
    const cy = (view.cy - view.y - panY) * scale + unit;
    const x = Math.max(6, Math.round(cx - view.width * scale / 2));
    const y = Math.max(6, Math.round(cy - view.height * scale / 2));
    const w = Math.min(overview.width - 6, Math.round(cx + view.width * scale / 2)) - x;
    const h = Math.min(overview.height - 6, Math.round(cy + view.height * scale / 2)) - y;
    c.fillStyle = "#fff";
    c.fillRect(x,y,w,3);
    c.fillRect(x,y+h-3,w,3);
    c.fillRect(x,y,3,h);
    c.fillRect(x+w-3,y,3,h);
  }

  function arrow(from, to, highlighted) {
    const [x,y] = location(from), [u,v] = location(to);
    const midX = (x+u)/2, midY = (y+v)/2, unit = Math.max(1,view.step*.032);
    const dx = Math.sign(u-x), dy = Math.sign(v-y);
    for (const rim of [1,0]) {
      const color = rim ? ink : highlighted ? "#ff8b47" : "#fff267";
      for (let i=0; i<4; i++) {
        const cx = midX + (i-1.5)*dx*unit, cy = midY + (i-1.5)*dy*unit;
        const w = (1+2*rim+Math.abs(dy)*(6-2*i))*unit;
        const h = (1+2*rim+Math.abs(dx)*(6-2*i))*unit;
        box(cx-w/2,cy-h/2,w,h,color);
      }
    }
  }

  function investmentSigns(g) {
    const step = view.step, side = Math.min(step*.63, Math.max(18, step*.38));
    const edge = Math.max(1, side*.085);
    g.lots.filter(t=>t.owner===0).forEach((t,i)=>{
      if (!Hoshimi.expansionLimit(g,t)) return;
      const [x,y] = location(t);
      const left = x-step*.43, top = y-step*.43;
      frame(x,y,step*.93,"#ffdc47",step*.057);
      box(left,top,side,side,ink);
      box(left+edge,top+edge,side-2*edge,side-2*edge,"#ffdc47");
      label(String(i+1),left+side/2,top+side*.54,side*.69,ink,side*.78);
    });
  }

  // Keep hit testing aligned with the orientation last drawn on each dialog map.
  const mapBoards = new WeakMap();
  function investmentMap(canvas, g, selectedId) {
    const b = board?.id === g.board.id ? board : g.board;
    mapBoards.set(canvas,b);
    canvas.width = (b.cols+1)*48;
    canvas.height = (b.rows+1)*48;
    const c = canvas.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#213656";
    c.fillRect(0,0,canvas.width,canvas.height);
    c.textAlign = "center";
    c.textBaseline = "middle";
    let number = 0;
    for (const t of g.lots) {
      const point = b.tiles[t.id], x = (point.x+1)*48, y = (point.y+1)*48;
      if (t.kind !== "shop") {
        Sprites.icon(c,t.kind,x,y,41,t.seal);
      } else if (t.owner !== 0) {
        c.fillStyle = "#68809d";
        c.fillRect(x-15,y-15,30,30);
        c.fillStyle = colors[t.district];
        c.fillRect(x-15,y-15,30,7);
      } else {
        const selected = t.id === selectedId;
        const enabled = g.players[0].cash > 0 && Hoshimi.expansionLimit(g,t) > 0;
        if (selected) {
          c.fillStyle = "#ffffff";
          c.fillRect(x-24,y-24,48,48);
          c.fillStyle = ink;
          c.fillRect(x-21,y-21,42,42);
        }
        c.fillStyle = selected ? "#ffdc47" : enabled ? "#c23336" : "#4d6684";
        c.fillRect(x-18,y-18,36,36);
        c.fillStyle = selected ? ink : "#ffffff";
        c.font = "900 29px 'Yu Gothic UI', Meiryo, sans-serif";
        c.fillText(String(++number),x,y+2,34);
      }
    }
  }
  function investmentHit(canvas,event) {
    const b = mapBoards.get(canvas), r = canvas.getBoundingClientRect();
    if (!b || !r.width || !r.height) return -1;
    const x = Math.round((event.clientX-r.left)*(b.cols+1)/r.width)-1;
    const y = Math.round((event.clientY-r.top)*(b.rows+1)/r.height)-1;
    return b.tiles.findIndex(t=>t.x===x && t.y===y);
  }

  function paint(g) {
    if (!view) return;
    ctx.drawImage(backdrop, panX - view.padX, panY - view.padY);
    const step = view.step;
    for (const t of g.lots) {
      const [x,y] = location(t);
      for (const next of board.links[t.id]) {
        if (next < t.id) continue;
        const [u,v] = location(g.lots[next]);
        const half = step * .166;
        box(Math.min(x,u)-half, Math.min(y,v)-half, Math.abs(u-x)+2*half, Math.abs(v-y)+2*half, "#e8ca8c");
      }
    }
    const available = new Set(g.turn === 0 ? g.options.map(path => path.at(-1)) : []);
    if (zoomed) drawOverview(g, available);
    for (const t of g.lots) street(g,t,available.has(t.id),pointing === t.id);
    if (available.has(pointing)) {
      const route = g.options.find(path => path.at(-1) === pointing);
      let last = g.lots[g.players[0].pos];
      for (const id of route) {
        const t = g.lots[id];
        arrow(last,t,true);
        last = t;
      }
    } else if (available.size) {
      const from = g.lots[g.players[0].pos];
      for (const id of new Set(g.options.map(path=>path[0]))) arrow(from,g.lots[id],false);
    }
    for (const t of g.lots) {
      const ids = g.players.filter(p => p.pos === t.id && p.id !== moving?.id).map(p => p.id);
      if (ids.length) merchants(g,t,ids);
    }
    if (moving) {
      const [x,y] = location(moving.from), [u,v] = location(moving.to);
      const f = moving.progress;
      const lift = Math.sin(Math.PI*f) * step * .23;
      Sprites.actor(ctx,moving.id,x+(u-x)*ease(f),y+(v-y)*ease(f)-lift-step*.1,step*.66,1);
    }
    for (const [id,rising] of priceMoves) {
      const color = rising ? "#087947" : "#b52748";
      for (const t of g.districts[id].shops) {
        const [x,y] = location(t);
        if (!available.has(t.id)) {
          frame(x,y,step*.97,"#ffffff",step*.058);
          frame(x,y,step*.94,color,step*.036);
        }
        const side = Math.max(10,step*.24);
        const right = x+step*.43, top = y-step*.43;
        box(right-side,top,side,side,color);
        label(rising ? "▲" : "▼",right-side/2,top+side*.53,side*.78,"#ffffff",side*.93);
      }
    }
    if (g.turn===0 && g.phase==="expand" && g.players[0].cash>0) investmentSigns(g);
  }

  function stopMotion() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    moving = null;
    glide = null;
  }
  // One frame for the pawn, the scrolling board and any accumulated pointer moves.
  function requestPaint(g) {
    if (animation) return;
    animation = requestAnimationFrame(time => {
      animation = 0;
      if (glide) {
        const f = Math.max(0,Math.min(1,(time-glide.start)/glide.ms));
        const eased = ease(f);
        panX = glide.x + (glide.endX-glide.x)*eased;
        panY = glide.y + (glide.endY-glide.y)*eased;
        if (f === 1) glide = null;
      }
      if (moving) {
        moving.progress = Math.max(0,(time-moving.start)/moving.ms);
        if (moving.progress >= 1) moving = null;
      }
      paint(g);
      if (moving || glide) requestPaint(g);
    });
  }
  function hop(g, ms) {
    const p = Hoshimi.active(g);
    center(g,ms);
    moving = null;
    if (reduced || !ms) return;
    moving = {id:p.id, from:g.lots[p.prev], to:g.lots[p.pos], progress:0, start:performance.now(), ms};
    requestPaint(g);
  }

  function thumbnail(b) {
    const canvas = document.createElement("canvas");
    canvas.width = 220;
    canvas.height = 132;
    const c = canvas.getContext("2d");
    c.fillStyle = ["#82d8da","#94d195","#e6ada0","#acd8e9","#495687"][b.id%5];
    c.fillRect(0,0,220,132);
    const step = Math.min(206/b.cols,120/b.rows);
    for (const t of b.tiles) {
      const x = 110 + (t.x - (b.cols-1)/2)*step, y = 66 + (t.y-(b.rows-1)/2)*step;
      c.fillStyle = ink;
      c.fillRect(x-step*.46,y-step*.46,step*.92,step*.92);
      c.fillStyle = t.kind === "shop" ? colors[t.district] : "#ffe8a7";
      c.fillRect(x-step*.39,y-step*.39,step*.78,step*.78);
      if (t.kind === "bank" || t.kind === "seal") Sprites.icon(c,t.kind,x,y,step*.9,t.seal);
    }
    return canvas;
  }

  function spotlight(g, tile) {
    if (pointing === tile) return;
    pointing = tile;
    paint(g);
  }
  function attach(getGame, select, hover) {
    hideHover = () => hover(-1);
    overview.addEventListener("click", e => {
      if (!zoomed) return;
      const rect = overview.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (e.clientX - rect.left) / rect.width * (board.cols + 1) - 1;
      const y = (e.clientY - rect.top) / rect.height * (board.rows + 1) - 1;
      const g = getGame();
      panTo(g,view.cx - view.x - x * view.step,view.cy - view.y - y * view.step,270);
      if (reduced) paint(g);
    });
    overview.addEventListener("keydown", e => {
      if (!zoomed || e.altKey || e.ctrlKey || e.metaKey) return;
      const g = getGame(), step = view.step;
      const x = glide?.endX ?? panX, y = glide?.endY ?? panY;
      switch (e.key) {
        case "Home": center(g); break;
        case "ArrowLeft": panTo(g,x+step,y,140); break;
        case "ArrowRight": panTo(g,x-step,y,140); break;
        case "ArrowUp": panTo(g,x,y+step,140); break;
        case "ArrowDown": panTo(g,x,y-step,140); break;
        default: return;
      }
      e.preventDefault();
      if (reduced) paint(g);
    });
    boardCanvas.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0 || drag) return;
      glide = null;
      drag = {id:e.pointerId, tile:hit(e), x:e.clientX, y:e.clientY, panX, panY, moved:false};
      boardCanvas.setPointerCapture(e.pointerId);
    });
    function dragTo(e) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx,dy) > 6) {
        drag.moved = true;
        clearHover();
        boardCanvas.classList.toggle("dragging",zoomed);
      }
      if (!drag.moved || !zoomed) return;
      panX = clampPan(drag.panX+dx,view.padX);
      panY = clampPan(drag.panY+dy,view.padY);
      requestPaint(getGame());
    }
    function release(e) {
      if (drag?.id !== e.pointerId) return;
      drag = null;
      boardCanvas.classList.toggle("dragging",false);
    }
    boardCanvas.addEventListener("pointermove", e => {
      if (!e.isPrimary) return;
      if (drag) {
        if (drag.id === e.pointerId) dragTo(e);
      } else if (!glide && e.pointerType === "mouse") {
        const tile = hit(e);
        spotlight(getGame(),tile);
        hover(tile);
      }
    });
    boardCanvas.addEventListener("pointerup", e => {
      if (!drag || drag.id !== e.pointerId) return;
      dragTo(e);
      const tile = drag.moved ? -1 : hit(e);
      const tapped = tile >= 0 && tile === drag.tile;
      release(e);
      if (tapped) select(tile);
    });
    boardCanvas.addEventListener("pointercancel",release);
    boardCanvas.addEventListener("lostpointercapture",release);
    boardCanvas.addEventListener("pointerleave", () => {
      spotlight(getGame(),-1);
      hover(-1);
    });
  }
  return { colors, sprite, thumbnail, investmentMap, investmentHit, markPrices, layout, zoom, center, paint, attach, hop, stopMotion, pathDirections };
})();
