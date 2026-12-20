'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const n of [2,6,9,10])for(const touch of [false,true])for(const bones of [false,true]){
  test('Floor '+n+' · turn to '+(bones?'bones':'brazier')+' on '+(touch?'touch':'keyboard'),async()=>{
    const {game:g,document,elements,frame,listeners}=await boot({coarse:touch,audio:{innerWidth:844,innerHeight:390}});
    for(let floor=2;floor<=n;floor++){g.floor.lever=true;g.travel(floor);}
    const hall=g.world.areas.find(a=>a.boss&&a.props.some(o=>o.name==='Bones'));
    const pile=hall.props.find(o=>o.name==='Bones'),fire=hall.props.find(o=>o.brazier);
    g.s.ix=hall.ix;
    g.s.focus=1;
    Object.assign(g.p,{x:pile.x+1.3,y:pile.y});
    const yaw=Math.atan2(fire.x-g.p.x,g.p.y-fire.y);
    g.p.yaw=bones?yaw:-Math.PI/2;
    g.p.pitch=bones?0:-.7;
    g.alert(hall.ix);
    for(const foe of g.floor.foes[hall.ix])foe.hp=0;
    g.cleanup();
    frame(100);
    frame(100);
    const before=elements.prompt.innerHTML;
    assert.ok(before.includes(bones?'Draw one rune':'Examine bones'));

    // Turn before the next HUD refresh. The second finger taps while aiming.
    const scale=touch?.0058:.00235;
    const dx=((bones?-Math.PI/2:yaw)-g.p.yaw)/scale,dy=(g.p.pitch+(bones?.7:0))/scale;
    if(touch){
      const drag=(type,clientX,clientY)=>listeners[type]({type,clientX,clientY,pointerId:1,
        pointerType:'touch',isPrimary:true,button:0,target:{closest:()=>null}});
      drag('pointerdown',620,190);
      drag('pointermove',620+dx,190+dy);
      frame(10);
    }else{
      document.pointerLockElement=elements.game;
      listeners.mousemove({movementX:dx,movementY:dy});
    }
    assert.equal(g.nearby()?.act,bones?'remains':'brazier');
    assert.equal(elements.prompt.innerHTML,before);
    function use(){
      if(!touch)return listeners.keydown({key:'e',preventDefault(){}});
      const button={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>button;
      for(const type of ['pointerdown','pointerup'])listeners[type]({type,target:button,
        pointerId:2,pointerType:'touch',isPrimary:false,button:0,clientX:120,clientY:340});
    }
    use();
    assert.equal(g.s.focus,1);
    assert.ok(!elements.modal.open&&!g.floor.spentBraziers?.[hall.ix]);
    assert.ok(elements.prompt.innerHTML.includes(bones?'Examine bones':'Draw one rune'));
    use();
    assert.equal(g.s.focus,bones?1:2);
    assert.equal(!!g.floor.spentBraziers?.[hall.ix],!bones);
    assert.equal(!!elements.modal.open,bones);
    if(bones)assert.equal(elements.modal.className,'remains');
  });
}
