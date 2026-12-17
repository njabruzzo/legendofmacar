'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const lines=require('../campaign/L2').DIALOGUE.king;

for(const [roll,quote,outcome] of [[55,lines.hurt,'Holds'],[56,lines.flee,'Flees']]){
  test('Goblin King morale at '+roll+' uses the campaign voice once and survives immediate reload',async()=>{
    const data=new Map(),localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,elements,listeners,frame}=await boot({localStorage});
    g.floor.lever=true;
    g.command('travel',2);
    const king=g.mobs.find(m=>m.key==='goblinKing');
    g.s.ix=king.ix;
    Object.assign(g.p,{x:king.x,y:king.y+2,yaw:0});
    assert.ok(g.world.free(g.p.x,g.p.y));
    assert.equal(g.aim(14),king);
    if(roll===55){
      // A delayed melee hit needs its own save after the attack command.
      king.hp=14;
      g.roll=sides=>sides===20?19:sides===100?roll:5;
      g.command('attack');
      for(let i=0;i<16&&king.hp===14;i++)frame(30);
      assert.match(elements.notice.innerHTML,/Hit.*damage/);
    }else{
      king.hp=20;
      g.rng=()=>(roll-.5)/100;
      listeners.keydown({key:'q',preventDefault(){}});
      assert.match(elements.notice.innerHTML,/Rune strike.*damage/);
    }
    assert.ok(king.hp>0&&king.hp<king.max*.3);
    assert.ok(elements.notice.innerHTML.includes(quote));
    assert.ok(!elements.modal?.open);
    const count=state=>state.log.filter(t=>t.includes(lines.hurt)||t.includes(lines.flee)).length;
    assert.equal(count(g.s),1);
    const restored=await boot({localStorage});
    assert.equal(count(restored.game.s),1,'Roll saved before the periodic autosave');
    const entry=restored.game.s.log.find(t=>t.includes(quote));
    assert.ok(entry.includes('d100 '+roll)&&entry.includes(outcome));
    restored.game.rng=()=>roll===55?.8:.1;
    for(let i=0;i<15;i++)restored.frame(100);
    assert.equal(count(restored.game.s),1);
    assert.ok(!restored.elements.notice?.innerHTML?.includes(quote));
  });
}
