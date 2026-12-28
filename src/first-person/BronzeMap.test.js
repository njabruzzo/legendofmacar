'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Hourglass pin hands off to the bronze tooth until pickup, touch='+coarse,async()=>{
    const {game:g,frame,elements:{modal},listeners}=await boot({coarse});
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const map=()=>{
      click('map');
      assert(modal.open);
      const html=modal.innerHTML;
      click('close');
      return html;
    };
    g.floor.lever=true;
    g.travel(2);
    const hall=g.world.areas[g.goblinKing.ix],vault=g.rooms[hall.exits[0]];
    const camp=g.rooms.find(r=>r.action==='noz');
    assert.equal(vault.id,'hourglass-vault');
    for(const m of g.mobs)if(m.ix===hall.ix)m.hp=0;
    g.cleanup();
    g.s.ix=hall.ix;
    g.floor.visited.push(hall.ix);
    const mark=hall.hourglasses[0];
    Object.assign(g.p,{x:mark.x,y:mark.y+1.4,yaw:0,pitch:0});
    frame(100);
    assert.doesNotMatch(map(),/bronze tooth/i);
    if(coarse)click('use');else listeners.keydown({key:'e',preventDefault(){}});
    assert.match(modal.innerHTML,/bronze tooth/i);
    click('pin',String(vault.ix));
    assert.equal(g.floor.pin,vault.ix);
    assert.doesNotMatch(map(),/bronze tooth/i);

    function walk(x,y,done){
      for(let i=0;i<360&&!done();i++){
        g.face(Math.atan2(x-g.p.x,g.p.y-y)-g.p.yaw);
        g.tick(1/60,{forward:1});
      }
      assert(done());
    }
    const tooth=g.items.find(o=>o.act==='bronze');
    walk(hall.x,g.p.y,()=>Math.abs(g.p.x-hall.x)<.1);
    walk(hall.x,tooth.y,()=>g.s.ix===vault.ix);
    assert.equal(g.floor.pin,undefined);
    assert.match(map(),/Pry out the bronze tooth · 9 m north · ahead/);
    g.face(Math.PI/2);
    assert.match(map(),/Pry out the bronze tooth · 9 m north · left/);

    const pursuer=g.mobs.find(m=>m.hp>0&&m.ix!==vault.ix);
    const mode=pursuer.mode;
    g.s.combat=true;
    pursuer.mode='chase';
    const chased=map();
    assert.match(chased,/Bronze tooth · Lose your pursuers first/i);
    assert.doesNotMatch(chased,/Pry out the bronze tooth|data-cmd="mapSearch"/);
    pursuer.mode=mode;
    // An unresolved fight without an external pursuer keeps the guarded warning.
    assert.match(map(),/Bronze tooth guarded · Clear the hall/i);
    g.s.combat=null;
    assert.match(map(),/Pry out the bronze tooth/);
    click('map');
    click('mapSearch','room-2-'+vault.ix);
    assert(g.floor.searched.includes(vault.ix));
    assert.match(map(),/Pry out the bronze tooth/);
    walk(tooth.x,tooth.y,()=>Math.hypot(tooth.x-g.p.x,tooth.y-g.p.y)<1.4);
    g.face(Math.atan2(tooth.x-g.p.x,g.p.y-tooth.y)-g.p.yaw);
    g.command('use');
    assert(g.s.flags.bronze);
    assert.doesNotMatch(map(),/bronze tooth/i);

    // Only the trade setup jumps rooms. The arrival above uses the real passage.
    g.s.ix=camp.ix;
    for(const m of g.mobs)if(m.ix===camp.ix)m.hp=0;
    g.cleanup();
    const gold=g.s.bag.gp;
    g.command('trade','bronze');
    assert.equal(g.s.bag.gp,gold+50);
    assert.equal(g.s.flags.bronze,false);
    g.s.ix=vault.ix;
    g.refresh();
    assert.doesNotMatch(map(),/bronze tooth/i);
  });
}

