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

const id='legendofmacar.underworld.book1.v2';
function matronSnapshot(g){
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  const matron=g.mobs.find(m=>m.key==='drowMatron');
  g.s.ix=matron.ix;
  Object.assign(g.p,{x:g.area.x,y:g.area.y+7.8});
  g.alert(matron.ix);
  g.s.party[0].hp=2;
  g.s.bag.potion=1;
  g.timers.poison=g.s.poisonSeconds=.001;
  g.s.bag.ale=0;
  return g.combatSnapshot();
}

for(const coarse of [false,true])test('A lethal combat dose waits for a potion choice on load and retry, touch='+coarse,async()=>{
  const {game:g}=await boot();
  const data=new Map([[id,JSON.stringify(g.s)]]);
  // A legacy checkpoint without retry history must retry this same fight.
  const saved=JSON.stringify(matronSnapshot(g));
  data.set(id+'.checkpoint',saved);
  const h=await boot({coarse,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  const click=(cmd,arg)=>h.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd,arg}})}});
  click('menu');click('load');
  for(const cmd of ['restore','retry']){
    click(cmd);
    h.frame();h.frame();
    assert.equal(h.elements.modal.className,'pack');
    assert.ok(h.elements.modal.open);
    assert.match(h.elements.modal.innerHTML,/Poison can be fatal.*2 HP left · 2 HP at risk[\s\S]*Drink potion/);
    assert.ok(h.game.s.combat);
    assert.equal(h.game.timers.poison,.001);
    assert.equal(h.game.s.party[0].hp,2);
    assert.equal(h.game.s.bag.potion,1);
    if(cmd==='restore'){
      click('close');
      h.frame();h.frame();
      assert.ok(h.game.s.dead);
      assert.equal(h.game.s.bag.potion,1);
      assert.match(h.elements.modal.innerHTML,/Retry checkpoint/);
    }
  }
  click('potion','pack');
  const healed=h.game.s.party[0].hp;
  h.frame();h.frame();
  assert.equal(h.game.s.bag.potion,0);
  assert.equal(h.game.timers.poison,0);
  assert.equal(h.game.s.party[0].hp,healed-2);
  assert.ok(!h.game.s.dead);
  assert.equal(data.get(id+'.checkpoint'),saved);
});

for(const slot of ['primary','safe','checkpoint'])test('Automatic '+slot+' combat resume pauses before fatal poison',async()=>{
  const {game:g}=await boot();
  const saved=JSON.stringify(matronSnapshot(g));
  for(const drink of [true,false]){
    const data=new Map([[slot==='primary'?id:id+'.'+slot,saved]]);
    const {game,frame,elements,listeners}=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    assert.equal(elements.modal.className,'pack');
    assert.ok(elements.modal.open);
    assert.match(elements.modal.innerHTML,/Poison can be fatal.*2 HP left · 2 HP at risk[\s\S]*Drink potion/);
    frame();frame();
    assert.ok(game.s.combat);
    assert.equal(game.timers.poison,.001);
    assert.equal(game.s.party[0].hp,2);
    assert.equal(game.s.bag.potion,1);
    if(drink)listeners.keydown({key:'4',code:'Digit4',preventDefault(){}});
    else listeners.click({detail:0,target:{closest:()=>({dataset:{cmd:'close'}})}});
    const hp=game.s.party[0].hp;
    assert.ok(!elements.modal.open);
    frame();frame();
    assert.equal(game.timers.poison,0);
    assert.equal(game.s.party[0].hp,hp-2);
    assert.equal(game.s.bag.potion,drink?0:1);
    assert.equal(!!game.s.dead,!drink);
    if(slot==='checkpoint')assert.equal(data.get(id+'.checkpoint'),saved);
  }
});

test('Combat resumes without opening the pack if no drink is ready or poison is survivable',async()=>{
  const {game:g}=await boot();
  const state=matronSnapshot(g);
  for(const [hp,potion,brewSeconds] of [[2,0,0],[2,1,1],[3,1,0]]){
    state.party[0].hp=hp;
    state.bag.potion=potion;
    state.brewSeconds=brewSeconds;
    const saved=JSON.stringify(state);
    const {game,elements,frame}=await boot({localStorage:{getItem:k=>k===id?saved:null,setItem(){}}});
    assert.ok(game.s.combat);
    assert.ok(!elements.modal.open);
    assert.equal(game.timers.brew,brewSeconds);
    frame();frame();
    assert.equal(game.s.party[0].hp,hp-2);
    assert.equal(game.s.bag.potion,potion);
    assert.equal(!!game.s.dead,hp===2);
  }
});

for(const coarse of [false,true])for(const hp of [1,2]){
  test('Pack flags a low ale roll only when poison can still kill, HP='+hp+', touch='+coarse,async()=>{
    const {game:g}=await boot();
    const state=matronSnapshot(g);
    state.party[0].hp=hp;
    state.bag.ale=1;
    const saved=JSON.stringify(state);
    const h=await boot({coarse,localStorage:{getItem:k=>k===id?saved:null,setItem(){}}});
    const warning=h.elements.modal.innerHTML.match(/id="pack-poison">([^<]+)/)[1];
    assert.equal(warning.includes('Ale may heal too little.'),hp===1);
    h.game.dice=()=>1;
    h.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd:'ale',arg:'pack'}})}});
    h.frame();h.frame();
    assert.equal(h.game.s.bag.ale,0);
    assert.equal(h.game.s.bag.potion,1);
    assert.equal(!!h.game.s.dead,hp===1);
  });
}

for(const coarse of [false,true])test('Fatal poison explains disabled drinks before equipment, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  g.s.combat={round:1};
  g.s.party[0].hp=2;
  g.s.bag.potion=1;
  g.timers.poison=.1;
  g.timers.brew=.5;
  listeners.keydown({key:'i',preventDefault(){}});
  const html=elements.modal.innerHTML;
  assert.match(html.split('Drink ale')[0],/id="pack-poison"[^<]*Resume play before drinking again/);
  assert.equal(html.split('Resume play before drinking again').length,2);
  listeners.click({detail:0,target:{closest:()=>({dataset:{cmd:'potion',arg:'pack'}})}});
  assert.ok(elements.modal.open,'A delayed drink request must leave the Pack paused');
  assert.equal(g.s.bag.potion,1);
  assert.equal(g.timers.brew,.5);
});
