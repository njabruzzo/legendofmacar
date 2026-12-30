'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const rear of [false,true]){
  const cases=[['overhead',1.6,1.05],['level',1.6,0],['flame',1.6,rear?.16:Math.atan2(.49,1.6)]];
  // A steep look can still hit the upper part of the centre flame up close.
  if(!rear)cases.push(['close flame',.56,Math.atan2(.59,.56)]);
  for(const [aim,range,pitch] of cases)test('Lantern Bridge candle · '+aim+', touch='+coarse+', rear='+rear,async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    g.s.ix=g.rooms.findIndex(room=>room.id==='north-cut');
    g.openingView=false;
    g.behindMacar=rear;
    g.refresh();
    const stand=g.area.props.find(o=>o.name==='Candelabrum_tall');
    Object.assign(g.p,{x:stand.x,y:stand.y+range,yaw:0,pitch});
    assert.ok(g.world.free(g.p.x,g.p.y,.29));
    frame(100);
    assert.ok(g.canReachProp(stand));
    const z=g.sightAt(range).height-g.area.z;
    if(aim==='overhead')assert.ok(z>stand.h+1);
    if(aim.includes('flame'))assert.ok(Math.abs(z-(stand.h+.05))<.12);
    if(aim==='close flame')assert.ok(g.p.pitch>Math.PI/4);
    const action=g.nearby()?.act,html=elements.prompt.innerHTML;
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else listeners.keydown({key:'e',preventDefault(){}});
    if(aim==='overhead'){
      assert.ok(!elements.modal.open,'Looking above the flames opened the candle clue');
      assert.notEqual(action,'candle');
      assert.doesNotMatch(html,/Read the flames/);
    }else{
      assert.equal(action,'candle');
      assert.match(html,/Read the flames/);
      assert.ok(elements.modal.open);
      assert.equal(elements.modal.className,'candle');
    }
  });
}

test('Lantern Bridge drops the distant hint above the stand and restores it at level',async()=>{
  const {game:g,elements,frame}=await boot();
  g.s.ix=g.rooms.findIndex(room=>room.id==='north-cut');
  g.openingView=false;
  g.refresh();
  Object.assign(g.p,{x:29.22,y:30.78,yaw:0,pitch:1.05});
  assert(g.world.free(g.p.x,g.p.y,.29));
  frame(100);
  assert.equal(g.distantCandle(),false);
  assert.doesNotMatch(elements.hint.innerHTML,/Move closer to read the flames/);
  g.p.pitch=0;
  frame(100);
  assert(g.distantCandle());
  assert.match(elements.hint.innerHTML,/Move closer to read the flames/);
});

test('Missing the entrance candle overhead does not awaken Fendur by proximity',async()=>{
  const {game:g}=await boot();
  g.openingView=false;
  Object.assign(g.p,{x:29.22,y:61.38,yaw:0,pitch:1.05});
  const before=JSON.stringify(g.s);
  assert.equal(g.nearby(),null);
  g.command('use');
  assert.equal(g.fx.candle,undefined);
  assert.equal(g.allies,0);
  assert.equal(JSON.stringify(g.s),before);
  g.p.pitch=Math.PI/4;
  assert.equal(g.nearby()?.act,'candle');
});
