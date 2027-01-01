'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Track selects the named enemy in a crowd, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc','goblin'],false);
    const [orc,goblin]=g.mobs;
    for(const [foe,range,angle] of [[orc,5,.34],[goblin,2.5,-.44]]){
      foe.x=g.p.x+range*Math.sin(angle);
      foe.y=g.p.y-range*Math.cos(angle);
      foe.cd=8;
    }
    frame(70);
    assert.equal(g.aim(14,.45,true),goblin);
    assert.match(elements.focus.innerHTML,/<h2>Orc<\/h2>/);
    const track=()=>coarse?listeners.pointerdown({pointerType:'touch',pointerId:8,isPrimary:true,
      target:{closest:()=>({dataset:{cmd:'lock'}})}}):listeners.keydown({key:'z',preventDefault(){}});
    track();
    assert.equal(g.locked?.name,'Orc');
    track();
    assert.equal(g.locked,null);
    g.mobs=[goblin];
    track();
    assert.equal(g.locked,goblin,'wide acquisition remains available without a named target');
  });
}

function placePair(g,angle){
  g.mobs=[];
  g.spawn(0,['orc','goblin'],false);
  g.s.combat={round:1};
  const [orc,goblin]=g.mobs;
  for(const [m,a] of [[orc,angle],[goblin,-angle]]){
    Object.assign(m,{x:g.p.x+5*Math.sin(a),y:g.p.y-5*Math.cos(a),mode:'chase',cd:8});
  }
  return goblin;
}

for(const coarse of [false,true])for(const side of [-1,1]){
  test('Track follows a crowd switch during a drag, touch='+coarse+', side='+side,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse,audio:{innerWidth:1000,innerHeight:600}});
    const goblin=placePair(g,.1*side);
    g.p.yaw=.1*side;
    frame(80);
    assert.match(elements.focus.innerHTML,/<h2>Orc<\/h2>/);
    const select=g.encounterTarget.bind(g);
    let scans=0;
    g.encounterTarget=()=>{scans++;return select();};
    frame(8);
    assert.equal(scans,0,'stationary aim waits for the regular HUD update');
    const pointer={pointerId:7,pointerType:coarse?'touch':'mouse',clientX:720,clientY:180,
      button:0,buttons:1,target:{closest:()=>null}};
    listeners.pointerdown({...pointer,type:'pointerdown'});
    listeners.pointermove({...pointer,type:'pointermove',button:-1,clientX:720-side*(coarse?34:85)});
    frame(16);
    assert.equal(scans,1,'the HUD reuses the selected enemy');
    assert.equal(select(),goblin);
    assert.match(elements.focus.innerHTML,/<h2>Goblin<\/h2>/);
    listeners.keydown({key:'z',preventDefault(){}});
    assert.equal(g.locked,goblin);
  });
}

for(const side of [-1,1]){
  test('Strafing across two foes updates Track without turning, side='+side,async()=>{
    const {game:g,frame,elements,listeners}=await boot();
    const goblin=placePair(g,.2*side);
    g.p.x+=.06*side;
    g.p.yaw=0;
    frame(80);
    assert.match(elements.focus.innerHTML,/<h2>Orc<\/h2>/);
    const key=side===1?'a':'d';
    listeners.keydown({key,preventDefault(){}});
    frame(16);
    frame(16);
    listeners.keyup({key});
    assert.equal(g.p.yaw,0);
    assert.equal(g.encounterTarget(),goblin);
    assert.match(elements.focus.innerHTML,/<h2>Goblin<\/h2>/);
    listeners.keydown({key:'z',preventDefault(){}});
    assert.equal(g.locked,goblin);
  });
}

for(const mode of ['solo','locked']){
  test('Strafing between HUD ticks skips crowd selection while '+mode,async()=>{
    const {game:g,frame,listeners}=await boot();
    placePair(g,.2);
    if(mode==='solo')g.mobs.length=1;
    else g.locked=g.mobs[0];
    frame(80);
    const select=g.encounterTarget.bind(g);
    let scans=0;
    g.encounterTarget=()=>{scans++;return select();};
    const start=g.p.x;
    listeners.keydown({key:'a',preventDefault(){}});
    frame(16);
    assert.notEqual(g.p.x,start);
    assert.equal(scans,0);
  });
}

for(const coarse of [false,true]){
  test('Track explains the distance to a visible foe, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    const orc=g.mobs[0];
    Object.assign(orc,{x:g.p.x,y:g.p.y-15,mode:'chase'});
    const track=()=>coarse?listeners.pointerdown({pointerType:'touch',pointerId:8,isPrimary:true,
      target:{closest:()=>({dataset:{cmd:'lock'}})}}):listeners.keydown({key:'z',preventDefault(){}});
    frame(70);
    assert.match(elements.focus.innerHTML,/<h2>Orc<\/h2>/);
    track();
    assert.ok(!g.locked);
    assert.match(elements.notice.innerHTML,/within 14 m/);
    orc.y=g.p.y-14;
    frame(70);
    track();
    assert.equal(g.locked,orc);
    track();
    orc.y=g.p.y+5;
    frame(70);
    track();
    assert.match(elements.notice.innerHTML,/Face a visible foe/);
  });
}
