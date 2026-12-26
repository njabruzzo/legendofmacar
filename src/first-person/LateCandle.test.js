'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,act,x] of [
  [8,'hammer',16.69],
  [9,'anvil',32.69],
  [10,'ritual',16.69],
  [10,'smash',16.69]
]){
  async function hall(){
    const {game:g,frame,listeners,elements}=await boot();
    if(floor===10){
      g.s.found.push('holy_hammer','holy_anvil');
      g.addGear('holy_hammer');
    }
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const ix=floor===10?2:3;
    g.s.ix=ix;
    g.alert(ix);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    const candle=g.area.props.find(o=>o.name==='Candelabrum_tall');
    const item=g.items.find(o=>o.ix===ix&&o.act===(act==='smash'?'ritual':act));
    const y=-2.43;
    const bearing=o=>Math.atan2(o.x-x,y-o.y);
    const aim=(target,pitch)=>{
      Object.assign(g.p,{yaw:bearing(target),pitch});
      frame(100);
    };
    const use=()=>{
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e'});
    };
    Object.assign(g.p,{x,y});
    assert(g.world.free(x,y,.33));
    assert(Math.hypot(item.x-x,item.y-y)<.96);
    assert(Math.cos(bearing(candle)-bearing(item))<-.99);
    if(act==='smash'){
      aim(item,0);
      use();
      assert(g.s.flags.set);
    }
    const progress=()=>[...g.s.found,!!g.s.flags.set,g.s.smashes,g.altarTeeth,g.s.xp];
    const claim=()=>{
      assert.equal(g.nearby()?.act,act);
      assert.match(elements.prompt.innerHTML,/data-cmd="use"/);
      use();
      if(act==='smash')assert.equal(g.s.smashes,1);
      else if(act==='ritual')assert(g.s.flags.set);
      else assert(g.s.found.includes('holy_'+act));
    };
    return {g,aim,use,claim,candle,item,elements,progress};
  }

  test('Floor '+floor+' · sighting the distant candle protects '+act+' until a turn',async()=>{
    const {g,aim,use,claim,candle,item,elements,progress}=await hall();
    aim(candle,-.16);
    assert(g.distantCandle()&&!g.canReachProp(candle));
    assert(g.sightsStone(candle,0,0,candle.h));
    const before=progress();
    use();
    assert.deepEqual(progress(),before);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    assert.match(elements.hint.innerHTML,/Move closer to read the flames/);
    aim(item,-.16);
    claim();
  });

  test('Floor '+floor+' · level aim toward the distant candle retains '+act,async()=>{
    const {g,aim,claim,candle}=await hall();
    aim(candle,0);
    assert(g.distantCandle());
    claim();
  });

  test('Floor '+floor+' · aiming below the stand retains '+act,async()=>{
    const {g,aim,claim,candle}=await hall();
    aim(candle,-.5);
    assert(g.distantCandle());
    assert(!g.sightsStone(candle,0,0,candle.h));
    claim();
  });

  if(act!=='smash')for(const target of floor===8?['candle']:['candle','barrel']){
    test('Floor '+floor+' · restored guards keep the '+act+' warning when aiming at the '+target,async()=>{
      const {game:seed}=await boot();
      for(let n=2;n<=floor;n++){seed.floor.lever=true;seed.travel(n);}
      const ix=floor===10?2:3;
      seed.s.ix=ix;
      seed.floor.cleared.push(ix);
      const candle=target==='candle';
      const prop=candle?seed.area.props.find(o=>o.name==='Candelabrum_tall'):
        seed.area.props.filter(o=>o.name==='Barrel').at(-1);
      const px=candle?x:floor===9?33.723:17.723;
      const y=candle?-2.43:-1.176;
      const pitch=candle?-.16:floor===9?-.312:-.21;
      Object.assign(seed.p,{x:px,y,yaw:Math.atan2(prop.x-px,y-prop.y),pitch});
      assert(seed.aimedDistantProp(prop));
      if(!candle)assert(seed.aimedAtCask(prop,0));
      for(const bossAlive of [true,false]){
        if(!bossAlive){
          for(const foe of seed.floor.foes[ix])if(foe.boss)foe.hp=0;
          seed.cleanup();
        }
        const raw=JSON.stringify(seed.s);
        const {game:g,elements:{hint,prompt}}=await boot({localStorage:{
          getItem:key=>key==='legendofmacar.underworld.book1.v2'?raw:null,setItem(){}
        }});
        assert(!g.s.combat&&g.floor.cleared.includes(ix));
        assert.equal(g.floor.foes[ix].some(m=>m.boss&&m.hp>0),bossAlive);
        assert(g.floor.foes[ix].some(m=>!m.boss&&m.hp>0));
        assert(g.interactionGuarded(act));
        assert.match(hint.innerHTML,/guarded/i);
        assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
        g.command('use');
        assert.match(g.message,/guarded/i);
      }
    });
  }
}
