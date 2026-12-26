'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,x] of [[1,13,67.73913],[6,9,52.51913]]){
  for(const coarse of [false,true])test('Floor '+floor+' · aim at tools beside a seal, touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    if(g.hostile(g.room))g.passUnseen(ix);
    g.refresh();
    const press=key=>{
      listeners.keydown({key,preventDefault(){}});
      listeners.keyup({key});
      frame(100);
    };
    Object.assign(g.p,{x,y:16.60617,yaw:-.02330193,pitch:-.325485});
    frame(100);
    assert(g.world.free(x,g.p.y,.29));
    assert.equal(g.approach(),null);
    assert.equal(g.distantSupply(),'tools');
    const xp=g.s.xp;
    press('e');
    assert.equal(g.s.xp,xp);
    assert(!g.floor.open[ix]);
    assert.match(hint.innerHTML,/Move closer to search tools/);
    assert.doesNotMatch(prompt.innerHTML,/glowing seal/);
    for(const pitch of [0,-.06,-.75]){
      g.p.pitch=pitch;
      assert.equal(g.nearby()?.act,'panel');
    }
    g.p.pitch=-.325485;
    g.p.yaw-=.21;
    assert.equal(g.nearby()?.act,'panel');
    g.p.yaw+=.21;
    g.roll=()=>20;
    press('f');
    assert(g.floor.searched.includes(ix));
    assert(!g.floor.open[ix]);
    const seal=g.nearby();
    assert.equal(seal?.act,'panel');
    g.p.yaw=Math.atan2(seal.x-g.p.x,g.p.y-seal.y);
    frame(100);
    press('e');
    assert(g.floor.open[ix]);
    assert.equal(g.s.xp,xp+120);
  });
}

for(const [floor,ix,x,y,yaw,shortcut] of [
  [2,3,2.03,64.931,Math.PI/6,'dig'],
  [3,13,32.735,47.635,Math.PI/3,'forge'],
  [4,11,2.195,17.095,Math.PI/6,'dig'],
  [2,9,68.71,49.44,0,'panel'],
  [2,25,68.19,81.44,0,'panel'],
  [4,13,68.45,17.44,0,'panel']
])for(const coarse of [false,true]){
  test('Distant pick before '+shortcut+' on '+floor+'/'+ix+', touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    if(g.hostile(g.room)){
      g.alert(ix);
      for(const foe of g.floor.foes[ix])foe.hp=0;
      g.cleanup();
    }
    g.refresh();
    const use=()=>{
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
      else{
        listeners.keydown({key:'e',preventDefault(){}});
        listeners.keyup({key:'e'});
      }
      frame(80);
    };
    Object.assign(g.p,{x,y,yaw,pitch:0});
    assert(g.world.free(x,y,.29));
    for(const pitch of [0,-.06,-.75]){
      g.p.pitch=pitch;
      assert.equal(g.nearby()?.act,shortcut,'Keep the shortcut outside the painted pick');
    }
    g.p.pitch=-.255;
    frame(80);
    assert.equal(g.distantSupply(),'tools');
    assert.equal(g.nearby(),null);
    assert.match(hint.innerHTML,/Move closer to search tools/);
    const {xp}=g.s,{dig}=g.floor;
    use();
    assert.equal(g.floor.dig,dig);
    assert(!g.floor.open[ix]);
    assert.equal(g.s.xp,xp);
    assert(!g.floor.searched.includes(ix));
    assert.match(hint.innerHTML,/Move closer to search tools/);
    assert.doesNotMatch(prompt.innerHTML,/glowing seal|Dig loose earth/);

    const pick=g.area.tools;
    Object.assign(g.p,{x:pick.x-2*Math.sin(yaw),y:pick.y+2*Math.cos(yaw),pitch:-.51});
    assert(g.world.free(g.p.x,g.p.y,.29));
    frame(80);
    assert.match(prompt.innerHTML,/Search tools/);
    g.roll=()=>20;
    use();
    assert(g.floor.searched.includes(ix));
    assert.equal(g.floor.dig,dig);
    assert(!g.floor.open[ix]);
    Object.assign(g.p,{x,y,pitch:-.255});
    assert.equal(g.nearby()?.act,shortcut,'A searched pick no longer blocks the shortcut');
  });
}

for(const coarse of [false,true])for(const yaw of [-.16,.16]){
  test('Search the exposed '+(yaw<0?'timber':'pick handle')+' before the rear seal, touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements:{prompt}}=await boot({coarse});
    g.floor.lever=true;
    g.travel(2);
    const ix=9;
    g.s.ix=ix;
    g.refresh();
    Object.assign(g.p,{x:68.71,y:47.44});
    for(const [turn,pitch,expected] of [
      [.20,-.503,'panel'],[yaw,-.31,'panel'],[.20,-.46,'tools'],
      [.14,-.503,'tools'],[yaw,-.503,'tools']
    ]){
      Object.assign(g.p,{yaw:turn,pitch});
      assert.equal(g.nearby()?.act,expected,[turn,pitch].join(','));
    }
    frame(80);
    assert.match(prompt.innerHTML,/Search tools/);
    const xp=g.s.xp;
    g.roll=()=>20;
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else listeners.keydown({key:'e',preventDefault(){}});
    assert(g.floor.searched.includes(ix));
    g.s=JSON.parse(JSON.stringify(g.s));
    g.reload();
    assert(g.floor.searched.includes(ix));
    assert.equal(g.s.xp,xp);
    assert(!g.floor.open[ix]);
    assert.equal(g.nearby()?.act,'panel');
  });
}

test('A guarded rear seal keeps its warning at the pick edge',async()=>{
  const {game:g}=await boot();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=13;
  g.refresh();
  Object.assign(g.p,{x:68.45,y:15.44,yaw:.16,pitch:-.503});
  assert(g.interactionGuarded('panel'));
  assert(g.aimedAtPickEdge(g.area.tools));
  assert.equal(g.nearby()?.act,'panel');
  g.command('use');
  assert(!g.floor.searched.includes(13));
  assert(!g.floor.open[13]);
});
