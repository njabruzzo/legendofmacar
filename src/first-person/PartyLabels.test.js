'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

function click(h,cmd,arg=''){
  h.listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
}
function label(element,cmd,arg){
  const button=element.innerHTML.match(new RegExp('<button [^>]*data-cmd="'+cmd+'" data-arg="'+arg+'"[^>]*>'));
  assert.ok(button,'Missing '+cmd+' '+arg);
  return button[0].match(/aria-label="([^"]+)"/)[1];
}

test('Party names announce remaining health and Macar’s available runes',async()=>{
  const h=await bootPlay();
  const portrait=i=>label(h.elements.party,'hero',i);
  const hero=h.game.s.party[0];
  assert.ok(portrait(0).includes(hero.hp+' of '+hero.max+' HP'));
  assert.match(portrait(0),/3 of 3 runes/);
  hero.hp-=3;h.game.s.focus=1;
  click(h,'use');
  assert.ok(portrait(0).includes(hero.hp+' of '+hero.max+' HP'));
  assert.match(portrait(0),/1 of 3 runes/);
  assert.match(portrait(1),/Pordum.*HP/);
  assert.doesNotMatch(portrait(1),/runes/);
});

async function withCheckpoint(change){
  const id='legendofmacar.underworld.book1.v2';
  const {game}=await bootPlay();
  game.s.lv=4;
  const primary=JSON.stringify(game.s);
  change(game);
  const data=new Map([[id,primary],[id+'.checkpoint',JSON.stringify(game.s)]]);
  return bootPlay({localStorage:{getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)}});
}

test('A Vigor checkpoint can change maximum HP without changing current HP',async()=>{
  const h=await withCheckpoint(game=>{
    const hp=game.s.party[0].hp;
    game.train('vigor');
    game.s.party[0].hp=hp;
  });
  const before=h.game.s.party[0];
  click(h,'menu');click(h,'load');click(h,'restore');
  const after=h.game.s.party[0];
  assert.equal(before.hp,after.hp);
  assert.equal(after.max,before.max+6);
  assert.ok(label(h.elements.party,'hero',0).includes(after.hp+' of '+after.max+' HP'));
  assert.ok(h.elements.party.innerHTML.includes('<small>'+after.hp+' / '+after.max+'</small>'));
});

test('Restoring a dispersed brother replaces his unrecruited portrait at equal HP, level and focus',async()=>{
  const h=await withCheckpoint(game=>Object.assign(game.s.party[1],{up:true,hp:0}));
  const portrait=()=>label(h.elements.party,'hero',1);
  assert.match(portrait(),/Pordum.*Fallen/);
  click(h,'menu');click(h,'load');click(h,'restore');
  assert.ok(h.game.s.party[1].up);
  assert.match(h.elements.party.innerHTML,/Pordum<\/strong>.*?Dispersed/);
  assert.match(portrait(),/Pordum.*Dispersed.*Rest to revive/);
  click(h,'menu');click(h,'reset');click(h,'fresh');
  assert.match(portrait(),/Pordum.*Fallen/);
});

test('Equipment names include bonuses and change when a different hammer is equipped',async()=>{
  const h=await bootPlay();
  h.game.s.gear.push('rune');
  click(h,'pack');
  const item=id=>label(h.elements.modal,'equip',id);
  assert.match(item('iron'),/Seam hammer.*1d8 bludgeoning.*Equipped/);
  assert.match(item('mail'),/Armor class 16.*Equipped/);
  assert.match(item('rune'),/Rune Hammer.*\+2 to hit and damage.*Equip$/);
  click(h,'equip','rune');
  assert.match(item('rune'),/Equipped$/);
  assert.match(item('iron'),/Equip$/);
});
