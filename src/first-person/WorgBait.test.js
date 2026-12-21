'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

function start(g){
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  // Face east from the stairs. Walk the connected row of three pens.
  Object.assign(g.p,{x:16,y:16,yaw:Math.PI/2});
  g.s.ix=3;
  g.guidance();
}
function approach(g,ix){
  for(let i=0;!g.approach();i++){
    assert.ok(i<300&&!g.s.combat,'Reach the next pack undetected');
    g.tick(.02,{forward:1});
  }
  assert.equal(g.approach().ix,ix);
}

for(const coarse of [false,true])test('Worg pens cost one ration each with a single encounter reward, coarse='+coarse,async()=>{
  const saved=new Map(),localStorage={getItem:key=>saved.get(key)??null,setItem:(key,v)=>saved.set(key,v)};
  let host=await boot({coarse,localStorage});
  start(host.game);
  host.game.s.bag.rations=3;
  const click=(cmd,arg='')=>host.listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  const open=()=>coarse?click('approach'):host.listeners.keydown({key:'b',preventDefault(){}});
  for(const ix of [12,14,13]){
    const {game:g,elements,frame}=host;
    approach(g,ix);
    const before=g.s.xp,food=g.s.bag.rations,hide=g.s.bag.hide;
    const xp=g.floor.foes[ix].reduce((sum,m)=>sum+m.xp,0);
    open();
    const dialog=elements.modal;
    assert.match(dialog.innerHTML,/data-cmd="check"/);
    assert.match(dialog.innerHTML,/1 ration/);
    assert.match(dialog.innerHTML,/no hides/i);
    assert.ok(dialog.innerHTML.includes('data-cmd="bait" data-arg="'+ix+'"'));
    const time=g.time;
    frame(100);
    assert.equal(g.time,time);
    click('close');
    assert.equal(g.s.bag.rations,food);
    g.command('bait',ix+1);
    assert.equal(g.s.bag.rations,food,'Stale target cannot spend food');
    g.command('lock');
    assert.ok(g.locked);
    open();click('bait',String(ix));
    assert.equal(dialog.open,false);
    assert.equal(g.s.xp,before+xp);
    assert.equal(g.s.bag.rations,food-1);
    assert.equal(g.s.bag.hide,hide);
    assert.equal(g.s.kills,0);
    assert.equal(g.s.combat,null);
    assert.equal(g.locked,null);
    assert.equal(g.fx.die,undefined);
    assert.ok(g.floor.cleared.includes(ix));
    assert.ok(!g.mobs.some(m=>m.ix===ix));
    host=await boot({coarse,localStorage});
    const restored=host.game;
    restored.command('bait',ix);
    assert.equal(restored.s.xp,before+xp);
    assert.equal(restored.s.bag.rations,food-1);
    assert.ok(!restored.mobs.some(m=>m.ix===ix));
  }
});

test('Empty packs retain the Strength check, with no bait after combat starts',async()=>{
  for(const roll of [0,.99]){
    const {game:g,elements,listeners}=await boot();
    start(g);approach(g,12);
    g.s.bag.rations=0;
    listeners.keydown({key:'b',preventDefault(){}});
    assert.match(elements.modal.innerHTML,/data-cmd="bait"[^>]+ disabled/);
    assert.match(elements.modal.innerHTML,/No rations left.*Roll the die or reconsider/);
    assert.doesNotMatch(elements.modal.innerHTML,/Spend 1 ration/);
    const before=g.s.xp;
    g.command('bait',12);
    assert.equal(g.s.xp,before);
    assert.equal(g.s.bag.rations,0);
    g.rng=()=>roll;
    g.command('check');
    assert.equal(g.s.xp,before+(roll?252:0));
    assert.equal(!!g.s.combat,!roll);
    g.s.bag.rations=1;
    g.command('bait',12);
    assert.equal(g.s.bag.rations,1);
  }
});

test('A roaming warg outside the pens cannot be bought off',async()=>{
  const {game:g}=await boot();
  start(g);
  Object.assign(g.p,{x:48,y:6,yaw:0});
  g.s.ix=10;
  assert.equal(g.approach().ix,10);
  const food=g.s.bag.rations;
  g.command('bait',10);
  assert.equal(g.s.bag.rations,food);
  assert.equal(g.approach().dc,15);
});

for(const cmd of ['bait','check'])test('Reconsider cancels the pending '+cmd+' action',async()=>{
  const {game:g,listeners,elements}=await boot();
  start(g);
  approach(g,12);
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  const before=JSON.stringify(g.s);
  g.roll=()=>20;
  click('approach');
  click('close');
  click(cmd,'12');
  assert.equal(JSON.stringify(g.s)===before,true,'Dismissed decision changed the encounter');
  click('approach');
  click(cmd,'14');
  assert.equal(elements.modal.open,true,'A different pen cannot close this choice');
  assert.equal(JSON.stringify(g.s)===before,true);
  assert.match(elements.modal.innerHTML,/data-cmd="check" data-arg="12"/);
  click(cmd,'12');
  assert.equal(elements.modal.open,false);
  assert(g.floor.cleared.includes(12));
  assert.equal(g.s.bag.rations,JSON.parse(before).bag.rations-(cmd==='bait'?1:0));
});

for(const coarse of [false,true])test('Last ration warning predicts cold camp after a reload, touch='+coarse,async()=>{
  const data=new Map(),localStorage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
  const host=await boot({coarse,localStorage});
  const g=host.game;
  start(g);
  approach(g,12);
  g.s.bag.rations=1;
  g.s.party[0].hp=1;
  const click=(h,cmd,arg='')=>h.listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  click(host,'approach');
  assert.match(host.elements.modal.innerHTML,/last ration.*cold camp/i);
  click(host,'close');
  assert.equal(g.s.bag.rations,1);
  click(host,'approach');
  click(host,'bait','12');
  const restored=await boot({coarse,localStorage});
  const s=restored.game.s,hero=s.party[0];
  assert.equal(s.bag.rations,0);
  assert.ok(restored.game.floor.cleared.includes(12));
  click(restored,'camp');
  assert.match(restored.elements.modal.innerHTML,/Cold camp/);
  click(restored,'rest');
  assert.equal(hero.hp,1+Math.ceil(hero.max*.4));
  assert.equal(s.bag.rations,0);
});
