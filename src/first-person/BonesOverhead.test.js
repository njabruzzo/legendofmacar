'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function use(h,coarse){
  if(coarse)h.listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
  else h.listeners.keydown({key:'e',preventDefault(){}});
}
for(const coarse of [false,true]){
  for(const rear of [false,true])for(const [aim,pitch] of [
    ['overhead',1.05],['level',0],['downward',-.62]
  ])test('West Cut bones · '+aim+', touch='+coarse+', rear='+rear,async()=>{
    const h=await boot({coarse}),{game:g,elements,frame}=h;
    g.s.ix=g.rooms.findIndex(room=>room.id==='west-cut');
    g.openingView=false;
    g.behindMacar=rear;
    g.refresh();
    const pile=g.area.props.find(o=>o.name==='Bones');
    Object.assign(g.p,{x:pile.x,y:pile.y+1.6,yaw:0,pitch});
    assert.ok(g.world.free(g.p.x,g.p.y,.29));
    frame(100);
    const height=g.sightAt(1.6).height-g.area.z;
    if(aim==='overhead')assert.ok(height>pile.h+1);
    if(aim==='downward')assert.ok(height>=0&&height<=pile.h);
    const action=g.nearby()?.act,prompt=elements.prompt.innerHTML;
    if(aim!=='overhead'){
      assert.equal((prompt.match(/data-cmd="use"/g)||[]).length,1);
      assert.match(prompt,/aria-label="Examine bones"/);
      assert.equal(elements.reticle.className,'ready');
      assert.equal(prompt.includes('examine-bones'),!coarse,'Touch keeps the regular interaction button');
    }
    use(h,coarse);
    if(aim==='overhead'){
      assert.ok(!elements.modal.open,'Overhead aim opened the vault trail');
      assert.equal(action,undefined);
      assert.doesNotMatch(prompt,/Examine bones/);
    }else{
      assert.equal(action,'remains');
      assert.match(prompt,/Examine bones/);
      assert.ok(elements.modal.open);
      assert.equal(elements.modal.className,'remains');
    }
  });

  test('A missed bone pile cannot redirect Use to a live plate, touch='+coarse,async()=>{
    const h=await boot({coarse}),{game:g,elements,frame}=h;
    g.s.ix=10;
    g.passUnseen(10);
    g.refresh();
    const pile=g.area.props.find(o=>o.name==='Bones'),yaw=-3*Math.PI/8;
    Object.assign(g.p,{x:pile.x-1.5*Math.sin(yaw),y:pile.y+1.5*Math.cos(yaw),yaw,pitch:1.05});
    assert.ok(g.world.free(g.p.x,g.p.y,.32));
    g.p.yaw=yaw+.16;
    assert.equal(g.nearby()?.act,'trap');
    g.p.yaw=yaw;
    frame(100);
    const hp=g.s.party[0].hp;
    g.roll=()=>1;
    use(h,coarse);
    assert.ok(!g.floor.traps[10]);
    assert.equal(g.s.party[0].hp,hp);
    assert.ok(!elements.modal.open);
    assert.doesNotMatch(elements.prompt.innerHTML,/Disarm|Examine bones/);
  });
}
