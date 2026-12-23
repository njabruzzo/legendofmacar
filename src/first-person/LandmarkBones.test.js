'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,act,x,y,hint] of [
  [3,'pixie',14.01633,35.87783,/Move closer to free the pixie/],
  [4,'eggs',-2.31569,35.82633,/Move closer to take the eggs/],
  [7,'ore',13.64696,18.68921,/Move closer to mine the seam/]
])for(const coarse of [false,true]){
  test('Look up from bones toward '+act+' on '+(coarse?'touch':'keyboard'),async()=>{
    const {game:g,frame,elements,listeners,document}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const mark=g.items.find(o=>o.act===act);
    g.s.ix=mark.ix;
    if(g.hostile(g.room))g.passUnseen(mark.ix);
    g.refresh();
    const pile=g.area.props.find(o=>o.name==='Bones');
    Object.assign(g.p,{x,y,pitch:0});
    assert(g.world.free(x,y,.32));
    const face=o=>g.p.yaw=Math.atan2(o.x-x,y-o.y);
    const button={dataset:{cmd:'use'},closest(){return this;}};
    document.elementFromPoint=()=>button;
    const pointer=type=>listeners[type]({type,target:button,pointerType:'touch',pointerId:2,
      isPrimary:true,button:0,clientX:120,clientY:340});
    function use(target){
      if(coarse)pointer('pointerdown');
      face(target);
      if(coarse)pointer('pointerup');
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(100);
    }
    face(pile);
    frame(100);
    assert.match(elements.prompt.innerHTML,/Examine bones/);
    use(mark);
    assert.equal(g.distantLandmark(),act);
    assert(!elements.modal.open);
    assert.match(elements.hint.innerHTML,hint);
    assert.equal(g.nearby(),null);
    g.p.pitch=-1.08;
    assert.equal(g.nearby()?.act,'remains');
    g.p.pitch=0;
    face(pile);
    frame(100);
    assert.match(elements.prompt.innerHTML,/Examine bones/);
    use(pile);
    assert(elements.modal.open);
    assert.equal(elements.modal.className,'remains');
  });
}
