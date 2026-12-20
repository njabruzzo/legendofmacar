'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const timer of ['swing','evade','stun'])test('Rune picker explains '+timer+' and preserves the selection dialog',async()=>{
  const {game:g,listeners,elements,frame}=await boot();
  g.s.party[3].up=true;
  const press=key=>listeners.keydown({key,preventDefault(){}});
  frame();
  if(timer==='swing'){
    press('1');
    listeners.keyup({key:'1'});
  }else if(timer==='evade')press(' ');
  else g.timers.stun=.4;
  assert(g.timers[timer]>0);
  press('r');
  const modal=elements.modal;
  assert.match(modal.innerHTML,/Resume play/);
  assert.match(modal.innerHTML,/data-cmd="power" data-arg="3"[^>]*disabled/);
  press('4');
  assert(modal.open);
  assert.equal(g.s.focus,3);
  press('r');
  for(let i=0;i<17;i++)frame(50);
  press('r');press('4');
  assert(!modal.open);
  assert.equal(g.s.focus,2);
  assert(g.timers.shield>0);
});

test('Combat portraits explain why a rune is unavailable during recovery',async()=>{
  const {game:g,listeners,elements}=await boot({coarse:true});
  g.s.combat={round:1};
  g.timers.swing=.3;
  listeners.click({target:{closest:()=>({dataset:{cmd:'hero',arg:'0'}})},detail:1});
  assert.match(elements.modal.innerHTML,/Resume play/);
  assert.match(elements.modal.innerHTML,/data-cmd="power"[^>]*disabled/);
});

for(const coarse of [false,true])test('A dodge during a maul swing reports the longer casting delay, touch='+coarse,async()=>{
  const {game:g,listeners,elements,frame}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  frame();
  g.command('attack');
  g.dodge(1,0);
  assert.ok(g.timers.swing>g.timers.evade&&g.timers.evade>0);
  const delay=g.timers.swing;
  click('powers');
  frame(100);
  assert.equal(g.strikeDelay,delay);
  const note=elements.modal.innerHTML;
  assert.match(note,/finish your attack/);
  assert.ok(note.includes((Math.ceil(delay*10)/10).toFixed(1)+' s of play remaining'));
  click('close');
  for(let i=0;i<20;i++)frame(50);
  click('powers');
  assert.doesNotMatch(elements.modal.innerHTML,/of play remaining/);
});
for(const coarse of [false,true])for(const delay of [0,.4]){
  test('Empty runes explain recharge on picker and combat sheet, delay='+delay+', touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    g.s.combat={round:1};
    g.s.focus=0;
    g.timers.swing=delay;
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    for(const cmd of ['powers','hero']){
      click(cmd,'0');
      const html=elements.modal.innerHTML;
      assert.match(html,/Hit or block to recover a rune/);
      assert.match(html,/data-cmd="power" data-arg="0"[^>]*disabled/);
      if(delay)assert.match(html,/finish your attack/);
      click('close');
    }
  });
}
