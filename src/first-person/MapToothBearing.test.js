'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

const hint=/Take the tooth|Altar guarded/;
for(const coarse of [false,true])for(let n=1;n<=7;n++){
  test('Map shows only the local electrum tooth, floor '+n+', touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    function map(){
      listeners.keydown({key:'m',code:'KeyM',preventDefault(){}});
      assert(elements.modal.open);
      const html=elements.modal.innerHTML;
      listeners.click({detail:0,target:{closest:()=>({dataset:{cmd:'close'}})}});
      return html;
    }
    for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
    const {ix,x,y}=g.items.find(o=>o.act===(n===1?'crown':'tooth'));
    if(n===2){
      const bronze=g.items.find(o=>o.act==='bronze');
      g.s.ix=bronze.ix;
      g.floor.visited.push(bronze.ix);
      assert.doesNotMatch(map(),/Pry out the bronze tooth|Take the tooth|Altar guarded/);
    }
    g.floor.visited.push(ix);
    assert.doesNotMatch(map(),hint);
    g.s.ix=ix;
    Object.assign(g.p,{x,y:y+1.6,yaw:0});
    g.alert(ix);
    const guarded=map();
    assert.doesNotMatch(guarded,/Take the tooth/);
    if(n===1)assert.doesNotMatch(guarded,hint);
    else assert.match(guarded,/Altar guarded · Clear the hall/);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    if(n===1){
      assert.doesNotMatch(map(),hint);
      assert.equal(g.nearby().label,'Examine the crown');
      g.command('use');
      assert.equal(g.fx.panel,'crown');
      g.command('crown',coarse?'wear':'break');
    }
    g.s.altar.push(g.data.quest.id);
    g.refresh();
    assert.doesNotMatch(map(),hint);
    g.s.altar.pop();
    g.refresh();
    g.p.yaw=Math.PI/2;
    assert.match(map(),/Take the tooth · 2 m north · left/);
    g.p.yaw=0;
    assert.equal(g.nearby().act,'tooth');
    const {xp,bag:{gp}}=g.s;
    g.command('use');
    g.command('use');
    assert.equal(g.s.xp,xp+500);
    assert.equal(g.s.bag.gp,Math.max(0,gp-1));
    assert(g.s.found.includes(g.data.quest.id));
    assert.doesNotMatch(map(),hint);
  });
}
