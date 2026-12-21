'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Lingering poison warns after combat until camp or expiry, touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.mobs=[];
    frame();
    g.timers.poison=2.15;
    frame(100);
    assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk · .*camp/i);
    frame(100);
    assert.match(elements.hint.innerHTML,/Poisoned · 2 HP at risk/);
    g.command('camp');
    frame(100);
    assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
    g.timers.poison=.01;
    frame(100);
    assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
  });
}
for(const coarse of [false,true])test('Companion chatter cannot mask poison while guarding, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  g.tick=()=>{};
  g.s.combat={round:1};
  g.kinCue={caption:'Fendur strikes',until:g.time+2};
  g.timers.poison=2.2;
  g.guarding=true;
  frame();
  assert.match(elements.hint.innerHTML,/Guarding · Poisoned/);
  g.guarding=false;
  frame(80);
  assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk/);
  g.timers.poison=.5;
  frame(80);
  assert.match(elements.hint.innerHTML,/Poisoned · 2 HP at risk/);
  g.timers.poison=0;
  frame(80);
  assert.match(elements.hint.innerHTML,/Fendur strikes/);
});

for(const seconds of [.085,2.085])test('Poison risk updates on the damage frame at '+seconds+' seconds',async()=>{
  const {game:g,frame,elements}=await boot();
  g.mobs=[];
  frame();
  g.timers.poison=seconds;
  frame(80);
  assert.match(elements.hint.innerHTML,seconds>2?/4 HP at risk/:/2 HP at risk/);
  const hp=g.s.party[0].hp;
  frame(6);
  assert.equal(g.s.party[0].hp,hp-2);
  if(seconds>2)assert.match(elements.hint.innerHTML,/2 HP at risk/);
  else assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
});

for(const coarse of [false,true])test('Macar’s poison indicator caps damage at remaining HP and clears, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  g.tick=()=>{};
  g.timers.poison=2.2;
  for(const [hp,width] of [[3,100],[4,100],[8,50]]){
    g.s.party[0].hp=hp;
    frame(80);
    const party=elements.party.innerHTML;
    const macar=party.match(/<button [^>]*data-cmd="hero" data-arg="0"[^>]*>[\s\S]*?<\/button>/)?.[0];
    assert.ok(macar);
    assert.match(macar,/aria-label="[^"]*Poisoned · 4 HP at risk/);
    assert.match(macar,new RegExp('class="venom-risk" style="width:'+width+'%'));
    assert.doesNotMatch(party.replace(macar,''),/venom-risk|Poisoned/);
  }
  g.timers.poison=0;
  frame(80);
  assert.doesNotMatch(elements.party.innerHTML,/venom-risk|Poisoned/);
});
