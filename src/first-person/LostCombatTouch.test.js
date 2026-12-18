'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [cmd,key] of [['attack','attack'],['guard','block']]){
  for(const type of ['touch','pen','mouse']){
    test('New primary touch during '+type+' '+cmd,async()=>{
      const {listeners,game,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
      let held;
      const tick=game.tick.bind(game);
      game.tick=(dt,input)=>{held=Boolean(input[key]);tick(dt,input);};
      frame();
      function press(id,pointerType,isPrimary,action){
        listeners.pointerdown({pointerId:id,pointerType,isPrimary,button:0,buttons:1,
          clientX:700,clientY:210,target:{closest:()=>action?{dataset:{cmd:action}}:null}});
      }
      press(1,type,true,cmd);
      press(2,'touch',false);
      frame();
      assert.equal(held,true);
      press(3,'touch',true);
      frame();
      assert.equal(held,type!=='touch');
      if(type==='touch'){
        press(4,'touch',false,cmd);
        frame();
        assert.equal(held,true);
      }
    });
  }
}
