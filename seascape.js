"use strict";

// Warm coves, willow canals, sunset, drift ice and a starlit bay.
// The base canvas is only rebuilt on a layout change. Moving details live on
// one viewport-sized sheet, even when the zoomed world is much larger.
const Seascape = (() => {
  const {tau,linear,radial,rect,oval,path,line,star,glow,seed}=Atelier;
  const {cos,sin,ceil,min,max}=Math;
  const palettes=[
    ["#0a6292","#11b7bf","#027da8","#094f87","#bcfff0","#ffb4ba"],
    ["#116e83","#38c5af","#0585a3","#095476","#cffff1","#efee82"],
    ["#934780","#ed9581","#966487","#433972","#ffe89d","#ffb767"],
    ["#4f78b0","#85dcf4","#387cb2","#394e92","#f5ffff","#fffffb"],
    ["#272958","#434897","#183269","#121938","#83dfff","#ffcb7b"],
    ["#934166","#ed9962","#ae5d75","#473576","#ffea88","#ffca77"],
    ["#151e55","#324597","#183568","#121734","#94ceff","#ffe291"],
    ["#162a55","#1d868c","#28458f","#101d56","#59ffe4","#8effed"],
    ["#3d1b68","#9c5389","#532f85","#181949","#efbbff","#ffdd7d"]
  ];
  function plots(board) {
    const {cols,rows}=board;
    const free=Array.from({length:rows},()=>Array(cols).fill(true));
    for (const t of board.tiles) free[t.y][t.x]=false;
    const sites=[];
    // Grow a rectangular vignette inside each gap, always keeping a margin
    // between the painted scenery and the actual playable squares.
    for(;;){
      let best=0, slot;
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        let w=cols-x;
        for(let j=y;j<rows && w;j++) {
          let n=0;while(n<w && free[j][x+n])n++;
          w=n;
          const h=j-y+1;
          if(!w)break;
          const inner=x>0 && y>0 && x+w<cols && y+h<rows;
          const score=Math.min(w,h,3)*12+Math.min(w*h,12)+(inner?6:0)
            -Math.hypot(x+w/2-cols*.38,y+h/2-rows*.38)*.07;
          if(score>best){
            best=score;
            slot={x,y,w,h,inner};
          }
        }
      }
      if(!slot)break;
      const {x,y,w,h,inner}=slot;
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)free[j][i]=false;
      sites.push({x:x+(w-1)/2,y:y+(h-1)/2,w,h,inner});
    }
    return sites;
  }

  function ocean(c,w,h,step,theme,rnd,mini) {
    const [a,b,d,e,lit]=palettes[theme];
    const warm=theme===2||theme===5, night=theme===4||theme>=6, snow=theme===3;
    rect(c,0,0,w,h,0,linear(c,w*.4,0,w*.55,h,a,b,d,e));
    const r=max(w,h);
    glow(c,w*.8,h*.04,r*.64,warm?"#ffd282f7":night?"#de97ff67":snow?"#f8ffffad":"#60ffdbc4");
    glow(c,w*.2,h*.68,r*.55,night?"#146be588":warm?"#ff8d796b":"#1bdbd2aa");
    if (mini) return;
    // Broad underwater light shafts remain quieter than the district colors.
    for(let i=0;i<16;i++){
      const x=w*(rnd()*1.45-.25), width=rnd()*step*1.57;
      path(c,[[x,0],[x+width,0],[x+width*.37-h*.48,h],[x-h*.48,h]],
        linear(c,x,0,x-h*.48,h,lit+"14",lit+"00"));
    }
    // Ripples are connected into skewed, broken cells. Spacing is in CSS
    // pixels within bounds, so a large desktop never magnifies a bitmap.
    // Also bound the number of wave cells for huge CSS surfaces. Capping the
    // backing bitmap alone would not limit the path construction work.
    const unit=max(40,min(step*.76,86),w/100,h/50);
    const cols=ceil(w/unit)+4, rows=ceil(h/(unit*.42))+4;
    let prev=[];
    for(let j=-1;j<rows;j++) {
      const row=[];
      for(let i=-1;i<cols;i++){
        const x=(i+(j%2)*.42+.54*rnd())*unit;
        const y=(j+sin(1.34*i)*.3+rnd()*.57)*unit*.42;
        if(prev.length && i>=0) {
          const p=prev[i+1],q=row[i],m=prev[i],sub=sin(i*1.2+j*.3);
          const haze=lit+(sub>0?"19":"0c");
          if(rnd()>.23)path(c,[[p.x,p.y],[q.x,m.y,x,y],[q.x,q.y]],sub>.5?lit+"0b":"#1339660a");
          if(rnd()>.38)path(c,[[p.x,p.y],[(p.x+x)*.5,y-4,x,y],[(x+q.x)*.5,y+6,q.x,q.y]],null,haze,unit*.026);
          if(rnd()>.65)path(c,[[q.x,q.y],[(x+q.x)*.5,y+4,x,y],[q.x+unit*.45,q.y+2]],lit+"18");
        }
        row.push({x,y});
      }
      prev=row;
    }
    // A diagonal glimmer runs down the water, like a low sun reflected in the bay.
    const density=min(1900,ceil(w*h/1380));
    for(let i=0;i<density;i++) {
      const f=rnd(), v=rnd(), x=f*w, y=v*h;
      const high=Math.abs(f-.83+.12*v)<.12*rnd();
      const color=high ? (warm?"#fff9bc6b":"#f4fffc5c"):i%3 ? lit+"32":"#08326125";
      const len=unit*(.02+.48*rnd()**3);
      oval(c,x,y,len,.25+1.55*rnd(),color,null,1,(rnd()-.5)*.19);
      if(i%6===0)oval(c,x+len*.5,y+3,len*.35,.8,color);
    }
    if (night) {
      // Ribbons of light, with a broken reflection of a constellation.
      const aurora=theme===7?"#4ffff0":theme===8?"#ff98b3":"#77baff";
      for(let i=0;i<22;i++){
        const v=h*(.02+.006*i);
        path(c,[[0,v+h*.18],[w*.22,v+h*.4,w*.39,v-h*.23,w*.63,v+h*.1],
          [w*.83,v+h*.34,w*.88,v,w*1.02,v]],
          null,aurora+(i<8?"14":"08"),max(2,h*.009));
      }
      for(let i=0;i<10;i++){
        let x=rnd()*w, y=rnd()*h;
        for(let j=0;j<6;j++){
          const X=x+step*(.27+.34*rnd()),Y=y+step*(rnd()-.5)*.69;
          line(c,x,y,X,Y,lit+"42",1);
          star(c,x,y,2+2*rnd(),"#fff3acac");
          x=X;y=Y;
        }
      }
    }
    for(let i=0;i<40;i++) {
      const x=rnd()*w,y=rnd()*h;
      if(night)star(c,x,y,rnd()*2+1,lit+"ae");
      else oval(c,x,y,step*.05,step*.036,null,"#e4ffff39",1.1);
    }
    const vignette=radial(c,w*.52,h*.5,Math.hypot(w,h)*.55,"#0d234400","#08295004","#09143c67");
    rect(c,0,0,w,h,0,vignette);
  }

  function scene(canvas,sky,board,view,mini=false) {
    const {padX,padY,step}=view;
    const width=view.w+2*padX, height=view.h+2*padY;
    const x=view.x+padX,y=view.y+padY;
    const renewal=view.renewal||0;
    const theme=renewal ? 4+renewal : board.id%5, [,,,,foam,particle]=palettes[theme];
    const night=theme===4||theme>=6;
    const scale=mini ? 1 : min(window.devicePixelRatio||1,2,4096/max(width,height),Math.sqrt(3800000/(width*height)));
    canvas.width=max(1,ceil(width*scale)); canvas.height=max(1,ceil(height*scale));
    const c=canvas.getContext("2d");
    c.scale(canvas.width/width,canvas.height/height);
    const rnd=seed(19387+board.id*977);
    ocean(c,width,height,step,theme,rnd,mini);
    if(!mini)for (const tile of board.tiles){
      const X=x+tile.x*step, Y=y+tile.y*step;
      // Ambient occlusion beneath the tile and the reflected light on its far edge.
      oval(c,X+step*.025,Y+step*.114,step*.68,step*.64,
        radial(c,X,Y+step*.11,step*.61,"#001b4da6","#091e5080","#111b4800"));
      if(night && tile.kind!=="shop")glow(c,X,Y,step*.93,"#ffcd7180");
    }
    const anim=[];
    function place(id,px,py,w,h) {
      const draw=Islands.draw(c,board,id,px,py,w,h,mini,renewal);
      if (!draw)return;
      if(mini)draw(c,1.3);
      else anim.push({px,py,w,h,draw});
    }
    // Broad margins get their own distant islets. Their small scale separates
    // the frame from the playable streets and keeps them out of the hit area.
    if(!mini){
      const left=x-step*.55, right=width-(x+(board.cols-.45)*step);
      const top=y-step*.55, bottom=height-(y+(board.rows-.45)*step);
      if(right>105)place(4,width-right*.51,height*.29,min(right*.81,step*2.15),step*1.01);
      if(right>145)place(2,width-right*.44,height*.72,min(right*.82,step*2.28),step*1.46);
      if(left>130)place(4,left*.58,height*.58,min(left*.68,step*2.4),step*1.46);
      if(top>185)place(4,width*.3,top*.59,step*2.2,min(top*.64,step*1.33));
      if(bottom>190)place(4,width*.67,height-bottom*.64,step*2.1,min(bottom*.62,step*1.2));
    }
    const gaps=plots(board);
    const patches=[];
    for(const [i,gap] of gaps.entries()){
      const {w,h}=gap;
      const px=x+gap.x*step,py=y+gap.y*step;
      if(i>0 && (min(w,h)===1 && max(w,h)<2 || !gap.inner && i>4))continue;
      // Tall/wide canals stay mostly open. The landmark is centered in the widest part.
      const ww=(w-.11)*step,hh=(h-.11)*step;
      const R=min(ww,hh);
      const id=min(i,4);
      const base=id===0 ? 1 : gap.inner ? .95 : .71;
      glow(c,px,py,R,foam+"36");
      place(id,px,py,ww*base,hh*base);
      patches.push({px,py,rx:min(ww,hh*2.7)*.5,ry:R*.49});
    }
    if(mini)return;
    if(renewal) {
      const wash=[null,"#ff80322b","#17265d4f","#0a3e6544","#441f623e"][renewal];
      rect(c,0,0,width,height,0,wash);
    }
    // A brass bridge under each pair of neighboring squares. Sunken supports
    // and a dark foot deliberately outline the road across bright water.
    for(const [i,t] of board.tiles.entries()){
      const X=x+t.x*step,Y=y+t.y*step;
      for(const j of board.links[i]){
        if(j<i)continue;
        const n=board.tiles[j], v=n.y!==t.y;
        c.save();
        c.translate(X+(n.x-t.x)*step*.5,Y+(n.y-t.y)*step*.5);
        c.scale(step/100,step/100);
        if(v)c.rotate(tau/4);
        rect(c,-28,-17,56,42,5,"#031e4270");
        rect(c,-28,-20,56,40,4,"#613c37","#202d46",2);
        rect(c,-28,-16,56,32,2,"#b46b33");
        for(let k=-13;k<=13;k+=7)line(c,-21,k,21,k,"#ffdea2",5);
        line(c,-21,-18,21,-18,"#ffdf7d",3);
        line(c,-21,16,21,16,"#f3b958",2);
        c.restore();
      }
    }
    const dpr=min(1.5,window.devicePixelRatio||1,Math.sqrt(1860000/(view.w*view.h)),4096/max(view.w,view.h));
    sky.width=max(1,ceil(view.w*dpr));sky.height=max(1,ceil(view.h*dpr));
    const d=sky.getContext("2d");
    const visible=(px,py)=>!patches.some(a=>((px-a.px)/a.rx)**2+((py-a.py)/a.ry)**2<1);
    const glints=Array.from({length:min(290,ceil(width*height/8300))},()=>({
      x:rnd()*width,y:rnd()*height,a:rnd()*tau,s:rnd()*2.3+1
    })).filter(pt=>visible(pt.x,pt.y));
    const air=Array.from({length:min(46,ceil(view.w*view.h/19200))},()=>({
      x:rnd(),y:rnd(),a:rnd()*tau,s:rnd()*1.65+1
    }));
    // One small formation on a slow cycle, always behind prices and route signs.
    function skyDetail(t) {
      const u=min(1.45,step/62);
      if (night) {
        const show=renewal===4 || board.id===14;
        const cycle=show ? 5 : 9;
        const pass=Math.floor(t/cycle);
        const f=(t%cycle)/1.65;
        if(f>1)return;
        const X=view.w*(.27+(pass*37%51)/100),Y=view.h*(.26+(pass*17%42)/100);
        d.save();
        d.globalAlpha=.87*min(1,5*f,2*(1-f));
        if(show) {
          const c=["#ffe497","#a6fff4","#ffaacb"][pass%3];
          const r=u*(68-68*(1-f)**3);
          for(let i=0;i<27;i++){
            const a=i*tau/27, h=r*(1-i%2*.31);
            const x=X+h*cos(a), y=Y+h*sin(a)+23*f*f;
            line(d,x-.13*h*cos(a),y-.13*h*sin(a)-5*f,x,y,c,1.65);
            star(d,x,y,2.15,foam);
          }
        } else {
          const x=X+(f-.5)*view.w*.65,y=Y+(f-.5)*view.h*.3;
          const X0=x-.14*view.w,Y0=y-.07*view.h;
          line(d,X0,Y0,x,y,linear(d,X0,Y0,x,y,"#fffadb00","#fffadc"),2.3);
          star(d,x,y,u*6,"#fffdfa");
        }
        d.restore();
      } else if (theme!==3) {
        const x=((t*.049+.17)%1)*(view.w+150)-48;
        const y=view.h*(.32+.09*sin(.27*t));
        for(let i=0;i<3;i++){
          const X=x-23*u*i,Y=y+(i===1?14:-11*i)*u;
          const wing=u*(4+3*sin(t*3.4-i));
          for(const s of [-1,1]){
            path(d,[[X,Y+2],[X+s*3*u,Y-wing+2,X+s*9*u,Y-wing+4]],null,"#10335b4a",2*u);
            path(d,[[X,Y],[X+s*3*u,Y-wing,X+s*9*u,Y-wing+2]],null,"#fffefa",2*u);
          }
        }
      }
    }
    let last=0;
    function frame(time,ox=-padX,oy=-padY) {
      const t=time??last;
      last=t;
      d.setTransform(1,0,0,1,0,0);
      d.clearRect(0,0,sky.width,sky.height);
      d.scale(sky.width/view.w,sky.height/view.h);
      d.save();d.translate(ox,oy);
      for(const p of glints) {
        const f=sin(t*1.64+p.a);
        if(f<.25 || p.x+ox<-10 || p.y+oy<-10 || p.x+ox>view.w+10 || p.y+oy>view.h+10)continue;
        const u=p.x+sin(p.a+t)*4;
        oval(d,u,p.y,p.s*2*f,.91,foam+"b0");
        if(f>.8)star(d,u,p.y,p.s*1.56*(f-.8)*5,"#fffdef");
      }
      for (const a of anim) {
        const X=a.px+ox,Y=a.py+oy;
        if (X+a.w*.6>0 && X-a.w*.6<view.w && Y+a.h*.6>0 && Y-a.h*.6<view.h)a.draw(d,t);
      }
      d.restore();
      skyDetail(t);
      for(const p of air){
        const wind=night?-4:theme===3?18:12;
        const u=(p.x*(view.w+60)+t*9*p.s+12*sin(t+p.a))%(view.w+60)-25;
        const v=(p.y*(view.h+60)+t*wind*p.s+9*cos(p.a+t*.8))%(view.h+60);
        const Y=v<0?v+view.h+30:v-30;
        if(night || theme===2 || theme===5) {
          glow(d,u,Y,4*p.s,"#ffd93e52");
          star(d,u,Y,(1.2+.55*sin(t*2+p.a))*p.s,particle);
        } else if(theme===3)oval(d,u,Y,p.s,p.s,"#ffffffbc");
        else oval(d,u,Y,p.s*1.75,p.s*(.72+.27*sin(t+p.a)),particle+"cc",null,1,t*.74+p.a);
      }
    }
    return {width,height,frame};
  }
  function postcard(canvas,board,step,x,y) {
    scene(canvas,null,board,{w:canvas.width,h:canvas.height,step,x,y,padX:0,padY:0},true);
  }
  return {scene,postcard};
})();
