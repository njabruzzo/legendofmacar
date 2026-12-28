'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const mode of ['captured mouse','keyboard','touch']){
  test('West Rats shows a new crystal prompt on the first frame of a '+mode+' turn',async()=>{
    const {game:g,frame,elements,listeners,document}=await boot({
      coarse:mode==='touch',audio:{innerWidth:390,innerHeight:844}
    });
    if(mode==='captured mouse'){
      document.pointerLockElement=elements.game;
      listeners.pointerlockchange();
    }
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=g.rooms.findIndex(room=>room.id==='west-rats');
    g.alert(g.s.ix);
    for(const foe of g.floor.foes[g.s.ix])foe.hp=0;
    g.cleanup();
    const crystal=g.area.crystals[1];
    // Start just outside the use cone, one small turn from the crystal.
    Object.assign(g.p,{x:crystal.x-1,y:crystal.y,pitch:-.35,yaw:Math.PI/2-.57});
    frame(100);
    assert.equal(g.nearby(),null);
    assert.equal(elements.prompt.innerHTML,'');

    if(mode==='keyboard')listeners.keydown({key:'ArrowRight',preventDefault(){}});
    else if(mode==='captured mouse')listeners.mousemove({movementX:16,movementY:0});
    else{
      const send=(type,clientX)=>listeners[type]({
        type,clientX,clientY:320,pointerType:'touch',pointerId:1,isPrimary:true,
        button:0,buttons:1,target:{closest:()=>null}
      });
      send('pointerdown',300);
      send('pointermove',320); // Keep the finger down through the frame.
    }
    frame(16);
    assert.equal(g.nearby()?.act,'stone');
    assert.match(elements.prompt.innerHTML,/Sound the stone/);
  });
}
