"use strict";

// The diorama has its own artwork. Rasterize each figure once, at a resolution
// high enough for the largest portrait, and reuse it for movement and menus.
const Figurines = (() => {
  const {tau,rect,oval,path,line,star,linear,radial,surface} = Atelier;
  const edge="#273150", ivory="#fff7df", white="#ffffff";
  const trims = [
    ["#ff8670","#df403a","#a0203e"], ["#72d7ff","#2782e6","#20439a"],
    ["#74e9af","#15a875","#126062"], ["#e6adff","#a262df","#56369b"],
    ["#ffe76e","#ffac33","#b84b20"], ["#7bf6e4","#22c4b9","#126d81"],
    ["#ffb9de","#f4649b","#b8306b"], ["#f8ca87","#bb7742","#653952"]
  ];
  const fur = [
    ["#ffffff","#fffdf5","#c0d7ee"],["#ffce8b","#ce7944","#844335"],
    ["#fffef5","#ffe7dc","#e7a2ac"],["#ffdd69","#ff9b2f","#ce4727"]
  ];
  const cache=new Map();
  function stamp(key, resolution, paint) {
    if (!cache.has(key)) {
      const a=surface(resolution);
      const c=a.getContext("2d");
      c.scale(resolution/100,resolution/100);
      paint(c);
      cache.set(key,a);
    }
    return cache.get(key);
  }
  function put(c,image,x,y,s) {
    if (!image || s<=0) return;
    c.drawImage(image,x-s/2,y-s/2,s,s);
  }
  function brass(c,y=0,h=100) {
    return linear(c,18,y,40,y+h,"#fffbc2","#ffda53","#ec812b","#ffca52");
  }
  function jewel(c,x,y,r) {
    oval(c,x,y+.8,r,r,"#743a32");
    oval(c,x,y,r,r,radial(c,x-r*.33,y-r*.49,r*1.55,"#ffffdf","#ffcb44","#d76816"),"#954323",r*.14);
    oval(c,x-r*.27,y-r*.33,r*.32,r*.17,white,null,1,-.54);
  }
  function merchant(c,id,pose) {
    const [top,body,shade]=fur[id], [silk,scarf,knot]=trims[id];
    const cat=id===0, tanuki=id===1, rabbit=id===2, fox=id===3;
    const walking=pose===1, happy=pose===2;
    const coat=cat ? ["#64cbd0","#2b829a","#1d486b"] : trims[id];
    const furTone=radial(c,40,30,45,top,body,shade);
    // Tails, boots and a little double-breasted merchant's coat.
    if (cat) {
      path(c,[[64,85],[84,90,92,81,90,72],[88,65,96,63,96,72],[99,92,82,99,63,92]],furTone,edge,2.7);
      line(c,92,78,95,77,"#91b2d2",2.8);
    } else if (fox || tanuki) {
      path(c,[[64,79],[77,74,83,60,96,59],[98,86,87,97,65,91]],linear(c,77,63,86,93,top,body,shade),edge,2.5);
      if (fox) path(c,[[79,72],[86,64,92,62,95,61],[96,70,94,76,92,79],[89,73],[85,77],[85,71]],ivory);
      else {
        path(c,[[86,65],[90,62,95,61],[97,69,94,76],[89,68,86,65]],"#65333a");
        path(c,[[75,73],[80,70],[90,74,91,82],[87,87],[85,78,75,73]],"#65333a");
      }
    } else oval(c,75,82,9,8,ivory,edge,2);
    for(const s of [-1,1]){
      const y=walking && s<0?87:92;
      oval(c,50+s*13,y,10,5.5,"#70423e",edge,2.7);
      oval(c,50+s*14,y-2,5.5,1.7,"#d29162");
    }
    path(c,[[33,62],[67,62],[73,87],[66,92,57,92],[50,86],[43,92],[34,92,27,87]],
      linear(c,31,68,66,93,...coat),edge,2.8);
    path(c,[[43,69],[57,69],[54,88],[46,88]],ivory,"#683f40",1.2);
    for(const s of [-1,1]) {
      line(c,50+19*s,86,50+9*s,88,"#ffce65",2.1);
      jewel(c,50+10*s,81,2);
      c.save();
      c.translate(50+s*19,69);
      c.rotate(-s*(happy ? 2.03 : walking && s>0?1.17:.44));
      rect(c,-6,-4,13,19,6,coat[1],edge,2.5);
      rect(c,-6,8,13,5,2,"#ffce67",edge,1.4);
      oval(c,0,17,6.4,5.7,body,edge,2);
      c.restore();
    }
    // Silky scarf with two folds, visible even on a small pawn.
    path(c,[[36,67],[45,70],[35,87],[33,82],[25,83]],scarf,knot,2);
    path(c,[[27,61],[73,61],[71,73,52,77,30,72]],linear(c,26,65,70,73,knot,scarf,silk,knot),edge,2.4);
    line(c,36,70,46,73,silk,2);
    jewel(c,51,74,5);
    c.save();
    if (happy) c.translate(0,-2);
    if (walking) {c.translate(50,60);c.rotate(-.065);c.translate(-50,-60);}
    // Long ears, rounded raccoon ears, or pointed cat and fox ears.
    for(const s of [-1,1]){
      c.save(); c.translate(50,0); c.scale(s,1);
      if(rabbit) {
        c.save(); c.translate(16,28); c.rotate(.28);
        oval(c,0,-8,10,20,linear(c,-9,-16,10,-6,white,body,shade),edge,2.7);
        oval(c,0,-9,5.4,13,"#f2979d");
        oval(c,-1,-6,3.1,9,"#ffc0b5");
        c.restore();
      } else if(tanuki) {
        oval(c,29,24,12,13,body,edge,2.8);oval(c,29,24,7,8,"#693443");
      } else {
        const outer=fox?41:36;
        path(c,[[8,23],[outer-11,8,outer,5],[outer+3,18,35,43],[4,28]],
          linear(c,25,8,18,40,fox?edge:top,body,body),edge,2.8);
        path(c,[[17,24],[outer-5,12],[outer-3,24,32,33]],fox?"#88343b":"#f79696");
        path(c,[[25,24],[outer-7,17],[30,29]],"#ffc2a8");
        if (fox) path(c,[[30,12],[40,6],[41,19],[36,15],[33,17]],edge);
      }
      c.restore();
    }
    // The cheeks have a continuous silhouette with a light rim.
    path(c,[[16,33],[23,11,77,11,84,33],[90,43,92,52,86,59],[80,68,66,71,50,71],
      [34,71,20,68,14,59],[8,52,10,43,16,33]],furTone,edge,2.8);
    if(cat) {
      path(c,[[36,20],[39,18,45,18],[44,29,40,28],[39,24,36,20]],"#abc9dc");
      path(c,[[49,18],[57,18],[55,28,52,30],[49,28,49,18]],"#abc9dc");
      for(const s of [-1,1]) {
        line(c,50+34*s,40,50+29*s,42,"#9fbcd8",3);
        line(c,50+35*s,45,50+31*s,46,"#9fbcd8",2);
      }
    }
    if(fox) {
      path(c,[[10,46],[20,54,34,45,50,59],[66,45,80,54,90,46],[88,59,73,70,50,70],[27,70,12,59,10,46]],
        linear(c,50,50,50,70,"#fffdf5","#ffe8c3"));
      path(c,[[40,19],[50,26],[60,19],[52,31,50,32]],"#db6027");
    }
    if(tanuki) {
      for(const s of [-1,1])oval(c,50+18*s,46,14,12,"#673638",null,1,s*.34);
      path(c,[[11,29],[12,23,21,23],[25,4,35,4],[65,4],[75,5,79,23],[89,23,89,29],[70,36,30,36,11,29]],
        linear(c,31,5,40,32,silk,scarf,knot),edge,2.4);
      path(c,[[21,21],[37,25,62,25,79,21],[79,26],[62,30,38,30,21,26]],"#ffce67");
      line(c,30,13,33,10,"#c2f2ff",3);
      jewel(c,50,20,8);
      star(c,50,20,6,ivory);
    }
    if(rabbit) {
      for(const s of [-1,1])path(c,[[72,25],[72+s*15,10,72+s*18,20],[72+s*21,38,72+s*11,32],[72,28]],
        linear(c,65,17,65,32,silk,scarf,knot),edge,1.9);
      jewel(c,72,26,5);
    }
    // Muzzle, blush, glossy eyes and catchlights.
    oval(c,50,58,14,9.5,tanuki?"#ffdfa4":"#fff9ed");
    for(const s of [-1,1]) {
      const x=50+s*16, y=45;
      oval(c,50+s*25,55,6.1,3.6,tanuki?"#f79179":"#ff94968c",null,1,-s*.12);
      if(cat) {
        line(c,50+s*29,53,50+s*42,51,"#42506b",1.8);
        line(c,50+s*29,57,50+s*40,60,"#42506b",1.8);
      }
      if(happy) {
        path(c,[[x-6,y+3],[x,y-6,x+6,y+3]],null,"#231d38",3.8);
      } else {
        if(fox||rabbit)path(c,[[x+3*s,42],[x+9*s,38],[x+5*s,46]],edge);
        oval(c,x,y,6.5,8.2,linear(c,x,y-4,x,y+8,"#19172b","#212842",cat?"#1b96bd":"#9b493c"),"#1b2033",1.6);
        oval(c,x-2.2,y-3.6,2.65,2.9,white);
        oval(c,x+2.5,y+2.8,1.35,1.17,"#fffadf");
        if(!tanuki)path(c,[[x-4,34],[x,32,x+3,34]],null,fox?"#9f3e23":"#626279",1.6);
      }
    }
    path(c,[[46,52],[48,50,52,50,54,52],[52,56,50,56],[48,56,46,52]],cat||rabbit?"#bf5362":"#281b31");
    if(happy) {
      path(c,[[42,57],[50,59,58,57],[57,69,43,69,42,57]],"#773044",edge,1.8);
      oval(c,50,63,4.5,2,"#ff8788");
    } else {
      path(c,[[43,57],[47,62,50,56],[53,62,57,57]],null,"#502c3d",2.1);
    }
    c.restore();
  }
  function actor(c,id,x,y,size,pose=0) {
    put(c,stamp("actor"+id+":"+pose,256,d=>merchant(d,id,pose)),x,y,size);
  }

  function medal(c,id) {
    const pair=[["#ffce38","#e95518"],["#b493ff","#51429c"],["#9fe648","#04816b"],["#6de7ff","#2865cc"]][id];
    const [lit,deep]=pair;
    const ring=brass(c,5,90);
    if (id===0) {
      star(c,50,50,47,ring,10,.68,"#a24a1b",3);
      oval(c,50,50,31,31,"#ff9416","#aa481b",2);
      oval(c,50,50,25,25,radial(c,42,34,42,"#fffab0",lit,"#f58514"),ivory,3);
      oval(c,42,36,10,5,"#fffde3",null,1,-.48);
    } else if (id===1) {
      path(c,[[57,6],[21,20,32,72,76,67],[87,65,90,61],[76,100,26,102,11,66],[0,34,22,4,57,6]],
        linear(c,36,6,26,90,"#faf0ff",lit,deep),"#4b297d",3.5);
      path(c,[[39,15],[11,35,22,82,67,78]],null,"#fff4ff",4);
      star(c,66,36,25,ring,4,.43,"#a65c1c",3);
      star(c,66,36,13,white);
      star(c,85,11,7,deep);
    } else if (id===2) {
      path(c,[[18,79],[4,13,62,27,85,6],[100,65,64,100,18,79]],linear(c,46,15,64,87,lit,"#4fce65",deep),"#126654",4);
      path(c,[[11,92],[31,63,57,53,74,26]],null,"#11604a",7);
      path(c,[[15,86],[44,54,53,53,74,26]],null,"#f7ffb4",3.6);
      path(c,[[38,39],[35,52,39,62],[54,64,66,58]],null,"#f6ffb9",4);
      star(c,17,27,12,"#ffcf39",4,.3,"#b67613",1.5);
    } else {
      for(const [width,col] of [[11,"#2058ac"],[6,lit],[2,white]]) {
        for(let i=0;i<6;i++){
          c.save(); c.translate(50,50); c.rotate(i*tau/6);
          line(c,0,0,0,-43,col,width);
          path(c,[[-11,-33],[0,-23],[11,-33]],null,col,width*.86);
          c.restore();
        }
      }
      star(c,50,50,20,white,6,.68,deep,3);
      oval(c,50,50,6,6,lit);
    }
  }

  function coin(c,x,y,r) {
    oval(c,x,y+2,r,r,"#c56422",edge,2);
    oval(c,x,y,r,r,brass(c,y-r,r*2),"#994617",2);
    oval(c,x,y,r*.76,r*.76,"#f9a31c",ivory,2);
    star(c,x,y,r*.67,"#fff6a4",5,.54);
    oval(c,x-r*.45,y-r*.59,r*.34,r*.11,white,null,1,-.65);
  }

  function bank(c) {
    const brassTrim=brass(c,10,67);
    oval(c,50,36,31,27,radial(c,39,18,40,"#6ffaf2","#1bafd4","#133b75"),edge,3);
    path(c,[[33,33],[37,9,48,9],[49,32],[50,8,54,9],[65,18,68,32]],null,"#fff1a3",2);
    jewel(c,50,9,6);
    rect(c,14,42,72,43,4,"#254367",edge,3);
    rect(c,10,78,80,10,3,"#fbca74",edge,3);
    rect(c,4,87,92,8,3,ivory,edge,3);
    for(const x of [18,34,60,76]) {
      rect(c,x,43,8,34,1,linear(c,x,50,x+8,50,white,ivory,"#ba8f64"));
      rect(c,x-2,72,12,6,1,"#ffdb90","#9b6030",1.3);
      rect(c,x-2,46,12,6,1,brassTrim);
    }
    path(c,[[4,39],[50,16],[96,39],[96,46],[4,46]],brassTrim,edge,3.4);
    path(c,[[17,39],[50,23],[83,39]],"#224074");
    star(c,50,33,14,ivory,5,.55,"#e39a2f",2);
    line(c,8,42,92,42,"#fff2b4",2.3);
  }
  function exchange(c) {
    rect(c,9,12,82,67,8,linear(c,36,11,49,75,"#30568a","#18375f"),edge,3);
    rect(c,13,16,74,59,6,null,"#8bdef7",2);
    for(let i=0;i<3;i++) {
      let h=15+i*10;
      rect(c,22+i*17,67-h,11,h,2,linear(c,0,67-h,0,67,"#c6ffda","#24d3a3"));
    }
    path(c,[[17,49],[35,33],[48,39],[78,10]],null,edge,10);
    path(c,[[17,49],[35,33],[48,39],[78,10]],null,ivory,6);
    path(c,[[61,7],[85,4],[82,28]],"#fff4a9",edge,2);
    for(let y=87;y>=77;y-=6)rect(c,9,y,39,8,4,brass(c,y,9),"#ac5918",1.6);
    coin(c,72,71,23);
  }
  function chance(c) {
    c.save();c.translate(42,49);c.rotate(-.32);
    rect(c,-30,-39,60,78,8,"#e86371",edge,3);
    rect(c,-25,-34,50,68,5,null,ivory,2);
    c.restore();
    c.save();c.translate(56,51);c.rotate(.15);
    rect(c,-32,-41,64,82,8,brass(c,-42,70),edge,3);
    rect(c,-27,-36,54,72,6,linear(c,-26,-33,13,36,"#ba7ff0","#7037b6","#302771"),"#7e3973",2);
    for (const x of [-20,20]) for(const y of [-29,29]) star(c,x,y,4,"#ffdf77");
    const hook=[[-13,-12],[-11,-32,18,-28,13,-10],[11,-3,-1,-5,-1,7]];
    path(c,hook,null,"#412270",14);
    path(c,hook,null,"#fff5b6",9);
    oval(c,-1,21,6.2,6.2,"#ffef90","#452668",2.5);
    c.restore();
  }
  function festival(c) {
    for(let i=0;i<9;i++){
      const x=10+i*10,y=20+Math.abs(i-4)*3;
      line(c,50,63,x,y,i%2?"#b72944":"#ac581c",4);
      oval(c,x,y,4.2,4.2,i%2?"#ff6f62":"#ffca36","#89343b",1.7);
    }
    star(c,50,17,15,"#ffe470",5,.53,"#b36619",2.6);
    rect(c,15,48,70,41,4,"#64325a",edge,3);
    for (const x of [20,72])rect(c,x,49,8,31,1,"#ffc265");
    rect(c,10,75,80,16,3,"#fa5154",edge,3);
    rect(c,8,73,84,6,2,"#ffdb77",edge,1.6);
    path(c,[[6,51],[20,31],[80,31],[94,51],[94,57],[6,57]],ivory,edge,3);
    for(let i=0;i<7;i++){
      const color=i%2?ivory:"#ed3958",x=7+i*12.25;
      path(c,[[21+i*8.3,32],[29+i*8.3,32],[x+12,51],[x+12,65,x,56],[x,51]],color);
      oval(c,x+6,54,6,6,color);
    }
    jewel(c,50,72,11);
    star(c,50,72,8,white,5,.55);
  }
  function ticket(c) {
    c.save(); c.translate(50,50); c.rotate(-.25);
    rect(c,-44,-28,88,56,6,brass(c,-28,50),"#8e3949",3);
    rect(c,-38,-22,76,44,4,ivory,"#e46c45",3);
    star(c,-9,0,19,"#ffb82a",5,.54,"#e37420",2);
    for(let i=-18;i<=18;i+=9)line(c,20,i,20,i+3,"#ae5539",2.8);
    c.restore();
  }
  function shop(c,level,id) {
    const [light,roof,deep]=trims[id];
    const gold=brass(c,31,60);
    const glass=linear(c,13,36,74,79,"#a7f5ff","#437cab","#283b5c");
    const stone=linear(c,10,10,86,44,"#fffdf1","#ffedbf","#e6ad79");
    const dark="#393249";
    oval(c,51,91,45,6,"#37234440");
    if (level>=3) {
      const sky=level>=4, crown=level===7;
      const pane=[glass,"#2971aa","#493575","#10747c","#512e60"][level-3];
      for(const s of [-1,1]){
        const x=s<0?7:69, y=sky?31:44;
        rect(c,x,y,24,88-y,3,linear(c,x,y,x+22,y,light,roof,deep),edge,3);
        rect(c,x-2,y-2,28,7,2,gold,edge,1.9);
        if (level>=6) {
          path(c,[[x,y-2],[x+12,y-20],[x+24,y-2]],crown?gold:light,edge,2.6);
          jewel(c,x+12,y-19,3.2);
        }
        for(let i=y+10;i<71;i+=12)rect(c,x+5,i,12,6,1,level>4?"#ffe57a":ivory);
      }
      const y=sky?15:25;
      rect(c,25,y,50,87-y,5,stone,edge,3);
      rect(c,31,y+4,38,56,2,pane,edge,1.4);
      for(let j=0;j<4;j++)for(let i=0;i<3;i++){
        rect(c,34+11*i,y+8+j*10,7,6,1,level>=5?(j===i?light:"#ffdf84"):ivory);
      }
      if (sky) {
        rect(c,33,8,34,10,3,roof,edge,2.3);
        line(c,50,2,50,11,edge,3);
        if(level>=5)jewel(c,50,6,4);
      } else path(c,[[25,26],[38,10],[62,10],[75,26]],light,edge,3);
      rect(c,22,y-1,56,8,2,sky?gold:roof,edge,2.8);
      if (crown) {
        path(c,[[27,23],[22,4],[38,13],[50,2],[62,13],[78,4],[73,23]],gold,edge,2.7);
        oval(c,50,15,4,4,"#e52e5c",ivory,1.6);
      }
    } else {
      const y=level===0?30:21;
      const tall=level===2;
      rect(c,14,y,72,88-y,5,stone,dark,3.4);
      rect(c,65,y-17,13,19,2,deep,dark,2.5);
      rect(c,63,y-18,17,6,1,ivory,dark,2);
      path(c,[[7,y+11],[20,y-14],[80,y-14],[93,y+11]],linear(c,45,y-13,45,y+11,light,roof,deep),dark,3.4);
      line(c,23,y-10,75,y-10,"#fffdf48c",3.7);
      if (!level && id%3===1) {
        path(c,[[25,39],[25,25],[50,6],[75,25],[75,39]],stone,deep,2.5);
        path(c,[[21,26],[50,5],[79,26]],null,roof,6);
        oval(c,50,25,9,9,glass,dark,2);
        line(c,43,25,57,25,ivory,2);line(c,50,18,50,32,ivory,2);
      } else if (!level && id%3===2) {
        rect(c,16,13,68,22,5,deep,dark,2.6);
        rect(c,20,17,60,14,3,light);
        for(const x of [34,50,66])star(c,x,24,x===50?9:6,ivory,5,.5);
      }
      if(level>0) {
        path(c,[[33,y+10],[33,y-3],[50,y-17],[67,y-3],[67,y+10]],stone,dark,2.5);
        line(c,31,y-2,50,y-18,deep,4);line(c,50,y-18,69,y-2,deep,4);
        oval(c,50,y,6,6,tall?"#ffc53a":glass,dark,1.7);
        if(tall) {
          for(const x of [19,38,57])rect(c,x,34,14,13,2,glass,dark,1.5);
          rect(c,11,46,78,6,1,deep,dark,1.6);
        }
      }
    }
    const row=level>=3?67:level===2?55:45;
    rect(c,11,61,78,27,3,stone,dark,2.5);
    for(const x of [17,63]){
      rect(c,x,62,20,19,2,glass,deep,2);
      line(c,x+10,63,x+10,80,ivory,2);
      line(c,x+4,70,x+8,66,"#ffffffbb",2);
      rect(c,x-2,80,24,5,2,roof);
    }
    rect(c,41,58,18,31,2,deep,dark,2);
    rect(c,45,63,10,13,1,"#ffd970");
    jewel(c,54,80,2.35);
    path(c,[[6,row+10],[14,row-5],[86,row-5],[94,row+10],[94,row+14],[6,row+14]],ivory,dark,3);
    for(let j=0;j<7;j++){
      const color=j%2?ivory:roof, a=14+j*72/7, b=7+j*86/7;
      path(c,[[a,row-4],[a+10.4,row-4],[b+12.5,row+10],[b,row+10]],color);
      oval(c,b+6.2,row+10,6.15,5.3,j%2?"#ffebb7":deep);
      oval(c,b+6.2,row+9,6.15,4.2,color);
    }
    rect(c,8,87,84,6,2,ivory,dark,2.7);
    if(level>0) {
      oval(c,50,row-1,11,11,gold,dark,2);
      star(c,50,row-1,8,deep,5,.5);
    }
  }
  const icons={bank,exchange,chance,festival,ticket,coins:c=>coin(c,50,50,43)};
  function icon(c,kind,x,y,size,variant=0,district=0) {
    const key=kind+"/"+variant+"/"+district;
    put(c,stamp(key,160,d=>{
      if(kind==="shop")shop(d,variant,district);
      else if(kind==="seal")medal(d,variant);
      else icons[kind]?.(d);
    }),x,y,size);
  }
  function die(c,id,x,y,size) {
    put(c,stamp("die"+id,128,d=>{
      d.translate(50,50); d.rotate(-.21);
      rect(d,-39,-33,78,75,16,"#a55b22",edge,4);
      rect(d,-39,-40,78,75,16,linear(d,-20,-32,14,31,"#1a95c0","#0d2148"),edge,4);
      rect(d,-35,-37,70,69,13,null,"#ffe59d",4);
      for(const p of Sprites.pips[id-1])oval(d,(p%3-1)*20,(Math.floor(p/3)-1)*20-3,7.8,7.8,id===1?"#ff4546":ivory);
    }),x,y,size);
  }
  return {actor,icon,die};
})();
