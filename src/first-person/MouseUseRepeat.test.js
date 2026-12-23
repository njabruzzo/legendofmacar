'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [name,delay,dx,blocked] of [
  ['same spot',100,0,true],
  ['edge of repeat window',250,12,true],
  ['moved',100,13,false],
  ['delayed',251,0,false],
  ['turned',100,0,false],
  ['assistive',100,0,false]
]){
  test('Mouse Use after drawing a rune · '+name,async()=>{
    const {game:g,frame,document,elements,listeners}=await boot();
    for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=5;
    g.passUnseen(5);
    g.s.focus=1;
    const face=o=>Math.atan2(o.x-32.19,34.62-o.y);
    const bowl=g.area.props.find(o=>o.brazier);
    Object.assign(g.p,{x:32.19,y:34.62,yaw:face(bowl),pitch:-.35});
    g.roll=()=>1;
    frame(100);
    assert.match(elements.prompt.innerHTML,/Draw one rune/);
    const use=(timeStamp,offset,assistive=false)=>{
      // The rebuilt prompt is a new button. Both mouse clicks can have detail 1.
      const target={dataset:{cmd:'use'},closest(){return this;},matches(){return false;}};
      document.elementFromPoint=()=>target;
      if(assistive){
        listeners.click({target,detail:0,pointerId:-1,pointerType:'',timeStamp});
        return;
      }
      for(const type of ['pointerdown','pointerup','click']){
        listeners[type]({type,target,timeStamp,pointerType:'mouse',pointerId:1,isPrimary:true,
          button:0,buttons:type==='pointerdown'?1:0,clientX:480+offset,clientY:340,
          detail:type==='click'?1:0,preventDefault(){}});
      }
    };
    use(1000,0);
    assert.equal(g.s.focus,2);
    assert(g.floor.spentBraziers[5]);
    const hp=g.s.party[0].hp;
    if(name==='turned')g.p.yaw=face(g.area.trap);
    frame(delay);
    assert.match(elements.prompt.innerHTML,/Disarm the pressure plate/);
    assert(!g.floor.traps[5]);
    use(1000+delay,dx,name==='assistive');
    if(blocked){
      assert(!g.floor.traps[5],'A rapid mouse click disarmed the plate behind Macar');
      assert.equal(g.s.party[0].hp,hp);
      frame(40);
      use(1040+delay,dx);
    }
    assert(g.floor.traps[5]);
    assert.equal(g.s.party[0].hp,hp-7);
  });
}
