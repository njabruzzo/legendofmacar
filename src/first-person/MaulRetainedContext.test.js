'use strict';
const assert=require('node:assert/strict');
const Maul=require('./Maul');
function context(canvas){
  const gradient={addColorStop(){}};
  const noop=()=>{};
  return new Proxy({canvas,lost:false,draws:[],isContextLost(){return this.lost;},
    createLinearGradient(){return gradient;},
    drawImage(surface){this.draws.push(surface);}},
    {get(target,key){return key in target?target[key]:noop;}});
}
function document(){
  const surfaces=[];
  const doc={surfaces,createElement(){
    const surface={ownerDocument:doc,listeners:{},addEventListener(name,fn){this.listeners[name]=fn;}};
    const ink=context(surface);surface.getContext=()=>ink;surfaces.push(surface);return surface;
  }};
  return doc;
}
function target(doc){
  const canvas={ownerDocument:doc,width:1280,height:960};
  const ink=context(canvas);canvas.getContext=()=>ink;return {canvas,ink};
}
const a=document(),b=document(),first=target(a),second=target(b);
const draw=t=>Maul.draw(t.canvas,Maul.pose({quiet:true}));
draw(first);
assert.equal(a.surfaces.length,3,'One cached surface per invariant layer');
draw(first);
assert.equal(a.surfaces.length,3,'Same document reuses surfaces');
draw(second);
assert.equal(b.surfaces.length,3,'Different document gets its own surfaces');
assert(second.ink.draws.every(s=>s.ownerDocument===b),'No cross-document cached pixels');
const old=b.surfaces[0];
old.getContext('2d').lost=true;
draw(second);
assert.equal(b.surfaces.length,4,'Lost cache is rebuilt even before event delivery');
const active=b.surfaces.at(-1);
assert(second.ink.draws.includes(active));
old.listeners.contextlost();
draw(second);
assert.equal(b.surfaces.length,4,'Delayed event must not invalidate the replacement');
active.listeners.contextlost();
draw(second);
assert.equal(b.surfaces.length,5,'Current surface loss invalidates only its layer');
console.log('Maul backing layer ownership and context recovery passed');


// Context loss while populating a fresh layer must not submit its pixels.
// The affected layer draws directly on this frame and is retried on reuse.
const c=document(),third=target(c);
const create=c.createElement;
let loseFirst=true;
c.createElement=function(){
  const surface=create.call(this);
  if(loseFirst){
    loseFirst=false;
    const ink=surface.getContext('2d');
    ink.fill=function(){this.lost=true;};
  }
  return surface;
};
draw(third);
assert.equal(c.surfaces.length,3);
assert(!third.ink.draws.includes(c.surfaces[0]),'Lost surface must not be composited');
assert(third.ink.draws.includes(c.surfaces[1]));
assert(third.ink.draws.includes(c.surfaces[2]));
draw(third);
assert.equal(c.surfaces.length,4,'Only failed layer is recreated');
assert(third.ink.draws.includes(c.surfaces[3]));
assert(!third.ink.draws.includes(c.surfaces[0]));

// A failed target paint must be reported, not mistaken for cached artwork.
const d=document(),fourth=target(d);
fourth.ink.lost=true;
assert.equal(Maul.draw(fourth.canvas,Maul.pose()),false);
assert.equal(d.surfaces.length,0,'No backing artwork for a lost target');
fourth.ink.lost=false;
assert.equal(Maul.draw(fourth.canvas,Maul.pose()),true);
const savedFill=fourth.ink.fill;
fourth.ink.fill=function(){this.lost=true;};
assert.equal(Maul.draw(fourth.canvas,Maul.pose()),false,'Loss during painting is reported');
fourth.ink.fill=savedFill;fourth.ink.lost=false;
assert.equal(Maul.draw(fourth.canvas,Maul.pose()),true);
assert.equal(Maul.draw({getContext:()=>null},Maul.pose()),false);
