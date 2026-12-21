'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const side of [-1,1])for(const elapsed of [0,90]){
  test('A second finger cannot transfer an awakening after '+elapsed+' ms, side '+side,async()=>{
    const {game:g,document,frame,listeners,elements}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    g.p.y-=.8;
    g.p.yaw=-.34*side;
    frame(90);
    const xp=g.s.xp;
    const from=side>0?'Pordum':'Orbo',to=side>0?'Orbo':'Pordum';
    const button=()=>({dataset:{cmd:'use'},closest(){return this;}});
    const first=button(),second=button();
    let hit=first;
    document.elementFromPoint=()=>hit;
    function send(type,pointerId,target,clientX=740){
      listeners[type]({type,pointerType:'touch',pointerId,isPrimary:pointerId===1,
        button:0,clientX,clientY:190,target,detail:type==='click'?1:0});
    }
    const scene={closest:()=>null};
    assert.match(elements.prompt.innerHTML,new RegExp(from));
    send('pointerdown',1,scene,590);
    send('pointerdown',2,first);
    send('pointermove',1,scene,590+side*120);
    if(elapsed){frame(elapsed);hit=second;}
    send('pointerup',2,first);
    hit=second;
    send('click',2,second);
    assert.equal(g.allies,0);
    assert.equal(g.s.xp,xp);
    assert.match(elements.prompt.innerHTML,new RegExp(to));
    send('pointerdown',3,second);
    send('pointerup',3,second);
    send('click',3,second);
    assert.equal(g.allies,1);
    assert.equal(g.s.xp,xp+250);
    assert.equal(g.revivals.length,1);
    assert.equal(g.revivals[0].speech.name,to);
  });
}
