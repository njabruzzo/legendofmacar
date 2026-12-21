'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const act of ['tooth','ritual','smash']){
  test('At 2.55 m a visible barrel does not trigger '+act+' behind Macar',async()=>{
    const {game:g,frame,listeners,elements}=await boot();
    const n=act==='tooth'?2:10,ix=n===2?23:2;
    for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
    if(n===10){
      g.s.found.push('holy_hammer','holy_anvil');
      g.addGear('holy_hammer');
    }
    g.s.ix=ix;
    g.alert(ix);
    for(const m of g.floor.foes[ix])m.hp=0;
    g.cleanup();
    const rear=g.items.find(o=>o.ix===ix&&o.act===(n===2?'tooth':'ritual'));
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h>1);
    const yaw=Math.asin(.4);
    const pose=d=>Object.assign(g.p,{x:barrel.x-d*Math.sin(yaw),y:barrel.y+d*Math.cos(yaw),yaw,pitch:-.35});
    const faceRear=()=>{g.p.yaw=Math.atan2(rear.x-g.p.x,g.p.y-rear.y);};
    const use=()=>{frame(100);listeners.keydown({key:'e',preventDefault(){}});listeners.keyup({key:'e'});};
    pose(2.55);
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert(Math.hypot(g.p.x-rear.x,g.p.y-rear.y)<.96);
    faceRear();
    assert(Math.cos(g.p.yaw-yaw)<0);
    if(act==='smash')use();
    assert.equal(g.nearby()?.act,act);
    g.p.yaw=yaw+.2;
    assert.equal(g.nearby()?.act,act);
    g.p.yaw=yaw;
    assert(!g.canReachProp(barrel));
    const set=g.s.flags.set,gold=g.s.bag.gp,teeth=g.altarTeeth,xp=g.s.xp;
    use();
    assert.equal(g.s.bag.gp,gold);
    assert.equal(g.s.flags.set,set);
    assert.equal(g.altarTeeth,teeth);
    assert.equal(g.s.smashes,0);
    assert.equal(g.s.xp,xp);
    assert(!g.floor.searched.includes(ix));
    assert.match(elements.hint.innerHTML+' '+elements.prompt.innerHTML,/closer|approach/i);
    pose(2.35);
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert.equal(g.nearby()?.act,'barrel');
    use();
    assert(g.floor.searched.includes(ix));
    // Backing out of reach must not transfer Use to a quest behind Macar.
    pose(2.55);
    const afterSearch=g.s.bag.gp;
    use();
    assert.equal(g.s.bag.gp,afterSearch);
    assert.equal(g.s.flags.set,set);
    assert.equal(g.altarTeeth,teeth);
    assert.equal(g.s.smashes,0);

    assert.match(elements.hint.innerHTML,/Supplies already searched/i);
    if(n===2){
      g.p.yaw=yaw+.14;
      frame(80);
      assert.equal(elements.prompt.innerHTML,'');
      listeners.keydown({key:'ArrowRight',preventDefault(){}});
      frame(16);
      listeners.keyup({key:'ArrowRight'});
      assert.equal(g.nearby()?.act,'tooth');
      assert.match(elements.prompt.innerHTML,/Take the tooth/);
      assert.doesNotMatch(elements.hint.innerHTML,/already searched/i);
    }
    g.p.yaw=yaw+.2;
    assert.equal(g.nearby()?.act,act);
    pose(2.35);
    faceRear();
    assert.equal(g.nearby()?.act,act);
    use();
    if(n===2)assert(g.s.found.includes(g.data.quest.id));
    else assert.equal(g.altarTeeth,act==='smash'?6:7);
  });
}

for(const coarse of [false,true])test('First stride into tool reach replaces the hint with Search tools, touch='+coarse,async()=>{
  const {game:g,elements,listeners,frame}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
  g.s.ix=g.rooms.findIndex(room=>room.id==='burial');
  const {x,y}=g.area.tools;
  Object.assign(g.p,{x:x-2.41,y,yaw:Math.PI/2});
  assert(g.world.free(g.p.x,g.p.y,.29));
  frame(80);frame(80);
  assert.match(elements.hint.innerHTML,/Move closer to search tools/);
  assert.doesNotMatch(elements.prompt.innerHTML,/Search tools/);
  if(coarse){
    for(const [type,clientY] of [['pointerdown',280],['pointermove',230]]){
      listeners[type]({type,pointerId:1,pointerType:'touch',isPrimary:true,button:0,
        clientX:120,clientY,target:{closest:()=>null}});
    }
  }else listeners.keydown({key:'w',preventDefault(){}});
  frame(16);
  assert.equal(g.nearby()?.act,'tools');
  assert.match(elements.prompt.innerHTML,/Search tools/);
  assert.doesNotMatch(elements.hint.innerHTML,/Move closer/);
  assert(!g.floor.searched.includes(g.s.ix));
});

for(const coarse of [false,true])test('Drag across a spent barrel updates the tooth prompt both ways, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
  g.floor.lever=true;g.travel(2);
  g.s.ix=23;g.alert(23);
  for(const m of g.floor.foes[23])m.hp=0;
  g.cleanup();
  const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h>1),yaw=Math.asin(.4);
  Object.assign(g.p,{x:barrel.x-2.55*Math.sin(yaw),y:barrel.y+2.55*Math.cos(yaw),yaw:yaw+.12,pitch:-.35});
  g.floor.searched.push(23);
  frame(80);
  const drag=(type,clientX)=>listeners[type]({type,pointerId:3,pointerType:coarse?'touch':'mouse',
    isPrimary:true,button:0,buttons:1,clientX,clientY:180,target:{closest:()=>null}});
  assert.equal(elements.prompt.innerHTML,'');
  drag('pointerdown',600);
  drag('pointermove',600+(coarse?15:37));
  frame(16);
  assert.equal(g.nearby()?.act,'tooth');
  assert.match(elements.prompt.innerHTML,/Take the tooth/);
  assert.doesNotMatch(elements.hint.innerHTML,/already searched/i);
  drag('pointermove',600);
  frame(16);
  assert.equal(elements.prompt.innerHTML,'');
  assert.match(elements.hint.innerHTML,/Supplies already searched/i);
});

for(const [level,ix,act] of [[2,23,'tooth'],[8,3,'hammer']]){
  test('Aiming at a barrel leaves the '+act+' beside Macar until he turns',async()=>{
    const {game:g,frame,elements}=await boot();
    for(let i=2;i<=level;i++){g.floor.lever=true;g.travel(i);}
    g.s.ix=ix;
    g.alert(ix);
    for(const m of g.floor.foes[ix])m.hp=0;
    g.cleanup();
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h<=1);
    const yaw=5*Math.PI/24,x=barrel.x-2.35*Math.sin(yaw),y=barrel.y+2.35*Math.cos(yaw);
    Object.assign(g.p,{x,y,yaw:yaw+.2,pitch:-.35});
    assert(g.world.free(x,y,.29));
    const quest=g.nearby();
    assert.equal(quest?.act,act);
    const turn=Math.atan2(quest.x-x,y-quest.y);
    assert(Math.abs(turn-yaw)>.67&&Math.abs(turn-yaw)<Math.PI/2);
    g.p.yaw=yaw;
    frame(100);
    assert.equal(g.nearby()?.act,'barrel');
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    g.command('use');
    assert(g.floor.searched.includes(ix));
    const gold=g.s.bag.gp;
    g.command('use');
    frame(100);
    assert.equal(g.s.bag.gp,gold);
    assert(!g.s.found.includes(g.data.quest.id));
    assert.match(elements.hint.innerHTML,/Supplies already searched/);
    g.p.yaw=turn;
    assert.equal(g.nearby()?.act,act);
    g.command('use');
    assert(g.s.found.includes(g.data.quest.id));
    if(level===2)assert.equal(g.s.bag.gp,gold-1);
  });
}

for(const [level,ix,x,y,act,supply] of [
  [1,0,34.97,62.35,'talpor','barrel'],
  [6,9,52.45,16.02,'panel','tools']
]){
  test('Direct aim at '+supply+' keeps '+act+' to the side until Macar turns',async()=>{
    const {game:g,frame,elements}=await boot();
    for(let i=2;i<=level;i++){g.floor.lever=true;g.travel(i);}
    g.s.ix=ix;
    if(level===6){
      g.alert(ix);
      for(const m of g.floor.foes[ix])m.hp=0;
      g.cleanup();
    }
    Object.assign(g.p,{x,y,yaw:0,pitch:-.35});
    assert(g.world.free(x,y,.29));
    const side=g.items.find(o=>o.ix===ix&&o.act===act);
    const turn=Math.atan2(side.x-x,y-side.y);
    assert(Math.abs(turn)>.67&&Math.abs(turn)<Math.PI/2);
    frame(100);
    assert.equal(g.nearby()?.act,supply);
    g.command('use');
    assert(g.floor.searched.includes(ix));
    if(supply==='barrel'){
      g.command('use');
      frame(100);
      assert.equal(g.allies,0);
      assert.match(elements.hint.innerHTML,/Supplies already searched/);
    }else assert(!g.floor.open[ix]);
    g.p.yaw=turn;
    assert.equal(g.nearby()?.act,act);
    g.command('use');
    if(act==='talpor')assert.equal(g.allies,1);
    else assert(g.floor.open[ix]);
  });
}
