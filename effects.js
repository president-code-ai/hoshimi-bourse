"use strict";

// A physical die with fixed opposite pairs. The match decides its face first.
// Animation never draws random numbers and cannot change the result.
const Effects = (() => {
  const tau = Math.PI*2;
  const {sin,cos,round} = Math;
  const faces = [
    {n:1,normal:[0,0,1],right:[1,0,0],down:[0,1,0]},
    {n:2,normal:[0,-1,0],right:[1,0,0],down:[0,0,1]},
    {n:3,normal:[1,0,0],right:[0,0,-1],down:[0,1,0]},
    {n:4,normal:[-1,0,0],right:[0,0,1],down:[0,1,0]},
    {n:5,normal:[0,1,0],right:[1,0,0],down:[0,0,-1]},
    {n:6,normal:[0,0,-1],right:[-1,0,0],down:[0,1,0]}
  ];
  const stops = [[0,0],[-1,0],[0,-1],[0,1],[1,0],[0,2]];

  function oval(c,x,y,rx,ry,color) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,tau);
    c.fillStyle=color;
    c.fill();
  }
  function star(c,x,y,r,color) {
    c.beginPath();
    for(let i=0;i<8;i++){
      const a=i*tau/8, d=i%2 ? r*.34 : r;
      c.lineTo(x+cos(a)*d,y+sin(a)*d*1.2);
    }
    c.closePath();
    c.fillStyle=color;
    c.fill();
  }
  function enamel(c,a,r,color) {
    c.beginPath();
    for(let i=0;i<4;i++){
      const u=i===0||i===3 ? a-r : r-a;
      const v=i<2 ? a-r : r-a;
      c.arc(u,v,r,i*tau/4,(i+1)*tau/4);
    }
    c.closePath();
    c.fillStyle=color;
    c.fill();
  }
  function finish(c,n,shade,jewel) {
    if(jewel) {
      const gold=Atelier.linear(c,-.65,-1,.5,1,"#fffad2","#ffc249","#ae6023","#ffdf82","#f39326");
      enamel(c,1,.235,gold);
      enamel(c,.93,.195,"#814022");
      enamel(c,.905,.18,Atelier.linear(c,-.42,-1,.32,1,"#cafffd","#0879ac","#204477","#131f54"));
      enamel(c,.855,.152,Atelier.linear(c,-.85,-.9,.4,.88,"#55dff5","#0875ae","#164381","#161e45"));
      for(const s of [-1,1])for(const f of [-1,1]) {
        star(c,s*.776,f*.776,.056,"#ffed99");
      }
      for (const pos of Sprites.pips[n-1]) {
        const x=(pos%3-1)*.53,y=(Math.floor(pos/3)-1)*.53,r=n===1 ? .34 : .175;
        oval(c,x,y+.016,r+.031,r+.032,"#112046");
        oval(c,x,y,r+.012,r+.012,gold);
        const stone=Atelier.radial(c,x-r*.28,y-r*.32,r*1.41,...(n===1 ?
          ["#fff9ef","#ff7969","#ef164b","#84042e"] : ["#ffffff","#fffddf","#ffed93","#ffb033"]));
        oval(c,x,y,r*.87,r*.87,stone);
        oval(c,x-r*.24,y-r*.37,r*.29,r*.17,"#ffffffde");
      }
      if(shade>.003) {
        c.globalAlpha=shade;
        enamel(c,1,.23,"#091331");
      }
      return;
    }
    enamel(c,1,.235,"#bc8244");
    enamel(c,.977,.214,"#ffdd8c");
    enamel(c,.931,.194,"#f5ae52");
    const pearl=c.createLinearGradient(-.5,-1,.18,1);
    pearl.addColorStop(0,"#ffffff");
    pearl.addColorStop(.52,"#fffae9");
    pearl.addColorStop(1,"#eed4a5");
    enamel(c,.91,.177,pearl);
    for (const pos of Sprites.pips[n-1]) {
      const x=(pos%3-1)*.538, y=(Math.floor(pos/3)-1)*.538;
      const r=n===1 ? .327 : .158;
      oval(c,x,y+.027,r+.024,r+.024,"#fffdf2");
      oval(c,x,y-.011,r+.022,r+.022,"#ccaf82");
      oval(c,x,y,r,r,n===1?"#922c31":"#0e233f");
      oval(c,x,y+r*.115,r*.87,r*.78,n===1?"#eb4139":"#293d67");
      oval(c,x-r*.29,y-r*.34,r*.34,r*.2,n===1?"#ff9d83":"#6f91b4");
    }
    if(shade>.003) {
      c.globalAlpha = shade;
      enamel(c,1,.23,"#172d57");
    }
  }

  function die(canvas,n,p,impact=1,jewel=false) {
    const c=canvas.getContext("2d");
    c.save();
    c.setTransform(canvas.width/200,0,0,canvas.height/160,0,0);
    c.clearRect(0,0,200,160);
    const b=1-p;
    const lift = p<.66 ? 21*sin(Math.PI*p/.66) :
      p<.88 ? 7*sin(Math.PI*(p-.66)/.22) : 2.5*sin(Math.PI*(p-.88)/.12);
    const x=100-17*b, y=86-lift;
    const r=36+9*Math.max(0,(p-.78)/.22);
    const halo=c.createRadialGradient(100,82,0,100,82,94);
    halo.addColorStop(0,"#ffd76899");
    halo.addColorStop(.6,"#ffb23946");
    halo.addColorStop(1,"#ffd67600");
    c.fillStyle=halo;
    c.fillRect(0,0,200,160);
    if(jewel) {
      for(let i=0;i<2;i++){
        c.save();
        c.translate(100,82);
        c.rotate((i?1:-1)*p*.54);
        Atelier.oval(c,0,0,68+i*8,68+i*8,null,i?"#ffdb7680":"#fff5cb6b",.86);
        for(let j=0;j<12;j++){
          c.rotate(tau/12);
          star(c,0,68+i*8,j%3===0?3.6:1.8,i?"#fdd67d":"#b9fcff");
        }
        c.restore();
      }
    }
    for(let j=0;j<24;j++) {
      const a=tau*(j/24+p*.17);
      const length=(j%3 ? 68:83)-b*12;
      const stroke=j%3 ? 1.3:2.7;
      c.fillStyle=j%3 ? "#ffdb745e" : "#ffde7d";
      c.fillRect(100+cos(a)*length-stroke/2,81+sin(a)*length*.8-stroke/2,stroke,stroke);
    }
    oval(c,x,136,50-lift*.52,9-lift*.18,"#111c4166");
    oval(c,x,135,39-lift*.68,6-lift*.16,"#0a133554");
    for(let i=0;i<6;i++){
      const a=tau*(i/6+p*.5), rr=64+8*sin(i+3*p);
      star(c,100+rr*cos(a),80+rr*sin(a)*.83,2.9+sin(8*p+i)*1.6,i%2?"#ffcc4e":"#fff9c3");
    }
    if(impact<1) {
      c.save();
      c.globalAlpha=1-impact;
      for(let j=0;j<12;j++) {
        const a=tau*(j+.5)/12, w=48+46*(1-(1-impact)**2);
        star(c,100+w*cos(a),80+w*sin(a)*.77,2+4*impact,j%2?"#ffbe48":"#fffadf");
      }
      c.restore();
    }
    const [pitch,yaw] = stops[n-1];
    const ax=pitch*tau/4 - 5.5*b**1.34;
    const ay=yaw*tau/4 + 7.4*b**1.4;
    const az=-.42*b+.25*sin(3*Math.PI*p)*b;
    function project([a,b,d]) {
      const h=b*cos(ax)-d*sin(ax), k=b*sin(ax)+d*cos(ax);
      const u=a*cos(ay)+k*sin(ay), z=k*cos(ay)-a*sin(ay);
      return [u*cos(az)-h*sin(az),h*cos(az)+u*sin(az),z];
    }
    const visible=[];
    for (const face of faces) {
      const [u,v,z]=project(face.normal);
      if(z<.001) continue;
      const [a,b]=project(face.right), [d,e]=project(face.down);
      visible.push({n:face.n,z,shade:Math.max(0,(1-z)*.35+u*.09+v*.12),
        matrix:[a*r,b*r,d*r,e*r,x+u*r,y+v*r]});
    }
    visible.sort((a,b)=>a.z-b.z);
    // A single gold core fills the seams between the rounded ivory faces.
    for (const f of visible) {
      c.save();
      c.transform(...f.matrix);
      enamel(c,1.006,.14,"#a46631");
      c.restore();
    }
    for (const f of visible) {
      c.save();
      c.transform(...f.matrix);
      finish(c,f.n,f.shade,jewel);
      c.restore();
    }
    c.restore();
  }

  // Effects spread behind the board, with only four small glints over the rim.
  // Labels and the play controls never move or fade.
  function burst(c,x,y,step,event,front) {
    const {progress:p,kind} = event;
    if (p<=0 || p>=1) return;
    const f=1-(1-p)**3, strength=Math.min(1,p*8,(1-p)*3);
    const radiant=kind==="payday"||kind==="complete";
    const cool=kind==="seal"||kind==="complete";
    const light=cool?"#bffffa":"#ffe15e", dark=cool?"#33c7db":"#f1972b";
    c.save();
    c.globalAlpha=strength;
    if (front) {
      for (const dx of [-1,1]) for(const dy of [-1,1]) {
        const s=step*.453, r=Math.max(1.4,step*.025);
        const u=x+s*dx,v=y+s*dy;
        c.fillStyle=kind==="pay" ? "#fff1b3" : light;
        c.fillRect(u+dx*r,v-r,-dx*s*.33,2*r);
        c.fillRect(u-r,v+dy*r,2*r,-dy*s*.33);
        star(c,u,v,step*(.044+.021*sin(11*p+dx+dy)), "#fffce6");
      }
      if (kind==="invest") {
        const u=x-step*.35, v=y-step*(.03+f*.3);
        const s=Math.max(1,step*.023);
        for (const edge of [1,0]) {
          c.fillStyle = edge ? "#084635" : "#96ff9e";
          for(let i=0;i<4;i++) {
            const w=(i+.5+edge)*s;
            c.fillRect(u-w,v+(i-edge)*s,w*2,(1+edge*2)*s);
          }
          c.fillRect(u-(1.5+edge)*s,v+3*s,(3+edge*2)*s,(4+edge)*s);
        }
      }
    } else {
      const r=step*(.56+f*(radiant ? .98 : .58));
      const glow=c.createRadialGradient(x,y,0,x,y,r);
      glow.addColorStop(0,cool?"#70f7f6":"#ffd243");
      glow.addColorStop(.5,cool?"#98fff4cc":"#ffda74aa");
      glow.addColorStop(1,cool?"#53e5ff00":"#ffbb3100");
      c.fillStyle=glow;
      c.fillRect(x-r,y-r,2*r,2*r);
      const count=radiant?20:12;
      for(let i=0;i<count;i++){
        const a=(i+.5)*tau/count + .23*p;
        const radius=r*(.56+(i%3)*.23);
        const u=x+radius*cos(a), v=y+radius*sin(a)-step*.32*sin(p*Math.PI);
        if(!cool && i%3===1) {
          const h=step*.086;
          const w=h*(.22+.74*Math.abs(sin(i+12*p)));
          oval(c,u,v,w,h,"#a85829");
          oval(c,u,v-h*.12,w*.87,h*.85,"#ffcd34");
          oval(c,u-w*.23,v-h*.25,w*.35,h*.4,"#fffbc6");
        } else {
          star(c,u,v,step*(i%2 ? .065 : .041),i%3?light:"#fff");
        }
        if(i%2===0) star(c,x+step*.51*cos(a),y+step*.51*sin(a),step*.045,dark);
      }
    }
    c.restore();
  }

  function jump(c,id,x,y,u,v,p,step,art) {
    const f=p*p*(3-2*p), rise=sin(Math.PI*p);
    const left=x+(u-x)*f, top=y+(v-y)*f;
    // Offset the shadow and leave two short glints at takeoff.
    const cy=top-step*(.16+.26*rise);
    oval(c,left,top+step*.02,step*(.22-.07*rise),step*.048,"#1c264761");
    c.save();
    c.globalAlpha=rise*.88;
    for(const side of [-1,1]){
      star(c,left-(u-x)*.22+side*step*.105,cy+step*(side<0 ? .04 : .18),step*.048,"#fff8a1");
    }
    c.restore();
    if(art===Figurines) {
      c.save(); c.translate(left,cy);
      c.rotate(Math.sign(u-x)*rise*.17);
      c.scale(1-.05*rise,1+.08*rise);
      art.actor(c,id,0,0,step*(.59+.095*rise),1);
      c.restore();
    } else art.actor(c,id,left,cy,step*(.59+.095*rise),1);
  }

  // The skyline is shared by the small card illustration and the final ceremony.
  function panorama(canvas,player,art) {
    const won=!art;
    const sky=document.createElement("canvas");
    const w=canvas.width=sky.width=224, h=canvas.height=sky.height=88;
    const out=canvas.getContext("2d");
    let c=sky.getContext("2d");
    function box(x,y,w,h,color) {
      c.fillStyle=color;
      c.fillRect(round(x),round(y),w,h);
    }
    const sunset=art?.kind==="coins";
    const gradient=c.createLinearGradient(0,0,0,70);
    gradient.addColorStop(0,"#111b49");
    gradient.addColorStop(.53,sunset?"#874689":"#354b96");
    gradient.addColorStop(1,sunset?"#ffab5e":"#ca80aa");
    box(0,0,w,h,gradient);
    oval(c,30,20,12,12,"#ffefa1");
    oval(c,34,17,11,11,sunset?"#62377b":"#2a3d80");
    for(let i=0;i<88;i++) {
      const x=i*97%w, y=(i*47+i*i)%51;
      if (Math.hypot(x-31,y-20)<14) continue;
      box(x,y,1,1,i%3?"#f2edbf":"#98c3f4");
    }
    for(let i=0;i<38;i++){
      const x=i*6-2, y=50+(i*7)%5+round(7*cos(i*1.7));
      box(x,y,8,20,"#4d4a80");
      box(x+2,y-2,4,3,"#4d4a80");
      for(let j=0;j<3;j++) box(x+2,y+j*4+1,1,2,"#ffa996");
    }
    for(let i=0;i<20;i++){
      const x=i*12-4, y=56+(i*7%9);
      box(x,y,13,71-y,"#182951");
      for(let j=0;j<6;j++)box(x+j,y-j,13-2*j,1,"#182951");
      for(const a of [2,6,9]) if((a+i)%3)box(x+a,y+2,2,3,"#ffcb72");
      if(i%5===2) {
        box(x+3,y-14,6,14,"#182951");box(x+4,y-11,4,3,"#ffc454");
        for(let j=0;j<6;j++)box(x+1+j,y-13-2*j,Math.max(1,10-2*j),2,"#182951");
        box(x+6,y-24,1,2,"#fff9cf");
      }
    }
    box(0,70,w,18,"#172a53");
    for(let i=0;i<90;i++) box(i*13%w,70+(i*i+5*i)%17,2+i%7,1,i%6?"#28537b":"#eb9980");
    const halo=c.createRadialGradient(112,42,0,112,42,83);
    halo.addColorStop(0,"#ffdc7a88");
    halo.addColorStop(1,"#ffcc6400");
    box(0,0,w,h,halo);
    if(won) {
      for(const dir of [-1,1]) {
        for(let i=0;i<9;i++) {
          const a=i*.158;
          const x=112+dir*(28+19*sin(a)), y=70-33*(1-cos(a));
          box(x,y,3,2,"#fcb849");
          for(let j=0;j<6;j++) {
            box(x+dir*j,y+j*(i/9-.88),2,3,"#ffcf53");
            box(x-dir*j*.56,y-j,2,2,"#fff4a0");
          }
        }
      }
    }
    c=out;
    function firework(x,y,f,color) {
      const r=21*(1-(1-f)**3);
      c.globalAlpha=Math.min(1,f*12,(1-f)*2);
      for(let i=0;i<14;i++) {
        const a=i*tau/14;
        box(x+r*cos(a),y+r*sin(a)+8*f*f,2,2,color);
        box(x+r*cos(a)*.78,y+r*sin(a)*.78+6*f*f,1,1,"#fff4dc");
      }
      c.globalAlpha=1;
    }
    function coin(x,y,r) {
      oval(c,x,y,r,r,"#703e34");
      oval(c,x,y-1,r-1,r-1,"#ffbe28");
      oval(c,x,y-2,r-3,r-3,"#fff4a8");
      oval(c,x,y-2,r-5,r-5,"#ec8d25");
      star(c,x,y-2,r*.7,"#ffed76");
      box(x-5,y-r+2,6,1,"#fff");
    }
    function prize(y) {
      if(art.kind==="coins") {
        coin(126,y+5,12);coin(157,y+4,13);coin(141,y-4,17);
      } else if (art.kind==="ticket") {
        box(118,y-14,48,29,"#6c3b4a");box(119,y-15,46,28,"#ffd651");
        box(121,y-13,42,24,"#ef8160");box(122,y-12,40,22,"#fff3c1");
        for(let j=0;j<5;j++)box(153,y-10+4*j,1,2,"#914a42");
        star(c,137,y-1,11,"#e57920");star(c,137,y-1,7,"#ffd437");
        for(let j=0;j<4;j++)box(156,y-7+3*j,4,1,"#d58443");
      } else {
        oval(c,142,y,26,26,"#84564a");
        oval(c,142,y,25,25,"#f6ae50");
        oval(c,142,y,23,23,"#fff5c9");
        Sprites.icon(c,art.kind,142,y,39,art.variant);
      }
    }
    return t=>{
      c.drawImage(sky,0,0);
      for(let j=0;j<8;j++) {
        const x=(j*69+7)%w,y=(j*29+12)%38;
        star(c,x,y,1.5+sin(4*t+j),"#fffcc8");
      }
      if(won) {
        firework(45,29,(t*.68+.2)%1,"#ffc952");
        firework(179,30,(t*.71+.45)%1,"#71fbde");
        firework(152,18,(t*.87+.95)%1,"#ff9aad");
      } else {
        const f=Math.min(1,t*1.45), x=round(210-174*f),y=round(2+45*f);
        if(f<1) for(let i=0;i<12;i++)box(x+2*i,y-Math.floor(i/2),2,1,i<5?"#fffed2":"#ffd77996");
        if(f<1)star(c,x,y,3,"#fff");
        prize(41-round(sin(t*4)*2));
        for(let i=0;i<5;i++){
          const a=t*.77+i*tau/5;
          star(c,142+cos(a)*32,40+sin(a)*28,i%2?2:3,"#fffda3");
        }
      }
      const x=won?112:77;
      oval(c,x,79,won?36:30,5,"#ffe7a8");
      oval(c,x,79,won?32:26,4,"#9c4e4c");
      const rise=t<.84?round(Math.abs(sin(t*7.5))*(1-t/.84)*9):0;
      Sprites.actor(c,player,x,won?50-rise:48-rise,won?62:64,2);
      if (won) {
        const y=12-rise;
        for(let i=-10;i<=10;i++){
          const size=round(5+3*cos(i*.63));
          box(x+i,y-size,1,size+2,"#ffb72d");
          box(x+i,y-size,1,2,"#fff399");
        }
        box(x-10,y,21,2,"#fff3a1");
        box(x-1,y-4,3,3,"#ee5860");
        star(c,x+9,y-6,2.8,"#fff");
      }
    };
  }

  return {die,burst,jump,panorama};
})();
