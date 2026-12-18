'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const action of ['wait','turn','strike']){
  test('Immediate parry advice clears on '+action,async()=>{
    const {game:g,elements,frame,listeners}=await boot();
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [m]=g.mobs;
    g.alert(0);
    Object.assign(m,{x:g.p.x,y:g.p.y-1.5,wind:.04,duration:.91,
      attack:'Slam',aim:Math.PI,yaw:Math.PI});
    frame();
    const key=(type,key,code)=>listeners[type]({key,code,preventDefault(){}});
    key('keydown','2','Digit2');
    key('keyup','2','Digit2');
    frame(125);
    const advice=()=>!elements.notice.hidden&&elements.notice.innerHTML.includes('Strike now');
    assert(advice());
    assert(g.canRiposte(m));
    if(action==='turn')g.face(Math.PI);
    if(action==='strike')key('keydown','1','Digit1');
    if(action==='wait')for(let i=0;i<8;i++)frame(100);
    frame(16);
    assert(!g.canRiposte(m));
    assert(!advice());
  });
}
