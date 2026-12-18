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

for(const [timer,hint] of [['swing','finish your attack'],['evade','finish dodging'],['stun','recover from the stun'],[null,'Hit or block']]){
  test('Dispersed portrait explains how to regain Stone prayer access via '+hint,async()=>{
    const {game:g,listeners,elements}=await boot();
    Object.assign(g.s.party[2],{up:true,hp:0});
    g.s.party[4].up=true;
    if(timer)g.timers[timer]=.3;
    else g.s.focus=0;
    const inspect=()=>listeners.click({target:{closest:()=>({dataset:{cmd:'hero',arg:'2'}})},detail:1});
    inspect();
    assert.match(elements.modal.innerHTML,new RegExp(hint));
    assert.match(elements.modal.innerHTML,/Stone prayer/);
    assert.doesNotMatch(elements.modal.innerHTML,prayer);
    if(timer)g.timers[timer]=0;
    g.s.focus=1;
    inspect();
    assert.match(elements.modal.innerHTML,prayer);
    assert.doesNotMatch(elements.modal.innerHTML,new RegExp(hint));
  });
}

for(const count of [0,1,2])test('Prayer reports capped healing and actual revivals, count='+count,async()=>{
  const {game:g,listeners,elements}=await boot({coarse:count===2});
  const party=g.s.party;
  party[4].up=true;
  party[0].hp=party[0].max-1;
  for(let i=1;i<=count;i++)Object.assign(party[i],{up:true,hp:0});
  const before=party.map(p=>p.hp);
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  click('powers');
  click('power','4');
  const hp=party.reduce((sum,p,i)=>sum+p.hp-before[i],0);
  assert.equal(party[0].hp,party[0].max);
  const result='Stone prayer · +'+hp+' HP'+(count?' · '+count+' revived':'');
  assert.equal(g.s.log[0],result);
  assert.ok(elements.notice.innerHTML.includes(result));
});
