'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const end of ['release','cancel','slide'])test('Checkpoint notice keeps a held Awaken in place until '+end,async()=>{
  const timers=new Map();
  const {listeners,document,elements,game,frame}=await boot({coarse:true,audio:{
    innerWidth:540,innerHeight:280,
    setTimeout(fn,ms){timers.set(fn,ms);return fn;},
    clearTimeout(fn){timers.delete(fn);}
  }});
  function expire(ms){
    const fn=[...timers.keys()].find(fn=>fn.name==='expire'&&timers.get(fn)===ms);
    assert.ok(fn,'Expected notice timer at '+ms+' ms');
    timers.delete(fn);
    fn();
  }
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  click('menu');click('save');
  const {notice,prompt}=elements;
  assert.match(notice.innerHTML,/Checkpoint saved/);
  assert.notEqual(notice.className,'arrival');
  assert.match(prompt.innerHTML,/class="kin-brief"/);
  const button={dataset:{cmd:'use'},isConnected:true,closest(){return this;},
    querySelector:q=>q==='.kin-brief'?{}:null};
  document.elementFromPoint=()=>end==='slide'?null:button;
  const touch=type=>listeners[type]({type,pointerType:'touch',pointerId:1,isPrimary:true,
    target:button,button:0,clientX:415,clientY:155,preventDefault(){}});
  touch('pointerdown');
  expire(3400);
  assert.equal(notice.hidden,false,'Awaken moved under a held finger');
  expire(100);
  assert.equal(notice.hidden,false);
  assert.equal(game.allies,0);
  touch(end==='cancel'?'pointercancel':'pointerup');
  if(end!=='release'){
    expire(100);
    assert.equal(notice.hidden,true);
  }
  for(let i=0;i<35;i++)frame(50);
  assert.equal(game.allies,end==='release'?1:0);
  assert.equal(!!elements.modal.open,end==='release');
});
