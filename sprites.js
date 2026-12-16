"use strict";

const Sprites = (() => {
  const ink = "#23304b", cream = "#fff6d9", shine = "#fffef5";
  const gold = "#ffca54", honey = "#c16c31", slate = "#50628a", sky = "#8fe2ef";
  const red = "#ec574a", berry = "#ac334a", teal = "#228a93", mint = "#7ee0b7";

  // Compose each sprite once. Merging horizontal pixels keeps the board inexpensive to redraw.
  function sprite(side, paint) {
    const pixels = Array(side * side).fill(null);
    function box(x, y, w, h, color) {
      for (let row = y; row < y + h; row++) {
        pixels.fill(color, row * side + x, row * side + x + w);
      }
    }
    function stamp(x, y, rows, palette) {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] !== ".") pixels[(y + j) * side + x + i] = palette[row[i]];
        }
      });
    }
    paint(box, stamp);

    // Trace only the outside silhouette, leaving the hand-drawn interior colours intact.
    function colorAt(x, y) {
      const i = y * side + x;
      if (pixels[i]) return pixels[i];
      if ((x > 0 && pixels[i - 1]) || (x < side - 1 && pixels[i + 1]) ||
          pixels[i - side] || pixels[i + side]) return ink;
      return null;
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    const g = canvas.getContext("2d");
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side;) {
        const color = colorAt(x, y);
        let end = x + 1;
        while (end < side && colorAt(end, y) === color) end++;
        if (color) {
          g.fillStyle = color;
          g.fillRect(x,y,end-x,1);
        }
        x = end;
      }
    }
    return canvas;
  }

  function draw(ctx, image, x, y, size) {
    if (!image || !(size > 0)) return;
    // One nearest-neighbour blit per sprite, also when panning at high DPI.
    const smooth = ctx.imageSmoothingEnabled;
    if (smooth) ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image,x-size/2,y-size/2,size,size);
    if (smooth) ctx.imageSmoothingEnabled = true;
  }

  const outfits = [
    {fur:shine, shade:"#c5d6df", coat:"#368c9e", trim:"#245675", scarf:red, fold:berry},
    {fur:"#c98252", shade:"#99503e", coat:"#499ad4", trim:"#305eaa", scarf:"#51adf3", fold:"#2858a9"},
    {fur:"#fff1eb", shade:"#edb6bd", coat:"#42b88c", trim:"#20776b", scarf:"#5ddd86", fold:"#218562"},
    {fur:"#ffc458", shade:"#ed863a", coat:"#a580dc", trim:"#644594", scarf:"#a571ea", fold:"#693f99"}
  ];

  function merchant(id, pose) {
    const {fur, shade, coat, trim, scarf, fold} = outfits[id];
    const walking = pose === 1, happy = pose === 2;
    return sprite(32, (box, stamp) => {
      const skin = {f:fur, s:shade, h:shine, w:cream, i:ink, p:"#f08d91"};
      const lift = happy ? 1 : 0;
      // Tails and feet sit behind the coat.
      if (id === 0) {
        stamp(23, 19, ["...ss.", "..shhf", "...fff", "....ff", "...ffs", "..ffs.", "fffs..", "ss...."], skin);
      } else if (id === 1) {
        stamp(21, 20, ["....ffss", "...fssii", "..fsiiis", ".fisiss.", "fiifss..", "iiiss...", "sss....."], skin);
      } else if (id === 3) {
        stamp(21, 17, [".......w", ".....www", "....wfff", "...fffff", "..fffffs", ".ffffss.", "ffffss..", "ffsss...", "sss....."], skin);
      }
      for (const [x, up] of [[10, walking ? 2 : 0], [18, 0]]) {
        box(x, 26 - lift - up, 4, 4, trim);
        box(x, 28 - lift - up, 5, 2, ink);
        box(x + 1, 28 - lift - up, 3, 1, "#925447");
      }
      box(9, 20 - lift, 14, 7, trim);
      box(10, 20 - lift, 12, 6, coat);
      box(14, 22 - lift, 4, 5, cream);
      box(15, 23 - lift, 2, 1, honey);
      box(15, 25 - lift, 2, 1, honey);
      box(9, 26 - lift, 5, 1, gold);
      box(18, 26 - lift, 5, 1, gold);
      if (happy) {
        for (const x of [5, 22]) box(x, 20, 5, 3, coat);
        for (const x of [3, 25]) box(x, 17, 4, 4, fur);
      } else {
        for (const x of [7, 21]) {
          const dy = walking && x === 21 ? -2 : 0;
          box(x, 21 + dy, 4, 4, trim);
          box(x, 21 + dy, 3, 3, coat);
          box(x, 24 + dy, 4, 2, fur);
          box(x + 1, 26 + dy, 2, 1, shade);
        }
      }
      const headY = (id === 2 ? 9 : 8) - lift;
      if (id === 2) {
        stamp(7, headY - 7, [
          ".fff........fff.", "ffpff......ffpff", "ffppf......fppff", ".fppff....ffppf.",
          ".fppff....ffppf.", ".sfppf....fppfs.", "..sffff..ffffs.", "..sffff..ffffs."
        ], skin);
      } else if (id !== 1) {
        const ear = id === 3 ? "i" : "s";
        stamp(6, headY - 5, [
          ear + "f................f" + ear, "fff..............fff",
          "fppff..........ffppf", "fpppff........ffpppf", "fpppfff......fffpppf",
          "fppffffffffffffffppf", "ssffffffffffffffffss"
        ], skin);
      }
      const y = headY;
      box(9, y - 1, 14, 14, shade);
      box(6, y + 1, 20, 10, shade);
      box(5, y + 4, 22, 5, shade);
      box(7, y, 18, 10, fur);
      box(6, y + 3, 20, 6, fur);
      box(9, y - 1, 13, 2, fur);
      box(8, y + 9, 16, 2, fur);
      box(10, y + 11, 12, 1, fur);
      if (id === 1) {
        box(7, y + 3, 7, 6, "#703e36");box(18, y + 3, 7, 6, "#703e36");
        box(7, y + 1, 18, 1, trim);
        box(5, y, 22, 1, ink);
        box(6, y - 4, 20, 4, trim);box(8, y - 6, 16, 4, coat);
        box(9, y - 6, 13, 1, sky);box(9, y - 3, 14, 1, "#78c6f6");
        box(14, y - 5, 4, 4, honey);box(15, y - 5, 2, 3, gold);
        box(15, y - 5, 1, 1, cream);
      }
      if (id === 3) {
        stamp(4, y + 5, [
          "w......................w", "www..................www", ".wwwww............wwwww.",
          "wwwwwwwww......wwwwwwwww", "..wwwwwwwwwwwwwwwwwwww..", "....wwwwwwwwwwwwwwww....",
          "......wwwwwwwwwwww......"
        ], skin);
        box(14, y - 1, 4, 2, shade);box(15, y + 1, 2, 2, shade);
      }
      if (id === 0) {
        box(12, y - 1, 2, 3, shade);box(16, y - 1, 2, 2, shade);
        box(5, y + 6, 3, 1, slate);box(24, y + 6, 3, 1, slate);
      }
      if (id === 2) {
        stamp(18, y - 3, [".gg...gg.", "ghgg.gghg", "gggoyoggg", ".dgdddgd.", "..d...d.."],
          {g:scarf, h:mint, d:fold, o:honey, y:gold});
      }
      box(13, y + 7, 6, 4, cream);
      for (const x of [10, 19]) {
        if (happy) {
          box(x, y + 5, 3, 1, ink);box(x - 1, y + 6, 1, 1, ink);box(x + 3, y + 6, 1, 1, ink);
        } else {
          box(x, y + 4, 3, 4, ink);box(x, y + 4, 1, 1, shine);box(x + 1, y + 7, 1, 1, slate);
        }
      }
      box(8, y + 8, 3, 1, "#ee8f83");box(21, y + 8, 3, 1, "#ee8f83");
      box(15, y + 7, 2, 1, ink);
      box(14, y + 9, 4, happy ? 2 : 1, ink);
      if (!happy) {
        box(13, y + 8, 1, 1, ink);box(18, y + 8, 1, 1, ink);
      }
      if (happy) box(15, y + 10, 2, 1, red);
      box(9, y + 12, 14, 2, fold);box(10, y + 12, 12, 1, scarf);
      box(10, y + 13, 3, 3, scarf);box(9, y + 15, 3, 2, fold);
      box(15, y + 12, 2, 2, gold);box(15, y + 12, 1, 1, cream);
    });
  }

  const facades = [
    [red,berry,"#ffac7a"], ["#388cd6","#285287","#83e5ff"],
    ["#69b351","#277250","#bbef77"], ["#9861ca","#5d438a","#dcb3ff"],
    ["#ffb030","#b85f29","#fff391"], ["#22b6aa","#196779","#7ff0cf"],
    ["#ed7cb5","#aa3c73","#ffc7cf"], ["#bb8250","#764643","#f6ce89"]
  ];
  function storefront(level, district) {
    return sprite(24, (box, stamp) => {
      const [building,dark,light]=facades[district];
      if (level>=4) {
        const night = level>=5, glass = ["#237294","#343176","#0d5761","#442155"][level-4];
        for (const [x,w,top] of [[2,6,9],[16,6,6],[7,10,night?3:5]]) {
          box(x,top,w,22-top,dark);
          box(x+1,top+1,w-2,20-top,glass);
          box(x,top,w,1,night ? gold : light);
          for (let y=top+2;y<19;y+=3) for (let u=x+1;u<x+w-1;u+=3)
            box(u,y,2,2,night ? ((u+y)%4 ? gold : sky) : shine);
        }
        box(9,night?2:4,6,2,night ? gold : building);
        box(11,night?0:2,2,3,cream);
        if (level>=6) {
          const edge = level===6 ? "#72fff4" : gold;
          for (const x of [3,18]) {
            box(x,5,3,13,glass); box(x,4,3,1,edge); box(x+1,6,1,11,edge);
          }
          box(6,11,12,1,edge);
          if (level===7) {
            box(7,1,2,6,gold); box(15,1,2,6,gold); box(8,4,8,2,gold);
            box(10,2,4,3,shine); box(11,1,2,5,cream);
          }
        }
        box(5,18,14,2,building); box(10,19,4,3,gold);
        return;
      }
      if (level >= 2) {
        box(5, 5, 14, 12, dark);
        box(6, 5, 12, 11, building);
        box(5, 4, 14, 1, gold);
        if (level === 3) {
          box(8, 2, 8, 3, gold);box(10, 1, 4, 2, honey);
          box(3, 8, 3, 10, dark);box(18, 8, 3, 10, dark);
          box(3, 8, 3, 1, gold);box(18, 8, 3, 1, gold);
        }
        for (const x of [7, 11, 15]) {
          for (const y of [6, 10]) {
            box(x, y, 2, 3, level === 2 ? sky : gold);
            box(x, y, 2, 1, cream);
          }
        }
      }
      box(3,13,18,8,honey);box(4,13,16,7,cream);
      box(5,14,7,5,slate);box(5,14,6,4,sky);box(5,14,3,2,shine);
      box(13,14,6,7,dark);box(14,15,4,4,gold);box(14,15,2,2,level>=2 ? shine : light);
      if (level < 2) {
        box(4,6,16,4,cream);
        box(3,6,18,2,dark);
        if (district===1 || district===4 || district===7) {
          for(let i=0;i<5;i++) {
            box(4+i,6-i,16-2*i,1,building);
            box(4+i,6-i,2,1,light);
          }
          box(15,2,2,3,dark);
        } else if (district===2 || district===6) {
          box(5,4,14,3,building);box(7,3,10,3,building);
          box(8,2,8,2,light);
          for(const x of [5,10,15]) box(x,5,3,2,cream);
        } else {
          box(5,4,14,3,building);box(6,3,12,1,light);
          box(5,6,14,1,light);
        }
        if (level === 1) {
          box(8,3,8,6,honey);box(9,3,6,5,gold);box(10,4,2,2,shine);
        }
      }
      const y = level < 2 ? 9 : 13;
      box(2, y + 1, 20, 2, dark);
      for (let i = 0; i < 5; i++) {
        const x = 2 + 4 * i;
        box(x,y,4,3,i%2?shine:building);
        box(x,y,4,1,i%2?cream:light);
        box(x,y+2,4,1,i%2?"#f2c790":dark);
        box(x+1,y+3,2,1,i%2?"#f2c790":dark);
      }
      if (level === 0) {
        stamp(4,16,["..g..g..",".rr.ggo.","orr.ooo.","bbbbbbbb"],{g:mint,r:building,o:gold,b:honey});
      }
      box(2,21,20,1,dark);
      box(3,20,9,1,light);
    });
  }

  function bank(box, stamp) {
    stamp(4, 1, [
      ".......g........", "......gog.......", ".......g........", ".....aaaab......",
      "...ahhaacccb....", "..ahhaaaccccb...", ".ahhaaaccccccb..", ".aaaaacccccccb..",
      "gggggggggggggggg", ".bbbbbbbbbbbbbb."
    ], {g:gold, o:cream, a:"#46bebd", b:"#30527a", c:"#287a9a", h:sky});
    box(3, 10, 18, 10, slate);box(2, 10, 20, 2, honey);box(2, 10, 20, 1, gold);
    for (const x of [4, 8, 13, 17]) {
      box(x, 12, 3, 8, "#dcab72");box(x, 12, 2, 7, cream);
    }
    box(10, 14, 4, 6, ink);box(11, 15, 2, 5, gold);
    box(3, 19, 18, 2, cream);box(1, 21, 22, 1, honey);
    box(9, 8, 6, 5, honey);box(10, 8, 4, 4, gold);box(11, 9, 2, 1, shine);
  }

  function exchange(box, stamp) {
    box(2, 4, 20, 15, teal);box(3, 5, 18, 13, "#e1ffed");
    box(2, 3, 20, 2, "#266084");box(3, 3, 12, 1, sky);
    for (const [x, h] of [[5, 3], [9, 6], [13, 4], [17, 9]]) box(x, 17 - h, 2, h, "#94d9c3");
    stamp(4, 6, [
      "...........rrrrr", "............rrrr", "...........rr.rr", "....rr....rr...r",
      "...rrrr..rr.....", "..rr..rrrr......", ".rr....rr.......", "rr.............."
    ], {r:berry});
    box(10, 19, 4, 2, slate);box(6, 21, 12, 1, teal);
  }

  function chance(box, stamp) {
    box(6, 3, 14, 19, "#964855");box(7, 4, 12, 17, gold);
    box(4, 1, 14, 20, ink);box(5, 2, 12, 18, cream);box(6, 3, 10, 16, "#6556a9");
    stamp(8, 5, [
      ".yyyy.", "yyyyyy", "yy..yy", "....yy", "...yyy", "..yyy.", "..yy..", "..yy..", "......", "..yy..", "..yy.."
    ], {y:gold});
    box(6, 3, 1, 1, shine);box(15, 18, 1, 1, shine);
  }

  function festival(box, stamp) {
    box(4, 7, 2, 13, honey);box(18, 7, 2, 13, honey);
    box(5, 9, 14, 10, "#994559");
    box(2, 6, 20, 3, berry);box(4, 4, 16, 3, red);box(6, 3, 12, 1, gold);
    for (let i = 0; i < 5; i++) box(2 + i * 4, 8, 4, 2, i % 2 ? red : cream);
    for (const x of [5, 15]) {
      stamp(x, 10, [".rr.", "rggr", "roor", "rggr", ".rr."], {r:red, g:gold, o:cream});
    }
    box(3, 16, 18, 5, red);box(2, 15, 20, 2, gold);box(3, 20, 18, 1, berry);
    box(10, 16, 4, 5, cream);box(11, 17, 2, 3, red);
  }

  const emblems = [
    [
      ".......oo.......", "..o....yy....o..", ".oyo...yy...oyo.", "..oo........oo..",
      "......oooo......", ".....oyyyyo.....", "....oyhhyyyo....", "oyy.oyhyyyyo.yyo",
      "oyy.oyyyyyyo.yyo", "....oyyyyroo....", ".....oyyroo.....", "......oooo......",
      "..oo........oo..", ".oyo...yy...oyo.", "..o....yy....o..", ".......oo......."
    ],
    [
      "......pppp......", "....pphhp.......", "...phhpp........", "..phhgp.........",
      ".phhggp.....h...", ".phgggp....hhh..", "phhgggp.....h...", "phgggggp........",
      "phggggggpp....p.", "pgggggggggppppp.", ".pgggggggggggp..", ".pgggggggggggp..",
      "..pggeggggggp...", "...peeegggpp....", "....ppeepp......", "......pp........"
    ],
    [
      "............ttt.", ".........tttggt.", "......tttgggggt.", "....ttmmggghggt.",
      "...tmmgggghgggt.", "..tmmgggghggggt.", "..tmgggghgggggt.", ".tmgghghgggggt..",
      ".tggghhggggggt..", ".tggghhhggggt...", ".tgghggggggt....", ".tghgggggtt.....",
      "..hggggtt.......", ".httttt.........", "ht..............", "t..............."
    ],
    [
      ".......bb.......", "....b..hh..b....", "....bb.hh.bb....", ".b...bbbbbb...b.",
      "..bb..bhhb..bb..", "..bcb..hh..bcb..", "....bcbhhbcb....", "bhhbbchhhhcbbhhb",
      "bhhbbchhhhcbbhhb", "....bcbhhbcb....", "..bcb..hh..bcb..", "..bb..bhhb..bb..",
      ".b...bbbbbb...b.", "....bb.hh.bb....", "....b..hh..b....", ".......bb......."
    ]
  ];
  const sealColors = {o:"#eb792f", y:gold, r:red, h:shine, p:"#885397", e:"#9d63cb",
    g:"#59c268", t:"#238566", m:"#acec80", b:"#438bda", c:sky};
  const seals = emblems.map((rows, i) => sprite(18, (_, stamp) => {
    stamp(1, 1, rows, i === 1 ? {...sealColors, g:"#ce9bfb"} : sealColors);
  }));

  const pips = [[4], [0,8], [0,4,8], [0,2,6,8], [0,2,4,6,8], [0,2,3,5,6,8]];
  const dice = pips.map(dots => sprite(24, box => {
    box(3, 1, 18, 22, "#b0c1d7");box(1, 3, 22, 18, "#b0c1d7");
    box(2, 2, 20, 19, cream);box(1, 4, 22, 15, cream);box(4, 1, 16, 19, shine);
    for (const dot of dots) {
      const x = 6 + dot % 3 * 6, y = 6 + Math.floor(dot / 3) * 6;
      const r = dots.length === 1 ? 4 : 2;
      const color = dots.length === 1 ? red : ink;
      box(x - r, y - r + 1, r * 2, r * 2 - 2, color);
      box(x - r + 1, y - r, r * 2 - 2, r * 2, color);
    }
  }));

  const actors = outfits.map((_, id) => [0, 1, 2].map(pose => merchant(id, pose)));
  const shops = facades.map((_, d) => [0,1,2,3,4,5,6,7].map(level => storefront(level,d)));
  const facilities = {bank:sprite(24, bank), exchange:sprite(24, exchange),
    chance:sprite(24, chance), festival:sprite(24, festival)};

  function actor(ctx, id, x, y, size, pose = 0) {
    draw(ctx, actors[id]?.[pose] ?? actors[id]?.[0], x, y, size);
  }
  function icon(ctx, kind, x, y, size, variant = 0, district = 0) {
    const image = kind === "shop" ? shops[district]?.[variant] : kind === "seal" ? seals[variant] : facilities[kind];
    draw(ctx, image, x, y, size);
  }
  function die(ctx, n, x, y, size) {
    draw(ctx, dice[n - 1], x, y, size);
  }
  return {actor, icon, die, pips};
})();
