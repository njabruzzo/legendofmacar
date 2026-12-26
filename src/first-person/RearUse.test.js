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

test('Throne Room · turning to the pillar protects every tooth through the last strike',()=>{
  const g=fresh(482);
  for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
  g.s.found.push('holy_hammer','holy_anvil');
  g.addGear('holy_hammer');
  g.s.ix=2;
  g.alert(2);
  const {bearing}=require('./Underworld');
  const pillar=g.area.props.find(o=>o.name==='Column_Broken');
  Object.assign(g.p,{x:16.5,y:-2.1,pitch:-.18});
  g.p.yaw=bearing(g.p,pillar);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert(g.interactionGuarded('ritual'));
  g.command('use');
  assert.match(g.message,/guarded/);
  for(const foe of g.floor.foes[2])foe.hp=0;
  g.cleanup();
  for(let stage=0;stage<=7;stage++){
    const act=stage?'smash':'ritual';
    g.p.yaw=bearing(g.p,pillar);
    g.p.pitch=0;
    assert.equal(g.nearby()?.act,act);
    g.p.pitch=-.18;
    const {xp,smashes,weapon,flags:{set}}=g.s;
    assert(g.aimedDistantProp(pillar,Infinity)&&g.sightsStone(pillar,0,0,pillar.h));
    g.command('use');
    g.p.y=-2.5;
    g.p.pitch=-.05;
    g.p.yaw=bearing(g.p,require('./Underworld').forkAnchor(pillar));
    g.command('use');
    Object.assign(g.p,{x:16.54,y:-1.7,pitch:-.06});
    g.p.yaw=bearing(g.p,pillar);
    g.behindMacar=true;
    g.tick(.05,{sneak:true});
    assert(g.rearViewClear(g.behindCamera()));
    assert.equal(g.nearby(),null);
    g.behindMacar=false;
    Object.assign(g.p,{x:16.5,y:-2.1,pitch:-.18});
    assert.equal(g.s.flags.set,set);
    assert.equal(g.s.smashes,smashes);
    assert.equal(g.s.weapon,weapon);
    assert.equal(g.s.xp,xp);
    assert(!g.s.won);
    g.p.yaw=bearing(g.p,g.area.anchor);
    assert.equal(g.nearby()?.act,act);
    g.command('use');
    assert(g.s.flags.set);
    assert.equal(g.s.smashes,stage);
    for(let i=0;i<90;i++)g.tick(1/60,{});
  }
  assert(g.s.won);
});

test('Ruby Watch · look at the distant candle without looting the vault behind Macar',()=>{
  const g=fresh(482);
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=5;
  for(const m of g.floor.foes[5]||[])m.hp=0;
  g.cleanup();
  g.floor.open[5]=true;
  g.refresh();
  const {bearing}=require('./Underworld');
  const candle=g.area.props.find(o=>o.name==='Candelabrum_tall');
  Object.assign(g.p,{x:0,y:9.9,pitch:0});
  g.p.yaw=bearing(g.p,candle);
  assert.equal(g.nearby()?.act,'vault');
  g.p.pitch=-.1;
  assert(g.distantCandle());
  const xp=g.s.xp,bag={...g.s.bag};
  g.command('use');
  assert(!g.floor.vaults[5]);
  assert.equal(g.s.xp,xp);
  assert.deepEqual(g.s.bag,bag);
  Object.assign(g.p,{x:-.3,y:10.215,pitch:-.06});
  g.p.yaw=bearing(g.p,candle);
  g.behindMacar=true;
  g.tick(.05,{});
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby(),null);
  g.behindMacar=false;
  g.p.yaw=0;
  g.command('use');
  assert(g.floor.vaults[5]);
  assert.equal(g.s.xp,xp+150);
});

test('Beholder Lair · sighting the pillar leaves the Holy Hammer on its stand',()=>{
  const g=fresh(482);
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  g.alert(3);
  const {bearing,forkAnchor}=require('./Underworld');
  const pillar=g.area.props.find(o=>o.name==='Column_Broken');
  Object.assign(g.p,{x:16.5,y:-2.1,pitch:-.18});
  g.p.yaw=bearing(g.p,pillar);
  assert(g.world.free(g.p.x,g.p.y,.33));
  g.command('use');
  assert.match(g.message,/guarded/);
  for(const foe of g.floor.foes[3])foe.hp=0;
  g.cleanup();
  for(const [target,pitch] of [[pillar,-.18],[forkAnchor(pillar),-.06]]){
    g.p.yaw=bearing(g.p,target);
    g.p.pitch=0;
    assert.equal(g.nearby()?.act,'hammer');
    g.p.pitch=pitch;
    g.command('use');
    assert(!g.s.found.includes('holy_hammer'));
    assert.equal(g.nearby(),null);
  }
  Object.assign(g.p,{x:16.54,y:-1.7,pitch:-.06});
  g.p.yaw=bearing(g.p,pillar);
  g.behindMacar=true;
  g.tick(.05,{sneak:true});
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby(),null);
  g.behindMacar=false;
  Object.assign(g.p,{x:16.5,y:-2.1,pitch:-.18});
  g.p.yaw=bearing(g.p,g.area.anchor);
  assert.equal(g.nearby()?.act,'hammer');
  g.command('use');
  assert(g.s.found.includes('holy_hammer'));
});

test('Stone Hall · looking down at the distant candle keeps the coin and tooth in place',()=>{
  const g=fresh(482);
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  g.alert(3);
  const {bearing}=require('./Underworld');
  const candle=g.area.props.find(o=>o.name==='Candelabrum_tall');
  Object.assign(g.p,{x:16.44,y:-2.4,pitch:-.14});
  g.p.yaw=bearing(g.p,candle);
  assert(g.world.free(g.p.x,g.p.y,.33));
  g.command('use');
  assert.match(g.message,/guarded/);
  for(const foe of g.floor.foes[3])foe.hp=0;
  g.cleanup();
  const {xp,bag:{gp}}=g.s,found=[...g.s.found];
  assert(gp>0&&g.distantCandle());
  g.p.pitch=0;
  assert.equal(g.nearby()?.act,'tooth');
  g.p.pitch=-.14;
  g.command('use');
  assert.equal(g.s.bag.gp,gp);
  assert.equal(g.s.xp,xp);
  assert.deepEqual(g.s.found,found);
  assert.equal(g.nearby(),null);
  g.p.yaw+=.13;
  assert.equal(g.nearby()?.act,'tooth');
  g.p.yaw=bearing(g.p,candle)+.127;
  g.p.pitch=-.021;
  assert.equal(g.nearby(),null);
  Object.assign(g.p,{x:16.9,y:-1.65,pitch:-.07});
  g.p.yaw=bearing(g.p,candle);
  g.behindMacar=true;
  g.tick(.05,{sneak:true});
  assert(g.rearViewClear(g.behindCamera()));
  assert.equal(g.nearby(),null);
  g.behindMacar=false;
  Object.assign(g.p,{x:16.44,y:-2.4,pitch:-.14});
  g.p.yaw=bearing(g.p,g.area.anchor);
  assert.equal(g.nearby()?.act,'tooth');
  g.command('use');
  assert.equal(g.s.bag.gp,gp-1);
  assert.equal(g.s.xp,xp+500);
  assert.equal(g.s.found.length,found.length+1);
});
