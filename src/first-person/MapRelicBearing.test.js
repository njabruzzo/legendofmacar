'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [level,act,name] of [[8,'hammer','Hammer'],[9,'anvil','Anvil']]){
  test('Map guides the Holy '+name+' after room arrival, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    function map(){
      listeners.keydown({key:'m',code:'KeyM',preventDefault(){}});
      assert(elements.modal.open);
      const html=elements.modal.innerHTML;
      listeners.click({detail:0,target:{closest:()=>({dataset:{cmd:'close'}})}});
      return html;
    }
    for(let n=2;n<=level;n++){g.floor.lever=true;g.travel(n);}
    const {ix,x,y}=g.items.find(o=>o.act===act);
    g.floor.visited.push(ix);
    g.command('pin',ix);
    assert.equal(g.floor.pin,ix);
    assert.doesNotMatch(map(),/Claim the Holy (Hammer|Anvil)|Relic guarded/);
    Object.assign(g.p,{x,y:y+1.7,yaw:0});
    g.walk(.03,{forward:1});
    assert.equal(g.floor.pin,undefined);
    assert.equal(g.s.ix,ix);
    g.alert(ix);
    const guarded=map();
    assert.match(guarded,/Relic guarded · Clear the hall/);
    assert.doesNotMatch(guarded,/Claim the Holy (Hammer|Anvil)/);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    g.command('search');
    Object.assign(g.p,{x:g.area.x,y:g.area.y,yaw:0});
    const clear=map();
    if(level===9)assert.match(clear,/Draught · North wall/);
    assert(clear.includes('Claim the Holy '+name+' · 3 m northeast · ahead right'));
    Object.assign(g.p,{x,y:y+1.6,yaw:0});
    assert.equal(g.nearby().act,act);
    g.command('use');
    g.command('use');
    assert.equal(g.s.found.filter(id=>id==='holy_'+act).length,1);
    assert.doesNotMatch(map(),/Claim the Holy (Hammer|Anvil)|Relic guarded/);
  });
}
