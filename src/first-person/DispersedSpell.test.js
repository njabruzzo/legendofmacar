'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const combat of [false,true]){
  test('Spell list explains a dispersed caster, combat='+combat+', touch='+coarse,async()=>{
    const {game:g,elements,listeners}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    Object.assign(g.s.party[2],{up:true,hp:0});
    if(combat)g.s.combat={round:1};
    function inspect(){
      click('powers');
      const row=elements.modal.innerHTML.split('data-arg="2"')[1].split('</button>')[0];
      click('close');
      return row;
    }
    const alone=inspect();
    assert.match(alone,/disabled/);
    assert.match(alone,combat?/Leave combat and make camp/:/Make camp/);
    g.s.party[4].up=true;
    const prayer=inspect();
    assert.match(prayer,/aria-label="Deadeye · Dispersed/);
    assert.match(prayer,/Cast Stone prayer/);
    g.s.focus=0;
    assert.doesNotMatch(inspect(),/Cast Stone prayer/);
    g.s.party[2].hp=1;
    g.s.focus=1;
    const ready=inspect();
    assert.doesNotMatch(ready,/Dispersed|disabled/);
    assert.match(ready,/interrupt their attacks/);
  });
}
