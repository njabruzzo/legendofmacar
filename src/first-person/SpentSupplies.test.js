'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function repeatAndTurnAway(g,frame,elements){
  const bag={...g.s.bag};
  g.command('use');
  const facing=g.message;
  assert.equal(g.fx.die,undefined);
  assert.deepEqual({...g.s.bag},bag);
  assert.equal(g.floor.searched.filter(ix=>ix===g.s.ix).length,1);
  g.p.yaw+=Math.PI;
  frame(100);
  assert.doesNotMatch(elements.hint.innerHTML,/already searched/);
  g.command('use');
  assert.equal(g.message,'Move closer and face the object.');
  assert.equal(facing,'Supplies already searched.');
}

for(const coarse of [false,true]){
  test('Both barrels show the shared search result only in reach and in view, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    const barrels=g.area.props.filter(prop=>prop.name==='Barrel');
    assert.equal(barrels.length,2);
    const face=barrel=>{
      Object.assign(g.p,{x:barrel.x-1.5,y:barrel.y,yaw:Math.PI/2});
      frame(100);
    };
    face(barrels[0]);
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    g.command('use');
    for(const barrel of barrels){
      face(barrel);
      assert.equal(elements.prompt.innerHTML,'');
      assert.equal(elements.hint.innerHTML,'Supplies already searched');
      repeatAndTurnAway(g,frame,elements);
    }
  });

  test('The Cave-In explains repeat use without labeling empty ground, touch='+coarse,async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    g.s.ix=g.rooms.findIndex(room=>room.id==='burial');
    g.s.steps=12;
    const tools=g.area.tools;
    Object.assign(g.p,{x:tools.x-1.5,y:tools.y,yaw:Math.PI/2});
    frame(100);
    assert.match(elements.prompt.innerHTML,/Search tools/);
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else listeners.keydown({key:'e',preventDefault(){}});
    frame(100);
    assert(g.floor.searched.includes(g.s.ix));
    assert(g.canReachProp(tools));
    assert.equal(elements.prompt.innerHTML,'');
    const facing=elements.hint.innerHTML;
    repeatAndTurnAway(g,frame,elements);
    assert(!g.canReachProp(tools));
    assert.doesNotMatch(facing,/already searched/);
  });

  test('The King’s Stair seal takes priority over searched tools, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.s.ix=g.rooms.findIndex(room=>room.id==='stair-chamber');
    // The seal is close behind Macar at this spot from SupplyAim.
    const x=67.67,y=15.24,tools=g.area.tools;
    Object.assign(g.p,{x,y,pitch:-.65,yaw:Math.atan2(tools.x-x,y-tools.y)});
    frame(100);
    assert.equal(g.nearby()?.act,'tools');
    g.command('use');
    frame(100);
    assert(g.floor.searched.includes(g.s.ix));
    assert(g.canReachProp(tools));
    assert.equal(g.nearby()?.act,'panel');
    assert.match(elements.prompt.innerHTML,/Press the glowing seal/);
    assert.doesNotMatch(elements.hint.innerHTML,/already searched/);
  });
}

test('A distant brother takes priority over searched barrels on Use',async()=>{
  const {game:g,elements,frame}=await boot();
  g.floor.searched.push(g.s.ix);
  Object.assign(g.p,{x:36.08,y:59.06,yaw:-2.03});
  frame(10);
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert(g.spentSupplyInReach());
  let brother;
  assert.equal(g.nearby(target=>{brother=target;}),null);
  assert.equal(brother.act,'fendur');
  assert.match(elements.hint.innerHTML,/Move closer to Fendur/);
  g.command('use');
  assert.doesNotMatch(g.message,/already searched/i);
});

test('An approach prompt takes priority over searched tools on Use',async()=>{
  const {game:g,elements,frame}=await boot();
  g.s.ix=7;
  g.floor.searched.push(g.s.ix);
  Object.assign(g.p,{x:52.5,y:13.13,yaw:-2.36});
  frame(10);
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert(g.spentSupplyInReach());
  assert.equal(g.nearby(),null);
  assert.equal(g.approach()?.name,'Bluff the sentry');
  assert.match(elements.prompt.innerHTML,/Bluff the sentry/);
  g.command('use');
  assert.doesNotMatch(g.message,/already searched/i);
});

for(const coarse of [false,true])for(const state of ['Runes full','Supplies already searched']){
  test('Turning toward '+state+' retires stale reach advice, touch='+coarse,async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    const fire=state==='Runes full';
    if(fire){
      g.s.ix=g.rooms.findIndex(room=>room.id==='toy');
      g.s.focus=3;
    }else g.floor.searched.push(g.s.ix);
    const prop=g.area.props.find(p=>fire?p.brazier:p.name==='Barrel');
    const yaw=fire?0:.6;
    Object.assign(g.p,{x:prop.x-1.5*Math.sin(yaw),y:prop.y+1.5*Math.cos(yaw),yaw:yaw+Math.PI});
    assert(g.world.free(g.p.x,g.p.y,.29));
    frame(80);
    const use=()=>{
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e',preventDefault(){}});
    };
    use();
    assert.equal(elements.notice.hidden,false);
    assert.match(elements.notice.innerHTML,/Move closer and face the object/);
    g.p.yaw=yaw;
    frame(80);
    assert(elements.hint.innerHTML.includes(state));
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    assert.equal(elements.notice.hidden,true);
    use();
    assert.equal(elements.notice.hidden,false);
    assert(elements.notice.innerHTML.includes(state));
  });
}
