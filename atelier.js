"use strict";

// Vector primitives shared by the small enamel pieces and the island scenery.
// All shapes are painted in local coordinates. No fonts or network assets.
const Atelier = (() => {
  const tau = 2*Math.PI;
  function gradient(g, stops) {
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
  }
  function linear(c,x,y,u,v,...colors) {
    return gradient(c.createLinearGradient(x,y,u,v),colors);
  }
  function radial(c,x,y,r,...colors) {
    return gradient(c.createRadialGradient(x,y,0,x,y,r),colors);
  }
  function finish(c,fill,edge,width) {
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (edge) {
      c.strokeStyle=edge;
      c.lineJoin=c.lineCap="round";
      c.lineWidth=width;
      c.stroke();
    }
  }
  function rect(c,x,y,w,h,r,fill,edge,width=1) {
    r=Math.min(r,w/2,h/2);
    if (!r && !edge) { c.fillStyle=fill; c.fillRect(x,y,w,h); return; }
    c.beginPath();
    c.moveTo(x+r,y);
    c.lineTo(x+w-r,y); c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r); c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h); c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y);
    c.closePath();
    finish(c,fill,edge,width);
  }
  function oval(c,x,y,rx,ry,fill,edge,width=1,angle=0) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,angle,0,tau);
    c.closePath();
    finish(c,fill,edge,width);
  }
  // A pair is a line end, four coordinates a quadratic, six a cubic.
  function path(c,points,fill,edge,width=1) {
    c.beginPath();
    c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++){
      const p=points[i];
      if(p.length===2)c.lineTo(...p);
      else if(p.length===4)c.quadraticCurveTo(...p);
      else c.bezierCurveTo(...p);
    }
    if(fill)c.closePath();
    finish(c,fill,edge,width);
  }
  function line(c,x,y,u,v,color,width=1) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
    finish(c,null,color,width);
  }
  function star(c,x,y,r,color,n=4,inner=.32,edge,width=1) {
    c.beginPath();
    for(let i=0;i<2*n;i++) {
      const theta=tau*i/(n*2), d=r*(i%2?inner:1);
      c.lineTo(x+Math.sin(theta)*d,y-Math.cos(theta)*d);
    }
    c.closePath();
    finish(c,color,edge,width);
  }
  function glow(c,x,y,r,color) {
    rect(c,x-r,y-r,2*r,2*r,0,radial(c,x,y,r,color,color.slice(0,7)+"00"));
  }
  function seed(value) {
    let s=value>>>0;
    return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  }
  function surface(w,h=w) {
    const canvas=document.createElement("canvas");
    canvas.width=w; canvas.height=h;
    return canvas;
  }
  return {tau,linear,radial,rect,oval,path,line,star,glow,seed,surface};
})();
