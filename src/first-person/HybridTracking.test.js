'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const pointerType of ['touch','pen'])for(const finish of ['mouse','drag']){
  test('Captured mouse and '+pointerType+' track separately until '+finish+' releases aim',async()=>{
    const {game:g,listeners:l,document,elements}=await boot({audio:{innerWidth:800,innerHeight:440}});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const orc=g.mobs[0];
    Object.assign(orc,{x:g.p.x,y:g.p.y-2.8,yaw:Math.PI,mode:'chase'});
    document.pointerLockElement=elements.game;
    l.pointerlockchange();
    l.keydown({key:'z',preventDefault(){}});
    const contact={pointerType,pointerId:7,button:0,buttons:1,clientX:550,clientY:160,target:{closest:()=>null}};
    const drag=dx=>l.pointermove({...contact,button:-1,clientX:550+dx});
    const mouse=movementX=>l.mousemove({movementX,movementY:0});
    l.pointerdown(contact);
    mouse(18);
    drag(7);
    assert.equal(g.locked,orc);
    assert.equal(g.p.yaw,0);
    if(finish==='mouse')mouse(7);
    else drag(pointerType==='touch'?11:25);
    assert.equal(g.locked,null);
    const expected=finish==='drag'&&pointerType==='touch'?11*.0058:25*.00235;
    assert.ok(Math.abs(g.p.yaw-expected)<1e-8);
  });
}

for(const pointerType of ['touch','pen'])test('Mouse capture arrives mid-drag on '+pointerType,async()=>{
  const {game:g,listeners:l,document,elements,frame}=await boot({audio:{innerWidth:800,innerHeight:440}});
  frame();
  const contact={pointerType,pointerId:7,button:0,buttons:1,clientX:500,clientY:250,target:{closest:()=>null}};
  const move=clientX=>l.pointermove({...contact,button:-1,clientX});
  l.pointerdown(contact);
  move(550);
  const before=g.p.yaw;
  assert.ok(before>0);
  document.pointerLockElement=elements.game;
  l.pointerlockchange();
  move(600);
  assert.ok(Math.abs(g.p.yaw-2*before)<1e-8);
  l.pointerup({...contact,type:'pointerup',buttons:0,clientX:600});
  move(650);
  assert.ok(Math.abs(g.p.yaw-2*before)<1e-8);
  assert.ok(!g.pendingStrike);
});

for(const button of [0,-1])test('Captured mouse and pen tip release with barrel held, button='+button,async()=>{
  const {game:g,listeners:l,document,elements,frame}=await boot();
  frame();
  document.pointerLockElement=elements.game;
  l.pointerlockchange();
  const contact={pointerType:'pen',pointerId:7,button:0,buttons:1,clientX:500,clientY:250,target:{closest:()=>null}};
  const start=g.p.yaw;
  l.pointerdown(contact);
  l.pointermove({...contact,button:2,buttons:3});
  l.pointermove({...contact,button,buttons:2,clientX:540});
  const expected=start+(button===0?40*.00235:0);
  assert.ok(Math.abs(g.p.yaw-expected)<1e-8);
  frame();
  assert.ok(g.guarding);
  l.pointerup({...contact,type:'pointerup',button:2,buttons:0,clientX:550});
  frame();
  assert.ok(!g.guarding&&!g.pendingStrike);
  assert.ok(Math.abs(g.p.yaw-expected)<1e-8);
});
