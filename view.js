"use strict";

const CityView = (() => {
  const colors = ["#f38179", "#73c7f3", "#95cf70", "#c8a3f0", "#ffc352", "#59d1bf", "#f6a0ce", "#c2b589"];
  const teams = ["#bd302e","#1a55b9","#096c41","#7240a7"];
  const ink = "#243354";
  const boardCanvas = document.getElementById("world");
  const area = document.getElementById("playfield");
  const overview = document.getElementById("overview");
  const unit = 24;
  const ctx = boardCanvas.getContext("2d");
  const harbor = document.getElementById("harbor");
  const tide = document.getElementById("tide");
  // An optional bookmark can start directly in the original style.
  if (window.location.hash==="#classic") document.documentElement.dataset.graphics="classic";
  let diorama = document.documentElement.dataset.graphics === "diorama";
  let art = diorama ? Figurines : Sprites;
  let scene, seaTimer = 0, seaX, seaY, paused = false;
  let view = null, board = null, zoomed = false, pointing = -1;
  let panX = 0, panY = 0;
  const priceMoves = new Map();
  function markPrices(changes) {
    priceMoves.clear();
    for (const change of changes) priceMoves.set(change.district, change.after > change.before);
  }
  let reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let animation = 0, moving = null, glide = null, drag = null, effect = null;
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
    if (kind === "portrait") art.actor(context,id,mid,mid+size*(diorama ? .116 : .137),size*(diorama ? 1.18 : 1.26),pose);
    else if (kind === "actor") art.actor(context, id, mid, mid, size, pose);
    else if (kind === "die") art.die(context, id, mid, mid, size);
    else art.icon(context, kind, mid, mid, size, id);
    canvas.setAttribute("aria-hidden", "true");
    return canvas;
  }

  function sample(modern) {
    const canvas=Atelier.surface(432,156), c=canvas.getContext("2d");
    const figures=modern ? Figurines : Sprites;
    c.scale(2,2);
    c.fillStyle=Atelier.linear(c,0,0,0,78,"#0f6e9b","#5ee0d4");
    c.fillRect(0,0,216,78);
    if(modern) {
      Islands.draw(c,Boards[0],0,136,39,146,74)?.(c,1);
    } else {
      for(let i=0;i<6;i++) {
        c.fillStyle=["#147da5","#fff7c0","#edd283","#72bc52","#9fdb6b","#9fdb6b"][i];
        c.fillRect(83+4*i,48-3*i,106-8*i,20);
      }
      const animate=Landmarks.place(c,"beacon",136,39,72,72,0);
      animate(c,1);
    }
    figures.actor(c,0,43,50,95,0);
    figures.icon(c,"seal",192,17,25,0);
    canvas.setAttribute("aria-hidden","true");
    return canvas;
  }

  function animateSea() {
    if (!scene || paused || reduced || seaTimer || document.hidden) return;
    seaTimer = setTimeout(()=>{
      seaTimer = 0;
      if (!document.hidden) scene.frame(performance.now()/1000,seaX,seaY);
      animateSea();
    },diorama ? 42 : 80);
  }
  function activity(g, quiet, pause) {
    paused = pause;
    reduced = quiet;
    if ((paused || reduced) && animation) {
      if (glide) { panX = glide.endX; panY = glide.endY; }
      stopMotion();
      paint(g);
    }
    if (paused || reduced) {
      clearTimeout(seaTimer);
      seaTimer = 0;
    } else animateSea();
  }
  function scenery() {
    clearTimeout(seaTimer);
    seaTimer = 0;
    const {w,h,x,y,padX,padY,step}=view;
    tide.hidden = !diorama;
    if (!diorama) tide.width = tide.height = 1;
    ctx.imageSmoothingEnabled = diorama;
    scene = diorama ? Seascape.scene(harbor,tide,board,view) :
      Landscape.scene(harbor, w+2*padX, h+2*padY, board, {x:x+padX,y:y+padY,step});
    harbor.style.width = scene.width+"px";
    harbor.style.height = scene.height+"px";
    seaX = panX-padX; seaY = panY-padY;
    harbor.style.transform = "translate("+seaX+"px,"+seaY+"px)";
    scene.frame(reduced ? 0 : performance.now()/1000,seaX,seaY);
    animateSea();
  }

  // Only replace painted layers. In particular, do not recenter a dragged map.
  function setGraphics(mode) {
    if (mode!=="diorama" && mode!=="classic") return;
    diorama = mode==="diorama";
    art = diorama ? Figurines : Sprites;
    document.documentElement.dataset.graphics = mode;
    clearHover();
    scenery();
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
    const fit = Math.min(rect.width / board.cols, rect.height / board.rows);
    const step = Math.max(14, zoomed ? Math.max(96, fit * 1.65) : fit);
    const cx = rect.left - canvasRect.left + width / 2;
    const cy = rect.top - canvasRect.top + rect.height / 2;
    const x = cx - (board.cols - 1) * step / 2;
    const y = cy - (board.rows - 1) * step / 2;
    const padX = zoomed ? Math.ceil(Math.max(0, (step * board.cols - width) / 2) + 8) : 0;
    const padY = zoomed ? Math.ceil(Math.max(0, (step * board.rows - rect.height) / 2) + 8) : 0;
    view = { w, h, step, x, y, cx, cy, padX, padY, width, height:rect.height, renewal:g.renewal };
    panX = panY = 0;
    center(g,0);
    scenery();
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
    ctx.font = "900 " + size + "px Arial,'Yu Gothic UI',Meiryo,sans-serif";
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

  // Reuse the enamel surround at every zoom level. The price and store are
  // drawn afterwards so their contrast is independent of the time of day.
  const plates = new Map();
  function plate(t) {
    const shop = t.kind === "shop", seal = t.kind === "seal";
    const key = t.kind + (shop ? t.district : seal ? t.seal : "");
    if (plates.has(key)) return plates.get(key);
    const tile = document.createElement("canvas");
    tile.width = 64;
    tile.height = 68;
    const c = tile.getContext("2d");
    function rect(x,y,w,h,color) {
      c.fillStyle = color;
      c.fillRect(x,y,w,h);
    }
    function bevel(x,y,w,h,r,color) {
      rect(x+r,y,w-2*r,h,color);
      rect(x,y+r,r,h-2*r,color);
      rect(x+w-r,y+r,r,h-2*r,color);
      for(let i=1;i<r;i++) {
        for(const j of [y+i,y+h-1-i]) {
          rect(x+r-i,j,i,1,color);
          rect(x+w-r,j,i,1,color);
        }
      }
    }
    const accent = shop ? colors[t.district] : seal ? ["#ffb53e","#ba93f9","#58ba72","#79bbfa"][t.seal]
      : {bank:"#f5b043",chance:"#ac85f7",exchange:"#54d3b4",festival:"#f88164"}[t.kind];
    bevel(0,2,64,66,6,"#1e34526b");
    bevel(0,0,64,66,6,"#192e4b");
    bevel(2,2,60,62,5,shop ? "#4f5367" : "#895436");
    bevel(2,2,60,60,5,accent);
    rect(6,2,52,2,"#ffffff9c");
    rect(2,7,2,44,"#ffffff61");
    rect(60,9,2,47,"#2524483a");
    rect(7,59,50,2,"#25244840");
    if (shop) {
      bevel(5,7,54,50,3,"#1923423b");
      bevel(5,8,54,48,3,"#fff7de");
      bevel(6,8,52,34,3,accent+"49");
      bevel(4,39,56,20,2,"#fffbed");
      rect(6,39,52,1,"#c9ae7d");
      rect(7,40,50,1,"#ffffff");
    } else {
      bevel(5,5,54,54,4,"#603e50");
      bevel(6,6,52,52,4,"#fff7cd");
      bevel(7,7,50,50,4,accent+"70");
      bevel(11,11,42,42,9,"#fff8dbb8");
      for(const x of [6,55]) for(const y of [6,55]) {
        rect(x,y,3,3,"#956335");
        rect(x,y,2,2,"#fffade");
      }
    }
    plates.set(key,tile);
    return tile;
  }

  function street(g, t, selected, focus) {
    const [x,y] = location(t);
    const size = view.step * .874, half = size / 2;
    if (x < -size || y < -size || x > view.w+size || y > view.h+size) return;
    const left = x - half, top = y - half;
    const store = t.kind === "shop", occupied = t.owner >= 0;
    const thin = Math.max(1, size * .029);
    const hasPawn = g.players.some(p => !p.outRank && p.pos === t.id);
    const investing = store && g.phase === "expand" && g.turn === 0 && t.owner === 0;
    const detailed = store && zoomed && size >= 80 && !hasPawn && !investing && !priceMoves.has(t.district);
    const variant = occupied && g.renewal ? 3+g.renewal :
      t.added >= 500 ? 3 : t.added >= 200 ? 2 : t.added > 0 ? 1 : 0;
    const rise = effect?.tile===t && effect.kind==="invest" ? Math.sin(Math.PI*effect.progress) : 0;
    const renewed = g.renewed && occupied && Hoshimi.expansionLimit(g,t)>0;
    const amount = occupied ? Hoshimi.fee(g,t) : t.base;
    const caption = store ? g.districts[t.district].name : t.kind==="seal" ? Hoshimi.seals[t.seal] :
      {bank:"銀行",exchange:"取引所",festival:"星祭り",chance:"チャンス"}[t.kind];
    if (diorama) {
      Diorama.street(ctx,t,x,y,size,{color:colors[t.district],team:teams[t.owner],amount,variant,caption,
        occupied,hasPawn,detail:detailed,rise,renewed,selected,focus,
        fee:detailed && !occupied ? Hoshimi.fee(g,t,0,0) : 0});
      return;
    }
    ctx.drawImage(plate(t),left,top,size,size*68/64);
    if (store) {
      if (detailed) {
        box(left+size*.064,top+thin*1.5,size*.872,size*.19,colors[t.district]);
        label(g.districts[t.district].name, x, top + size * .137, size * .18, ink, size * .85);
      }
      if (renewed) {
        frame(x,y,size-thin*2,"#fff48f",thin*2);
      }
      if (detailed && !occupied) {
        Sprites.icon(ctx,"shop",x,y-size*.136,size*.30,variant,t.district);
        box(left+size*.062,y+size*.015,size*.876,size*.25,"#fffbed");
        label(String(t.base), x, y + size*.146, size*.26, ink, size*.81);
        box(left+size*.062,y+size*.257,size*.876,size*.182,"#ffe4a3");
        label(String(Hoshimi.fee(g,t,0,0)), x, y + size*.357, size*.19, "#814220", size*.8);
      } else {
        const compact = size < 24 && !hasPawn;
        if (!hasPawn) {
          const iconSize = detailed ? .39 : compact ? .38 : .56;
          const offset = (detailed ? .081 : compact ? .196 : .157) + rise*.025;
          Sprites.icon(ctx,"shop",x,y-size*offset,size*(iconSize+rise*.05),variant,t.district);
        }
        const band = compact ? .46 : .362;
        if (occupied || compact) {
          box(left+size*.048,y+size*(.458-band),size*.904,size*band,occupied ? teams[t.owner] : "#fffbed");
          if (occupied) box(left+size*.048,y+size*(.458-band),size*.904,thin,"#ffffff5c");
        }
        const priceSize = compact ? Math.min(10,size*.51) : Math.min(size*.41,Math.max(13,size*.33));
        label(String(amount),x,y+size*(.47-band/2),priceSize,occupied ? "#fff" : "#16294b",size*.852);
      }
    } else {
      const captions = size >= 66 && !hasPawn;
      Sprites.icon(ctx,t.kind,x,y-(captions?size*.112:0),size*(captions ? .557 : .72),t.seal);
      if (captions) label(caption, x, y + size*.28, size * .22, ink, size * .8);
    }
    if (selected || focus) {
      frame(x,y,size+thin*3,focus ? "#ffffff" : "#fff060",thin*2);
      frame(x,y,size-thin,selected ? "#d54319" : "#3d76a1",thin*1.4);
      for(const dx of [-1,1]) for(const dy of [-1,1]) {
        const px=x+dx*half, py=y+dy*half;
        box(px-thin,py-thin,thin*2,thin*2,"#fffcdf");
      }
    }
  }

  function numbered(g,t) {
    return g.turn===0 && g.phase==="expand" && t.owner===0 && g.players[0].cash>0 && Hoshimi.expansionLimit(g,t)>0;
  }

  function merchants(g, t, ids) {
    const [x,y] = location(t), step = view.step;
    const count = ids.length;
    const atBank = t.kind === "bank";
    const shop = t.kind === "shop";
    // Shop pawns reserve the bottom third of the tile for the price.
    const scale = shop ? [0,.565,.45,.305,.305][count] : [0,.63,.47,.39,.39][count];
    const lift = shop ? [0,.20,.16,.34,.34][count] : (count>2 ? .22 : .08);
    const signed = numbered(g,t);
    const side = step * (signed ? (count===1 ? .442 : .244) : atBank ? .395 : scale);
    ids.forEach((id, i) => {
      const column = count > 2 ? i % 2 : i;
      const row = count > 2 ? Math.floor(i / 2) : 0;
      const single = count === 1 || (count === 3 && row === 1);
      const dx = single ? 0 : (column-.5)*side;
      const px = signed ? x+step*.236+dx : atBank ? x+(id%2 ? .325 : -.325)*step : x+dx;
      const py = signed ? y-step*(count>2 ? .29 : .164)+row*side*.87
        : atBank ? y+(id<2 ? -.26 : .25)*step : y-step*lift+row*side*.91;
      const active = g.turn === id && g.phase !== "finished";
      const edge = active ? "#ffda35" : "#fff9db";
      const base = py+side*.37;
      const happy = active && effect?.tile===t && effect.progress>0 && effect.kind!=="pay";
      const pose = g.winner===id || happy ? 2 : active && g.phase==="walking" ? g.path.length%2 : 0;
      if (diorama) Diorama.pawn(ctx,id,px,py,side,pose,active,teams[id]);
      else {
        box(px-side*.44,base-side*.07,side*.88,side*.21,ink);
        box(px-side*.405,base-side*.09,side*.81,side*.19,edge);
        box(px-side*.365,base-side*.065,side*.73,side*.13,teams[id]);
        Sprites.actor(ctx,id,px,py,side,pose);
      }
      if (active) {
        // Keep the locator to the side of the active merchant, clear of prices.
        const dir = atBank ? (id%2 ? -1 : 1) : single ? -1 : column ? 1 : -1;
        const r = signed ? step*.025 : Math.max(.92,step*.032);
        const u = signed ? px : px+dir*side*(atBank ? .36 : single ? .50 : .34);
        const v = signed ? py-side*.5-r*2.5 : py-side*.295;
        if(diorama) return Diorama.pointer(ctx,u,v,r);
        for (let j=0;j<4;j++) {
          box(u-(4-j)*r,v+(j-1)*r,(8-2*j)*r,2*r,ink);
        }
        for (let j=0;j<3;j++) box(u-(3-j)*r,v+(j-.27)*r,(6-2*j)*r,r*1.1,j?"#ffbe24":"#ffeb52");
        box(u-r*1.88,v-r*.25,r*1.7,r,"#fff");
      }
    });
  }

  function drawOverview(g, available) {
    const c = overview.getContext("2d");
    c.clearRect(0, 0, overview.width, overview.height);
    c.imageSmoothingEnabled = diorama;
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
      } else art.icon(c, t.kind, x, y, 20, t.seal);
    }
    for (const p of g.players) {
      if (p.outRank) continue;
      const t = board.tiles[p.pos], shared = g.players.some(q => !q.outRank && p !== q && p.pos === q.pos);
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
    if(diorama) return Diorama.arrow(ctx,midX,midY,dx,dy,view.step,highlighted);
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
    const step = view.step, side = Math.min(step*.47, Math.max(18,step*.38));
    const edge = Math.max(1, side*.085);
    g.lots.filter(t=>t.owner===0).forEach((t,i)=>{
      if (!Hoshimi.expansionLimit(g,t)) return;
      const [x,y] = location(t);
      const left = x-step*.43, top = y-step*.43;
      const here = t.id===g.players[0].pos;
      if(diorama) {
        Diorama.ring(ctx,x,y,step*.928,ink,step*.075);
        Diorama.ring(ctx,x,y,step*.928,here ? "#fff" : "#ffdc47",step*.045);
        Atelier.rect(ctx,left,top,side,side,side*.24,"#ffdc47",ink,edge);
      } else {
        frame(x,y,step*.93,here ? "#fff" : "#ffdc47",step*.048);
        box(left,top,side,side,ink);
        box(left+edge,top+edge,side-2*edge,side-2*edge,"#ffdc47");
      }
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
    c.imageSmoothingEnabled = diorama;
    c.fillStyle = "#213656";
    c.fillRect(0,0,canvas.width,canvas.height);
    c.textAlign = "center";
    c.textBaseline = "middle";
    let number = 0;
    for (const t of g.lots) {
      const point = b.tiles[t.id], x = (point.x+1)*48, y = (point.y+1)*48;
      if (t.kind !== "shop") {
        art.icon(c,t.kind,x,y,41,t.seal);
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
    if (g.renewal !== view.renewal) {
      view.renewal=g.renewal;
      if(diorama) scenery();
    }
    ctx.clearRect(0,0,view.w,view.h);
    const offsetX = panX - view.padX, offsetY = panY - view.padY;
    if (seaX !== offsetX || seaY !== offsetY) {
      seaX = offsetX; seaY = offsetY;
      harbor.style.transform = "translate("+seaX+"px,"+seaY+"px)";
      if(diorama) scene.frame(null,seaX,seaY);
    }
    const step = view.step;
    if(!diorama) for (const t of g.lots) {
      const [x,y] = location(t);
      for (const next of board.links[t.id]) {
        if (next < t.id) continue;
        const [u,v] = location(g.lots[next]);
        if (Math.min(x,u)>view.w || Math.min(y,v)>view.h || Math.max(x,u)<0 || Math.max(y,v)<0) continue;
        for(const [width,color] of [[.19,"#63516a"],[.15,"#ca8752"],[.112,"#ffe298"]]) {
          const half=step*width;
          box(Math.min(x,u)-half,Math.min(y,v)-half,Math.abs(u-x)+2*half,Math.abs(v-y)+2*half,color);
        }
      }
    }
    const target = effect && location(effect.tile);
    const fx=diorama ? Diorama : Effects;
    if (effect) fx.burst(ctx,...target,step,effect,false);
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
    if (g.turn===0 && g.phase==="expand" && g.players[0].cash>0) investmentSigns(g);
    for (const t of g.lots) {
      const ids = g.players.filter(p => !p.outRank && p.pos === t.id && p.id !== moving?.id).map(p => p.id);
      if (ids.length) merchants(g,t,ids);
    }
    if (moving) {
      const [x,y] = location(moving.from), [u,v] = location(moving.to);
      Effects.jump(ctx,moving.id,x,y,u,v,moving.progress,step,art);
    }
    for (const [id,rising] of priceMoves) {
      const color = rising ? "#087947" : "#b52748";
      for (const t of g.districts[id].shops) {
        const [x,y] = location(t);
        if (!available.has(t.id) && !numbered(g,t)) {
          if(diorama) {
            Diorama.ring(ctx,x,y,step*.94,"#ffffff",step*.067);
            Diorama.ring(ctx,x,y,step*.94,color,step*.038);
          } else {
            frame(x,y,step*.97,"#ffffff",step*.058);
            frame(x,y,step*.94,color,step*.036);
          }
        }
        // The number and pawn already occupy both top corners on this shop.
        if (numbered(g,t) && g.players.some(p=>!p.outRank && p.pos===t.id)) continue;
        const side = Math.min(step*.42,Math.max(10,step*.24));
        const right = x+step*.43, top = y-step*.43;
        if(diorama) Atelier.rect(ctx,right-side,top,side,side,side*.2,color,"#fff",side*.056);
        else box(right-side,top,side,side,color);
        label(rising ? "▲" : "▼",right-side/2,top+side*.53,side*.78,"#ffffff",side*.93);
      }
    }
    if (effect) fx.burst(ctx,...target,step,effect,true);
  }

  function signal(g, tile, kind, speed) {
    if (!tile || reduced || document.hidden) return;
    let delay = moving ? moving.ms*.72 : 0;
    if (kind==="invest" && zoomed) {
      const [x,y] = location(tile);
      if (Math.abs(x-view.cx) > (view.width-view.step)/2 || Math.abs(y-view.cy) > (view.height-view.step)/2) {
        delay = 275/speed;
        panTo(g,view.cx-x+panX,view.cy-y+panY,delay);
      }
    }
    effect = {tile,kind,start:performance.now()+delay,ms:920/speed,progress:0};
    requestPaint(g);
  }

  function stopMotion() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    moving = null;
    glide = null;
    effect = null;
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
      if (effect) {
        effect.progress = Math.max(0,(time-effect.start)/effect.ms);
        if (effect.progress >= 1) effect = null;
      }
      paint(g);
      if (moving || glide || effect) requestPaint(g);
    });
  }
  function hop(g, ms) {
    const p = Hoshimi.active(g);
    center(g,ms);
    moving = null;
    if (reduced || !ms || p.outRank) return;
    moving = {id:p.id, from:g.lots[p.prev], to:g.lots[p.pos], progress:0, start:performance.now(), ms};
    requestPaint(g);
  }

  function thumbnail(b) {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 180;
    canvas.setAttribute("aria-hidden","true");
    const c = canvas.getContext("2d");
    const step = Math.min(274/b.cols,158/b.rows);
    const x0=150-(b.cols-1)*step/2, y0=90-(b.rows-1)*step/2;
    if (diorama) Seascape.postcard(canvas,b,step,x0,y0);
    else Landscape.postcard(c,b,step,x0,y0);
    for (const t of b.tiles) {
      const x = x0+t.x*step, y = y0+t.y*step;
      c.fillStyle = ink;
      c.fillRect(x-step*.46,y-step*.46,step*.92,step*.92);
      c.fillStyle = t.kind === "shop" ? colors[t.district] : "#ffe8a7";
      c.fillRect(x-step*.39,y-step*.39,step*.78,step*.78);
      if (t.kind!=="shop") art.icon(c,t.kind,x,y,step*.78,t.seal);
      else {
        c.fillStyle = "#fff9dfa8";
        c.fillRect(x-step*.32,y-step*.31,step*.64,step*.13);
      }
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
  return { colors, sprite, activity, signal, thumbnail, investmentMap, investmentHit, markPrices, layout, zoom, center, paint, attach, hop, stopMotion, pathDirections,
    sample, setGraphics, get diorama(){return diorama;} };
})();
