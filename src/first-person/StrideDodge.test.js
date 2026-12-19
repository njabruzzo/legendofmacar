'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const stickFirst of [true,false])for(const action of ['evading','tired','cancel','off target','dodge']){
  test('Brief strafe with '+action+' · '+(stickFirst?'stick':'Dodge')+' lifts first',async()=>{
    const {game:g,listeners,document,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame(100);
    const button={dataset:{cmd:'dodge'}};
    document.elementFromPoint=()=>({closest:()=>action==='off target'?null:button});
    const send=(type,id,clientX,timeStamp)=>listeners[type]({
      type,pointerType:'touch',pointerId:id,isPrimary:id===1,button:0,
      clientX,clientY:280,timeStamp,target:{closest:()=>id===1?null:button}
    });
    g.p.stamina=action==='tired'?5:100;
    if(action==='evading'){
      g.command('dodge',{side:0,forward:1});
      frame(150);
      frame((g.timers.evade-.02)*1000);
    }
    const {x,y,stamina}=g.p;
    const evade=g.timers.evade;
    send('pointerdown',1,120,210);
    send('pointermove',1,160,220);
    send('pointerdown',2,730,250);
    const release=at=>send(action==='cancel'?'pointercancel':'pointerup',2,action==='off target'?670:730,at);
    if(!stickFirst)release(270);
    send('pointerup',1,160,330);
    if(stickFirst)release(340);
    if(action==='dodge'){
      assert(g.timers.evade>0&&g.dash.x>.99);
      assert(g.p.stamina<stamina);
    }else{
      assert.equal(g.timers.evade,evade);
      assert.equal(g.p.stamina,stamina);
    }
    frame(150);
    // A successful Dodge replaces the walk. The previous dodge can occupy the first 20 ms.
    const expected=action==='dodge'?10*.15:3.62*(.11-evade);
    assert(Math.abs(g.p.x-x-expected)<1e-8,'Expected '+expected+' m, got '+(g.p.x-x));
    assert(Math.abs(g.p.y-(y-10*evade))<1e-8);
    if(action!=='dodge'){
      const stop=g.p.x;
      frame(50);
      assert.equal(g.p.x,stop);
    }
  });
}
