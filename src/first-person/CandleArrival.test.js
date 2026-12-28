'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const side of [0,1]){
  test('Candle trail points to the nearest shared rune until bowl '+side+' is used, touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements:{modal}}=await boot({coarse});
    const click=(cmd,arg='')=>listeners.click({detail:1,target:{closest:()=>({dataset:{cmd,arg}})}});
    function press(cmd,key){
      frame(100);
      if(coarse)return click(cmd);
      listeners.keydown({key,preventDefault(){}});
      listeners.keyup({key,preventDefault(){}});
    }
    function map(){
      click('map');
      assert(modal.open);
      const html=modal.innerHTML;
      click('close');
      return html;
    }
    const face=t=>g.face(Math.atan2(t.x-g.p.x,g.p.y-t.y)-g.p.yaw);
    function walk(t,done=()=>Math.hypot(t.x-g.p.x,t.y-g.p.y)<.1){
      for(let i=0;i<440&&!done();i++){
        face(t);
        g.tick(1/60,{forward:1});
      }
      assert(done());
      face(t);
      frame(100);
    }

    g.s.focus=2;
    const workshop=g.world.areas[6],stand=g.area.props.find(p=>p.name==='Candelabrum_tall');
    const bowls=workshop.props.filter(o=>o.brazier).sort((a,b)=>a.x-b.x);
    assert.equal(bowls.length,2);
    walk({x:stand.x,y:stand.y+1.6});
    face(stand);
    press('use','e');
    assert.match(modal.innerHTML,/Draw one rune from either brazier/);
    click('pin',String(workshop.ix));
    assert.equal(g.floor.pin,workshop.ix);
    assert(!g.floor.visited.includes(workshop.ix));
    assert.doesNotMatch(map(),/Brazier|One shared rune/i);

    walk({x:g.area.x,y:g.p.y});
    walk(g.world.areas[1]);
    walk(workshop,()=>g.s.ix===workshop.ix);
    assert.equal(g.floor.pin,undefined);
    const arrival=/Brazier · 7 m southeast · ahead right · One shared rune/;
    assert.match(map(),arrival);
    g.s.focus=3;
    assert.doesNotMatch(map(),/Brazier|One shared rune/i);
    g.s.focus=2;
    g.s.combat=true;
    assert.match(map(),arrival);
    g.s.combat=null;
    click('map');
    click('mapSearch','room-1-6');
    assert(g.floor.searched.includes(workshop.ix));
    assert.match(map(),arrival);

    const bowl=bowls[side];
    walk({x:bowl.x,y:workshop.y});
    walk(bowl,()=>Math.hypot(g.p.x-bowl.x,g.p.y-bowl.y)<1.45);
    assert.match(map(),/Brazier · 2 m south · ahead · One shared rune/);
    press('use','e');
    assert.equal(g.s.focus,3);
    assert.equal(g.floor.spentBraziers[workshop.ix],true);
    // Spending a rune again must not bring back the other bowl's hint.
    g.s.focus=2;
    assert.doesNotMatch(map(),/Brazier|One shared rune/i);
  });
}

test('Visiting the workshop without reading a candle does not reveal the rune',async()=>{
  const {game:g,listeners,elements:{modal}}=await boot();
  const room=g.world.areas[6];
  g.s.focus=2;
  g.s.ix=room.ix;
  g.floor.visited.push(room.ix);
  Object.assign(g.p,{x:room.x,y:room.y});
  g.refresh();
  listeners.click({detail:1,target:{closest:()=>({dataset:{cmd:'map'}})}});
  assert(modal.open);
  assert.doesNotMatch(modal.innerHTML,/Brazier|One shared rune/i);
});
