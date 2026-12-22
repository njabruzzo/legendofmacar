'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('King Hall · both hourglasses follow the bronze tooth through sale, touch='+coarse,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse});
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const press=()=>listeners.keydown({key:'e',preventDefault(){}});
  g.floor.lever=true;
  g.travel(2);
  const hall=g.world.areas[g.goblinKing.ix];
  const vault=g.rooms[hall.exits[0]],camp=g.rooms.find(r=>r.action==='noz');
  assert.equal(vault.id,'hourglass-vault');
  for(const m of g.mobs)if(m.ix===hall.ix)m.hp=0;
  g.cleanup();
  g.s.ix=hall.ix;
  const marks=g.area.hourglasses;
  assert.equal(marks.length,2);
  const {modal,prompt}=elements;
  const read=mark=>{
    g.s.ix=hall.ix;
    Object.assign(g.p,{x:mark.x,y:mark.y+1.4,yaw:0,pitch:0});
    frame(100);
    assert.match(prompt.innerHTML,/Read the hourglass/);
    if(coarse)click('use');else press();
    assert(modal.open);
    assert.equal(modal.className,'stone');
    assert.match(modal.innerHTML,/data-cmd="close"[^>]*>Leave/);
    return modal.innerHTML;
  };
  const leave=()=>{
    if(coarse)click('close');else press();
    assert(!modal.open);
  };
  const pin=ix=>{
    assert(modal.innerHTML.includes('data-cmd="pin" data-arg="'+ix+'"'));
    click('pin',String(ix));
    assert.equal(g.floor.pin,ix);
  };

  for(const mark of marks){
    const text=read(mark);
    assert.match(text,/Hourglass Vault/);
    assert.match(text,/Mark on compass/);
    assert.equal(g.floor.pin,undefined);
    leave();
  }
  read(marks[0]);
  pin(vault.ix);
  assert.doesNotMatch(read(marks[1]),/data-cmd="pin"/);
  leave();

  const tooth=g.items.find(o=>o.act==='bronze');
  g.s.ix=vault.ix;
  Object.assign(g.p,{x:tooth.x,y:tooth.y+1.2,yaw:0});
  g.command('use');
  assert.equal(g.s.flags.bronze,true);
  g.s.ix=hall.ix;
  g.command('pin',0);
  const held=read(marks[0]);
  assert.match(held,/Camp/);
  assert.match(held,/Noz/);
  assert.match(held,/50 gold/);
  assert.match(held,/Replace compass marker/);
  assert.equal(g.floor.pin,0);
  pin(camp.ix);

  g.s.ix=camp.ix;
  for(const m of g.mobs)if(m.ix===camp.ix)m.hp=0;
  g.cleanup();
  const gold=g.s.bag.gp;
  g.command('trade','bronze');
  assert.equal(g.s.bag.gp,gold+50);
  assert.equal(g.s.flags.bronze,false);
  g.s.ix=hall.ix;
  g.command('pin',0);
  assert.doesNotMatch(read(marks[1]),/data-cmd="pin"/);
  leave();
  assert.equal(g.floor.pin,0);
});
