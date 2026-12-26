'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const floor of [2,4,8])for(const coarse of [false,true]){
  test('Face a crystal, then turn back to dig on floor '+floor+', touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const mound=g.items.find(item=>item.act==='dig');
    g.s.ix=mound.ix;
    const crystal=g.area.crystals[1],x=mound.x+.85,y=mound.y+.32;
    const bearing=target=>Math.atan2(target.x-x,y-target.y);
    const look=yaw=>{g.p.yaw=yaw;frame(100);};
    const tap=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const use=()=>coarse?tap('use'):listeners.keydown({key:'e',preventDefault(){}});
    Object.assign(g.p,{x,y,pitch:-.35});
    assert(g.world.free(x,y,.29));
    assert(Math.cos(bearing(mound)-bearing(crystal))<0);
    look(bearing(crystal));
    assert(g.canReachProp(crystal));
    assert(g.hostile(g.room));
    assert.match(elements.hint.innerHTML,/Guarded/);
    const before=g.floor.dig;
    g.command('use');
    assert.match(g.message,/guarded/);
    assert(!g.fx.stone);
    assert.equal(g.floor.dig,before);

    g.alert(mound.ix);
    for(const foe of g.floor.foes[mound.ix])foe.hp=0;
    g.cleanup();
    assert(!g.s.combat&&!g.hostile(g.room));
    look(bearing(crystal)+.2);
    assert.equal(g.nearby()?.act,'dig','Keep the nearby mound when looking off target');
    look(bearing(crystal));
    assert.equal(g.nearby()?.act,'stone');
    assert.match(elements.prompt.innerHTML,/Sound the stone/);
    use();
    assert(elements.modal.open);
    assert.match(elements.modal.innerHTML,/mound of loose earth/);
    assert.equal(g.floor.dig,before);

    if(coarse)tap('close');else use();
    assert(!elements.modal.open);
    look(bearing(mound));
    assert.match(elements.prompt.innerHTML,/Dig loose earth/);
    use();
    assert.equal(g.floor.dig,1);
  });
}

for(const floor of [2,4,8])for(const first of ['stone','dig']){
  test('Use refreshes a stale '+first+' prompt on floor '+floor,async()=>{
    const {game:g,frame,elements,listeners}=await boot();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const mound=g.items.find(item=>item.act==='dig');
    g.s.ix=mound.ix;
    g.alert(mound.ix);
    for(const foe of g.floor.foes[mound.ix])foe.hp=0;
    g.cleanup();
    Object.assign(g.p,{x:mound.x+.85,y:mound.y+.32,pitch:-.35});
    const aim=(act,ms)=>{
      const target=act==='dig'?mound:g.area.crystals[1];
      g.p.yaw=Math.atan2(target.x-g.p.x,g.p.y-target.y);
      frame(ms);
      assert.equal(g.nearby()?.act,act);
    };
    const use=()=>listeners.keydown({key:'e',preventDefault(){}});
    const next=first==='stone'?'dig':'stone';
    aim(first,100);
    const prompt=elements.prompt.innerHTML;
    aim(next,10);
    assert.equal(elements.prompt.innerHTML,prompt);
    use();
    assert(!g.floor.dig&&!elements.modal.open);
    assert.notEqual(elements.prompt.innerHTML,prompt);
    use();
    if(next==='dig')assert.equal(g.floor.dig,1);
    else assert.equal(elements.modal.className,'stone');
  });
}

test('A distant shard in the Broken Watch cannot excavate or loot the mound',async()=>{
  const {game:g,frame}=await boot();
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=6;
  const mound=g.items.find(o=>o.act==='dig'&&o.ix===6);
  const crystal=g.area.crystals[1];
  const look=(o,pitch=-.1)=>{
    g.p.yaw=Math.atan2(o.x-g.p.x,g.p.y-o.y);
    g.p.pitch=pitch;
    frame(100);
  };
  Object.assign(g.p,{x:15,y:18.8});
  assert(g.world.free(g.p.x,g.p.y,.29));
  look(crystal);
  assert.equal(g.nearby()?.act,'dig');
  g.alert(6);
  for(const foe of g.floor.foes[6])foe.hp=0;
  g.cleanup();
  const {gp,ironstone}=g.s.bag;
  for(let stage=0;stage<3;stage++){
    look(crystal,0);
    assert.equal(g.nearby()?.act,'dig');
    look(crystal);
    assert.equal(g.nearby(),null);
    g.command('use');
    assert.equal(g.floor.dig??0,stage);
    assert.equal(g.s.bag.gp,gp);
    assert.equal(g.s.bag.ironstone,ironstone);
    // From the north edge a low sightline to the same crystal crosses the lid.
    Object.assign(g.p,{x:14.9,y:16.5});
    g.p.yaw=Math.atan2(crystal.x-g.p.x,g.p.y-crystal.y);
    g.p.pitch=-.16;
    g.tick(.05,{sneak:true});
    assert.equal(g.nearby()?.act,'dig');
    Object.assign(g.p,{x:15,y:18.8});
    look(mound);
    assert.equal(g.nearby()?.act,'dig');
    g.command('use');
    assert.equal(g.floor.dig,stage+1);
  }
  assert.equal(g.s.bag.gp,gp+13);
  assert.equal(g.s.bag.ironstone,ironstone+1);
});
