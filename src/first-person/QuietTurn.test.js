'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function move(sample,reverse,end){
  const {game:g,frame,listeners}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame(100);
  const {x,y,stamina}=g.p;
  const send=(type,id,timeStamp,clientX=120,clientY=280)=>listeners[type]({
    type,pointerId:id,isPrimary:true,pointerType:'touch',button:0,buttons:type==='pointermove'||type==='pointerdown'?1:0,
    timeStamp,clientX,clientY,target:{closest:()=>null}
  });
  send('pointerdown',1,160);
  send('pointerup',1,195);
  send('pointerdown',2,200);
  send('pointermove',2,205,120,230);
  if(sample)frame(25);
  const next=reverse?[120,330]:[170,280];
  send('pointermove',2,225,...next);
  send(end,2,245,...next);
  frame(sample?25:50);
  frame(50);
  assert.ok(!g.sneak&&!g.running);
  assert.equal(g.p.stamina,stamina);
  return [g.p.x-x,y-g.p.y];
}

for(const reverse of [true,false])test('A quiet turn between frames preserves both steps, reverse='+reverse,async()=>{
  const expected=await move(true,reverse,'pointerup');
  const actual=await move(false,reverse,'pointerup');
  for(let i=0;i<2;i++)assert.ok(Math.abs(expected[i]-actual[i])<1e-8,JSON.stringify({expected,actual}));
});
for(const end of ['lostpointercapture','pointerout','pointercancel'])test('Lost sneak cancels both steps on '+end,async()=>{
  assert.deepEqual(await move(false,false,end),[0,0]);
});
