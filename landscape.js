"use strict";

// A tile spans 40 pixels in the painted landscape. The board is drawn separately.
const Landscape = (() => {
  const TILE = 40;
  const seasons = [
    {
      ocean: ["#57d9cb", "#147da8", "#4fc6ce", "#c1fff3"],
      land: ["#95c377", "#abd182", "#7eb273", "#67a16f"],
      leaf: ["#336f61", "#468960", "#69ac63", "#a1ce6e"],
      bloom: ["#986473", "#c77484", "#ef9ca5", "#ffd3b5"],
      beach: ["#efcf8d", "#e2b97c"], wash: "#ffeab20c"
    }, {
      ocean: ["#75d9b2", "#187798", "#75dfcf", "#d3ffe4"],
      land: ["#9bc460", "#b2d271", "#7caf58", "#579560"],
      leaf: ["#2b6950", "#448952", "#69b558", "#aadb63"],
      bloom: ["#347563", "#469d68", "#78c36c", "#c4df68"],
      beach: ["#dbca88", "#c5ab74"], wash: "#c2f66709"
    }, {
      ocean: ["#ffb26e", "#695d94", "#ed9d86", "#ffe1a2"],
      land: ["#c69a5a", "#e1b268", "#ad8655", "#93744f"],
      leaf: ["#895252", "#ac6843", "#df894d", "#efb861"],
      bloom: ["#89505e", "#be5754", "#e76f4f", "#ffb36c"],
      beach: ["#edd394", "#dbaf74"], wash: "#e86c4430"
    }, {
      ocean: ["#92dcf1", "#385997", "#9cdbea", "#ddf8ff"],
      land: ["#d6eae9", "#edf5ef", "#bddbdf", "#93b7cc"],
      leaf: ["#416979", "#638796", "#a9c7d1", "#f1f8f1"],
      bloom: ["#526d88", "#7f9cad", "#b9d0df", "#f2f8ff"],
      beach: ["#ddd8be", "#c9c4ad"], wash: "#a6ccee23"
    }, {
      ocean: ["#4c5594", "#131e55", "#4b74ae", "#91cde7"],
      land: ["#56857c", "#6e9c82", "#43716b", "#425c65"],
      leaf: ["#264c61", "#386872", "#50847f", "#65a78b"],
      bloom: ["#55496e", "#71588a", "#a27ca5", "#cf9daf"],
      beach: ["#b7a48f", "#a78774"], wash: "#14215d48"
    }
  ];
  const roofColors = [
    ["#854b42", "#b56048", "#dc7954", "#f9a96c"],
    ["#375c69", "#457985", "#63a1a2", "#93c6b9"],
    ["#9a653f", "#c0854d", "#e4aa5e", "#f2d183"],
    ["#5d5268", "#786a83", "#95859a", "#b4a2a8"]
  ];

  function stream(seed) {
    let state = seed >>> 0;
    return limit => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor(limit * state / 4294967296);
    };
  }

  // Empty cells enclosed by streets are town blocks. Inlets stay open to the sea.
  function geography(board) {
    const {cols, rows} = board;
    const cells = Array.from({length:rows}, () => Array(cols).fill("block"));
    for (const tile of board.tiles) cells[tile.y][tile.x] = "street";
    const sea = [];
    function visit(x, y) {
      if (cells[y]?.[x] !== "block") return;
      cells[y][x] = "sea";
      sea.push([x,y]);
    }
    for (let y = 0; y < rows; y++) {
      visit(0,y);
      visit(cols-1,y);
    }
    for (let x = 0; x < cols; x++) {
      visit(x,0);
      visit(x,rows-1);
    }
    for (const [x,y] of sea) {
      visit(x-1,y);
      visit(x+1,y);
      visit(x,y-1);
      visit(x,y+1);
    }
    const island = (x,y) => !!cells[y]?.[x] && cells[y][x] !== "sea";
    return {cells,island};
  }

  function scene(canvas,width,height,board,layout) {
    if (!(width > 0 && height > 0 && layout.step > 0)) return;
    const surface = document.createElement("canvas");
    const scale = layout.step / TILE;
    const w=Math.ceil(width/scale), h=Math.ceil(height/scale);
    const resolution=Math.min(1,2048/Math.max(w,h));
    canvas.width=surface.width=Math.ceil(w*resolution);
    canvas.height=surface.height=Math.ceil(h*resolution);
    let g=surface.getContext("2d");
    g.scale(canvas.width/w,canvas.height/h);
    const ctx=canvas.getContext("2d");
    const boats=[], jets=[], ripples=[], sights=[], chimneys=[];
    const drift = stream(5129 + board.id);
    const weather = Array.from({length:Math.min(56,Math.ceil(w*h/4300))},()=>
      ({x:drift(w),y:drift(h),rate:5+drift(9),phase:drift(60)*.1}));
    const x0 = Math.round(layout.x/scale), y0 = Math.round(layout.y/scale);
    const theme = board.id % seasons.length;
    const {ocean, land, leaf, bloom, beach, wash} = seasons[theme];
    const winter = theme === 3, night = theme === 4;
    const {cells, island} = geography(board);
    const seed = board.id * 7919 + 65437;
    const waterRandom = stream(seed+9);
    const objects = [], lights = [];
    const outline = "#4b5459";
    const pane = night || theme===2 ? "#ffd66b" : "#547d87";

    function box(x,y,bw,bh,color) {
      g.fillStyle = color;
      g.fillRect(x,y,bw,bh);
    }
    function dot(x,y,color) {
      box(x,y,1,1,color);
    }
    function oval(x,y,rx,ry,color) {
      for (let i = -ry; i <= ry; i++) {
        const dx = Math.round(rx*Math.sqrt(1-i*i/((ry+.25)*(ry+.25))));
        box(x-dx,y+i,2*dx+1,1,color);
      }
    }
    function glint(x,y,color) {
      box(x-1,y,3,1,color);
      box(x,y-2,1,5,color);
    }
    function sprite(y, paint) {
      objects.push({y,paint});
    }
    function sailboat(x,y,flag) {
      oval(x,y+1,13,2,"#235f7b60");
      box(x-16,y-1,7,1,ocean[3]);
      box(x-19,y+1,5,1,ocean[2]);
      box(x-12,y+3,14,1,ocean[3]);
      box(x-9,y-3,20,2,"#634445");
      box(x-8,y-1,17,2,"#936045");
      box(x-7,y+1,13,1,"#dc9661");
      box(x-8,y-3,17,1,"#ffebbb");
      box(x,y-23,1,21,outline);
      box(x+1,y-23,6,2,flag);
      box(x+1,y-21,3,1,flag);
      for (let i = 0; i < 15; i++) {
        const a = 1 + Math.floor(i*.51);
        box(x-a-1,y-19+i,a,1,"#fff3ce");
        box(x-2,y-19+i,1,1,"#edd7ab");
        if (i>3) box(x+2,y-19+i,Math.floor((i-3)*.74),1,flag);
      }
      dot(x-5,y-1,"#ffd788");
      dot(x-2,y-1,"#ffd788");
    }
    function water() {
      const gradient = g.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,ocean[0]);
      gradient.addColorStop(1,ocean[1]);
      box(0,0,w,h,gradient);
      const sunset=theme===2, glow=night?"#cb93f535":sunset?"#ffffb08c":"#c4fff64d";
      const u=Math.round(w*(board.id%3+1)/4);
      const light=g.createRadialGradient(u,0,0,u,0,w*.48);
      light.addColorStop(0,glow);
      light.addColorStop(1,"#a4ffe500");
      box(0,0,w,h,light);
      for(let i=0;i<120;i++) {
        const y=waterRandom(h),x=u+waterRandom(58+Math.round(y*.14))-29-Math.floor(y*.07);
        box(x,y,2+waterRandom(17),1,sunset?"#ffdc9678":"#fffddf29");
      }
      for (let i=0; i<Math.min(5500,w*h/135); i++) {
        const x=waterRandom(w), y=waterRandom(h);
        box(x,y,3+waterRandom(12),1,waterRandom(2)?"#f1ffdf24":"#185e861a");
        if (i%4===0) {
          box(x+1,y-1,3,1,ocean[2]);
          box(x+7,y+1,4,1,ocean[2]);
          box(x+4,y,3,1,ocean[3]);
        }
        if (i%7===0 && shoreDistance(x-x0,y-y0)>29) ripples.push({x,y,phase:i*.754});
        if (night && !(i%9)) glint(x,y,"#b8bfffaa");
      }
    }
    function shoreDistance(x,y) {
      const col=Math.round(x/TILE), row=Math.round(y/TILE);
      if (island(col,row)) return 0;
      let squared=Infinity;
      for (let j=row-1; j<=row+1; j++) {
        for (let i=col-1; i<=col+1; i++) {
          if (!island(i,j)) continue;
          const dx=Math.max(0,Math.abs(x-i*TILE)-20);
          const dy=Math.max(0,Math.abs(y-j*TILE)-20);
          squared=Math.min(squared,dx*dx+dy*dy);
        }
      }
      return Math.sqrt(squared);
    }
    function coastline() {
      const rng=stream(seed+23);
      const right=(board.cols-1)*TILE+48, bottom=(board.rows-1)*TILE+48;
      for (let y=-48; y<bottom; y+=2) {
        for (let x=-48; x<right; x+=2) {
          const base=shoreDistance(x,y);
          if (base>27) continue;
          const d=base+Math.sin((x+y)/6)*1.6+Math.cos((x-y)/9)*1.8+rng(3)*.45;
          let color;
          if (d<7) color=rng(9)===0?land[1]:land[0];
          else if (d<9) color=land[2];
          else if (d<11) color=land[3];
          else if (d<13) color=beach[1];
          else if (d<17) color=beach[0];
          else if (d<19) color=ocean[3];
          else if (d<23) color=ocean[2];
          else continue;
          box(x,y,2,2,color);
          if (d<7 && rng(12)===0) {
            box(x,y+1,3,1,land[2]);
            dot(x+1,y,land[1]);
          }
          if (d>=16 && d<23 && rng(5)===0) box(x,y,3+rng(4),1,"#fff9e9ad");
        }
      }
    }

    function flowers(x,y,rng) {
      const colors=["#ffcf65","#ffe7aa","#fff6de","#ef9274"];
      for (let i=0;i<8;i++) {
        const tx=x+rng(9)-4, ty=y+rng(6)-3;
        box(tx,ty,1,2,land[3]);
        box(tx,ty-1,2,1,colors[rng(colors.length)]);
      }
    }
    function tree(x,y,size,colors) {
      oval(x+2,y,size+1,Math.ceil(size*.41),"#24483c48");
      box(x-1,y-size,3,size+1,"#78573d");
      box(x-1,y-size,1,size,"#b48654");
      const top=y-size-2;
      if (winter || theme===1 && size>6) {
        for (let k=0;k<3;k++) {
          const radius=size-2*k;
          const bottom=top+4-5*k;
          for (let i=0;i<=radius+2;i++) {
            const dx=Math.floor(radius*(1-i/(radius+2)));
            box(x-dx,bottom-i,2*dx+1,1,i<2?colors[0]:colors[1]);
            if (i>1) box(x-dx,bottom-i,dx+1,1,i>4?colors[3]:colors[2]);
          }
        }
      } else {
        oval(x,top,size,size-1,colors[0]);
        oval(x-1,top-2,size-1,size-1,colors[1]);
        const r=Math.max(2,Math.round(size*.55));
        for (const [a,b] of [[-r,0],[r,-1],[0,-r]]) {
          oval(x+a,top+b-1,r,r,colors[2]);
          oval(x+a-1,top+b-2,Math.max(1,r-2),Math.max(1,r-2),colors[3]);
        }
        box(x+1,top+2,3,1,colors[2]);
        dot(x-3,top+3,colors[2]);
      }
    }
    function lamp(x,y) {
      box(x-1,y-1,3,2,outline);
      box(x,y-9,1,9,outline);
      box(x-2,y-11,5,5,outline);
      box(x-1,y-10,3,3,"#ffdf8f");
      box(x-3,y-11,7,1,outline);
      box(x-1,y-12,3,1,outline);
      lights.push([x,y-9]);
    }
    function windowPane(x,y) {
      box(x-1,y-1,6,7,"#947453");
      box(x,y,4,5,pane);
      box(x,y,1,3,"#fff3c9");
      box(x,y+2,4,1,"#c8c1a1");
      box(x-1,y+5,6,1,"#e9b37c");
      if (night) lights.push([x+1,y+2]);
    }
    function house(x,y,k,wide) {
      const p=roofColors[k], a=wide?14:11;
      oval(x+2,y,a+2,3,"#28534340");
      box(x-a,y-16,2*a+1,17,"#775645");
      box(x-a+1,y-16,2*a-1,16,"#ffe1af");
      box(x+a-3,y-16,3,16,"#c9986f");
      box(x-a+2,y-1,2*a-3,1,"#cc9160");
      box(x-3,y-9,7,10,"#845636");
      box(x-2,y-8,5,8,"#ab734a");
      dot(x+1,y-4,"#ffdf89");
      windowPane(x-a+2,y-8);
      windowPane(x+a-7,y-8);
      box(x-a-1,y-15,2*a+3,4,"#a56d50");
      for (let i=0;i<9;i++) {
        const extend=a+2-Math.floor(i/2);
        box(x-extend,y-14-i,2*extend+1,1,p[i%3===0?1:2]);
        dot(x+extend,y-14-i,p[0]);
        dot(x-extend,y-14-i,p[3]);
        if (i%3===2) {
          for (let j=2;j<2*extend;j+=4) dot(x-extend+j,y-14-i,p[3]);
        }
      }
      box(x-a+2,y-23,2*a-3,2,winter?"#fffcf0":p[3]);
      if (winter || (x+2*y)%3===0) chimneys.push([x+a-5,y-26]);
      box(x+a-6,y-26,3,7,"#995e48");
      box(x+a-7,y-26,5,2,"#f6cea0");
      if (wide) {
        for(let i=0;i<7;i++) {
          box(x-10+i*3,y-12,3,3,i%2?"#f9e4bb":p[2]);
          box(x-10+i*3,y-9,3,1,i%2?"#d4ac77":p[1]);
        }
      } else {
        box(x-3,y-18,7,4,"#ffe3b1");
        box(x-1,y-18,3,3,pane);
        box(x-4,y-19,9,1,p[0]);
      }
    }
    function clockTower(x,y) {
      oval(x+2,y,15,5,"#22463b50");
      box(x-9,y-29,19,30,"#865f4d");
      box(x-7,y-27,14,27,"#f8da9a");
      box(x+5,y-25,3,24,"#ce9868");
      box(x-3,y-8,7,9,"#664e45");
      box(x-11,y-11,23,2,"#bb744c");
      box(x-11,y-29,23,3,"#674644");
      for (let i=0;i<12;i++) {
        box(x-11+i,y-30-i,23-2*i,1,"#3f6f75");
        box(x-11+i,y-30-i,11-i,1,"#6faaa1");
      }
      box(x,y-47,1,7,outline);
      box(x+1,y-47,6,3,"#e66b4a");
      box(x+1,y-44,3,1,"#ffd369");
      oval(x,y-19,7,7,"#a26c40");
      oval(x,y-19,6,6,"#fff2bf");
      box(x,y-23,1,5,outline);
      box(x,y-19,4,1,outline);
      dot(x,y-19,"#da5735");
      lights.push([x,y-19]);
    }
    function fountain(x,y) {
      jets.push([x,y]);
      oval(x,y+2,13,7,"#7c9579");
      oval(x,y,13,7,"#ede1b8");
      oval(x,y,11,5,ocean[1]);
      oval(x,y-1,10,4,ocean[2]);
      box(x-2,y-9,5,10,"#f5dfb0");
      box(x-5,y-9,11,3,"#c79765");
      box(x-6,y-10,13,2,"#ffefc5");
      box(x,y-15,1,5,ocean[3]);
      for (const side of [-1,1]) {
        box(x+side*4,y-9,1,8,"#effff7");
        box(x+side*2,y-13,1,3,"#effff7");
        box(x+side*6-1,y-1,3,1,"#e7faf4");
      }
    }
    function boardwalk(x,y,dir) {
      for (let i=0; i<8; i++) {
        const left=x+i*dir*3;
        box(left,y-5,3,11,"#92603e");
        box(left,y-5,2,10,i%2?"#d99c61":"#e2ae73");
        if (i%3===0) {
          for(const dy of [-6,4]) {
            box(left,y+dy,2,3,"#694d3c");
            box(left,y+dy,2,1,"#f0cc8f");
          }
        }
      }
    }
    function islet(x,y,variant) {
      oval(x,y+1,22,11,ocean[2]);
      oval(x,y,19,10,ocean[3]);
      oval(x,y,18,9,beach[0]);
      oval(x,y-1,15,7,land[3]);
      oval(x,y-2,15,6,land[0]);
      oval(x+17,y+7,3,1,"#557f81");
      oval(x+17,y+6,2,1,"#8d9b8a");
      tree(x-5,y-4,7,leaf);
      tree(x+4,y,8,variant ? bloom : leaf);
      tree(x-10,y+2,4,leaf);
      flowers(x+1,y+4,stream(seed+variant));
    }
    function harbor() {
      if (x0>112) islet(-x0+43,Math.round(h*.47)-y0,1);
      if (w-x0-(board.cols-1)*TILE>112) islet(w-x0-47,Math.round(h*.51)-y0,0);
      for (const dir of [-1,1]) {
        const row=Math.floor((board.rows-1)*(dir<0?.34:.7));
        const edge=dir<0?cells[row].findIndex(t=>t==="street"):cells[row].lastIndexOf("street");
        if (edge<0) continue;
        const x=edge*TILE+dir*21, y=row*TILE;
        boardwalk(x,y,dir);
        if (dir<0?x0+x>52:w-x0-x>52) boats.push([x+dir*38,y+9,dir<0?"#e87054":"#ffba50"]);
      }
      if (x0>103) boats.push([-x0+35,Math.floor(h*.66)-y0,"#f5cc74"]);
      if (w-x0-(board.cols-1)*TILE>103) boats.push([w-x0-30,Math.floor(h*.27)-y0,"#e17257"]);
    }
    function town() {
      const lots=[];
      for (let y=0;y<board.rows;y++) {
        for (let x=0;x<board.cols;x++) {
          if (cells[y][x]!=="block") continue;
          const tx=x*TILE, ty=y*TILE;
          lots.push({tx,ty,x,y});
          box(tx-16,ty-16,32,32,land[1]);
          box(tx-18,ty+10,36,5,"#e7c58d");
          box(tx+10,ty-18,5,36,"#e7c58d");
          if (cells[y][x+1]==="block") box(tx+17,ty+10,8,5,"#e7c58d");
          if (cells[y+1]?.[x]==="block") box(tx+10,ty+17,5,8,"#e7c58d");
        }
      }
      const {sites,reserved}=Landmarks.reserve(lots,cells,board);
      const cx=(board.cols-1)/2, cy=(board.rows-1)/2;
      const centerDistance=p=>Math.hypot(p.x-cx,p.y-cy)+(cells[p.y-1]?.[p.x]==="block"?0:3);
      lots.sort((a,b)=>centerDistance(a)-centerDistance(b));
      lots.filter(p=>!reserved(p.x,p.y)).forEach(({tx,ty,x,y},i)=>{
        const rng=stream(seed+97*x+1183*y);
        const roof=(x+2*y+board.id)%roofColors.length;
        const pick=(x*3+y*5+board.id)%7;
        const tall=cells[y-1]?.[x]==="block"&&!reserved(x,y-1);
        if (i===0 && tall && theme!==2) {
          sprite(ty+9,()=>clockTower(tx-2,ty+9));
        } else if (i===1||pick===0) {
          sprite(ty+7,()=>fountain(tx-2,ty+5));
        } else if (pick<=4) {
          sprite(ty+8,()=>house(tx-2,ty+8,roof,pick%2===0));
        } else {
          sprite(ty,()=>tree(tx-8,ty,6,leaf));
          sprite(ty+4,()=>tree(tx+3,ty+4,8,bloom));
          sprite(ty+12,()=>tree(tx-5,ty+12,5,leaf));
        }
        if (rng(2)) sprite(ty+15,()=>lamp(tx+15,ty+15));
        if (rng(2)) sprite(ty+14,()=>flowers(tx-11,ty+14,rng));
        else sprite(ty+15,()=>tree(tx-13,ty+15,4,leaf));
        sprite(ty-4,()=>tree(tx+14,ty-4,5,(i%3===0)?bloom:leaf));
      });
      // Small trees on the bank break up long stretches of quayside.
      for (const {x,y} of board.tiles) {
        for (const dir of [-1,1]) {
          const rng=stream(seed+x*839+y*5137+dir*15);
          if (!island(x+dir,y)&&rng(4)!==0) {
            const tx=x*TILE+dir*23, ty=y*TILE+12;
            sprite(ty,()=>tree(tx,ty,5,rng(3)?leaf:bloom));
          }
          if (!island(x,y+dir)&&rng(4)!==0) {
            const tx=x*TILE+11, ty=y*TILE+(dir<0?-19:27);
            sprite(ty,()=>tree(tx,ty,5,rng(3)?leaf:bloom));
          }
        }
      }
      objects.sort((a,b)=>a.y-b.y);
      for (const object of objects) object.paint();
      for(const {cx,cy,cols,rows,kind} of sites) {
        const x=cx*TILE, y=cy*TILE;
        box(x-cols*20+2,y-rows*20+2,cols*40-4,rows*40-4,land[1]);
        if(cols>1 && rows>1) {
          for(const dir of [-1,1]) {
            tree(x+dir*29,y-15,6,bloom);
            tree(x+dir*32,y+17,5,leaf);
            flowers(x+dir*25,y+27,stream(seed+dir));
            lamp(x+dir*31,y+31);
          }
        }
        sights.push(Landmarks.place(g,kind,x,y,cols*40-4,rows*40-4,theme));
      }
    }

    water();
    g.save();
    g.translate(x0,y0);
    coastline();
    harbor();
    town();
    g.restore();
    box(0,0,w,h,wash);
    if (night) {
      for (const [x,y] of lights) {
        oval(x+x0,y+y0,9,8,"#ffb67316");
        oval(x+x0,y+y0,5,5,"#ffb35a36");
        glint(x+x0,y+y0,"#ffdb79");
        dot(x+x0,y+y0,"#fffde0");
      }
    }
    // Animate at the native pixel-art resolution. No prices or pawns on this layer.
    function frame(t) {
      g=ctx;
      g.drawImage(surface,0,0);
      g.save();
      g.scale(canvas.width/w,canvas.height/h);
      for(const {x,y,phase} of ripples) {
        const f=Math.sin(t*1.9+phase), u=x+Math.round(3*Math.cos(t+phase));
        if(f>.91) glint(u,y,"#fffcd9c0");
        else if(f>-.1) box(u-2,y,3+Math.round(f*5),1,ocean[3]);
        else box(u+3,y,3,1,ocean[2]);
      }
      g.save();
      g.translate(x0,y0);
      for (const [x,y,flag] of boats) sailboat(x+Math.round(Math.sin(t*.7+x)*2),y+Math.round(Math.sin(t*2+x)),flag);
      for (const [x,y] of jets) {
        for(let i=0;i<3;i++) {
          const f=(t*1.28+x*.01+i/3)%1;
          for(const dir of [-1,1]) {
            const dx=Math.round(7*f), dy=Math.round(-15-12*f+26*f*f);
            box(x+dir*dx,y+dy,1,2,"#edfffc");
          }
        }
      }
      for(const [x,y] of chimneys) {
        for(let j=0;j<3;j++) {
          const f=(t*.27+j/3)%1;
          const u=x+Math.round(f*(6+3*Math.sin(t+x+f*3))),v=y-Math.round(f*11);
          box(u,v,1+Math.round(f*4),2,f>.65?"#fff6e439":"#fffde699");
        }
      }
      for(const animate of sights) animate(g,t);
      g.restore();
      if (night) {
        const f=(t%9)/2.3;
        if(f<1) {
          const x=Math.round(w*(1.1-f*1.2)),y=Math.round(h*(.08+f*.66));
          for(let i=0;i<23;i++) box(x+2*i,y-Math.round(i*.65),2,1,i<7?"#ffeaadbe":"#9df0ff7d");
          glint(x,y,"#fffdd7");
        }
      } else if (!winter) {
        const u=Math.round((t*17)%(w+50))-36;
        for(let k=0;k<3;k++){
          const x=u+k*12,y=Math.round(h*.235+Math.sin(t*.74+k*.7)*7)+(k%2)*7;
          if(shoreDistance(x-x0,y-y0)<23) continue;
          const wing=Math.round(Math.sin(t*4+k*.6));
          for (const dir of [-1,1]) {
            box(x+dir,y,2,1,"#fffde6");
            box(x+dir*3,y-wing,2,1,"#fffde6");
          }
        }
      }
      for (const {x,y,rate,phase} of weather) {
        const u=Math.floor((x+12+Math.sin(t*.83+phase)*9+t*(night ? 1:4))%w);
        const v=Math.floor((y+t*(night?2:rate))%h);
        if (night) {
          const light=Math.cos(t*1.2+phase);
          if(light>.94) glint(u,v,"#ffeda2b5");
          else if(light>.05) dot(u,v,"#ffe1a4aa");
        } else if (winter) {
          box(u,v,rate>10?2:1,rate>10?2:1,"#fffffff0");
        } else {
          box(u,v,2,1,theme===0?"#ffd9d7":theme===1?"#cef57a":"#ffda76");
          dot(u+Math.round(Math.cos(phase+t*2)),v+1,theme===0?"#ffaab0a6":"#ffbc695e");
        }
      }
      g.restore();
    }
    return {frame,width:w*scale,height:h*scale};
  }

  // A lightweight atlas for the stage menu shares the town plan and the sight
  // painters. It does not start any timers or build fifteen full landscapes.
  function postcard(c,board,step,x0,y0) {
    const {cells}=geography(board);
    const theme=board.id%seasons.length;
    const {ocean,land,beach,leaf,bloom}=seasons[theme];
    const {width,height}=c.canvas;
    const water=c.createLinearGradient(0,0,0,height);
    water.addColorStop(0,ocean[0]);
    water.addColorStop(1,ocean[1]);
    function pixel(x,y,w,h,color) {
      c.fillStyle=color;
      c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
    }
    pixel(0,0,width,height,water);
    const rng=stream(1148+board.id);
    for(let i=0;i<125;i++) pixel(rng(width),rng(height),2+rng(8),1,ocean[2]);
    const lots=[];
    for(const [radius,color] of [[.75,ocean[2]],[.66,beach[0]],[.55,land[0]]]) {
      for(let y=0;y<board.rows;y++)for(let x=0;x<board.cols;x++) {
        if (cells[y][x]==="sea") continue;
        const half=step*radius;
        pixel(x0+x*step-half,y0+y*step-half,2*half,2*half,color);
        if (radius===.55 && cells[y][x]==="block") lots.push({x,y});
      }
    }
    const {sites,reserved}=Landmarks.reserve(lots,cells,board);
    for(const {x,y} of lots) {
      if(reserved(x,y))continue;
      const u=x0+step*x,v=y0+step*y;
      for(const dir of [-1,1]) {
        const color=rng(3) ? leaf : bloom, x=u+dir*step*.22, y=v+(rng(10)-4);
        pixel(x-4,y-3,9,7,color[0]);pixel(x-4,y-5,8,7,color[2]);pixel(x-3,y-5,5,3,color[3]);
      }
    }
    for(const {cx,cy,cols,rows,kind} of sites) {
      const animate=Landmarks.place(c,kind,Math.round(x0+step*cx),Math.round(y0+step*cy),cols*step,rows*step,theme);
      animate(c,1);
    }
  }
  return {scene,postcard};
})();
