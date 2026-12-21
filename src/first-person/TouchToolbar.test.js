'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function heldStick(){
  const {game:g,listeners:l,frame,document}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame();
  const button={dataset:{cmd:'dodge'}};
  document.elementFromPoint=()=>({closest:()=>button});
  function touch(type,id,x,y){
    l[type]({type,pointerId:id,pointerType:'touch',isPrimary:id===1,button:0,
      clientX:x,clientY:y,target:{closest:()=>x<350?null:button}});
  }
  touch('pointerdown',1,120,280);
  touch('pointermove',1,156,280);
  frame();
  return {g,button,document,touch,listeners:l};
}

test('Second finger dodges in the direction held by the movement thumb',async()=>{
  const {g,touch}=await heldStick();
  touch('pointerdown',2,730,300);
  touch('pointerup',2,730,300);
  assert.ok(g.timers.evade>0&&g.dash.x>.99);
});

test('Secondary toolbar taps preserve command arguments and respect cancellation',async()=>{
  const {g,button,document,touch}=await heldStick();
  const calls=[];
  g.command=(cmd,arg)=>calls.push([cmd,arg]);
  for(const cmd of ['power','potion','powers']){
    button.dataset={cmd,arg:cmd==='power'?'0':''};
    touch('pointerdown',2,730,300);
    touch('pointercancel',2,730,300);
    assert.equal(calls.length,0);
  }
  button.dataset={cmd:'power',arg:'0'};
  touch('pointerdown',2,730,300);
  touch('pointerup',2,730,300);
  assert.deepEqual(calls,[['power',0]]);
  button.dataset={cmd:'potion'};
  touch('pointerdown',3,730,300);
  document.elementFromPoint=()=>null;
  touch('pointerup',3,710,270);
  assert.equal(calls.length,1);
});

test('Drink survives a toolbar rebuild and Spells opens while moving',async()=>{
  const {g,button,document,touch}=await heldStick();
  button.dataset={cmd:'potion'};
  g.s.bag.potion=2;
  g.s.party[0].hp-=5;
  touch('pointerdown',2,730,300);
  document.elementFromPoint=()=>({closest:()=>({dataset:{cmd:'potion'}})});
  touch('pointerup',2,730,300);
  assert.equal(g.s.bag.potion,1);
  button.dataset={cmd:'powers'};
  document.elementFromPoint=()=>({closest:()=>button});
  touch('pointerdown',3,730,300);
  touch('pointerup',3,730,300);
  assert.match(document.getElementById('modal').innerHTML,/Rune abilities/);
});

test('Lifting movement first keeps the last direction for a pending Dodge only',async()=>{
  const {g,touch}=await heldStick();
  touch('pointerdown',2,730,300);
  touch('pointermove',1,84,280);
  touch('pointerup',1,84,280);
  assert.equal(g.timers.evade,0);
  touch('pointerup',2,730,300);
  assert(g.dash.x<-.99);
  g.timers.evade=0;
  touch('pointerdown',3,730,300);
  touch('pointerup',3,730,300);
  assert(g.dash.y>.99);
});

test('A cancelled movement contact cannot supply a stale Dodge direction',async()=>{
  const {g,touch}=await heldStick();
  touch('pointerdown',2,730,300);
  touch('pointercancel',1,156,280);
  touch('pointerup',2,730,300);
  assert(g.dash.y>.99);
});

test('Cancelling Dodge after releasing movement spends no stamina',async()=>{
  const {g,touch}=await heldStick();
  const stamina=g.p.stamina;
  touch('pointerdown',2,730,300);
  touch('pointerup',1,156,280);
  touch('pointercancel',2,730,300);
  assert.equal(g.p.stamina,stamina);
  assert.equal(g.timers.evade,0);
});

test('Dodge uses a final thumb reversal even when no move precedes release',async()=>{
  const {g,touch}=await heldStick();
  touch('pointerdown',2,730,300);
  touch('pointerup',1,84,280);
  touch('pointerup',2,730,300);
  assert(g.dash.x<-.99);
});

test('A thumb released inside the dead zone clears the earlier strafe',async()=>{
  const {g,touch}=await heldStick();
  touch('pointerdown',2,730,300);
  touch('pointerup',1,123,280);
  touch('pointerup',2,730,300);
  assert(g.dash.y>.99);
});

for(const cancel of [false,true])test('Replacing the movement thumb before Dodge releases supersedes the old strafe'+(cancel?' even on cancellation':''),async()=>{
  const {g,touch}=await heldStick();
  touch('pointerdown',2,730,300);
  touch('pointerup',1,156,280);
  // Dodge is still down, so the new stick contact is non-primary.
  touch('pointerdown',3,120,280);
  touch('pointermove',3,84,280);
  if(cancel)touch('pointercancel',3,84,280);
  assert.equal(g.timers.evade,0);
  touch('pointerup',2,730,300);
  assert(cancel?g.dash.y>.99:g.dash.x<-.99);
});

for(const key of ['w','ArrowUp'])test('Holding '+key+' keeps a diagonal Dodge in either touch release order',async()=>{
  const dash=async stickFirst=>{
    const {g,touch,listeners}=await heldStick();
    listeners.keydown({key,preventDefault(){}});
    touch('pointerdown',2,730,300);
    if(stickFirst)touch('pointerup',1,156,280);
    touch('pointerup',2,730,300);
    if(!stickFirst)touch('pointerup',1,156,280);
    return g.dash;
  };
  const expected=await dash(false);
  assert(expected.x>.6&&expected.y<-.6);
  const actual=await dash(true);
  assert.equal(actual.x,expected.x);
  assert.equal(actual.y,expected.y);
});

for(const interleaved of [false,true])test('Secondary Spells release cannot cast, another contact='+interleaved,async()=>{
  const {g,button,touch,listeners,document}=await heldStick();
  g.s.party[3].up=true;
  const focus=g.s.focus;
  button.dataset={cmd:'powers'};
  touch('pointerdown',2,730,300);
  touch('pointerup',2,730,300);
  const modal=document.getElementById('modal');
  const shield={dataset:{cmd:'power',arg:'3'}};
  const click=detail=>listeners.click({pointerId:2,pointerType:'touch',detail,target:{closest:()=>shield}});
  if(interleaved)touch('pointerdown',3,740,280);
  click(1);
  assert.equal(g.s.focus,focus);
  assert.ok(modal.open);
  if(interleaved)touch('pointerdown',2,730,300);
  click(interleaved?1:0);
  assert.equal(g.s.focus,focus-1);
  assert.ok(g.timers.shield>0);
});
