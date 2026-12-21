'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

const corners=[
  {name:'east',path:[[21.2,0],[21.2,-5.5],[20.3,-5.5]],edge:p=>p.x>=20.9},
  {name:'west',path:[[15,-5.35],[10.8,-5.35],[10.8,-4.5]],edge:p=>p.y<=-4.9}
];
for(const corner of corners)for(const hz of [30,60,120])for(const mode of ['walk','track','reload','turn']){
  if(mode==='turn'&&corner.name!=='east')continue;
  test('Compass around '+corner.name+' throne pier to lift at '+hz+' Hz, '+mode,async()=>{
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
    if(mode!=='walk'){
      // Select the current room on the map to track the quest again.
      const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})}});
      click('map');click('pin',g.s.ix);
      listeners.keydown({key:'w',preventDefault(){}});
    }
    if(mode==='turn'){
      // Leave the planned path, cutting behind the altar on the way out.
      for(const [x,y] of [[21.18,-5.5],[21.18,-2.45],[17.9,-2.45]]){
        const t={x,y};
        for(let i=0;i<12*hz&&distance(t)>.12;i++)step(t);
        assert(distance(t)<=.12,'walk to '+x+', '+y);
      }
    }
    if(mode==='reload'){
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

const altarCorners=[...corners,
  {name:'northwest recess',path:[[10.45,-2.95]]},
  {name:'west broken column',path:[[10.55,-2.2]]}
];
for(const {name,path} of altarCorners)for(const act of ['ritual','smash','return']){
  if(act==='return'&&name!=='northwest recess')continue;
  test('Clearing a pin behind the '+name+' pier leads back to '+act,async()=>{
    const {game:g,frame,listeners}=await boot();
    for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(act!=='return'){
      g.s.found.push('holy_hammer','holy_anvil');
      g.addGear('holy_hammer');
    }
    if(act==='smash')g.s.flags.set=true;
    const [x,y]=path.at(-1);
    g.s.ix=2;
    Object.assign(g.p,{x,y});
    g.refresh();
    frame(80);
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})}});
    const walk=()=>listeners.keydown({key:'w',preventDefault(){}});
    const step=()=>{
      const t=g.guide.towards;
      g.p.yaw=Math.atan2(t.x-g.p.x,g.p.y-t.y);
      frame(1000/60);
    };
    click('map');click('pin',0);
    assert.equal(g.floor.pin,0);
    walk();step();step();
    click('map');click('pin',g.s.ix);
    assert.equal(g.floor.pin,undefined);
    assert.equal(g.guide.goal.act,act);
    walk();
    for(let i=0;i<1080&&g.nearby()?.act!==act;i++)step();
    assert.equal(g.nearby()?.act,act,'compass stopped at '+g.p.x+', '+g.p.y);
    assert.equal(g.s.smashes,0);
  });
}


for(const [key,offset] of [['d',Math.PI/2],['s',Math.PI]]){
  test('Altar compass recovers behind the east pier while holding '+key,async()=>{
    const {game:g,frame,listeners}=await boot();
    for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    g.s.found.push('holy_hammer','holy_anvil');
    g.addGear('holy_hammer');
    g.refresh();
    frame(80);
    const distance=t=>Math.hypot(t.x-g.p.x,t.y-g.p.y);
    const step=t=>{
      g.p.yaw=Math.atan2(t.x-g.p.x,g.p.y-t.y)-offset;
      frame(1000/60);
    };
    listeners.keydown({key,preventDefault(){}});
    // Circle the pier without opening the map or refreshing the route.
    for(const [x,y] of [[16,0],...corners[0].path]){
      const t={x,y};
      for(let i=0;i<720&&distance(t)>.12;i++)step(t);
      assert(distance(t)<=.12,'walk to '+x+', '+y);
    }
    const altar=g.guide.goal;
    assert.equal(altar.act,'ritual');
    for(let i=0;i<600&&distance(altar)>2.2;i++)step(g.guide.towards);
    g.p.yaw=Math.atan2(altar.x-g.p.x,g.p.y-altar.y);
    assert.equal(g.nearby()?.act,'ritual','compass stopped at '+g.p.x+', '+g.p.y);
  });
}

test('Return detour clears the altar at 120 Hz without bouncing at the turn',async()=>{
  const {game:g,frame,listeners}=await boot();
  for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
  frame(80);
  const altar=g.items.find(o=>o.act==='ritual');
  const angle=305*Math.PI/180;
  g.s.ix=altar.ix;
  Object.assign(g.p,{x:altar.x+.58*Math.cos(angle),y:altar.y+.58*Math.sin(angle)});
  g.refresh();
  assert.equal(g.guide.goal.act,'return');
  listeners.keydown({key:'w',preventDefault(){}});
  for(let i=0;i<18*120&&g.nearby()?.act!=='return';i++){
    const t=g.guide.towards;
    g.p.yaw=Math.atan2(t.x-g.p.x,g.p.y-t.y);
    frame(1000/120);
  }
  assert.equal(g.nearby()?.act,'return');
});
