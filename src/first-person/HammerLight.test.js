'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Capture the shared geometry before rasterization, as in DigView.
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
  drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
let batches;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('Models');load('Stonework');
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();

test('The Holy Hammer brightens only when the Beholder Lair is clear and combat has ended',()=>{
  const g=fresh();
  for(let n=2;n<=8;n++){
    g.floor.guard=g.floor.lever=true;
    g.command('travel',n);
  }
  const site=g.items.find(a=>a.act==='hammer');
  g.s.ix=site.ix;
  Object.assign(g.p,{x:site.x,y:site.y+2,yaw:0,pitch:-.3});
  function sample(){
    // Isolate the relic from spell effects and other sources of glare.
    const items=g.items.filter(a=>a.act==='hammer');
    const view=Object.assign(Object.create(g),{items,mobs:[],corpses:[],shots:[],company:[],time:1,bob:0,pace:0});
    env.MacarView.render(view,true);
    return batches;
  }
  // Stonework packs position, UV, then RGB for each vertex.
  const brightness=({hammer})=>hammer[5]+hammer[6]+hammer[7];
  assert.ok(g.hostile(g.room)&&!g.s.combat);
  const guarded=sample();
  assert.ok(guarded.hammer&&!guarded.glare);
  g.floor.cleared.push(site.ix);
  const origin=g.s.ix;
  g.s.ix=0;
  assert(!sample().glare,'Living defenders keep the hammer dim when seen from another room');
  g.s.ix=origin;
  g.floor.cleared.pop();
  for(const foe of g.floor.foes[site.ix])foe.hp=0;
  g.cleanup();
  assert.ok(!g.hostile(g.room));
  // Pursuit from another room can still block a pickup in a cleared lair.
  g.s.combat={round:1};
  const pursued=sample();
  assert.ok(pursued.hammer&&!pursued.glare);
  g.s.combat=null;
  const ready=sample();
  assert.ok(ready.hammer&&ready.glare,'The available hammer has a glint');
  assert.ok(brightness(ready)>brightness(guarded));
  assert.ok(brightness(ready)>brightness(pursued));
  // At yaw zero the camera looks toward decreasing Y.
  assert.ok(ready.glare[1]>ready.hammer[1],'The glint catches the face of the hammer');
  assert.equal(g.nearby()?.act,'hammer');
  g.command('use');
  assert.ok(g.s.found.includes('holy_hammer'));
  const empty=sample();
  assert.ok(!empty.hammer&&!empty.glare,'Pickup removes the hammer and glint');
});

test('The Eye suppresses Shield Wall light without hiding spell or damage flashes',()=>{
  const g=fresh();
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const m=g.tyrant;
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x,y:m.y+5,yaw:0});
  g.alert(m.ix);
  g.timers.shield=2;
  const view=Object.assign(Object.create(g),{items:[],mobs:[],corpses:[],shots:[],company:[]});
  function flash(open,spell=0,hurt=0){
    g.eyeGaze.open=open;
    assert.equal(g.suppressed,open);
    Object.assign(g.timers,{spell,hurt});
    env.MacarView.render(view,true);
    assert.equal(el.className,hurt?'hurt':'magic');
    return el.style.opacity;
  }
  const glow=flash(false);
  assert(glow>0);
  assert.equal(flash(true),0);
  assert(flash(true,.3)>0);
  assert(flash(true,0,.1)>0);
  assert.equal(flash(false),glow);
  assert.equal(g.timers.shield,2);
});
