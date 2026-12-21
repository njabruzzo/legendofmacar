'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const first of ['potion','ale'])test('Respect shared drink recovery after '+first,async()=>{
  const {game:g,listeners,elements,frame}=await boot({coarse:first==='ale'});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  const key=key=>listeners.keydown({key,preventDefault(){}});
  frame();
  g.s.party[0].hp=1;
  g.rng=()=>0;
  click('pack');click(first);
  const remaining=g.s.bag.potion,hp=g.s.party[0].hp;
  assert(hp>1&&g.timers.brew>0);
  key('4');
  assert.match(elements.notice.innerHTML,/before drinking again/);
  assert.equal(g.s.bag.potion,remaining);
  assert.equal(g.s.party[0].hp,hp);
  click('pack');
  g.timers.brew=.301;
  click('close');click('pack');
  frame(50);
  assert.equal(g.timers.brew,.301);
  assert.match(elements.modal.innerHTML,/0\.4 s of play remaining/);
  assert.match(elements.modal.innerHTML,/Resume play before drinking again/);
  for(const cmd of ['ale','potion'])
    assert.match(elements.modal.innerHTML,new RegExp('data-cmd="'+cmd+'"[^>]*disabled'));
  click('close');
  for(let n=0;n<33;n++)frame(50);
  click('pack');
  assert.doesNotMatch(elements.modal.innerHTML,/of play remaining/);
  assert.doesNotMatch(elements.modal.innerHTML,/data-cmd="potion"[^>]*disabled/);
  click('potion');
  assert.equal(g.s.bag.potion,remaining-1);
  assert(g.s.party[0].hp>hp);
});

for(const type of ['ale','potion'])for(const destination of ['play','menu']){
  test('A delayed pack '+type+' cannot spend supplies in '+destination,async()=>{
    const {game:g,listeners,elements}=await boot({coarse:true});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.party[0].hp=1;
    const before=g.s.bag[type];
    click('pack');
    const button=elements.modal.innerHTML.split('data-cmd="'+type+'"')[1].split('>')[0];
    const arg=button.match(/data-arg="([^"]*)"/)?.[1];
    click('close');
    if(destination==='menu')click('menu');
    click(type,arg);
    assert.equal(g.s.bag[type],before);
    assert.equal(g.s.party[0].hp,1);
    assert.equal(g.timers.brew,0);
    if(destination==='menu'){
      assert(elements.modal.open);
      click('close');
    }
    click('pack');
    click(type,arg);
    assert.equal(g.s.bag[type],before-1);
    assert(g.s.party[0].hp>1);
  });
}

for(const shifted of [false,true])test('Drink from the paused pack with '+(shifted?'Shift+4':'4')+' exactly once',async()=>{
  const {game:g,listeners,elements,frame}=await boot();
  const press=(key,extra={})=>listeners.keydown({key,preventDefault(){},...extra});
  const drink=(extra={})=>press(shifted?'$':'4',{code:'Digit4',shiftKey:shifted,...extra});
  const hero=g.s.party[0],bag=g.s.bag;
  hero.hp=2;
  bag.potion=2;
  const ale=bag.ale;
  g.s.combat={round:1};
  g.timers.poison=.001;
  press('i');
  assert.match(elements.modal.innerHTML,/Poison can be fatal/);
  assert.ok(elements.modal.innerHTML.includes('Drink potion [4]'));
  drink({repeat:true});
  drink({ctrlKey:true});
  drink({isComposing:true});
  frame();
  assert.ok(elements.modal.open);
  assert.equal(hero.hp,2);
  assert.equal(bag.potion,2);
  assert.equal(g.timers.poison,.001);
  drink();
  assert.equal(elements.modal.open,false);
  assert.ok(hero.hp>2);
  assert.equal(bag.potion,1);
  assert.equal(bag.ale,ale);
  assert.ok(g.timers.brew>0);
});

for(const reason of ['empty','full','recovering'])test('4 keeps the pack paused when the potion is disabled · '+reason,async()=>{
  const {game:g,listeners,elements,frame}=await boot();
  const press=key=>listeners.keydown({key,preventDefault(){}});
  const hero=g.s.party[0],bag=g.s.bag;
  const hp=hero.hp=reason==='full'?hero.max:2;
  const potions=bag.potion=reason==='empty'?0:1;
  bag.ale=1;
  const delay=g.timers.brew=reason==='recovering'?.5:0;
  press('p');
  assert.match(elements.modal.innerHTML,/data-cmd="potion"[^>]*disabled/);
  const time=g.time;
  press('4');
  frame();
  assert.ok(elements.modal.open);
  assert.equal(elements.modal.className,'pack');
  assert.equal(g.time,time);
  assert.equal(hero.hp,hp);
  assert.equal(bag.potion,potions);
  assert.equal(bag.ale,1);
  assert.equal(g.timers.brew,delay);
});

test('A delayed toolbar potion cannot spend a Pack drink or resume combat',async()=>{
  const {game:g,listeners,elements,frame}=await boot({coarse:true});
  g.s.party[0].hp=1;
  frame();
  const arg=elements.actions.innerHTML.match(/data-cmd="potion" data-arg="([^"]*)"/)[1];
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const before=g.s.bag.potion;
  click('pack');
  click('potion',arg);
  assert.equal(g.s.bag.potion,before);
  assert.ok(elements.modal.open);
  click('potion','pack');
  assert.equal(g.s.bag.potion,before-1);
  assert.ok(!elements.modal.open);
});
