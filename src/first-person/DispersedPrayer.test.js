'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const prayer=/data-cmd="power" data-arg="4"/;
for(const coarse of [false,true])for(const combat of [false,true]){
  test('Revive a dispersed brother from his portrait, combat='+combat+', touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    Object.assign(g.s.party[2],{up:true,hp:0});
    g.s.party[4].up=true;
    if(combat)g.s.combat={round:1};
    const focus=g.s.focus;
    click('hero','2');
    const sheet=elements.modal.innerHTML;
    assert.match(sheet,prayer);
    assert.match(sheet,/Stone prayer · 1 rune/);
    assert.equal(g.s.focus,focus);
    click('power','4');
    assert(g.s.party[2].hp>0);
    assert.equal(g.s.focus,focus-1);
    assert(!elements.modal.open);
  });
}
for(const reason of ['buried','dispersed','no runes','recovering','unrecruited']){
  test('No revival shortcut when '+reason,async()=>{
    const {game:g,listeners,elements}=await boot();
    Object.assign(g.s.party[2],{up:reason!=='unrecruited',hp:0});
    const cleric=g.s.party[4];
    cleric.up=reason!=='buried';
    if(reason==='dispersed')cleric.hp=0;
    if(reason==='no runes')g.s.focus=0;
    if(reason==='recovering')g.timers.swing=.3;
    listeners.click({target:{closest:()=>({dataset:{cmd:'hero',arg:'2'}})},detail:1});
    assert.doesNotMatch(elements.modal.innerHTML,prayer);
  });
}

test('Portrait labels describe both revival paths while Talpor is standing',async()=>{
  const {game:g,frame,elements}=await boot();
  Object.assign(g.s.party[2],{up:true,hp:0});
  g.s.party[4].up=true;
  frame(80);
  assert.match(elements.party.innerHTML,/Fendur · Dispersed · Stone prayer or rest to revive/);
  g.s.party[4].hp=0;
  frame(80);
  assert.match(elements.party.innerHTML,/Fendur · Dispersed · Rest to revive/);
});
