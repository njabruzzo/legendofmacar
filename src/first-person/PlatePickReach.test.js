'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,x,y,act,side='rear',pose] of [
  [2,17,48.4,76.75,'trap'],[2,21,48.89,34.946,'trap'],[4,7,16.89,2.946,'trap'],
  [2,17,47.8872,76.8629,'trap','side',[1.68545,-.20244]],
  [2,17,46.99225,76.52402,'trap','forward',[1.7276,-.16891]],
  [1,7,48,12.1,'panel'],[7,7,48,-4.16,'panel'],[9,5,16,-4.42,'panel']
]){
  const plate=act==='trap';
  for(const coarse of [false,true])test('Distant pick protects '+side+' '+act+' at '+floor+'/'+ix+', touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements:{hint,prompt,modal}}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    g.alert(ix);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    const p=g.p,pick=g.area.tools,target=plate?g.area.trap:g.area.secret;
    const bearing=o=>Math.atan2(o.x-x,y-o.y);
    // Hit the exposed timber a quarter metre left of the rubble's centre.
    const d=Math.hypot(pick.x-x,pick.y-y);
    const [yaw,pitch]=pose||[bearing(pick)+Math.asin(-.25/d),Math.atan2(-.96,Math.sqrt(d*d-.25*.25))];
    Object.assign(p,{x,y,yaw,pitch});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const press=key=>{
      listeners.keydown({key,preventDefault(){}});
      listeners.keyup({key});
    };
    function use(){
      if(!coarse)press('e');
      else if(prompt.innerHTML.includes('data-cmd="use"'))click('use');
      frame(100);
    }
    frame(100);frame(100);
    assert(g.world.free(x,y,.33));
    const diff=Math.acos(Math.cos(yaw-bearing(target)));
    assert(diff>.15);
    assert.equal(diff<.67?'forward':diff<=Math.PI/2?'side':'rear',side);
    assert(!g.aimedDistantProp(pick)&&g.aimedDistantProp(pick,6)&&g.aimedAtPickEdge(pick));
    const hp=g.s.party[0].hp,xp=g.s.xp;
    g.roll=()=>1;
    use();
    assert.equal(g.s.party[0].hp,hp);
    assert.equal(g.s.xp,xp);
    assert(!g.floor.open[ix]&&!g.floor.traps[ix]&&!g.floor.searched.includes(ix));
    assert.doesNotMatch(prompt.innerHTML,plate?/Disarm/:/Press the glowing seal/);
    assert.match(hint.innerHTML,/Move closer to search tools/);
    p.pitch=0;
    frame(100);
    assert.equal(g.nearby()?.act,act);
    p.pitch=-.07;
    frame(100);
    assert(!g.aimedAtPickEdge(pick));
    assert.equal(g.nearby()?.act,act);
    p.pitch=pitch;
    frame(100);
    assert.equal(g.nearby(),null);
    if(coarse){
      click('menu');
      assert.match(modal.innerHTML,/Search room/);
      click('search','room-'+floor+'-'+ix);
    }else press('f');
    frame(100);
    assert(g.floor.searched.includes(ix)&&!g.floor.traps[ix]);
    assert.equal(g.distantSupply(),null);
    assert.equal(g.nearby()?.act,act);
    p.yaw=bearing(target);
    frame(100);
    assert.match(prompt.innerHTML,plate?/Disarm/:/Press the glowing seal/);
    g.roll=()=>20;
    use();
    assert(plate?g.floor.traps[ix]:g.floor.open[ix]);
    assert.equal(g.s.xp,xp+(plate?90:120));
    assert.equal(g.s.party[0].hp,hp);
  });
}

test('North East Goblins · direct plate aim wins when the pick lines up beyond it',async()=>{
  const {game:g,frame,elements:{prompt}}=await boot();
  g.floor.lever=true;
  g.travel(2);
  const ix=g.s.ix=17;
  g.passUnseen(ix);
  g.refresh();
  const {trap,tools}=g.area;
  const {x,y,yaw}=Object.assign(g.p,{x:47.2,y:75.8,yaw:1.8629412,pitch:-.171052});
  frame(100);
  assert(g.world.free(x,y,.33)&&g.aimedAtPickEdge(tools)&&g.aimedDistantProp(tools,6));
  assert(Math.abs(yaw-Math.atan2(trap.x-x,y-trap.y))<.15);
  assert.match(prompt.innerHTML,/Disarm/);
  g.roll=()=>20;
  g.command('use');
  assert(g.floor.traps[ix]&&!g.floor.searched.includes(ix));
});
