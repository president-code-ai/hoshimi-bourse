"use strict";

// The sights use a 64-pixel grid. Paint masonry and gardens into the map once,
// then animate only the working parts on the layer below the squares.
const Landmarks = (() => {
  const names = ["beacon","waterwheel","clock","springs","orrery","whale","windmill","balloon",
    "lake","dome","palms","oak","theater","ice","wheel"];
  const ink="#34445c", dark="#584058", wood="#914d38", oak="#ce8347", sand="#f4bc70",
    white="#fffbe4", linen="#ffe8b1", gold="#ffbe34", red="#db4d44", wine="#963e4d",
    blue="#22628c", sky="#66cdf0", teal="#208583", mint="#7ed8b0", brass="#b87038";

  function place(surface, kind, ox, oy, width, height, theme) {
    const scale = Math.min(1, width/64, height/64);
    const night = theme === 4, snow = theme === 3;
    const round = Math.round, sin = Math.sin, cos = Math.cos;
    let g = surface;
    const animations = [];
    function rect(x,y,w,h,color) {
      const left=round(x*scale), top=round(y*scale);
      g.fillStyle=color;
      g.fillRect(ox+left,oy+top,Math.max(1,round((x+w)*scale)-left),Math.max(1,round((y+h)*scale)-top));
    }
    function dot(x,y,color) { rect(x,y,1,1,color); }
    function oval(x,y,rx,ry,color) {
      for (let i=-ry;i<=ry;i++) {
        const r=round(rx*Math.sqrt(1-i*i/((ry+.2)*(ry+.2))));
        rect(x-r,y+i,2*r+1,1,color);
      }
    }
    function line(x,y,u,v,color,b=1) {
      const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y),1));
      for(let i=0;i<=n;i++) rect(round(x+(u-x)*i/n),round(y+(v-y)*i/n),b,b,color);
    }
    function star(x,y,r,color=white) {
      rect(x-r,y,2*r+1,1,color);
      rect(x,y-r-1,1,2*r+3,color);
      dot(x,y,white);
    }
    function roof(x,y,r,h,shade,lit) {
      for(let i=0;i<h;i++) {
        const a=Math.ceil(r*(1-i/h));
        rect(x-a,y-i,2*a+1,1,shade);
        rect(x-a,y-i,a,1,lit);
        dot(x-a,y-i,linen);
      }
      rect(x-r,y,2*r+1,2,dark);
      rect(x-r+2,y,2*r-4,1,gold);
    }
    function windowAt(x,y,w=4,h=6) {
      rect(x-1,y-1,w+2,h+2,wood);
      rect(x,y,w,h,night||snow ? gold : blue);
      rect(x,y,w-1,2,night||snow ? linen : sky);
      rect(x,y,1,h,white);
      rect(x-1,y+h,w+2,1,sand);
    }
    function spire(x,y,r,h,a,b) {
      rect(x-r,y,2*r+1,h,wood);
      rect(x-r+1,y,2*r-1,h-2,sand);
      rect(x-r+1,y,r+1,h-2,white);
      windowAt(x-1,y+4,3,5);
      roof(x,y,r+2,r+4,a,b);
      rect(x,y-r-6,1,4,dark);
      rect(x+1,y-r-6,4,2,gold);
    }
    function shine(x,y,r) {
      animations.push(t=>{
        const pulse=.5+.5*Math.sin(2*t);
        oval(x,y,round(5+pulse*r),round(5+pulse*r),"#ffbc281d");
        oval(x,y,round(3+pulse*r*.5),round(3+pulse*r*.5),"#fff28939");
        star(x,y,round(1+pulse*2));
      });
    }
    function cloud(x,y) {
      animations.push(t=>{
        for(let i=0;i<4;i++) {
          const k=(t*.29+i*.25)%1;
          const u=x+round(k*(5+4*sin(k*6+t))),v=y-round(k*14);
          oval(u,v,1+round(4*k),1+round(2*k),k>.76?"#fffff526":"#fffff57d");
        }
      });
    }
    function pool() {
      const r=Math.min(33,round(width*.46/scale));
      oval(0,12,r,17,snow?"#87b3d4":"#549278");
      oval(0,11,r-1,17,snow?white:"#ffe1a0");
      oval(0,11,r-3,15,blue);
      oval(0,12,r-3,14,night ? "#5074b5":snow?"#74c6e4":"#36b6be");
      oval(-3,14,r-7,11,night?"#5c8cc0":"#72dada");
      for(let i=0;i<6;i++) {
        const x=(i%2?1:-1)*(r-3-Math.floor(i/2)*2),y=8+Math.floor(i/2)*6;
        oval(x,y,3,2,"#536f76");
        oval(x-1,y-1,2,1,snow?white:"#97a58c");
      }
      for(const [x,y] of [[-16,21],[10,17],[-22,10],[2,23],[18,9],[-11,3]]) rect(x,y,5,1,"#e1ffffaa");
      animations.push(t=>{
        for(let i=0;i<7;i++) {
          const x=round((i*7%33)-16+sin(t+i)*2),y=22+i%3;
          rect(x,y,round(2+1.8*sin(2*t+i)),1,"#f2fffcce");
        }
      });
    }
    function beacon() {
      oval(0,15,18,6,blue); oval(0,14,17,6,sand); oval(0,13,16,5,"#8cbe5e");
      rect(-11,13,23,3,dark);rect(-10,12,21,2,linen);
      for(let y=-10;y<=12;y++) {
        const r=5+Math.floor((y+10)/6), stripe=(y>=-6&&y<=-1)||(y>=5&&y<=9);
        rect(-r,y,2*r+1,1,stripe?wine:"#776984");
        rect(1-r,y,2*r-1,1,stripe?"#bd403f":"#e4b77f");
        rect(1-r,y,r+2,1,stripe?red:white);
        rect(2-r,y,2,1,stripe?"#ff9780":white);
      }
      rect(-2,7,5,6,dark);rect(-1,8,2,5,wood);windowAt(-1,0,3,3);
      rect(-8,-12,17,3,ink);rect(-7,-12,15,1,linen);
      rect(-5,-21,11,9,wood);rect(-4,-20,9,7,gold);rect(-2,-20,5,7,white);
      for(const x of [-4,4]) rect(x,-19,1,6,linen);
      roof(0,-22,8,6,wine,red);
      rect(0,-31,1,4,ink);rect(1,-31,6,2,red);rect(1,-29,4,1,gold);
      shine(0,-17,4);
      animations.push(t=>{
        const dx=Math.sin(t*.93);
        for(let i=6;i<30;i++) {
          const r=Math.ceil((i*.17+1)*Math.abs(dx));
          if(Math.abs(dx)*i>5) rect(round(dx*i),-17-r,1,2*r+1,"#fffaaf32");
        }
      });
    }
    function mill(wind) {
      if(!wind) {
        rect(-22,0,36,16,dark); rect(-21,0,32,15,linen);
        for(const x of [-20,-10,0]) rect(x,1,2,14,wood);
        rect(-8,6,6,9,wood);windowAt(-17,5);
        for(let i=0;i<10;i++) {
          rect(-24+i,1-i,37-i*2,1,i%3 ? red : wine);
          rect(-24+i,1-i,2,1,sand);
        }
        spire(-5,-10,7,13,wine,red);
      } else {
        for(let i=0;i<27;i++){
          const r=7+Math.floor(i/5);
          rect(-r,i-6,2*r+1,1,wood);rect(1-r,i-6,2*r-1,1,sand);rect(1-r,i-6,r+2,1,linen);
        }
        rect(-3,12,7,9,wood);windowAt(-1,5,3,4);
        roof(0,-9,11,10,blue,teal);
      }
      const x=wind?0:12, y=wind?-7:6;
      animations.push(t=>{
        const turn=t*(wind?.53:-.75)+.38;
        if (!wind) {
          oval(x,y,14,14,wood);oval(x,y,12,12,oak);oval(x,y,10,10,"#703f39");
        }
        for(let i=0;i<(wind?4:8);i++) {
          const a=turn+i*Math.PI/(wind?2:4),u=cos(a),v=sin(a),r=wind?22:15;
          line(x,y,x+u*r,y+v*r,wood,2);
          if(wind){
            for(let j=1;j<6;j++){
              const color=j===5?brass:j===1?sand:white;
              line(x+u*8-v*j,y+v*8+u*j,x+u*r-v*j,y+v*r+u*j,color);
            }
          } else {
            line(x,y,x+u*12,y+v*12,sand);
            rect(x+round(u*r)-2,y+round(v*r)-1,5,3,wood);
            rect(x+round(u*r)-2,y+round(v*r)-1,5,1,sand);
          }
        }
        oval(x,y,3,3,dark);oval(x,y,2,2,gold);dot(x-1,y-1,white);
      });
    }
    function clock() {
      for(const x of [-16,16]) spire(x,4,5,17,wine,red);
      rect(-11,-10,23,32,wood);rect(-10,-9,20,28,red);rect(4,-9,5,28,wine);
      for(let i=0;i<7;i++)rect(-10,2+i*3,20,1,"#ffa16a8c");
      rect(-4,11,9,10,dark);rect(-3,11,3,10,oak);rect(1,11,3,10,oak);
      rect(-12,7,25,2,sand);roof(0,-12,13,13,blue,teal);
      rect(0,-30,1,7,dark);rect(1,-30,8,3,red);rect(1,-27,5,1,gold);
      oval(0,-3,10,10,wood);oval(0,-3,9,9,gold);oval(0,-3,8,8,white);
      for(let i=0;i<12;i++)dot(round(7*cos(i*Math.PI/6)),-3+round(7*sin(i*Math.PI/6)),brass);
      animations.push(t=>{
        for(const [a,r] of [[t*.13-1.5,6],[t*.13/12+.4,4]]) line(0,-3,round(cos(a)*r),-3+round(sin(a)*r),ink);
        rect(-1,-4,2,2,red);
      });
    }
    function springs() {
      rect(-17,-7,35,13,wood);rect(-16,-7,33,11,oak);
      for(let x=-13;x<=12;x+=7)windowAt(x,-5,5,7);
      for(let y=0;y<10;y++) {
        const r=20-y;
        rect(-r,-8-y,r*2+1,1,y<2?dark:y<6?blue:white);
      }
      rect(11,-21,4,7,wood);rect(10,-22,6,2,white);cloud(13,-22);
      for(const x of [-19,18]) {
        rect(x,0,2,14,wood);rect(x-2,-3,6,8,red);rect(x-1,-2,3,5,gold);
        rect(x-3,-5,8,2,white);
      }
      for(const x of [-10,0,10])cloud(x,16+round(sin(x)*2));
    }
    function skyDome(orbit) {
      rect(-16,6,33,14,ink);rect(-14,7,29,11,"#8081b5");
      for(let x=-11;x<=10;x+=6) windowAt(x,9,4,6);
      if(orbit) {
        oval(0,-7,8,8,brass);oval(0,-8,7,7,gold);oval(-2,-10,4,4,linen);
        rect(-1,0,3,7,brass);
        for(let i=0;i<144;i++){
          const a=i*Math.PI/72;
          dot(round(25*cos(a)),round(11*sin(a)+8*cos(a))-7,"#ffeda6");
        }
        animations.push(t=>{
          for(let i=0;i<3;i++){
            const a=t*.56+i*2.1,x=round(25*cos(a)),y=round(11*sin(a)+8*cos(a))-7;
            oval(x,y,3,3,[blue,wine,"#674297"][i]);
            oval(x-1,y-1,2,2,[sky,"#ffa878","#c6a1ff"][i]);dot(x-2,y-2,white);
          }
        });
      } else {
        oval(0,4,16,14,ink);oval(0,4,15,13,blue);oval(-3,4,11,13,"#537cb7");oval(-5,2,6,10,sky);
        line(0,1,17,-16,dark,7);line(0,1,17,-16,brass,5);line(0,1,17,-16,gold,3);
        line(15,-18,23,-10,ink,3);line(16,-19,24,-11,sky);
        shine(21,-16,4);
      }
      rect(-18,6,37,3,ink);rect(-17,6,35,1,gold);
      star(-17,-22,2,linen);star(5,-26,1,linen);
    }
    function whale() {
      oval(3,6,17,10,blue);oval(2,5,16,9,"#518cc8");
      oval(4,10,14,5,white);oval(4,7,14,4,"#518cc8");
      oval(8,5,2,2,ink);dot(8,4,white);rect(10,8,4,1,"#f4a3a6");
      rect(-5,-2,12,1,"#9eddf4");rect(-4,10,7,3,blue);
      line(-12,4,-19,-2,blue,5);line(-13,3,-19,-3,"#518cc8",4);
      oval(-24,-4,5,3,blue);oval(-15,-7,4,4,blue);
      rect(-28,-5,5,1,sky);rect(-16,-10,3,1,sky);
      rect(-11,16,26,1,white);rect(1,18,16,1,sky);
      animations.push(t=>{
        for(const dir of [-1,1])for(let i=0;i<10;i++){
          const p=(t*.8+i*.1)%1, y=round(-4-p*75+70*p*p);
          rect(1+dir*round(p*p*16),y,2,3,i%3?white:sky);
        }
      });
    }
    function balloon() {
      rect(-19,12,39,8,linen);
      for(let x=-15;x<=15;x+=7)windowAt(x,13,4,5);
      roof(0,10,24,6,wine,red);
      animations.push(t=>{
        const dy=round(2*sin(t*1.4)),x=round(3*sin(t*.83));
        for(const dir of [-1,1])line(x+dir*6,dy-2,x+dir*3,dy+7,wood);
        rect(x-4,dy+5,9,6,wood);rect(x-3,dy+5,6,5,oak);rect(x-5,dy+5,11,2,sand);
        oval(x,dy-14,14,14,wine);oval(x,dy-14,13,13,red);oval(x,dy-14,9,13,white);
        oval(x,dy-14,4,13,gold);rect(x-10,dy-19,2,5,linen);rect(x-5,dy-2,11,2,brass);
      });
    }
    function palms() {
      oval(1,14,19,6,sand);oval(0,13,18,5,linen);
      for(const dir of [-1,1]) {
        const y=dir<0?-12:-2,x=dir*10;
        for(let k=0;k<15-y;k++){
          const u=x-dir*round(k*.28);
          rect(u,y+k,3,1,k%3?oak:wood);dot(u,y+k,sand);
        }
        for(let i=-2;i<=2;i++) {
          for(let k=0;k<12;k++){
            const a=x+round(k*i*.61),b=y-round(sin(k*.25)*6)+round(k*(Math.abs(i)-1)*.55)-(i?0:4);
            rect(a-1,b,3,3,teal);rect(a-1,b,3,2,k%2?mint:"#78b645");
          }
        }
        oval(x,y+1,2,2,wood);oval(x+3,y+3,2,2,oak);
      }
      shine(-12,12,3);
    }
    function grove() {
      rect(-4,-10,9,30,wood);rect(-2,-10,4,30,oak);
      line(0,9,-13,-7,wood,3);line(0,6,13,-9,wood,4);
      for(const [x,y] of [[-14,-3],[15,-7],[2,-11],[-8,-14],[6,-19]]) {
        oval(x,y,12,10,"#275957");oval(x,y-1,11,9,"#3d905d");
        oval(x-2,y-4,9,6,"#7ab953");oval(x-5,y-6,5,3,"#add95a");
        rect(x-4,y,3,3,red);dot(x-4,y,linen);rect(x+4,y-3,3,3,red);
      }
      animations.push(t=>{
        const x=round(sin(t*1.8)*4),y=16-round(x*x/8);
        for(const dx of [10,18])line(dx,4,dx+x,y,wood);
        rect(x+9,y,11,2,brass);rect(x+9,y,11,1,sand);
      });
    }
    function theater() {
      for(const x of [-20,20]) spire(x,-3,5,23,wine,red);
      rect(-15,-12,31,33,wood);rect(-14,-11,29,30,linen);
      roof(0,-12,18,11,wine,red);
      for(const x of [-11,9]) {rect(x,1,3,18,sand);rect(x,1,1,18,white)}
      rect(-7,3,15,17,wine);rect(-3,5,7,15,dark);
      rect(-15,-1,31,4,red);rect(-15,-1,31,1,gold);
      oval(0,-7,6,6,brass);oval(0,-7,5,5,gold);shine(0,-7,3);
      star(0,-25,3,gold);
      animations.push(t=>{
        for(let i=0;i<10;i++)dot(i*3-13,1,(i+Math.floor(t*2))%3?gold:white);
      });
    }
    function crystal() {
      for(const [x,y,r] of [[0,-30,9],[-14,-16,7],[13,-12,9],[-4,0,7],[20,4,4]]){
        for(let i=y;i<20;i++) {
          const d=Math.min(r,1+Math.floor((i-y)*.6));
          rect(x-d,i,2*d,1,blue);rect(x-d+1,i,2*d-2,1,"#66bbeb");
          rect(x-d+1,i,d,1,"#cbffff");
          if(i-y<r*1.7)rect(x-d,i,d,1,white);
        }
        dot(x,y,white);
      }
      shine(0,-24,4);shine(-15,-6,5);shine(13,1,4);
    }
    function wheel() {
      for(let i=0;i<180;i++) {
        const a=i*Math.PI/90;
        rect(round(cos(a)*22)-1,round(sin(a)*22)-5,3,3,ink);
        rect(round(cos(a)*22),round(sin(a)*22)-4,2,2,gold);
      }
      for(const dir of [-1,1]){
        line(0,-3,dir*15,20,wine,4);line(0,-3,dir*15,20,red,2);
      }
      rect(-21,20,43,5,ink);rect(-20,20,41,3,linen);rect(-21,20,43,1,gold);
      animations.push(t=>{
        for(let i=0;i<10;i++){
          const a=t*.23+i*Math.PI/5,x=round(cos(a)*22),y=round(sin(a)*22)-4;
          line(0,-4,x,y,linen);
          rect(x-3,y,7,7,ink);rect(x-4,y+1,9,2,[red,teal,brass,"#7651a9",blue][i%5]);
          rect(x-2,y+3,5,3,night?gold:sky);rect(x-2,y+3,2,2,white);dot(x,y-1,white);
        }
        oval(0,-4,5,5,wine);oval(0,-4,4,4,gold);star(0,-4,2);
      });
    }

    const water = ["beacon","waterwheel","springs","whale","lake","palms","ice"].includes(kind);
    if(water) pool();
    else {
      oval(0,20,26,7,"#22423f44");
      oval(0,19,23,6,snow?"#f1f9ff":"#efc689");
      oval(0,19,19,4,snow?"#b1d6ec":"#c9956d");
    }
    switch(kind) {
      case "beacon": beacon();break;
      case "waterwheel": mill(false);break;
      case "clock": clock();break;
      case "springs": springs();break;
      case "orrery": skyDome(true);break;
      case "whale": whale();break;
      case "windmill": mill(true);break;
      case "balloon": balloon();break;
      case "lake": spire(0,-7,10,21,blue,teal);cloud(6,-13);shine(0,-1,5);break;
      case "dome": skyDome(false);break;
      case "palms": palms();break;
      case "oak": grove();break;
      case "theater": theater();break;
      case "ice": crystal();break;
      case "wheel": wheel();break;
    }
    return (context,time)=>{
      g=context;
      for (const draw of animations) draw(time);
    };
  }

  // Fit each model entirely inside an unused rectangle, in either board orientation.
  function reserve(lots, cells, board) {
    const blocked = new Set(), sites = [];
    const key=(x,y)=>y*board.cols+x;
    function find(kind, secondary) {
      let best = -Infinity, place;
      for(const [cols,rows] of [[2,2],[2,1],[1,2],[1,1]]) {
        if(secondary && cols*rows<4) break;
        for(const {x,y} of lots) {
          const ids=[];
          for(let j=y;j<y+rows;j++) for(let i=x;i<x+cols;i++) {
            if(cells[j]?.[i]==="block" && !blocked.has(key(i,j))) ids.push(key(i,j));
          }
          if(ids.length!==cols*rows)continue;
          const cx=x+(cols-1)/2,cy=y+(rows-1)/2;
          const distance=secondary ? Math.hypot(cx-sites[0].cx,cy-sites[0].cy)
            : -Math.hypot(cx-(board.cols-1)*.38,cy-(board.rows-1)*.38);
          const score=ids.length*30+distance;
          if(score>best) {
            best=score;
            place={cx,cy,cols,rows,ids,kind};
          }
        }
      }
      if(!place)return;
      for(const id of place.ids) blocked.add(id);
      sites.push(place);
    }
    find(names[board.id],false);
    if(lots.length>=16) {
      let secondary=["wheel","oak","balloon","ice","dome"][board.id%5];
      if (secondary===names[board.id]) secondary=["beacon","windmill","clock","springs","orrery"][board.id%5];
      find(secondary,true);
    }
    return {sites, reserved:(x,y)=>blocked.has(key(x,y))};
  }
  return {place,reserve};
})();
