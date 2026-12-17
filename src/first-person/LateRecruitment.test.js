'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

// The ruby guardian is optional until the player touches the door.
// Macar can visit the chapel and collect its tooth before raising anyone.
for(const [progress,next] of [['tooth','door'],['lever','lever'],['returned','lift'],['fresh','crown']]){
  test('The fourth awakening follows the active quest after '+progress,async()=>{
    const {game:g,elements,listeners,frame}=await bootPlay();
    function use(action){
      const item=g.items.find(o=>o.act===action);
      assert.ok(item,action);
      g.s.ix=item.ix;
      Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
      assert.equal(g.nearby(),item);
      g.command('use');
    }
    function finish(ix){
      g.alert(ix);
      for(const m of g.floor.foes[ix])m.hp=0;
      g.cleanup();
    }
    if(progress==='tooth'){
      finish(g.items.find(o=>o.act==='crown').ix);
      use('crown');g.command('crown','break');use('tooth');
      assert.equal(g.teeth,1);
    }
    if(progress==='lever'||progress==='returned'){
      use('door');finish(g.s.ix);
      if(progress==='returned'){
        use('lever');use('lift');g.command('travel',2);
        use('return');g.command('travel',1);
      }
    }
    for(const key of ['fendur','orbo','talpor','pordoom']){
      use(key);
      for(let i=0;i<18;i++)frame(100);
      assert.equal(elements.modal.className,'speech');
      if(g.allies===4){
        assert.equal(g.guide.goal.act,next);
        assert.ok(elements.modal.innerHTML.includes(g.objective()[1]),g.objective()[1]);
        assert.ok(g.fx.speech.tail.includes(g.objective()[1]));
      }
      listeners.keydown({key:'e',preventDefault(){}});
    }
    assert.equal(g.allies,4);
    listeners.click({target:{closest:()=>({dataset:{cmd:'journal'}})},detail:0});
    assert.match(elements.modal.innerHTML,/All four answered your call/);
    assert.doesNotMatch(elements.modal.innerHTML,/Call their spirits back/);
  });
}
