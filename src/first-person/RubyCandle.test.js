'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  async function rubyDen(){
    const {game:g,frame,listeners,elements}=await boot({coarse});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=4;
    const ruby=g.items.find(o=>o.ix===4&&o.act==='door');
    const candle=g.area.props.find(o=>o.name==='Candelabrum_tall');
    const x=.3,y=46.8,yaw=Math.atan2(candle.x-x,y-candle.y);
    Object.assign(g.p,{x,y,yaw,pitch:-.12});
    frame(100);
    assert(g.world.free(x,y,.33)&&g.world.clear(g.area,g.p,.33));
    assert.equal(Math.hypot(candle.x-x,candle.y-y).toFixed(2),'4.31');
    assert(g.sightsCandle(candle)&&!g.canReachProp(candle));
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else{
        listeners.keydown({key:'e',preventDefault(){}});
        listeners.keyup({key:'e'});
      }
      frame(100);
    }
    return {g,frame,use,ruby,candle,...elements};
  }

  test('Ruby Den · sighting distant flames leaves the ruby untouched, touch='+coarse,async()=>{
    const {g,frame,use,candle,hint,prompt,modal}=await rubyDen();
    use();
    assert(!g.s.combat,'Distant flames must not summon ruby guardians');
    assert(!modal.open&&!g.fx.candle);
    assert.equal(g.nearby(),null);
    assert.match(hint.innerHTML,/Move closer to read the flames/);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);

    const yaw=g.p.yaw;
    // A near miss stays inside the aim cone but clears the branches.
    g.p.yaw=yaw+.14;
    assert(g.aimedDistantProp(candle,6)&&!g.sightsCandle(candle));
    assert.equal(g.nearby()?.act,'door');
    g.p.yaw=yaw;
    Object.assign(g.p,{x:candle.x-2.3*Math.sin(yaw),y:candle.y+2.3*Math.cos(yaw)});
    frame(100);
    assert(g.world.free(g.p.x,g.p.y,.33)&&g.world.clear(g.area,g.p,.33));
    assert.match(prompt.innerHTML,/Read the flames/);
    use();
    assert(modal.open&&g.fx.candle&&!g.s.combat);
  });

  for(const level of [true,false])test('Ruby Den · '+(level?'level':'direct ruby')+' aim starts combat, touch='+coarse,async()=>{
    const {g,frame,use,ruby,prompt}=await rubyDen();
    if(level)g.p.pitch=0;
    else g.p.yaw=Math.atan2(ruby.x-g.p.x,g.p.y-ruby.y);
    frame(100);
    assert.equal(g.nearby()?.act,'door');
    assert.match(prompt.innerHTML,/Touch the ruby/);
    use();
    assert(g.s.combat&&g.floor.foes[4].some(m=>m.guard));
  });
}
