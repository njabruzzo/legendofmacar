'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Dragon Lair · looking at the anvil keeps the secret behind Macar safe, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    const face=o=>g.p.yaw=Math.atan2(o.x-g.p.x,g.p.y-o.y);
    Object.assign(g.p,{x:32.27,y:-5.01,pitch:0});
    face(g.area.anchor);
    assert(g.hostile(g.room));
    assert.equal(g.nearby()?.act,'panel');
    g.passUnseen(3);
    g.refresh();
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(100);
    }
    for(const [act,x,y,label,reward] of [
      ['panel',32.27,-5.01,/Press the glowing seal/,120],
      ['vault',32,-6.1,/Loot the secret vault/,150]
    ]){
      Object.assign(g.p,{x,y});
      assert(g.world.free(x,y,.32));
      const secret=g.items.find(o=>o.ix===3&&o.act===act);
      face(secret);
      frame(100);
      assert.match(elements.prompt.innerHTML,label);
      const xp=g.s.xp;
      // Turn just before Use, while the previous button is still visible.
      face(g.area.anchor);
      assert.equal(g.distantLandmark(),'anvil');
      use();
      assert.equal(g.s.xp,xp);
      assert.equal(elements.prompt.innerHTML,'');
      assert.match(elements.hint.innerHTML,/Move closer to claim the Holy Anvil/);
      assert(!g.s.found.includes('holy_anvil'));
      face(secret);
      frame(100);
      use();
      for(let i=0;i<10;i++)frame(100);
      assert.equal(g.s.xp,xp+reward);
    }
    assert(g.floor.open[3]&&g.floor.vaults[3]);
  });
}

test('Sideways secrets stay available when the anvil is claimed or off target',async()=>{
  const {game:g}=await boot();
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  g.passUnseen(3);
  g.refresh();
  const mark=g.area.anchor;
  const face=o=>g.p.yaw=Math.atan2(o.x-g.p.x,g.p.y-o.y);
  for(const [act,x,y] of [['panel',31.22,-5.21],['vault',31.16,-6.245]]){
    Object.assign(g.p,{x,y,pitch:0});
    assert(g.world.free(x,y,.32));
    face(mark);
    assert.equal(g.distantLandmark(),'anvil');
    assert.equal(g.nearby(),null);
    g.p.yaw+=.16;
    assert.equal(g.nearby()?.act,act);
    if(act==='panel'){
      face(g.area.secret);
      g.command('use');
      for(let i=0;i<40;i++)g.tick(.025,{});
    }
  }
  Object.assign(g.p,{x:33.34,y:-4});
  face(mark);
  g.command('use');
  assert(g.s.found.includes('holy_anvil'));
  Object.assign(g.p,{x:31.16,y:-6.245});
  face(mark);
  assert.equal(g.nearby()?.act,'vault');
});
