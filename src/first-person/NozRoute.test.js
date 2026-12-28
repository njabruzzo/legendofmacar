'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Pack guides the bronze tooth to a surveyed Camp until sale, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{modal}}=await boot({coarse});
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  function press(key,cmd){
    frame(100);
    if(coarse)return click(cmd);
    listeners.keydown({key,preventDefault(){}});
    listeners.keyup({key,preventDefault(){}});
  }
  function pack(){
    press('i','pack');
    assert(modal.open);
    return modal.innerHTML;
  }
  const face=t=>g.face(Math.atan2(t.x-g.p.x,g.p.y-t.y)-g.p.yaw);
  function walk(t,done=()=>Math.hypot(t.x-g.p.x,t.y-g.p.y)<.12){
    for(let i=0;i<420&&!done();i++){
      face(t);
      g.tick(1/60,{forward:1});
    }
    assert(done());
    face(t);
  }

  // Stage a cleared return route. Pick up the tooth and walk back to the trader.
  g.floor.lever=true;
  g.travel(2);
  const [camp,stairs,cross,hall,vault]=[5,6,22,23,24].map(ix=>g.world.areas[ix]);
  for(const m of g.mobs)if(m.ix===camp.ix||m.ix===hall.ix)m.hp=0;
  g.cleanup();
  g.floor.visited.push(hall.ix,vault.ix);
  g.s.ix=vault.ix;
  const tooth=g.items.find(o=>o.act==='bronze');
  Object.assign(g.p,{x:tooth.x,y:tooth.y+1.3,yaw:0,pitch:0});
  frame(100);
  press('e','use');
  assert(g.s.flags.bronze);
  const arg=String(camp.ix);
  const hidden=pack();
  assert.match(hidden,/Bronze tooth/);
  assert.match(hidden,/Trade with Noz · 50 gold/);
  assert.match(hidden,/hourglass for directions/);
  assert.doesNotMatch(hidden,/Mark Camp|Take the south exit|data-cmd="pin"/);
  click('pin',arg);
  assert(modal.open);
  assert.equal(g.floor.pin,undefined);
  click('close');

  g.floor.visited.push(camp.ix,cross.ix,stairs.ix);
  g.s.combat=true;
  assert.doesNotMatch(pack(),/data-cmd="pin"/);
  click('pin',arg);
  assert.equal(g.floor.pin,undefined);
  click('close');
  g.s.combat=null;
  const route=pack();
  assert.match(route,/data-cmd="pin" data-arg="5"[^>]*Mark Camp/);
  assert.match(route,/4 passages away · Take the south exit/);
  const detached={isConnected:false,dataset:{cmd:'pin',arg}};
  listeners.click({target:{closest:()=>detached},detail:1});
  assert(modal.open);
  assert.equal(g.floor.pin,undefined);
  click('pin',String(hall.ix));
  assert(modal.open);
  assert.equal(g.floor.pin,undefined);
  click('close');
  click('pin',arg);
  assert.equal(g.floor.pin,undefined);
  click('map');
  click('pin',String(stairs.ix));
  assert.equal(g.floor.pin,stairs.ix);
  assert.match(pack(),/Replace compass marker/);
  click('pin',arg);
  assert.equal(g.floor.pin,camp.ix);
  assert.equal(g.guide.ix,camp.ix);
  assert.doesNotMatch(pack(),/data-cmd="pin"/);
  click('pin',arg);
  assert.equal(g.floor.pin,camp.ix);
  click('close');

  walk({x:hall.x,y:g.p.y});
  walk(hall);
  walk(cross);
  walk(stairs);
  walk(camp,()=>g.s.ix===camp.ix);
  assert.equal(g.floor.pin,undefined);
  const local=pack();
  assert.match(local,/Talk to Noz · \d+ m south · ahead/);
  assert.doesNotMatch(local,/data-cmd="pin"/);
  click('pin',arg);
  assert(modal.open);
  click('close');
  const noz=g.items.find(o=>o.act==='noz');
  walk(noz,()=>Math.hypot(noz.x-g.p.x,noz.y-g.p.y)<1.45);
  press('e','use');
  assert.match(modal.innerHTML,/Sell bronze tooth · 50 gold/);
  const gold=g.s.bag.gp;
  click('trade','bronze');
  assert.equal(g.s.bag.gp,gold+50);
  assert.equal(g.s.flags.bronze,false);
  click('close');
  assert.doesNotMatch(pack(),/Bronze tooth|Talk to Noz|data-cmd="pin"/);
  click('pin',arg);
  assert(modal.open);
  assert.equal(g.floor.pin,undefined);
});


test('Pack distinguishes Camp guards from pursuit and points back from another floor',async()=>{
  const {game:g,listeners,elements:{modal}}=await boot();
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  function pack(){
    click('pack');
    const html=modal.innerHTML;
    click('close');
    return html;
  }
  g.s.flags.bronze=true;
  assert.match(pack(),/Descend to Floor II/);
  g.floor.lever=true;
  g.travel(2);
  const camp=g.rooms.find(r=>r.action==='noz');
  g.s.ix=camp.ix;
  g.floor.visited.push(camp.ix);
  g.refresh();
  g.s.combat=true;
  assert.match(pack(),/Clear the hall first/);
  for(const m of g.floor.foes[camp.ix])m.hp=0;
  g.floor.cleared.push(camp.ix);
  g.mobs.find(m=>m.hp>0).mode='chase';
  assert.match(pack(),/Lose your pursuers first/);
  g.s.combat=null;
  g.floor.lever=true;
  g.travel(3);
  const away=pack();
  assert.match(away,/arrival lift to Floor II/);
  assert.doesNotMatch(away,/data-cmd="pin"/);
});
