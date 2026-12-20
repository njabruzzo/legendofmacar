'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [delay,offset,turn,blocked] of [
  [120,0,false,true],
  [258,12,false,true], // 250 ms from release to the next press
  [259,0,false,false],
  [120,13,false,false],
  [120,0,true,false],
  [600,0,false,false]
]){
  test(`VII Xorn West · Search then Use at ${delay} ms, offset ${offset} px, turn=${turn}`,async()=>{
    const {game:g,frame,elements,document,listeners}=await boot({coarse:true,audio:{innerWidth:480,innerHeight:280}});
    for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=4;
    g.passUnseen(4);
    const barrel=g.area.props.find(o=>o.name==='Barrel');
    const plate=g.area.trap;
    Object.assign(g.p,{x:.60,y:28.31,pitch:-.45});
    const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    g.p.yaw=bearing(barrel);
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(barrel));
    assert(Math.cos(bearing(plate)-g.p.yaw)<0);
    assert(Math.hypot(plate.x-g.p.x,plate.y-g.p.y)>.68);
    frame(100);
    assert.equal(g.nearby()?.act,'barrel');
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    const tap=(id,timeStamp,dx=0)=>{
      const target={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>target;
      for(const type of ['pointerdown','pointerup','click']){
        listeners[type]({type,target,pointerType:'touch',pointerId:id,isPrimary:true,isTrusted:true,
          button:0,clientX:240+dx,clientY:196,detail:type==='click'?1:0,timeStamp:timeStamp+(type==='pointerdown'?0:8)});
      }
    };
    g.roll=()=>20;
    tap(11,1000);
    assert(g.floor.searched.includes(4));
    assert(!g.floor.traps[4]);
    if(turn)g.p.yaw=bearing(plate);
    frame(delay);
    assert.equal(g.nearby()?.act,'trap');
    assert.match(elements.prompt.innerHTML,/disarm/i);
    const xp=g.s.xp;
    tap(12,1000+delay,offset);
    if(blocked){
      assert(!g.floor.traps[4],'A rapid repeat attempted to disarm the plate behind Macar');
      assert.equal(g.s.xp,xp);
      frame(40);
      tap(13,1000+delay+40);
    }
    assert(g.floor.traps[4],'A deliberate tap should still disarm');
    assert.equal(g.s.xp,xp+90);
  });
}
