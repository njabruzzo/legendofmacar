'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const end of ['pointerup','lostpointercapture','pointerout'])for(const cmd of ['powers','pack','menu','dodge'])for(const redirect of [true,false]){
  test(end+' off '+cmd+' rejects the follow-up click, redirected='+redirect,async()=>{
    const {game:g,listeners:l,frame,document,elements}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame();
    const pressed={dataset:{cmd}},other={dataset:{cmd:cmd==='dodge'?'menu':'dodge'}};
    const target=x=>({closest:()=>x<350?null:x<700?pressed:other});
    document.elementFromPoint=target;
    const send=(type,id,x)=>l[type]({type,pointerId:id,pointerType:'touch',isPrimary:id===1,
      button:0,buttons:type==='pointerdown'||type==='pointermove'?1:0,clientX:x,clientY:280,target:target(x),detail:type==='click'?1:0});
    send('pointerdown',1,120);
    send('pointermove',1,156);
    frame();
    const stamina=g.p.stamina;
    send('pointerdown',2,600);
    send(end,2,730);
    send('click',2,redirect?730:600);
    assert.equal(g.p.stamina,stamina);
    assert.ok(!elements.modal.open);
    send('pointerdown',2,600);
    send('pointerup',2,600);
    if(cmd==='dodge')assert.equal(g.p.stamina,stamina-22);
    else assert.equal(elements.modal.className,cmd);
  });
}
