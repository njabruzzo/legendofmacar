'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Arrival lift directions survive a West Rats pursuit, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{modal,notice}}=await boot({coarse});
  const click=(cmd,arg='')=>listeners.click({detail:1,target:{closest:()=>({dataset:{cmd,arg}})}});
  function press(cmd,key){
    frame(90);
    if(coarse)return click(cmd);
    listeners.keydown({key,preventDefault(){}});
    listeners.keyup({key,preventDefault(){}});
  }
  function routes(){
    press('map','m');
    assert(modal.open);
    const list=modal.innerHTML.match(/<details class="routes">([\s\S]*?)<\/details>/);
    assert(list);
    return list[1];
  }
  const face=t=>g.face(Math.atan2(t.x-g.p.x,g.p.y-t.y)-g.p.yaw);
  const distance=t=>Math.hypot(t.x-g.p.x,t.y-g.p.y);
  function run(t,done=()=>distance(t)<.12){
    for(let i=0;i<440&&!done();i++){
      face(t);
      g.tick(1/60,{forward:1,run:true});
    }
    assert(done());
    face(t);
  }

  // Only access to Floor II is staged. Movement starts on the landing.
  g.floor.lever=true;
  g.travel(2);
  const [landing,,,rats]=g.world.areas;
  const lift=g.items.find(o=>o.act==='return'&&o.ix===landing.ix);
  run(landing);
  run(rats,()=>g.s.ix===rats.ix&&!!g.s.combat);
  const remote=routes();
  assert.match(remote,/Mark Goblin Warrens · Arrival lift · 1 passage(?: away)? · Take the east exit/);
  assert.doesNotMatch(remote,/data-cmd="(?:go|use)"|Lose your pursuers first/);
  assert.equal(g.floor.pin,undefined);
  click('mapRoutePin','room-2-0');
  assert.equal(g.floor.pin,landing.ix);
  assert.equal(g.s.n,2);
  run(landing);
  assert.equal(g.floor.pin,undefined);
  run(lift,()=>distance(lift)<1.8);
  assert(g.s.combat);
  assert(g.mobs.some(m=>m.ix===rats.ix&&m.mode==='chase'));
  assert.equal(g.nearby()?.act,'return');
  assert(g.interactionGuarded('return'));
  const local=routes();
  assert.match(local,/Arrival lift · 2 m south · ahead · Lose your pursuers first/);
  assert.doesNotMatch(local,/Clear the hall|data-cmd="(?:mapRoutePin|go|use)"/);
  assert.equal(g.floor.pin,undefined);
  click('close');
  press('use','e');
  assert(!modal.open);
  assert.match(notice.innerHTML,/Lose your pursuers first/);
  assert.equal(g.s.n,2);
  assert(g.s.combat);

  // Keep the same position. Defeat the pursuers, then use the lift.
  for(let i=0;i<40*60&&g.s.combat&&!g.s.dead;i++){
    const foe=g.mobs.filter(m=>m.hp>0&&m.mode==='chase').sort((a,b)=>distance(a)-distance(b))[0];
    if(!foe)break;
    face(foe);
    if(g.s.focus&&!g.strikeDelay&&distance(foe)<7)g.command('power',0);
    g.tick(1/60,{attack:distance(foe)<2.6});
  }
  assert(!g.s.dead&&!g.s.combat);
  face(lift);
  const clear=routes();
  assert.match(clear,/Arrival lift · 2 m south · ahead/);
  assert.doesNotMatch(clear,/Lose your pursuers|Clear the hall/);
  assert.equal(g.floor.pin,undefined);
  click('close');
  press('use','e');
  assert.equal(modal.className,'travel');
  click('go','1');
  assert.equal(g.s.n,1);
});
