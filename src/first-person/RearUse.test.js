'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const {fresh}=require('./Underworld.test');

for(const coarse of [false,true])for(const [floor,ix,x,y,pitch,act] of [
  [9,1,1.2,-1.4,-.2,'door'],
  [7,7,47.1,-4.71,-.08,'panel']
]){
  test('Looking across the room leaves the rear '+act+' alone, touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    const target=g.items.find(o=>o.ix===ix&&o.act===act);
    const prop=act==='door'?g.area.props.find(o=>o.name==='Barrel'):g.area.crystals[0];
    const face=o=>g.p.yaw=Math.atan2(o.x-x,y-o.y);
    Object.assign(g.p,{x,y,pitch});
    assert(g.world.free(x,y,.33));
    face(prop);
    assert(Math.cos(Math.atan2(target.x-x,y-target.y)-g.p.yaw)<-.95);
    assert(g.aimedDistantProp(prop,Infinity));
    if(act==='panel'){
      g.alert(ix);
      assert.equal(g.nearby()?.act,'panel');
      for(const m of g.floor.foes[ix])m.hp=0;
      g.cleanup();
    }
    const use=()=>{
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else{
        listeners.keydown({key:'e',preventDefault(){}});
        listeners.keyup({key:'e'});
      }
    };
    const xp=g.s.xp;
    face(target);frame(100);
    assert.equal(g.nearby()?.act,act);
    const prompt=elements.prompt.innerHTML;
    face(prop);frame(10);
    assert.equal(elements.prompt.innerHTML,prompt);
    use();frame(100);
    assert.equal(g.nearby(),null);
    use();frame(100);
    assert(!g.s.combat&&!g.floor.open[ix]&&!g.floor.searched.includes(ix));
    assert.equal(g.s.xp,xp);
    g.p.pitch=0;frame(100);
    assert.equal(g.nearby()?.act,act);
    g.p.pitch=pitch;face(target);frame(100);
    use();
    if(act==='door')assert(g.s.combat&&g.floor.foes[ix].some(m=>m.guard));
    else assert(g.floor.open[ix]&&g.s.xp===xp+120);
  });
}

for(const [floor,ix,x,y,index,expected] of [
  [7,7,49,-4.71,0,null],       // within the forward use cone
  [7,7,48.2,-4.71,0,null],     // beside the seal
  [6,3,15.1,-5.43,0,'panel'], // blocked crystal
  [6,6,52.97,29.7,1,'panel']  // deliberate seal aim
]){
  test('Seal and shard sightline on floor '+floor+' at '+x+', '+y,()=>{
    const g=fresh(482);
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    for(const m of g.floor.foes[ix]||[])m.hp=0;
    g.cleanup();
    const c=g.area.crystals[index];
    Object.assign(g.p,{x,y,pitch:-.08,yaw:Math.atan2(c.x-x,y-c.y)});
    assert(g.world.free(x,y,.29));
    assert.equal(g.nearby()?.act??null,expected);
    g.p.pitch=0;
    assert.equal(g.nearby()?.act,'panel');
  });
}

test('The chase camera can see the ruby behind Macar',()=>{
  const g=fresh(482);
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=1;
  Object.assign(g.p,{x:.65,y:-1.55,yaw:.5490251398,pitch:-.06});
  g.behindMacar=true;
  g.tick(.05,{sneak:true});
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby()?.act,'door');
  g.behindMacar=false;
  assert.equal(g.nearby(),null);
});

test('Reachable bones take priority over distant shards and the rear seal',()=>{
  const g=fresh(482);
  g.floor.lever=true;g.travel(2);
  g.s.ix=17;
  for(const m of g.floor.foes[17])m.hp=0;
  g.cleanup();
  const c=g.area.crystals[0];
  Object.assign(g.p,{x:47.1,y:84.71,pitch:-.13,yaw:Math.atan2(c.x-47.1,84.71-c.y)});
  assert.equal(g.nearby()?.act,'remains');
});

for(const part of ['shaft','fork']){
  test('Ruby Court · look toward the distant '+part+' and approach to sound it',async()=>{
    const {game:g,frame,listeners}=await boot();
    for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=1;
    const pillar=g.area.props.find(o=>o.name==='Column_Broken');
    const {bearing,forkAnchor}=require('./Underworld');
    const aim=part==='shaft'?pillar:forkAnchor(pillar);
    const look=(x,y,pitch)=>{
      Object.assign(g.p,{x,y,pitch});
      assert(g.world.free(x,y,.29));
      g.p.yaw=bearing(g.p,aim);
      frame(100);
    };
    const use=()=>{
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e'});
      frame(100);
    };
    look(14.22,31.05,0);
    assert.equal(g.nearby()?.act,'door');
    look(14.22,31.05,-.55);
    assert.equal(g.nearby()?.act,'door','below the base');
    const pitch=part==='shaft'?-.2:-.1;
    look(14.22,31.05,pitch);
    assert.equal(g.nearby(),null);
    use();
    assert(!g.s.combat&&!g.fx.stone);
    look(13.2,30.45,pitch);
    assert.equal(g.nearby()?.act,'stone');
    use();
    assert(g.fx.stone?.pillar&&!g.s.combat);
  });
}
