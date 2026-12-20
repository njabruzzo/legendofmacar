'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function touchUse(document,listeners){
  return (id,timeStamp,dx=0)=>{
    const target={dataset:{cmd:'use'},closest(){return this;}};
    document.elementFromPoint=()=>target;
    for(const type of ['pointerdown','pointerup','click']){
      listeners[type]({type,target,pointerType:'touch',pointerId:id,isPrimary:true,isTrusted:true,
        button:0,clientX:240+dx,clientY:196,detail:type==='click'?1:0,timeStamp:timeStamp+(type==='pointerdown'?0:8)});
    }
  };
}

for(const [name,level,ix,act,pose] of [
  ['VII Xorn West · Search',7,4,'barrel',{x:.60,y:28.31,pitch:-.45}],
  ['VI Beetle North · Draw rune',6,5,'brazier',{x:31.35,y:34.97,pitch:-.25}]
])for(const [delay,offset,turn,blocked] of [
  [120,0,false,true],
  [258,12,false,true], // 250 ms from release to the next press
  [259,0,false,false],
  [120,13,false,false],
  [120,0,true,false],
  [600,0,false,false]
]){
  test(`${name} then Use at ${delay} ms, offset ${offset} px, turn=${turn}`,async()=>{
    const {game:g,frame,elements,document,listeners}=await boot({coarse:true,audio:{innerWidth:480,innerHeight:280}});
    for(let n=2;n<=level;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    const draw=act==='brazier';
    if(draw)g.s.focus=1;
    g.passUnseen(ix);
    const prop=g.area.props.find(o=>draw?o.brazier:o.name==='Barrel');
    const plate=g.area.trap;
    Object.assign(g.p,pose);
    const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    g.p.yaw=bearing(prop);
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(prop));
    assert(Math.cos(bearing(plate)-g.p.yaw)<0);
    assert(Math.hypot(plate.x-g.p.x,plate.y-g.p.y)>.68);
    frame(100);
    assert.equal(g.nearby()?.act,act);
    assert.match(elements.prompt.innerHTML,draw?/Draw one rune/:/Search supplies/);
    const tap=touchUse(document,listeners);
    const hp=g.s.party[0].hp;
    g.roll=()=>draw?1:20;
    tap(11,1000);
    if(draw){
      assert(g.floor.spentBraziers[ix]);
      assert.equal(g.s.focus,2);
    }else assert(g.floor.searched.includes(ix));
    assert(!g.floor.traps[ix]);
    if(turn)g.p.yaw=bearing(plate);
    frame(delay);
    assert.equal(g.nearby()?.act,'trap');
    assert.match(elements.prompt.innerHTML,/disarm/i);
    const xp=g.s.xp;
    tap(12,1000+delay,offset);
    if(blocked){
      assert(!g.floor.traps[ix],'A rapid repeat attempted to disarm the plate behind Macar');
      assert.equal(g.s.xp,xp);
      assert.equal(g.s.party[0].hp,hp);
      frame(40);
      tap(13,1000+delay+40);
    }
    assert(g.floor.traps[ix],'A deliberate tap should still attempt to disarm');
    if(draw)assert.equal(g.s.party[0].hp,hp-7);
    else assert.equal(g.s.xp,xp+90);
  });
}

for(const [level,ix,x,y,act,source,yaw] of [
  [1,13,67.67,15.24,'panel','tools'],
  [5,10,52.033,31.168,'panel','barrel',5.707],
  [6,9,52.45,16.02,'panel','tools'],
  [9,7,1.68,30.9,'forge','tools'],
  [10,7,-.730374,35.898262,'panel','brazier',-.889876]
])for(const mode of ['repeat','delay','turn']){
  test(`Floor ${level} · Use ${source} with ${act} off axis · ${mode}`,async()=>{
    const {game:g,frame,elements,document,listeners}=await boot({coarse:true,audio:{innerWidth:480,innerHeight:280}});
    for(let n=2;n<=level;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    const bearing=o=>Math.atan2(o.x-x,y-o.y);
    for(const foe of g.floor.foes[ix]||[])foe.hp=0;
    g.cleanup();
    const draw=source==='brazier';
    if(draw)g.s.focus=1;
    Object.assign(g.p,{x,y,yaw:yaw??bearing(g.area.tools),pitch:draw?-.25:-.55});
    frame(100);
    assert(g.world.free(x,y,.29));
    assert.equal(g.nearby()?.act,source);
    const tap=touchUse(document,listeners);
    tap(11,1000);
    assert(draw?g.floor.spentBraziers[ix]:g.floor.searched.includes(ix));
    const rear=g.nearby();
    assert.equal(rear?.act,act);
    const cosine=Math.cos(bearing(rear)-g.p.yaw);
    if(level===6)assert(cosine>0&&cosine<Math.cos(.67));
    else assert(cosine<0);
    const opened=()=>act==='panel'?!!g.floor.open[ix]:!!elements.modal.open;
    assert(!opened());
    if(mode==='turn')g.p.yaw=bearing(rear);
    const delay=mode==='delay'?259:120;
    frame(delay);
    tap(12,1000+delay);
    if(mode==='repeat'){
      assert(!opened(),'Repeat tap activated '+act+' off axis');
      frame(40);
      tap(13,1000+delay+40);
    }
    assert(opened(),'Deliberate tap did not activate '+act);
    if(act==='forge')assert.match(elements.modal.innerHTML,/Field crafting/);
  });
}
