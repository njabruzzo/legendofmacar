'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true])for(const who of ['kin','macar']){
  test('Ring decision explains permanence and remembers '+who+', touch='+coarse,async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {listeners,elements,frame,game}=await boot({coarse,localStorage});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const key=(key,extra={})=>listeners.keydown({key,preventDefault(){},...extra});
    frame();
    click('use');
    for(let i=0;i<34&&!elements.modal.open;i++)frame();
    const notice=/This choice lasts for the rest of the expedition/;
    assert.match(elements.modal.innerHTML,notice);
    key('1',{repeat:true});key('@',{code:'Digit2',shiftKey:true});
    assert(game.canChooseRing);
    if(coarse){
      click('close');click('journal');
      assert.match(elements.modal.innerHTML,notice);
      click('ring',who);
    }else key(who==='kin'?'1':'2');
    assert.equal(game.s.flags.ring,who);
    const restored=await boot({coarse,localStorage});
    restored.listeners.keydown({key:'j',preventDefault(){}});
    const html=restored.elements.modal.innerHTML;
    assert.match(html,who==='kin'?/Pordum wears it/:/Macar wears it/);
    assert(html.includes(game.ring.effect));
    assert.doesNotMatch(html,notice);
    assert.doesNotMatch(html,/data-cmd="ring"/);
  });
}

for(const coarse of [false,true])test('Dismissed ring choices cannot commit a permanent vow, touch='+coarse,async()=>{
  const {game,listeners,elements,frame}=await boot({coarse});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  frame();
  click('use');
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  assert.match(elements.modal.innerHTML,/data-cmd="ring"/);
  click('close');
  click('ring','kin');
  assert(game.canChooseRing);
  click('journal');
  click('close');
  click('pack');
  const pack=elements.modal.innerHTML;
  click('ring','macar');
  assert(game.canChooseRing);
  assert(elements.modal.open);
  assert.equal(elements.modal.innerHTML,pack);
  click('close');
  click('journal');
  click('ring','kin');
  assert.equal(game.s.flags.ring,'kin');
});

test('Landscape speech keeps the permanent choice warning above the ring buttons',async()=>{
  const {listeners,elements,frame}=await boot({coarse:true});
  frame();
  listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  assert.equal(elements.modal.className,'speech');
  assert.match(elements.modal.innerHTML,/<h3>Mam’s ring<\/h3>\s*<p class="sub">This choice lasts for the rest of the expedition\.<\/p>\s*<button [^>]*data-cmd="ring"/);
  // Compact speech hides secondary text by default. The warning must override it.
  const css=require('node:fs').readFileSync(__dirname+'/screen.css','utf8');
  const compact=css.slice(css.lastIndexOf('.speech .sub{display:none}'));
  assert.match(compact,/\.speech h3\s*\+\s*p\.sub\s*\{[^}]*display:\s*block/);
});
