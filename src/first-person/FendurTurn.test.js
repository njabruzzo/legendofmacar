'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const touch of [false,true])for(const awaken of [true,false]){
  test((touch?'Touch':'Keyboard')+' · turning from '+(awaken?'the seal to Fendur':'Fendur to the seal')+' requires a fresh Use',async()=>{
    const {game:g,document,elements,frame,listeners}=await boot({coarse:touch,audio:{innerWidth:844,innerHeight:390}});
    // In the Deep Seam a small turn switches between the seal and Fendur.
    const turn=42*.00235;
    Object.assign(g.p,{x:27,y:63.5,yaw:Math.PI/8+(awaken?0:turn)});
    frame(100);
    frame(100);
    const before=elements.prompt.innerHTML;
    assert.match(before,awaken?/Press the glowing seal/:/Awaken Fendur/);
    const dx=(awaken?turn:-turn)/(touch?.0058:.00235);
    if(touch){
      const drag=(type,clientX)=>listeners[type]({type,clientX,clientY:190,pointerId:1,
        pointerType:'touch',isPrimary:true,button:0,target:{closest:()=>null}});
      drag('pointerdown',620);
      drag('pointermove',620+dx);
      frame(10);
    }else{
      document.pointerLockElement=elements.game;
      listeners.mousemove({movementX:dx,movementY:0});
    }
    assert.equal(g.nearby()?.act,awaken?'fendur':'panel');
    assert.equal(elements.prompt.innerHTML,before);

    function use(){
      if(!touch)return listeners.keydown({key:'e',preventDefault(){}});
      const button={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>button;
      for(const type of ['pointerdown','pointerup'])listeners[type]({type,target:button,
        pointerId:2,pointerType:'touch',isPrimary:false,button:0,clientX:120,clientY:340});
    }
    use();
    assert.ok(!g.s.party[2].up&&!g.floor.open[0]);
    assert.match(elements.prompt.innerHTML,awaken?/Awaken Fendur/:/Press the glowing seal/);
    use();
    assert.equal(!!g.s.party[2].up,awaken);
    assert.equal(!!g.floor.open[0],!awaken);
  });
}
