'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';
const click=(h,cmd)=>h.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd}})}});
const key=(h,key,extra={})=>h.listeners.keydown({key,preventDefault(){},...extra});

test('Menu camera redraws the frozen strike in both views without advancing it',async()=>{
  const h=await boot(),g=h.game;
  const draws=[];
  h.view.render=game=>draws.push(game.behindMacar);
  h.frame();
  g.strike();
  for(const ms of [75,125,150,150,100]){
    h.frame(ms);
    click(h,'menu');
    const {time}=g,remaining=g.timers.swing;
    draws.length=0;
    for(const behind of [true,false]){
      click(h,'camera');
      assert.equal(draws.at(-1),behind);
      h.frame(40);
      assert.equal(g.time,time);
      assert.equal(g.timers.swing,remaining);
      assert.ok(h.elements.modal.open);
    }
    assert.deepEqual(draws,[true,false]);
    click(h,'close');
    h.frame();
  }
  assert.equal(g.timers.swing,0);
});

test('A camera click needs a running expedition and a working scene',async()=>{
  const failed=await boot({firstDrawError:new Error('No scene')});
  click(failed,'camera');
  assert.equal(failed.startupFailure,'The dungeon view could not start.');
  const h=await boot();
  h.elements.scene.events.webglcontextlost({preventDefault(){}});
  let draws=0;
  h.view.render=()=>draws++;
  click(h,'camera');
  assert.equal(h.game.behindMacar,false);
  assert.equal(draws,0);
});

test('Camera button keeps menu focus and stores the view independently of the expedition',async()=>{
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({coarse:true,localStorage});
  assert.equal(h.game.behindMacar,false);
  assert.doesNotMatch(h.elements.game.className,/\bbehind\b/);
  h.game.s.days=4;
  click(h,'menu');click(h,'save');
  const checkpoint=data.get(id+'.checkpoint');
  click(h,'menu');
  const modal=h.elements.modal,original=modal.innerHTML;
  assert.match(original,/data-cmd="camera"[^>]*aria-label="Camera · First person"/);
  const control={setAttribute(k,v){this[k]=v;}};
  modal.querySelector=q=>q==='[data-cmd="camera"]'?control:null;
  click(h,'camera');
  assert.equal(modal.innerHTML,original);
  assert.equal(control.textContent,'Camera · Behind Macar');
  assert.equal(control['aria-label'],control.textContent);
  assert.equal(h.game.behindMacar,true);
  assert.equal(JSON.parse(data.get(id+'.options')).behindMacar,true);
  click(h,'reset');click(h,'fresh');h.frame();
  assert.equal(h.game.s.days,1);
  assert.equal(h.game.behindMacar,true);
  assert.equal(data.get(id+'.checkpoint'),checkpoint);
  click(h,'menu');click(h,'load');click(h,'restore');h.frame();
  assert.equal(h.game.s.days,4);
  assert.equal(h.game.behindMacar,true);
  assert.equal(Object.hasOwn(JSON.parse(data.get(id)),'behindMacar'),false);
  const resumed=await boot({localStorage});
  assert.equal(resumed.game.s.days,4);
  assert.equal(resumed.game.behindMacar,true);
});

test('O switches the camera only in play and leaves V for sound',async()=>{
  const h=await boot({localStorage:{getItem:k=>k.endsWith('.options')?'{"behindMacar":"true"}':null,setItem(){}}});
  assert.equal(h.game.behindMacar,false);
  assert.doesNotMatch(h.elements.game.className,/\bbehind\b/);
  key(h,'O');
  assert.match(h.elements.game.className,/\bbehind\b/);
  assert.equal(h.game.behindMacar,true);
  key(h,'o',{repeat:true});key(h,'o',{ctrlKey:true});key(h,'v');
  key(h,'Escape');key(h,'o');
  assert.equal(h.game.behindMacar,true);
  assert.match(h.elements.modal.innerHTML,/Sound off/);
  click(h,'close');key(h,'o');
  assert.equal(h.game.behindMacar,false);
  assert.doesNotMatch(h.elements.game.className,/\bbehind\b/);
});

for(const coarse of [false,true])test('Dismissed camera buttons cannot overwrite the saved view, touch='+coarse,async()=>{
  const saved=new Map();
  const h=await boot({coarse,localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}});
  const modal=h.elements.modal;
  const stale={dataset:{cmd:'camera'}},fresh={dataset:{cmd:'camera'}};
  const activate=button=>h.listeners.click({detail:1,target:{closest:()=>button}});
  click(h,'menu');
  modal.contains=button=>button===stale;
  click(h,'close');
  const initial=saved.get(id+'.options');
  activate(stale);
  assert.equal(h.game.behindMacar,false);
  assert.equal(saved.get(id+'.options'),initial);
  click(h,'menu');
  modal.contains=button=>button===fresh;
  activate(stale);
  assert.equal(h.game.behindMacar,false);
  activate(fresh);
  assert.equal(h.game.behindMacar,true);
  assert.equal(JSON.parse(saved.get(id+'.options')).behindMacar,true);
  click(h,'close');
  key(h,'o');
  assert.equal(h.game.behindMacar,false);
});
