'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

async function tracked(){
  const h=await bootPlay({audio:{innerWidth:800,innerHeight:440}});
  const {game:g,listeners:l}=h;
  g.mobs=[];g.spawn(0,['orc'],false);
  const orc=g.mobs[0];
  Object.assign(orc,{x:g.p.x,y:g.p.y-2.8,yaw:Math.PI,mode:'chase'});
  const toggle=()=>l.keydown({key:'z',preventDefault(){}});
  toggle();
  assert.equal(g.locked,orc);
  return {...h,toggle,orc};
}

test('A pointer-lock sweep releases tracking at the same angle regardless of event size',async()=>{
  for(const step of [240,20,2,1]){
    const {game:g,document,elements,listeners:l}=await tracked();
    document.pointerLockElement=elements.game;
    for(let x=0;x<240;x+=step){
      g.time+=step/600;
      l.mousemove({movementX:step,movementY:-step/4});
    }
    assert.equal(g.locked,null,'Tracking stayed latched at step '+step);
    assert.ok(Math.abs(g.p.yaw-240*.00235)<1e-9);
    assert.ok(Math.abs(g.p.pitch-60*.00235)<1e-9);
  }
});

test('Jitter, separate gestures and repeated lock commands never build up a release',async()=>{
  const {game:g,document,elements,listeners:l,toggle,orc}=await tracked();
  document.pointerLockElement=elements.game;
  const move=dx=>l.mousemove({movementX:dx,movementY:0});
  for(let i=0;i<30;i++){move(4);move(-4);}
  move(16);g.time+=1;move(16);
  toggle();toggle();move(16);
  assert.equal(g.locked,orc);
  assert.equal(g.p.yaw,0);
});

for(const pointerType of ['touch','mouse']){
  test(pointerType+' drag releases tracking with small steps, without joining separate swipes',async()=>{
    const {game:g,listeners:l,orc}=await tracked();
    const send=(type,x)=>l[type]({type,clientX:x,clientY:100,button:0,buttons:1,
      pointerId:7,pointerType,target:{closest:()=>null}});
    for(let i=0;i<4;i++){
      send('pointerdown',500);send('pointermove',508);send('pointerup',508);
      assert.equal(g.locked,orc);
    }
    send('pointerdown',500);
    for(let x=501;x<=550;x++)send('pointermove',x);
    send('pointerup',550);
    assert.equal(g.locked,null);
    assert.ok(Math.abs(g.p.yaw-50*(pointerType==='touch'?.0058:.00235))<1e-9);
  });
}
