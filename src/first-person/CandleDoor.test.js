'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const floor of [8,10]){
  test('Floor '+floor+' · downward candle aim leaves the rear ruby untouched, level aim starts combat',async()=>{
    const {game:g,frame,listeners,elements}=await boot();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=g.rooms.findIndex(r=>r.action==='door');
    const ruby=g.items.find(o=>o.ix===g.s.ix&&o.act==='door');
    const candle=g.area.props.find(o=>o.name==='Candelabrum_tall');
    const yaw=-.15*Math.PI;
    const x=candle.x-3.15*Math.sin(yaw),y=candle.y+3.15*Math.cos(yaw);
    Object.assign(g.p,{x,y,yaw,pitch:-.28});
    frame(100);
    assert(g.world.free(x,y,.33)&&g.world.clear(g.area,g.p,.33));
    assert(Math.hypot(ruby.x-x,ruby.y-y)<.96);
    assert(Math.cos(Math.atan2(ruby.x-x,y-ruby.y)-yaw)<-.99);
    assert(g.distantCandle()&&g.sightsStone(candle,0,0,candle.h));
    function use(){
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e'});
    }
    use();
    assert.ok(!g.s.combat,'Reading the distant candle must not summon the ruby guardians');
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    assert.match(elements.hint.innerHTML,/Move closer to read the flames/);
    g.p.pitch=0;
    frame(100);
    assert.equal(g.nearby()?.act,'door');
    assert.match(elements.prompt.innerHTML,/Touch the ruby/);
    use();
    assert.ok(g.s.combat);
    assert.ok(g.floor.foes[g.s.ix].some(m=>m.guard));
  });
}
