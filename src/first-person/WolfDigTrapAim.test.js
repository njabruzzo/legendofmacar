'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
for(const coarse of [false,true])for(const [act,x,y] of [['dig',-.45,19.25],['trap',1,17.57]]){
  test('Wolf Den deliberately aimed '+act+' wins, touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements,document}=await boot({coarse});
    for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
    const mound=g.items.find(i=>i.act==='dig'),ix=mound.ix;
    const plate=g.items.find(i=>i.act==='trap'&&i.ix===ix);
    g.s.ix=ix;g.alert(ix);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    const target=act==='dig'?mound:plate;
    const yaw=Math.atan2(target.x-x,y-target.y);
    Object.assign(g.p,{x,y,yaw,pitch:-.5});
    assert(g.world.free(x,y,.29)&&g.world.clear(g.p,target));
    assert(Math.hypot(plate.x-x,plate.y-y)>.68);
    assert((mound.x-x)*(plate.x-x)+(mound.y-y)*(plate.y-y)<0);
    frame(100);
    assert.equal(g.s.ix,ix);
    assert(!g.floor.traps[ix]&&!g.floor.dig);
    const prompt=elements.prompt.innerHTML;
    if(coarse){
      const button={dataset:{cmd:'use'},closest:()=>button};
      document.elementFromPoint=()=>button;
      const send=type=>listeners[type]({type,pointerType:'touch',pointerId:9,isPrimary:true,
        button:0,clientX:155,clientY:260,target:button,preventDefault(){}});
      send('pointerdown');
      assert(!g.floor.traps[ix]&&!g.floor.dig);
      send('pointerup');
    }else listeners.keydown({key:'e',preventDefault(){}});
    assert.equal(!!g.floor.traps[ix],act==='trap',prompt);
    assert.equal(g.floor.dig||0,act==='dig'?1:0,prompt);
    assert.match(prompt,act==='dig'?/Dig loose earth/:/Disarm the pressure plate/);
  });
}
test('Keep the nearby plate for guarded earth and imprecise aim',async()=>{
  const {game:g}=await boot();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const mound=g.items.find(i=>i.act==='dig'),ix=mound.ix;
  g.s.ix=ix;
  const x=-.45,y=19.25,yaw=Math.atan2(mound.x-x,y-mound.y);
  Object.assign(g.p,{x,y,yaw,pitch:-.5});
  assert(g.interactionGuarded('dig'));
  assert.equal(g.nearby()?.act,'trap');
  g.alert(ix);
  for(const foe of g.floor.foes[ix])foe.hp=0;
  g.cleanup();
  // Simulate a blocked line of sight only to the targeted mound.
  const clear=g.world.clear;
  g.world.clear=(p,item)=>item.act!=='dig'&&clear.call(g.world,p,item);
  assert.equal(g.nearby()?.act,'trap');
  g.world.clear=clear;
  // Off target, the nearer plate stays selected.
  g.p.yaw=yaw-.16;
  assert.equal(g.nearby()?.act,'trap');
  g.p.yaw=yaw-.14;
  assert.equal(g.nearby()?.act,'dig');
  // If both are ahead, retain the original distance and angle ranking.
  Object.assign(g.p,{x:-.75,y:19.175});
  g.p.yaw=Math.atan2(mound.x-g.p.x,g.p.y-mound.y);
  assert.equal(g.nearby()?.act,'trap');
});

for(const coarse of [false,true])test('Disarm stays available over guarded earth, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const mound=g.items.find(i=>i.act==='dig');
  g.s.ix=mound.ix;
  const plate=g.area.trap;
  Object.assign(g.p,{x:1.4,y:17.5,yaw:Math.atan2(plate.x-1.4,17.5-plate.y)});
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.world.clear(g.p,plate));
  assert(g.interactionGuarded('dig'));
  frame(70);
  assert.equal(g.nearby()?.act,'trap');
  assert.match(elements.prompt.innerHTML,/Disarm/);
  g.command('use');
  assert(g.floor.traps[mound.ix]);
  assert(!g.floor.dig);
});
