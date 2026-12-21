'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

const corners=[
  {name:'east',path:[[21.2,0],[21.2,-5.5],[20.3,-5.5]],edge:p=>p.x>=20.9},
  {name:'west',path:[[15,-5.35],[10.8,-5.35],[10.8,-4.5]],edge:p=>p.y<=-4.9}
];
for(const corner of corners)for(const hz of [30,60,120])for(const restore of [false,true]){
  test('Compass around '+corner.name+' throne pier to lift at '+hz+' Hz, reload='+restore,async()=>{
    let {game:g,frame,listeners}=await boot();
    for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
    // Isolate navigation after the King falls with both relics still missing.
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    frame(80);
    const distance=t=>Math.hypot(t.x-g.p.x,t.y-g.p.y);
    const step=t=>{
      g.p.yaw=Math.atan2(t.x-g.p.x,g.p.y-t.y);
      frame(1000/hz);
    };
    listeners.keydown({key:'w',preventDefault(){}});
    // Walk from spawn around the pier, without teleporting.
    for(const [x,y] of [[16,0],...corner.path]){
      const target={x,y};
      for(let i=0;i<12*hz&&distance(target)>.12;i++)step(target);
      assert(distance(target)<=.12,'walk to '+x+', '+y);
    }
    // Select the current room on the map to track the quest again.
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})}});
    click('map');click('pin',g.s.ix);
    listeners.keydown({key:'w',preventDefault(){}});
    if(restore){
      // Reload after clearing the outer edge of the pier, before turning.
      for(let i=0;i<hz&&!corner.edge(g.p);i++)step(g.guide.towards);
      assert(corner.edge(g.p));
      const save=JSON.stringify(g.s);
      const localStorage={getItem:key=>key==='legendofmacar.underworld.book1.v2'?save:null,setItem(){}};
      ({game:g,frame,listeners}=await boot({localStorage}));
      listeners.keydown({key:'w',preventDefault(){}});
      listeners.keydown({key:'Shift',preventDefault(){}});
    }
    const lift=g.guide.goal;
    assert.equal(lift.act,'return');
    assert.equal(lift.ix,0);
    for(let i=0;i<18*hz&&distance(lift)>2.2;i++)step(g.guide.towards);
    assert.equal(g.nearby()?.act,'return','compass stopped at '+g.p.x+', '+g.p.y);
  });
}
