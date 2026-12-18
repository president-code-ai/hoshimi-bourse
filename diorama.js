"use strict";

// Separate the static enamel from the moving pawns and the changing prices.
// Every measurement is relative to the existing square, including focus rings.
const Diorama = (() => {
  const {rect,linear,radial,oval,path,line,star,surface}=Atelier;
  const ink="#142e48", white="#fffcf3", honey="#fff0a6";
  const plates=new Map();
  const sealTints=["#ffb956","#ae8ded","#7fdb88","#7ce3ff"];
  const facility={bank:"#ffce62",chance:"#b686f2",exchange:"#50d7bf",festival:"#ff8664"};

  function plate(t,color) {
    const shop=t.kind==="shop";
    const accent=shop ? color : t.kind==="seal" ? sealTints[t.seal] : facility[t.kind];
    const key=t.kind+accent;
    if (plates.has(key)) return plates.get(key);
    const a=surface(200,220), c=a.getContext("2d");
    c.scale(2,2);
    // Contact shadow, lower lip, polished rim and a recessed ivory well.
    rect(c,0,8,100,102,19,"#0c224347");
    rect(c,0,4,100,101,18,"#0d284782");
    rect(c,1,3,98,100,16,linear(c,0,95,98,95,"#694438","#f6c475","#ad6642","#3b3650"),ink,2);
    rect(c,1,1,98,97,16,linear(c,0,0,15,94,"#fffefa",accent,accent),ink,2);
    rect(c,3.2,3.2,93.6,92,14,accent,"#ffffffaf",2);
    rect(c,6,9,88,83,12,"#23324a59");
    if(shop){
      rect(c,7,10,86,81,10,linear(c,25,12,51,77,white,accent,"#fffbdd"));
      rect(c,7,10,86,81,10,"#fffbed91");
      oval(c,50,54,31,5,"#12243921");
      for(const x of [11,89])oval(c,x,7,2,1.4,white);
      rect(c,5,56,90,37,9,white,"#69472e55",1.4);
      line(c,14,58,86,58,"#fff",1.6);
    } else {
      const brass=linear(c,20,5,82,90,"#ffffdf","#ffc63c","#fffbd3","#b97622");
      rect(c,5,5,90,88,13,brass,"#98603d",1.6);
      rect(c,9,9,82,80,10,radial(c,50,38,57,"#fffcf4",white,accent),"#9d6236",1.6);
      for(const x of [8,92])for(const y of [9,89])oval(c,x,y,2.1,2.1,white,"#b58138",.8);
      oval(c,50,50,35,34,null,accent+"89",2);
    }
    line(c,20,3,67,3,"#ffffffcf",2);
    plates.set(key,a);
    return a;
  }

  function text(c,label,x,y,size,color,width) {
    c.fillStyle=color;
    c.textAlign="center"; c.textBaseline="middle";
    c.font="900 "+size+"px Arial,'Yu Gothic UI',Meiryo,sans-serif";
    c.fillText(label,x,y,width);
  }
  function ring(c,x,y,r,accent,weight) {
    rect(c,x-r*.5,y-r*.5,r,r,r*.18,null,accent,weight);
  }

  function street(c,t,x,y,s,info) {
    const {color,team,amount,variant,caption,occupied,hasPawn,detail,rise,renewed,selected,focus}=info;
    const left=x-s*.5,top=y-s*.5;
    c.drawImage(plate(t,color),left,top,s,s*1.1);
    if (t.kind==="shop") {
      const compact=s<30;
      if(detail){
        rect(c,x-s*.431,top+s*.041,s*.862,s*.19,s*.057,"#fffdf3eb");
        text(c,caption,x,top+s*.138,s*.16,ink,s*.81);
      }
      if (!hasPawn){
        const size=detail ? (occupied ? .36 : .29) : compact ? .485 : .547;
        const pos=detail ? (occupied ? .106 : .145) : .193;
        Figurines.icon(c,"shop",x,y-s*(pos+rise*.024),s*(size+rise*.044),variant,t.district);
      }
      if(detail && !occupied){
        rect(c,x-.45*s,y-.003*s,.9*s,.435*s,.074*s,"#fffcf1");
        rect(c,x-.45*s,y+.25*s,.9*s,.18*s,.06*s,"#ffdf98");
        text(c,String(t.base),x,y+s*.13,s*.267,ink,s*.84);
        text(c,String(info.fee),x,y+s*.354,s*.175,"#7a3915",s*.78);
      } else {
        const band=compact ? .42 : .371;
        if (occupied || compact){
          const v=y+s*(.435-band);
          rect(c,x-s*.452,v,s*.904,band*s,s*.085,occupied?team:white);
          if (occupied)line(c,x-s*.37,v+s*.02,x+s*.37,v+s*.02,"#ffffff68",s*.027);
        }
        const size=compact?s*.44:Math.min(s*.405,Math.max(13,s*.355));
        text(c,String(amount),x,y+s*(.451-band*.5),size,occupied?"#ffffff":ink,s*.835);
      }
      if (renewed) ring(c,x,y,s*.978,"#fff871",s*.058);
    } else {
      const label=s>=66 && !hasPawn;
      Figurines.icon(c,t.kind,x,y-(label ? s*.114 : 0),s*(label ? .61 : hasPawn ? .59 : .764),t.seal);
      if(label)text(c,caption,x,y+s*.291,s*.2,ink,s*.79);
    }
    if(selected || focus) {
      const w=Math.max(1,s*.045);
      ring(c,x,y,s*1.065,ink,w*1.55);
      ring(c,x,y,s*1.053,focus?white:"#ffe43f",w*1.33);
      ring(c,x,y,s*.966,selected?"#eb421f":"#216cac",w);
      for(const sign of [-1,1])star(c,x+sign*s*.443,y-s*.439,s*.094,"#fffabc",4,.38,"#804100",w*.3);
    }
  }

  function pawn(c,id,x,y,s,pose,active,team) {
    oval(c,x,y+s*.445,s*.49,s*.137,"#0e244656");
    oval(c,x,y+s*.405,s*.451,s*.127,team,ink,s*.03);
    oval(c,x,y+s*.37,s*.437,s*.11,team,active?"#ffe453":"#fff4d7",s*.045);
    Figurines.actor(c,id,x,y,s,pose);
  }
  function pointer(c,u,v,r) {
    path(c,[[u-4*r,v-r],[u+4*r,v-r],[u,v+4*r]],"#ffbd26",ink,1.25*r);
    path(c,[[u-2.5*r,v-.3*r],[u+2*r,v-.3*r],[u,v+1.46*r]],"#fff9ae");
  }
  function arrow(c,x,y,dx,dy,step,focus) {
    const s=Math.max(6,step*.13);
    c.save(); c.translate(x,y); c.rotate(Math.atan2(dy,dx));
    const v=[[-s*.66,-s], [s*.75,0], [-s*.66,s]];
    path(c,v,null,ink,s*.85);
    path(c,v,null,focus?"#ff9b39":"#ffeb66",s*.51);
    c.restore();
  }
  // Draw the wide part of a celebration underneath the squares. The only
  // foreground elements follow the rim, leaving the price strip readable.
  function burst(c,x,y,step,event,front) {
    const {kind,progress:p}=event;
    if(p<=0 || p>=1)return;
    const {cos,sin}=Math, {tau,glow}=Atelier;
    const height=4*p*(1-p), spread=1-(1-p)**3;
    const grand=kind==="payday" || kind==="complete";
    const buy=kind==="invest" || kind==="shop";
    const gem=kind==="complete" || kind==="seal";
    const color=gem?"#8cffff":buy?"#86ffd6":kind==="pay"?"#ff8968":"#ffcc48";
    c.save();
    c.translate(x,y); c.scale(step,step);
    c.globalAlpha=Math.min(1,p*9,(1-p)*3.2);
    if (front) {
      ring(c,0,0,.922,color,.042);
      for(const s of [-1,1]){
        const f=.75*spread;
        for(const [a,b] of [[s*.45,s*(.37-f)],[s*(.37-f),-s*.45]]){
          glow(c,a,b,.114,color+"bd");
          star(c,a,b,.043+.034*height,white);
        }
        if(buy){
          const u=s*.34,v=.02-.39*spread;
          path(c,[[u-.063,v],[u,v-.076],[u+.063,v],[u+.048,v+.062],[u,v+.009],[u-.048,v+.062]],
            "#baff92","#06775d",.018);
        }
      }
    } else {
      glow(c,0,0,.72+spread*(grand?1.22:.61),color+"ec");
      const count=grand?22:14;
      for(let i=0;i<count;i++){
        const theta=(i+.5)*tau/count;
        const r=(.42+spread*(grand?1.12:.76))*(.66+.17*(i%3));
        const a=r*cos(theta),b=r*sin(theta)*.75-height*(.16+.1*(i%4));
        line(c,a*.73,b*.73,a,b,color+"ab",.019);
        if(!gem && i%3===0) {
          c.save(); c.translate(a,b);c.rotate(theta+1.6*p);
          c.scale(.23+.77*Math.abs(cos(i+p*9)),1);
          Figurines.icon(c,"coins",0,0,.218);
          c.restore();
        } else star(c,a,b,.042+.053*height,i%2===1?white:color);
      }
    }
    c.restore();
  }

  // The same postcard frame is used at two very different display sizes.
  // Cache the shoreline, draw only the reward, the winner and the fireworks.
  function panorama(canvas,player,reward) {
    const {tau,seed,glow}=Atelier, rnd=seed(728+player);
    const w=340,h=134,won=!reward, sun=reward?.kind==="coins";
    canvas.width=w*3; canvas.height=h*3;
    const backdrop=surface(canvas.width,canvas.height);
    const out=canvas.getContext("2d"), sky=backdrop.getContext("2d");
    const {cos,sin}=Math;
    sky.scale(3,3);
    const base=sun ? ["#423785","#d45486","#ffd07b"] : ["#0f163d","#324e96","#f28c94"];
    rect(sky,0,0,w,h,0,linear(sky,0,0,0,105,...base));
    for(let i=0;i<6;i++){
      const X=rnd()*w,Y=28+rnd()*45;
      path(sky,[[X-80,Y],[X-37,Y-2,X-32,Y-14,X-17,Y-8],[X+3,Y-24,X+12,Y-6,X+32,Y-6],[X+88,Y]],
        linear(sky,X,Y-14,X,Y,"#ffd2c94d","#ffdae003"));
    }
    for(let i=0;i<90;i++){
      const X=rnd()*w,Y=rnd()*74;
      star(sky,X,Y,rnd()*1.43+.54,i%3===1?"#ffdf98":"#fffaf4bf");
    }
    const moonX=287;
    glow(sky,moonX,36,59,"#ffd76c99");
    if(sun) oval(sky,moonX,36,18,18,"#fff8b2");
    else path(sky,[[moonX+6,17],[moonX-7,24,moonX-3,44,moonX+15,44],[moonX+4,68,moonX-26,51,moonX-17,30],[moonX-13,19,moonX-5,16,moonX+6,17]],"#fff3bd");
    // A skyline of copper domes and little lit shop windows.
    for(let layer=0;layer<2;layer++){
      const spacing=layer?14:10, floor=layer?105:96;
      for(let i=0;i<=w/spacing;i++){
        const x=i*spacing, y=floor-(layer?13:19)-rnd()*21;
        const wall=layer?"#152652":"#493f78";
        rect(sky,x,y,spacing+1,floor-y,0,wall);
        if(i%5===1) {
          oval(sky,x+spacing*.5,y,spacing*.55,11,wall);
          line(sky,x+spacing*.5,y-17,x+spacing*.5,y,wall,1.5);
          oval(sky,x+spacing*.5,y-16,1,1,"#ffdf79");
        } else path(sky,[[x-1,y],[x+spacing*.5,y-5-rnd()*6],[x+spacing+2,y]],wall);
        for(let a=3;a<spacing-1;a+=4)for(let b=y+3;b<floor-3;b+=6) {
          if(rnd()>.48)rect(sky,x+a,b,2.3,3.5,1,layer?"#ffc36f":"#d89191");
        }
      }
    }
    rect(sky,0,105,w,h-105,0,linear(sky,0,105,0,h,"#233c6d","#111a35"));
    for(let i=0;i<144;i++){
      const X=rnd()*w,Y=105+rnd()*29;
      oval(sky,X,Y,rnd()*6+.6,.55,i%3?"#84faff60":"#ffb85ca6");
    }
    glow(sky,166,62,102,"#ffd46d80");
    if(won){
      for(const s of [-1,1]){
        for(let i=0;i<12;i++){
          const angle=i*.123+.01;
          const x=170+s*(32+43*sin(angle)),y=114-66*(1-cos(angle));
          oval(sky,x,y,10,3.5,honey,"#d78627",.7,-s*(.81+angle));
          oval(sky,x+s*9,y+4,11,3.4,"#ffbb40","#d78627",.7,-s*(angle-.5));
        }
      }
    }
    function fireworks(x,y,f,col){
      const reach=39*(1-(1-f)**3);
      out.save();out.globalAlpha=Math.min(1,12*f,2*(1-f));
      glow(out,x,y,27,col+"50");
      for(let i=0;i<26;i++){
        const a=tau*i/26,l=reach*(i%2===0 ? .65 : 1);
        const X=x+cos(a)*l, Y=y+sin(a)*l+f*f*12;
        line(out,X-l*.14*cos(a),Y-l*.14*sin(a)-f*2,X,Y,col,1.55);
        star(out,X,Y,2,white);
      }
      out.restore();
    }
    return t=>{
      out.setTransform(1,0,0,1,0,0);
      out.drawImage(backdrop,0,0);
      out.scale(3,3);
      const x=won?170:112;
      if (won) {
        fireworks(56,48,(.33+t*.64)%1,"#ffb23a");
        fireworks(262,61,(.54+t*.75)%1,"#68ffff");
        fireworks(215,27,(.96+t*.83)%1,"#ff9bce");
      } else {
        const u=211,v=62-3*sin(t*4);
        oval(out,u,v,46,46,linear(out,u,v-44,u,v+44,"#ffffc1","#ffc84d","#c76428"),"#724057",2);
        oval(out,u,v,42,42,radial(out,u,v,42,white,"#ffedbc"),"#bc7320",1.7);
        for(let i=0;i<10;i++){
          const a=i*tau/10+t*.46;
          star(out,u+52*cos(a),v+52*sin(a),2.8+1.5*cos(t*5+i),i%2?honey:white);
        }
        Figurines.icon(out,reward.kind,u,v,66,reward.variant);
      }
      const jump=t<.85?Math.abs(sin(t*7.5))*(1-t/.85)*13:0;
      oval(out,x,121,53,9,"#72303f",honey,2);
      oval(out,x,118,53,8,"#ffbf38","#fffad6",2);
      Figurines.actor(out,player,x,won?75-jump:68-jump,won?95:110,2);
      if (won) {
        out.save();out.translate(x,28-jump);
        path(out,[[-18,-11],[-9,-4],[0,-17],[9,-4],[18,-11],[14,7],[-14,7]],
          linear(out,0,-18,0,8,white,"#ffe55b","#ed9c27"),"#74323a",1.7);
        oval(out,0,0,4,5,"#f14054",white,1.4);
        line(out,-13,5,13,5,white,1.45);
        star(out,17,-11,5+2*sin(t*4),white);
        out.restore();
      }
      for(let i=0;i<20;i++) {
        const X=(i*141+7)%w,Y=(i*31+4)%105;
        if(X<66||X>268)star(out,X,Y,1.8+1.5*sin(t*5+i),honey);
      }
    };
  }
  return {street,pawn,pointer,arrow,ring,burst,panorama};
})();
