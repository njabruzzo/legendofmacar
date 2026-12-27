'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const combat of [false,true]){
  test('Floor II Camp plate · touch='+coarse+', combat='+combat,async()=>{
    const {game:g,frame,elements,document,listeners}=await boot({coarse,
      audio:{innerWidth:480,innerHeight:280}});
    g.floor.lever=true;
    g.travel(2);
    const ix=g.rooms.find(r=>r.name==='Camp').ix;
    g.s.ix=ix;
    const plate=g.area.trap;
    Object.assign(g.p,{x:plate.x,y:plate.y+1.25,yaw:0,pitch:-.35});
    if(combat)g.alert(ix);
    else g.passUnseen(ix);
    frame(65);
    assert.equal(!!g.s.combat,combat);
    assert.equal(g.nearby()?.act,'trap');
    const html=elements.prompt.innerHTML;
    assert.match(html,/data-cmd="use"[^>]*aria-label="Disarm the pressure plate"/);
    assert.equal(html.includes('class="interact disarm"'),coarse&&combat);
    assert.match(html,coarse&&combat?/<\/kbd>Disarm<\/button>/:/<kbd>E<\/kbd>Disarm the pressure plate<\/button>/);
    assert(!g.floor.traps[ix]);

    const xp=g.s.xp;
    let rolls=0;
    g.roll=()=>{rolls++;return 20;};
    if(coarse){
      const target={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>target;
      // Touch commits on release. The following compatibility click must be inert.
      for(const type of ['pointerdown','pointerup','click']){
        listeners[type]({type,target,pointerType:'touch',pointerId:1,isPrimary:true,isTrusted:true,
          button:0,clientX:420,clientY:140,detail:type==='click'?1:0,timeStamp:type==='pointerdown'?600:650});
        assert.equal(rolls,type==='pointerdown'?0:1);
      }
    }else{
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keydown({key:'e',repeat:true,preventDefault(){}});
      listeners.keyup({key:'e'});
    }
    assert.equal(rolls,1);
    assert(g.floor.traps[ix]);
    assert.equal(g.s.xp,xp+90);
    assert.doesNotMatch(elements.prompt.innerHTML,/Disarm/);
  });
}
