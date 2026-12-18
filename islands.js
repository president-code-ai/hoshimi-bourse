"use strict";

// Miniatures in the open spaces between streets. Each island is a complete
// composition in a 100-unit high frame; only working parts need redrawing.
const Islands = (() => {
  const {tau,rect,oval,path,line,star,glow,linear,radial,seed} = Atelier;
  const {cos,sin}=Math;
  const ivory="#fff2cf", cream="#fff6cd", white="#fffefa", gold="#ffc144", coral="#e95645";
  const ink="#283955", dark="#624359", teal="#036882", wood="#99533c";
  const themes=[
    // Grass, foliage, flowering foliage, roofs and a masonry shadow.
    [["#e2ef75","#9cd554","#50a95e"],["#c7e94d","#64b945","#18875c"],["#fff1dd","#ffa2aa","#d65284"],["#f36a48","#118eb2"],"#347c7b"],
    [["#faed83","#b4dc57","#64ae4d"],["#edee61","#85bd31","#268859"],["#ffdeb4","#ff9264","#de5444"],["#d74f33","#5ca051"],"#57785e"],
    [["#ffdc87","#ee914d","#c66147"],["#ffe277","#ef9040","#ac4348"],["#ffc88c","#ec6868","#9b3563"],["#b4433f","#4c5988"],"#613a59"],
    [["#ffffff","#bfe8fa","#82bae9"],["#a1e6e5","#4d99af","#37608d"],["#fffafa","#e9ceff","#898cd5"],["#956197","#2d80ad"],"#56629b"],
    [["#7eb9ca","#427dad","#414582"],["#63c8bb","#267f9b","#2e386c"],["#ffc7bf","#b072bb","#6448ab"],["#9664be","#43799f"],"#302858"]
  ];
  const mains=["beacon","mill","clock","spa","orrery","whale","wind","balloon",
    "lake","observatory","palms","tree","theatre","ice","wheel"];
  const neighbors=[
    ["village","sails","wheel"], ["village","balloon","tree"], ["theatre","village","sails"],
    ["lake","village","ice"], ["observatory","sails","wheel"], ["beacon","sails","palms"],
    ["village","tree","mill"], ["clock","village","sails"], ["village","spa","ice"],
    ["orrery","wheel","village"], ["sails","beacon","whale"], ["wind","mill","village"],
    ["clock","balloon","village"], ["lake","spa","village"], ["orrery","observatory","village"]
  ];

  function draw(c,board,id,x,y,width,height,mini=false,renewal=0) {
    const theme=board.id%5, [grass,leaf,bloom,roof,rock]=themes[theme];
    const snow=theme===3, night=theme===4||renewal>=2, dusk=night||theme===2||renewal===1;
    const kind=id===0?mains[board.id]:id===4?"grove":neighbors[board.id][(id-1)%3];
    const rnd=seed(5871+id*823+board.id*391);
    const ratio=Math.min(width/103,height/106);
    const W=Math.min(138,width/(2*ratio)-4);
    const pane=dusk||snow?"#ffdf89":"#7fdef0", shade=dusk?"#40316255":"#0a475c43";
    const motions=[];
    const enter=ctx=>{ctx.save(); ctx.translate(x,y); ctx.scale(ratio,ratio);};
    enter(c);
    function shadow(x,y,w,h) {
      oval(c,x+1,y+2,w,h,shade);
    }
    // The shore is drawn back to front: a submerged shelf, foam, ochre cliffs
    // and a rounded turf cap. The front steps give a sense of height.
    function shore() {
      const sand=snow?"#dff8ff":night?"#b9aeeb":"#ffdf98";
      const layers=[
        [7,1.09,1.12,"#10426b40"], [6,1.045,1.04,"#91fff591"],
        [5,1.018,1.02,"#eaffffe0"], [5,1,1,rock],
        [2,.994,.996,linear(c,-W,0,W,15,sand,snow?"#759cd4":dusk?"#aa6270":"#c17f51",rock)],
        [-1,.986,.98,sand],[-5,.963,.96,grass[2]],
        [-7,.955,.95,linear(c,-8,-32,8,38,...grass)]
      ];
      for(const [v,s,t,color] of layers){
        c.save(); c.translate(0,v+7); c.scale(s,t);
        path(c,[[-W,2],[-W,-16,-.69*W,-25,-.54*W,-23],
          [-.28*W,-39,.21*W,-31,.4*W,-25],[.84*W,-23,1.02*W,-15,W,7],
          [.96*W,25,.66*W,29,.41*W,29],[.17*W,38,-.28*W,38,-.54*W,30],
          [-.86*W,30,-W,17,-W,2]],color);
        c.restore();
      }
      oval(c,-W*.22,13,W*.56,14,"#fffeb53d");
      path(c,[[-13,32],[-14,23,32,20,21,10],[13,4,-6,9,-20,11],[-12,13,25,10,12,15],
        [4,18,-30,21,-26,33]],snow?"#ffffffa1":night?"#a6adce":"#fbe4a0");
      for(let i=0;i<(mini?4:W*.44);i++){
        const a=rnd()*tau, f=.55+rnd()*.3, X=cos(a)*W*f,Y=sin(a)*32*f;
        oval(c,X,Y,1+rnd()*2,.65+rnd()*.6,i%2?"#fffdd159":"#225d6338");
        if(i%4===1)oval(c,X+2,Y+2,1.3,1.2,i%8===1?cream:"#ff9d7b");
      }
      if(W>64 && !mini) {
        c.save();c.translate(-W*.43,31);c.rotate(.16);
        rect(c,-7,-5,15,20,1,wood);
        for(let j=0;j<5;j++)rect(c,-8,4*j-6,17,3,1,j%2?"#daa064":"#f0bd80");
        for(const u of [-7,7])for(const v of [-4,11]){
          rect(c,u-1.6,v-3,3.2,6,1,"#743e33");
          oval(c,u,v-3,1.8,1.1,cream);
        }
        c.restore();
      }
    }
    function pine(x,y,h) {
      c.save(); c.translate(x,y);c.scale(h/40,h/40);
      shadow(3,0,11,3);
      rect(c,-2,-17,4,18,1,wood);
      for (let i=0;i<3;i++) {
        const w=13-i*2, v=-4-i*9;
        path(c,[[-w,v],[0,v-21],[w,v],[3,v+4,-4,v+4,-w,v]],linear(c,-w,v,w,v,...leaf));
        path(c,[[-w*.82,v-3],[0,v-21],[w*.67,v-6],[4,v-8,2,v-3],[-1,v-6,-4,v-3]],
          snow?"#f6fcff":"#fafb9c69");
      }
      c.restore();
    }
    function tree(x,y,h,flowers=false) {
      if(snow && !flowers){pine(x,y,h);return;}
      c.save(); c.translate(x,y);c.scale(h/43,h/43);
      const colors=flowers?bloom:leaf;
      shadow(3,-1,14,4);
      path(c,[[-3,1],[-1,-13],[-8,-21],[0,-17],[9,-25],[2,-12],[4,0]],wood);
      for(const [u,v,r] of [[1,-24,15],[-9,-22,8],[10,-21,8],[7,-30,9],[-4,-31,12]]) {
        oval(c,u,v,r,r*.95,radial(c,u-r*.35,v-r*.53,r*1.55,...colors));
      }
      if(!mini)for(let i=0;i<21;i++){
        const a=rnd()*tau, f=Math.sqrt(rnd()), u=cos(a)*f*14-1,v=sin(a)*f*13-27;
        oval(c,u,v,1+rnd()*1.4,1.3,i%3===0?colors[0]:i%2?"#ffffff50":colors[1],null,1,a);
      }
      c.restore();
    }
    function house(x,y,s,k=0) {
      c.save(); c.translate(x,y); c.scale(s,s);
      const color=roof[k%2];
      shadow(3,1,21,5);
      rect(c,-16,-24,32,24,2,linear(c,-12,-18,-12,0,"#efbd82",cream));
      path(c,[[10,-23],[17,-19],[17,0],[9,0]],"#ca8057");
      rect(c,7,-38,6,13,1,wood);
      rect(c,6,-39,8,3,1,cream);
      path(c,[[-21,-20],[-13,-34],[10,-34],[21,-20]],linear(c,0,-34,2,-21,color,rock),rock,1.3);
      for(let i=-12;i<=9;i+=5)line(c,i,-33,i*1.4,-22,"#ffffff47",1.1);
      path(c,[[-17,-20],[-6,-35],[6,-20]],cream);
      path(c,[[-19,-19],[-6,-35],[8,-19]],null,snow?white:color,4);
      if(snow)path(c,[[-10,-36],[11,-36],[20,-24],[6,-25]],"#f0f9ff");
      oval(c,-6,-25,3,3,pane,wood,1.3);
      rect(c,-11,-14,8,15,3,wood);oval(c,-7,-8,2,2,pane);
      rect(c,0,-15,8,9,1,pane,wood,1.8);
      line(c,4,-14,4,-7,cream,1.3);
      rect(c,-2,-6,11,2,1,color);
      if(!mini && dusk)glow(c,3,-10,13,"#ffcb6688");
      c.restore();
    }
    function flag(x,y,k=1) {
      line(c,x,y,x,y-12,k===1?ink:cream,1.3);
      path(c,[[x,y-13],[x+11,y-10],[x,y-6]],k===1?coral:gold);
    }
    function stoneBase() {
      oval(c,1,25,29,6,shade);
      rect(c,-22,19,44,6,2,rock);
      rect(c,-23,18,46,4,2,cream);
    }
    function beacon() {
      stoneBase();
      path(c,[[-16,19],[-8,-25],[8,-25],[16,19]],linear(c,-15,0,15,0,white,cream,"#c28266"),wood,1);
      for(const j of [-16,4]){
        const w=8+(j+25)*.18;
        path(c,[[-w,j],[w,j],[w+1.8,j+10],[-w-1.8,j+10]],linear(c,-w,j,w,j,"#ff8363",coral,"#a63a39"));
      }
      rect(c,-3,10,6,10,2,ink);
      rect(c,-3,-5,5,7,2,teal);
      rect(c,-14,-26,28,4,2,ink);
      rect(c,-9,-38,18,12,1,linear(c,-8,-31,8,-31,"#ff9229",white,gold),ink,1.6);
      for(let i=-12;i<=12;i+=6)line(c,i,-26,i,-30,ink,1.2);
      line(c,-13,-30,13,-30,ink,1.35);
      path(c,[[-13,-38],[0,-48],[13,-38]],linear(c,-9,-40,9,-40,"#ff7954","#b52443"),ink,1.5);
      oval(c,0,-48,1.8,1.8,gold);
      motions.push((d,t)=>{
        const dir=cos(t*.94), beam=dir*W*.95;
        if(Math.abs(beam)>3){
          path(d,[[0,-33],[beam,-44],[beam,-24]],linear(d,0,-33,beam,-33,"#fffacdcb","#fff8c300"));
        }
        glow(d,0,-33,11+5*dir,"#fffbb9d4");
        star(d,0,-33,4+dir*2,white);
      });
    }
    function wheel(d,x,y,r,t,fair) {
      d.save();d.translate(x,y);
      const n=fair?10:12;
      oval(d,0,0,r,r,null,fair?ivory:wood,3);
      oval(d,0,0,r*.82,r*.82,null,fair?gold:"#c98551",1.7);
      for(let i=0;i<n;i++) {
        const a=i*tau/n+t*(fair ? .23 : -.49), X=r*cos(a), Y=r*sin(a);
        line(d,0,0,X,Y,fair?"#fae4ae":"#8b4830",fair?1.05:1.8);
        if(fair){
          line(d,X,Y,X,Y+4,ink,1.2);
          rect(d,X-4.7,Y+2,9.4,8.4,3,[coral,"#289bc7",gold,"#42c19e","#bc77df"][i%5],ink,1);
          rect(d,X-3,Y+3,6,3.4,1,cream);
        } else {
          line(d,.91*X,.91*Y,1.09*X,1.09*Y,"#ffc674",3.1);
        }
      }
      oval(d,0,0,fair?7:4,fair?7:4,gold,ink,1.4);
      star(d,0,0,5,white,5,.52);
      d.restore();
    }
    function carnival() {
      stoneBase();
      for(const dir of [-1,1]){
        line(c,dir*17,19,0,-12,ink,5);
        line(c,dir*17,19,0,-12,coral,2.4);
      }
      motions.push((d,t)=>wheel(d,0,-13,29,t,true));
    }
    function mill(wind) {
      if(!wind){
        house(-11,20,1.38);
        path(c,[[-24,27],[2,21,19,18,28,-14],[44,-13],[37,15,27,29,-6,35]],"#4fbddb");
        line(c,32,-11,30,-2,"#9ceafa",3);
        motions.push((d,t)=>wheel(d,14,5,18,t,false));
        return;
      }
      stoneBase();
      path(c,[[-18,18],[-12,-23],[12,-23],[18,18]],linear(c,-15,0,12,0,white,cream,"#d69364"),wood,1);
      path(c,[[-17,-21],[0,-44],[17,-21]],roof[0],wood,1.4);
      rect(c,-4,6,8,12,3,wood);
      rect(c,-12,-4,6,7,2,pane,wood,1.4);
      motions.push((d,t)=>{
        d.save();d.translate(0,-15);d.rotate(.32+t*.54);
        for(let i=0;i<4;i++){
          d.rotate(tau/4);
          path(d,[[0,-9],[0,-33],[8,-33],[6,-11]],cream,"#87462b",1);
          line(d,0,0,0,-34,wood,2.5);
          for(let j=15;j<32;j+=5)line(d,1,-j,6,-j,"#bd754b",1);
        }
        oval(d,0,0,5,5,gold,wood,1.8); d.restore();
      });
    }

    function tower() {
      stoneBase();
      rect(c,-15,-19,30,38,2,"#a54938",dark,1.3);
      for(let y=-14;y<=15;y+=7)line(c,-14,y,14,y,"#df8556",1.2);
      for(const x of [-14,10])rect(c,x,-15,4,35,1,cream);
      rect(c,-4,5,8,14,4,pane,wood,1.7);
      rect(c,-17,-13,34,13,1,cream,wood,1.4);
      path(c,[[-19,-24],[-10,-34],[0,-48],[10,-34],[19,-24]],linear(c,-16,-34,16,-29,"#64949c",teal,ink),dark,2);
      oval(c,0,-48,2,2,gold);
      rect(c,-16,-25,32,12,1,wood);
      oval(c,0,-13,14,14,gold,ink,2);
      oval(c,0,-13,11,11,ivory);
      for(let i=0;i<12;i++)oval(c,9*sin(i*tau/12),-13+9*cos(i*tau/12),.85,.85,wood);
      motions.push((d,t)=>{
        const a=t*.2;
        line(d,0,-13,7*sin(a),-13-7*cos(a),ink,1.5);
        line(d,0,-13,-5*cos(a/12),-13-5*sin(a/12),ink,2.1);
        oval(d,0,-13,1.6,1.6,coral);
      });
    }
    function pool() {
      oval(c,0,12,41,17,"#fff7c9",rock,2.2);
      oval(c,0,11,39,15,linear(c,0,-3,0,26,teal,"#55ccda","#b8f9e8"));
      for(let i=0;i<9;i++){
        const r=rnd()*5+1,X=rnd()*50-25,Y=rnd()*19+1;
        line(c,X-r,Y,X+r,Y,"#e0ffffac",1);
      }
    }
    function spa(lake) {
      pool();
      if(lake){
        pine(-20,1,46);pine(-5,2,32);pine(25,5,38);
        house(11,5,.82);
        for(const s of [-1,1]) {
          line(c,33*s,15,33*s,-1,wood,2);
          rect(c,33*s-3,-5,6,6,1,gold,wood,1);
          glow(c,33*s,-2,11,"#ffe783dc");
        }
        return;
      }
      house(-19,4,.98);
      house(13,-1,1.12,1);
      for(let i=0;i<15;i++){
        const a=i*2.82/14+.2;
        oval(c,38*cos(a),11+14*sin(a),5+rnd()*2,3+rnd()*2,rock);
        oval(c,38*cos(a),9+14*sin(a),4.5,2,"#fffdfa");
      }
      motions.push((d,t)=>{
        for(let i=0;i<4;i++) {
          const x=i*10-17;
          d.save();d.globalAlpha=.65+.22*sin(t*2+i);
          path(d,[[x,16],[x+11,6,x-9,6,x+5*sin(t+i),-10]],null,"#fff9f0",3);
          d.restore();
        }
      });
    }
    function astronomy(orbit) {
      stoneBase();
      if(orbit) {
        path(c,[[-17,20],[0,0],[17,20]],gold,ink,2);
        oval(c,0,-9,34,34,"#242c6f",gold,2.2);
        for(let i=0;i<24;i++) {
          const a=i*tau/24;
          line(c,cos(a)*30,-9+sin(a)*30,cos(a)*33,-9+sin(a)*33,cream,1.1);
        }
        for(let j=0;j<3;j++)oval(c,0,-9,28,11,null,"#f4cd86",1.3,j*tau/6);
        motions.push((d,t)=>{
          glow(d,0,-9,18,"#ffb327be");
          oval(d,0,-9,7.5,7.5,"#ffe37b");
          star(d,0,-9,10,ivory);
          for(let j=0;j<3;j++){
            d.save();d.translate(0,-9);d.rotate(j*tau/6);
            const a=t*(.81-.18*j)+j*4;
            oval(d,28*cos(a),11*sin(a),4,4,["#ff876d","#80ffd3","#91c7ff"][j],ink,1.2);
            d.restore();
          }
        });
      } else {
        rect(c,-24,-5,48,24,4,"#c58eaa",dark,1.3);
        for (let j=-19;j<22;j+=11) rect(c,j,2,6,12,3,pane,ink,1.2);
        oval(c,0,-9,27,21,radial(c,-10,-24,39,"#a6f7ff","#2477b2",ink),gold,2);
        rect(c,-30,-4,60,6,2,gold,dark,1);
        c.save();c.translate(0,-14);c.rotate(-.56);
        rect(c,-7,-5,39,10,2,wood,gold,2);
        rect(c,13,-7,26,14,2,"#5976a5",gold,2.2);
        rect(c,34,-10,6,20,1,gold,ink,1.4);
        c.restore();
        motions.push((d,t)=>star(d,34,-36,4+sin(t*2)*2,cream));
      }
    }
    function cetacean() {
      pool();
      motions.push((d,t)=>{
        d.save();d.translate(0,sin(t*1.7)*2);
        path(d,[[-33,4],[-37,-26,-1,-28,11,-9],[20,0,30,-6,30,-13],
          [25,-13,21,-17,19,-24],[26,-26,31,-25,35,-20],[40,-28,48,-28,49,-26],
          [48,-19,43,-14,37,-13],[39,8,18,14,-3,14],[-21,15,-31,12,-33,4]],
          linear(d,-4,-23,-4,14,"#8bedfc","#3986cf","#21508c"),ink,1.6);
        path(d,[[-32,5],[-11,14,6,6,20,6],[5,16,-24,18,-32,5]],ivory);
        oval(d,-18,-3,3,3,ink); oval(d,-19,-4,.95,.95,white);
        oval(d,-18,2,3,1.6,"#ffaba3");
        path(d,[[-6,1],[13,-5,15,3,10,7]],"#265597");
        for(const s of [-1,1]){
          const a=cos(t*2.5)*3;
          path(d,[[-12,-21],[-12,-36+a,-12+12*s,-39+a,-12+14*s,-31+a]],null,"#dafffd",2.2);
          oval(d,-12+17*s,-25+a,1.7,2.4,white);
        }
        d.restore();
      });
    }
    function balloon() {
      shadow(6,24,15,3);
      motions.push((d,t)=>{
        d.save();d.translate(sin(.42*t)*4,sin(.86*t)*4);
        for(let s of [-1,1])line(d,11*s,1,5*s,16,wood,1.6);
        rect(d,-7,14,14,10,2,"#bc6932",dark,1.3);
        rect(d,-8,13,16,4,1,gold);
        for(const [r,col] of [[27,"#bc3153"],[22,cream],[16,coral],[7,gold]]){
          path(d,[[0,-44],[r*.96,-44,r*1.4,-19,r*.35,6],[-r*.35,6],[-r*1.4,-19,-r*.96,-44,0,-44]],col);
        }
        oval(d,-12,-32,8,3,"#fff7cb8c",null,1,-.63);
        rect(d,-9,4,18,5,1,wood);
        d.restore();
      });
    }
    function palms() {
      for(const s of [1,-1]) {
        c.save(); c.translate(s*10,17); c.scale(s,s===1 ? .79 : 1);
        path(c,[[0,3],[-5,-20,9,-34,15,-41],[0,-13,6,3]],"#c77236",wood,1);
        for(const side of [-1,1])for(const a of [-.64,-.02,.7]){
          c.save(); c.translate(12,-38); c.scale(side,1); c.rotate(a);
          path(c,[[0,0],[10,-12,26,-7,28,10],[19,4,3,4,0,0]],
            linear(c,13,-7,14,7,...leaf),"#166949",1);
          c.restore();
        }
        for(const X of [9,15])oval(c,X,-35,3.5,4,"#ad4b32",wood,1.3);
        c.restore();
      }
      path(c,[[-6,27],[6,6,22,8,36,24],[16,29]],"#fff6c0");
      path(c,[[-6,27],[3,11,16,10],[8,24]],coral);
    }
    function theatre() {
      stoneBase();
      rect(c,-31,-13,62,34,3,"#b63345",dark,1.5);
      for(const x of [-27,-19,15,23])rect(c,x,-11,4,31,1,cream);
      path(c,[[-33,-10],[0,-39],[33,-10]],roof[0],gold,2.4);
      rect(c,-10,0,20,21,7,ink,gold,1.5);
      path(c,[[-9,19],[-9,2],[1,2]],coral); path(c,[[9,19],[9,2],[-1,2]],coral);
      rect(c,-30,-16,60,14,4,"#7f3154",gold,1.5);
      star(c,0,-19,15,gold,5,.5,ivory,1.8);
      motions.push((d,t)=>{
        for(let i=-4;i<=4;i++)if(i)oval(d,6*i,-9,1.7,1.7,sin(t*3+i)>0?cream:gold);
      });
    }
    function crystals() {
      stoneBase();
      for(const s of [0,-1,1]) {
        c.save();c.translate(11*s,19); c.rotate(.38*s);if(s)c.scale(.75,.75);
        path(c,[[0,-65],[-12,-42],[-9,-4],[0,1],[10,-6],[13,-41]],linear(c,-8,-59,9,-6,white,"#4beeff","#6064c6"),"#5579b3",1.6);
        path(c,[[0,-65],[5,-42],[0,1],[-11,-42]],"#ffffffa0");
        path(c,[[-10,-42],[5,-42],[10,-6]],null,white,1.2);
        c.restore();
      }
      motions.push((d,t)=>{
        star(d,-5,-29,5+3*sin(t*2),white); star(d,22,-12,5-3*sin(t*2),white);
      });
    }
    function sail(d,x,y,s) {
      d.save();d.translate(x,y);d.scale(s,s);
      oval(d,0,20,34,5,"#11467655");
      path(d,[[-36,6],[35,6],[23,19,-16,22,-26,17]],cream,ink,1.7);
      path(d,[[-30,11],[28,11],[18,17,-16,22,-26,17]],coral);
      line(d,-5,7,-5,-42,wood,2);
      path(d,[[-3,-35],[7,-18,19,-4,30,1],[-4,2]],linear(d,-2,-12,23,-10,"#ffe2a8",white),wood,.9);
      path(d,[[-8,-29],[-27,-12,-31,0],[-9,0]],white,wood,.9);
      path(d,[[-29,-6],[-20,-16,-9,-17],[-9,-8]],"#63cbe0");
      path(d,[[-4,-43],[13,-39],[-4,-34]],coral);
      d.restore();
    }
    if(kind==="grove") {
      oval(c,0,15,43,17,"#8ff5f58c");
      oval(c,0,14,39,15,rock,cream,1.2);
      oval(c,0,10,38,15,grass[1],grass[0],2);
      tree(-13,10,32);tree(9,7,46,true);tree(22,16,23);
    } else if(kind==="sails") {
      oval(c,0,10,W*.86,19,"#60edfd27");
      for(let i=0;i<11;i++) {
        const X=(rnd()-.5)*W*1.6,Y=rnd()*31-5;
        line(c,X,Y,X+rnd()*12,Y,"#f3ffff88",1.1);
      }
      motions.push((d,t)=>{
        for(let n=0;n<5;n++) {
          const k=sin(n*2.6+t*1.2);
          oval(d,-W*.19+5*sin(.34*t)+k*3,25+n*2.5,23-3*n,1.4,n%2?"#ffe2b07a":"#bc234636");
        }
        sail(d,-W*.19+5*sin(.34*t),2+1.4*sin(1.68*t),1);
        sail(d,W*.38+3*sin(.32*t),15+1.5*cos(1.23*t),.57);
      });
    } else {
      shore();
      if(W>71)for(const s of [-1,1]){
        const far=W*.72*s;
        tree(far,-3,31+rnd()*10,s<0);
        if(W>92)house(s*W*.57,12,.85,s<0?1:0);
        else pine(far,10,23);
        tree(far+5*s,17,23,s>0);
        tree(far-5*s,21,18);
      }
      switch(kind) {
        case "beacon": beacon();break;
        case "wheel": carnival();break;
        case "village": house(-14,9,1.11);house(14,16,.9,1);flag(19,-12);break;
        case "clock": tower();break;
        case "wind": case "mill": mill(kind==="wind");break;
        case "spa": case "lake": spa(kind==="lake");break;
        case "observatory": case "orrery": astronomy(kind==="orrery");break;
        case "whale": cetacean();break;
        case "balloon": balloon();break;
        case "palms": palms();break;
        case "tree": tree(0,16,64,true);tree(-23,20,28);tree(27,11,33);break;
        case "theatre": theatre();break;
        case "ice": crystals();break;
      }
      if(!mini && !["whale","spa","lake"].includes(kind)){
        const X=Math.min(38,W*.68);
        tree(-X,18,25,board.id%2===0);tree(X,19,21,id%2===1);
        tree(X-8,24,13);
        if(W>65) {
          line(c,-X-8,19,-X-8,6,wood,1.4);
          rect(c,-X-11,2,6,7,1,gold,wood,1.2);
          if(dusk)glow(c,-X-8,6,12,"#fff7bdbb");
        }
      }
      if (night && !mini) {
        // Paired warm lights and their broken reflections on the lower quay.
        for (const side of [-1,1]) {
          const u=side*W*.57;
          line(c,u,31,u,20,ink,1.5);
          rect(c,u-2.6,15,5.2,7,1.5,gold,wood,1.2);
          glow(c,u,19,15,"#ffbc39bc");
          oval(c,u,19,1.6,2.7,white);
          for(let i=0;i<4;i++)oval(c,u+sin(i*8),41+i*2,4-i*.7,.75,"#ffe4918d");
        }
      }
    }
    c.restore();
    if(!motions.length)return null;
    return (d,t)=>{
      enter(d);
      for(const motion of motions)motion(d,t);
      d.restore();
    };
  }
  return {draw};
})();
