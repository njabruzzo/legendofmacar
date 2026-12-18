'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const clearAtCurrent of [false,true]){
  test('Compass marker removal via '+(clearAtCurrent?'current room':'destination')+', touch='+coarse,async()=>{
    const {game:g,elements,listeners:l}=await boot({coarse});
    const ix=g.world.areas.find(a=>a.ix&&!a.exits.includes(0)).ix;
    const click=(cmd,arg='')=>l.click({target:{closest:()=>({dataset:{cmd,arg:String(arg)}})},detail:1});
    g.command('pin',ix);
    if(coarse)click('map');else l.keydown({key:'m',preventDefault(){}});
    const html=elements.modal.innerHTML;
    const label=i=>html.split('data-cmd="pin" data-arg="'+i+'" aria-label="')[1].split('"')[0];
    assert.match(label(ix),/Remove compass marker/);
    assert.match(label(0),/Track quest/);
    assert.match(html,/Select the marked room/);
    click('pin',clearAtCurrent?0:ix);
    assert.equal(g.floor.pin,undefined);
    assert(!elements.modal.open);
  });
}
