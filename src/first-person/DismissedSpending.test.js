'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Closing the forge protects ingredients, touch='+coarse,async()=>{
    const {game:g,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const bag=g.s.bag;
    bag.barley=bag.resin=1;
    const before=bag.potion;
    click('forge');
    click('close');
    click('craft','healing_potion');
    assert.equal(bag.potion,before);
    assert.equal(bag.barley+bag.resin,2);
    click('forge');
    click('craft','healing_potion');
    assert.equal(bag.potion,before+1);
  });
  test('Switching character sheets protects talent points, touch='+coarse,async()=>{
    const {game:g,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.lv=4;
    g.s.party[1].up=true;
    click('hero','0');
    click('close');
    click('hero','1');
    click('train','might');
    assert.equal(g.points,1);
    click('close');
    click('hero','0');
    click('train','might');
    assert.equal(g.points,0);
    assert.equal(g.s.talents.might,1);
  });
}

for(const coarse of [false,true]){
  test('Trade and equipment require their own menus, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const floor=g.maps.findIndex(rooms=>rooms?.some(r=>r.action==='noz'));
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const trader=g.items.find(item=>item.act==='noz');
    g.s.ix=trader.ix;
    g.floor.cleared.push(trader.ix);
    // The menu test begins after the actual patrol has been defeated.
    g.floor.foes[trader.ix]=[];
    Object.assign(g.p,{x:trader.x,y:trader.y+1.3,yaw:0});
    g.s.bag.gp=20;
    g.addGear('star_hammer');
    g.s.weapon='iron';
    click('use');
    assert.match(elements.modal.innerHTML,/Noz the trader/);
    click('equip','star_hammer');
    assert.equal(g.s.weapon,'iron');
    const potions=g.s.bag.potion;
    click('trade','potion');
    assert.equal(g.s.bag.potion,potions+1);
    click('close');
    click('pack');
    click('trade','potion');
    assert.equal(g.s.bag.gp,10);
    click('equip','star_hammer');
    assert.equal(g.s.weapon,'star_hammer');
  });
}

for(const coarse of [false,true])for(const destination of ['play','hero','menu']){
  test('Leaving Spells for '+destination+' cancels delayed Shield wall, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.party[3].up=true;
    const focus=g.s.focus;
    click('powers');
    click('close');
    if(destination==='hero')click('hero','0');
    if(destination==='menu')click('menu');
    click('power','3');
    assert.equal(g.s.focus,focus);
    assert(!g.timers.shield);
    if(destination!=='play'){
      assert(elements.modal.open);
      assert.equal(elements.modal.className,destination);
      click('close');
    }
    click('powers');
    click('power','3');
    assert.equal(g.s.focus,focus-1);
    assert(g.timers.shield>0);
  });
}

test('A combat sheet can cast only its displayed companion power',async()=>{
  const {game:g,listeners,elements}=await boot();
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  g.s.party[3].up=true;
  g.s.combat={round:1};
  click('hero','0');
  click('power','3');
  assert(elements.modal.open&&!g.timers.shield);
  click('close');
  click('hero','3');
  click('power','3');
  assert(g.timers.shield>0);
});

for(const fromPicker of [false,true])test('Rune strike ignores a delayed '+(fromPicker?'Spells':'toolbar')+' click across a panel change',async()=>{
  const {game:g,listeners,elements}=await boot({coarse:true});
  g.spawn(0,['orc'],false);
  g.alert(0);
  const foe=g.mobs.find(m=>m.key==='orc');
  Object.assign(g.p,{x:foe.x,y:foe.y+3,yaw:0});
  assert.equal(g.aim(g.runeReach),foe);
  const click=button=>listeners.click({target:{closest:()=>button},detail:1});
  const picker={dataset:{cmd:'power',arg:'0'}},toolbar={dataset:{cmd:'power',arg:'0'}};
  elements.modal.contains=b=>b===picker;
  const focus=g.s.focus;
  click({dataset:{cmd:'powers'}});
  if(fromPicker)click({dataset:{cmd:'close'}});
  click(fromPicker?picker:toolbar);
  assert.equal(g.s.focus,focus);
  assert.equal(elements.modal.open,!fromPicker);
  click(fromPicker?toolbar:picker);
  assert.equal(g.s.focus,focus-1);
});

for(const panel of ['pack','menu','powers'])test('A late Dodge leaves '+panel+' paused and preserves stamina',async()=>{
  const {game:g,listeners,elements}=await boot({coarse:true});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  const before=g.p.stamina;
  click(panel);
  click('dodge');
  assert.ok(elements.modal.open);
  assert.equal(elements.modal.className,panel);
  assert.equal(g.p.stamina,before);
  assert.equal(g.timers.evade,0);
  click('close');
  click('dodge');
  assert.ok(g.timers.evade>0);
  assert.ok(g.p.stamina<before);
});

for(const cmd of ['attack','lock','use','guard'])test('Assistive '+cmd+' cannot dismiss a paused Pack',async()=>{
  const {game:g,listeners,elements}=await boot();
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  click('pack');
  const calls=[];
  g.command=action=>calls.push(action);
  click(cmd);
  assert.ok(elements.modal.open);
  assert.deepEqual(calls,[]);
  click('close');
  click(cmd);
  if(cmd!=='guard')assert.deepEqual(calls,[cmd]);
});

for(const coarse of [false,true])test('Dismissed menu cannot spend the room search, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  click('menu');
  const button=elements.modal.innerHTML.match(/<button[^>]*data-cmd="search"[^>]*>/)[0];
  const arg=button.match(/data-arg="([^"]*)"/)?.[1];
  click('close');
  click('search',arg);
  assert.ok(!g.floor.searched.includes(g.s.ix));
  click('pack');
  click('search',arg);
  assert.ok(elements.modal.open);
  assert.ok(!g.floor.searched.includes(g.s.ix));
  click('close');
  g.s.ix=1;
  click('menu');
  click('search',arg);
  assert.ok(elements.modal.open);
  assert.ok(!g.floor.searched.includes(1));
  const current=elements.modal.innerHTML.match(/<button[^>]*data-cmd="search"[^>]*>/)[0];
  click('search',current.match(/data-arg="([^"]*)"/)[1]);
  assert.ok(g.floor.searched.includes(g.s.ix));
  assert.ok(!elements.modal.open);
});
