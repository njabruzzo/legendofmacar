'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const guide of [false,true])for(const coarse of [false,true])
for(const rear of [false,true])for(const pin of [false,true])
test('West vault, guide='+guide+', touch='+coarse+', rear='+rear+', pin='+pin,async()=>{
  let expire;
  const {game:g,frame,listeners:l,elements:{hint,prompt,modal,notice}}=await boot({coarse,audio:{innerWidth:460,innerHeight:250,setTimeout(fn,ms){if(ms===3400)expire=fn;}}});
  const key=k=>{l.keydown({key:k,preventDefault(){}});l.keyup({key:k});};
  const click=(cmd,arg)=>l.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const use=()=>coarse?click('use'):key('e');
  if(rear)key('o');
  assert.equal(g.behindMacar,rear);
  if(pin)g.command('pin',6);
  g.rng=()=>.5;
  frame();use();
  for(let i=0;i<34&&!modal.open;i++)frame();
  assert(modal.open);
  coarse?click('close'):key('e');
  if(coarse){click('menu');click('search','room-1-0');}else key('f');
  frame(100);
  assert(g.floor.searched.includes(0));
  assert.match(hint.innerHTML,/Split stone/);
  if(!guide)click('dismissGuide');
  const {x,y}=g.area.secret,xp=g.s.xp,bag={...g.s.bag};
  Object.assign(g.p,{x:x+2.1,y,yaw:-Math.PI/2});
  frame(100);
  assert.match(prompt.innerHTML,/data-cmd="use".*Press the glowing seal/);
  assert.doesNotMatch(hint.innerHTML,/directions/);
  use();
  assert(g.floor.open[0]);
  assert.equal(g.s.xp,xp+120);
  assert.equal(g.s.bag.gp,bag.gp);
  g.p.x=x+.8;
  frame(100);
  assert.equal(g.nearby(),null);
  assert.match(notice.innerHTML,/A hidden vault opens/);
  if(coarse)assert.equal(notice.className,'vault-report');
  for(let i=0;i<10;i++)frame(100);
  assert.match(prompt.innerHTML,/data-cmd="use".*Loot the secret vault/);
  assert.doesNotMatch(hint.innerHTML,/directions/);
  use();frame(100);
  assert(g.floor.vaults[0]);
  assert.match(notice.innerHTML,/Vault looted · 26 gold/);
  if(coarse){
    assert.equal(notice.className,'vault-report');
    assert.match(notice.innerHTML,/aria-hidden="true">Vault · 26 gold · 1 starmetal/);
  }
  expire();frame(100);
  assert(notice.hidden);
  assert.equal(g.s.xp,xp+270);
  assert.equal(g.s.bag.gp,bag.gp+26);
  assert.equal(g.s.bag.starmetal,bag.starmetal+1);
  assert.equal(g.s.bag.potion,bag.potion+1);
  assert(g.emptyChests.some(o=>o.ix===0&&o.spent&&o.act==='vault'));
  assert.equal(prompt.innerHTML,'');
  assert.equal(hint.innerHTML.includes('Split stone'),guide);
  const after=JSON.stringify(g.s.bag);
  g.command('use');frame(100);
  assert.equal(JSON.stringify(g.s.bag),after);
  assert.equal(g.s.xp,xp+270);
  assert.equal(g.allies,1);
  assert.equal(g.floor.pin,pin?6:undefined);
});
