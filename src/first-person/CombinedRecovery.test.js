'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const hz of [30,60,120])for(const coarse of [false,true]){
  test('Rune and dodge survive consecutive saves at '+hz+' Hz, touch='+coarse,async()=>{
    for(const elapsed of [0,.05,.2,.3,.6,.75]){
      const data=new Map();
      const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
      const h=await boot({localStorage,coarse});
      const original=h.game;
      original.s.party[3].up=true;
      original.s.focus=3;
      original.strike(3);
      original.dodge(1,0);
      assert(original.timers.swing>0&&original.timers.evade>0);
      for(let i=0;i<elapsed*hz;i++)original.tick(1/hz);
      h.listeners.pagehide({});
      const first=await boot({localStorage,coarse});
      first.game.tick(1/hz);
      original.tick(1/hz);
      first.listeners.pagehide({});
      const {game:loaded}=await boot({localStorage,coarse});
      for(let frame=0;frame<hz;frame++){
        const at=' after saving at '+elapsed+' s, frame '+frame;
        for(const key of ['swing','evade','regen'])
          assert.equal(loaded.timers[key],original.timers[key],key+at);
        for(const key of ['x','y','stamina'])
          assert.equal(loaded.p[key],original.p[key],key+at);
        assert.equal(loaded.s.focus,original.s.focus,'focus'+at);
        original.tick(1/hz);
        loaded.tick(1/hz);
      }
    }
  });
}
