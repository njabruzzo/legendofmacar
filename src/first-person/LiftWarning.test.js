'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

async function expedition(){
  const {game:g,elements,listeners}=await bootPlay();
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg:String(arg)}})},detail:0});
  function face(act){
    const item=g.items.find(i=>i.act===act);
    g.s.ix=item.ix;
    const yaw=Math.atan2(item.x-g.area.x,g.area.y-item.y);
    Object.assign(g.p,{x:item.x-1.2*Math.sin(yaw),y:item.y+1.2*Math.cos(yaw),yaw});
    assert.equal(g.nearby(),item);
    return item.label;
  }
  function use(act){
    face(act);
    click('use');
    return elements.modal.innerHTML;
  }
  return {g,face,use,click};
}

test('Sealed stairs explain their own gate before use, separate from the ruby lift',async()=>{
  const {g,face,use,click}=await expedition();
  for(let n=1;n<=9;n++){
    const requirement=n===1?'Throw the ruby lever':'Defeat the '+g.data.boss.name;
    g.floor.guard=true;
    g.floor.lever=n>1;
    g.refresh();
    assert.equal(face('stair'),'Stair sealed · '+requirement);
    click('use');
    assert.equal(g.message,requirement+' to open the stair.');
    assert.equal(g.fx.travel,undefined);
    if(n===1)use('lever');
    else {
      for(const m of g.mobs)m.hp=0;
      g.cleanup();
    }
    assert.equal(face('stair'),'Take the stairs');
    assert.match(use('stair'),/Descend/);
    click('go',n+1);
    assert.equal(g.s.n,n+1);
  }
  assert.ok(!g.items.some(i=>i.act==='stair'));
});

test('Leaving by arrival lift sends an unclaimed tooth away only on confirmed travel',async()=>{
  const {g,use,click}=await expedition();
  const warning=/The tooth left here will return to Grond’s altar/;
  g.floor.guard=true;
  g.refresh();
  use('lever');
  assert.match(use('lift'),warning);
  click('go',2);
  const id=g.data.quest.id;
  const lift=use('return');
  assert.match(lift,warning);
  assert.match(lift,/data-cmd="go" data-arg="2"[^>]* disabled/);
  click('close');
  assert.ok(!g.s.altar.includes(id));
  assert.match(use('return'),warning);
  click('go',1);
  assert.equal(g.s.n,1);
  assert.equal(g.s.altar.filter(t=>t===id).length,1);
  assert.doesNotMatch(use('lift'),warning);
  click('go',2);
  assert.ok(!g.items.some(i=>i.act==='tooth'));
  assert.doesNotMatch(use('return'),warning);
  click('close');

  g.floor.lever=true;
  g.command('travel',3);
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
  const claimed=g.data.quest.id;
  use('tooth');
  assert.ok(g.s.found.includes(claimed));
  assert.doesNotMatch(use('return'),warning);
  click('go',2);
  assert.ok(!g.s.altar.includes(claimed));
  assert.doesNotMatch(use('return'),warning);
  click('go',3);
  assert.equal(g.s.n,3,'Arrival lift can also return to a deeper visited floor');
});

test('Arrival lift lists only reached campaign floors and preserves unknown records',async()=>{
  const {g,use,click}=await expedition();
  g.floor.lever=true;
  g.travel(2);
  const extra=['0','03','11','future'];
  for(const key of extra)g.s.floors[key]=structuredClone(g.floor);
  const html=use('return');
  assert.deepEqual(Array.from(html.matchAll(/data-cmd="go" data-arg="([^"]+)"/g),m=>m[1]),['1','2']);
  assert.doesNotMatch(html,/undefined/);
  click('go',1);
  assert.equal(g.s.n,1);
  for(const key of extra)assert.ok(Object.hasOwn(g.s.floors,key));
});

test('Stale travel never sends an unclaimed tooth to the altar',async()=>{
  const {g,use,click}=await expedition();
  g.floor.guard=g.floor.lever=true;
  g.refresh();
  const first=g.data.quest.id;
  use('lift');
  click('close');
  click('go',2);
  assert.equal(g.s.n,1);
  assert.ok(!g.s.altar.includes(first));
  use('lift');
  click('go',2);
  const second=g.data.quest.id;
  g.floor.guard=g.floor.lever=true;
  g.refresh();
  use('return');
  click('go',3);
  assert.equal(g.s.n,2,'Arrival lift cannot visit a new floor');
  assert.ok(!g.s.altar.includes(second));
  click('close');
  use('lift');
  click('go',1);
  assert.equal(g.s.n,2,'Descend cannot accept an old arrival lift destination');
  click('go',3);
  assert.equal(g.s.n,3);
  assert.equal(g.s.altar.filter(id=>id===second).length,1);
});
