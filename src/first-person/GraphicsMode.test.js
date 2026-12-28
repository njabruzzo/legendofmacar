'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const initial of [undefined,true,false,'true','false']){
  test('Graphics after reload keeps the active renderer for this session, saved='+JSON.stringify(initial),async()=>{
    let options=JSON.stringify({software:initial,speed:'Fast'}),reloads=0;
    const localStorage={
      getItem:key=>key.endsWith('.options')?options:null,
      setItem(key,value){if(key.endsWith('.options'))options=value;}
    };
    const audio={location:{reload(){reloads++;}}};
    const {elements:{scene,modal},listeners,view}=await boot({localStorage,audio});
    const prepared=[];
    view.prepare=software=>prepared.push(software);
    const active=initial===true;
    const label=software=>'Graphics after reload · '+(software?'Software':'Auto');
    listeners.keydown({key:'Escape',preventDefault(){}});
    const original=modal.innerHTML;
    assert(original.includes('data-cmd="graphics"'));
    assert(original.includes(label(active)));
    const button={
      dataset:{cmd:'graphics'},closest(){return this;},
      setAttribute(key,value){this[key]=value;}
    };
    modal.contains=node=>node===button;
    modal.querySelector=selector=>selector==='[data-cmd="graphics"]'?button:null;
    listeners.click({detail:0,target:button});
    assert.equal(modal.innerHTML,original,'Keep the focused menu button mounted');
    assert.equal(button.textContent,label(!active));
    assert.equal(button['aria-label'],label(!active));
    assert(modal.open);
    assert.equal(JSON.parse(options).software,!active);
    assert.equal(JSON.parse(options).speed,'Fast');
    assert.equal(reloads,0);
    assert.deepEqual(prepared,[]);

    scene.events.webglcontextlost({preventDefault(){}});
    scene.events.webglcontextrestored();
    assert.deepEqual(prepared,[active]);
    assert(modal.open);
    const next=await boot({localStorage,audio});
    next.listeners.keydown({key:'Escape',preventDefault(){}});
    assert(next.elements.modal.innerHTML.includes(label(!active)));
    next.view.prepare=software=>prepared.push(software);
    next.elements.scene.events.webglcontextlost({preventDefault(){}});
    next.elements.scene.events.webglcontextrestored();
    assert.deepEqual(prepared,[active,!active]);
    assert.equal(reloads,0);
  });
}

test('A blocked settings write keeps the previous graphics choice',async()=>{
  const {listeners,elements:{modal}}=await boot({localStorage:{
    getItem:key=>key.endsWith('.options')?'{"software":true}':null,
    setItem(){throw Error('Storage unavailable');}
  }});
  listeners.keydown({key:'Escape',preventDefault(){}});
  listeners.click({target:{closest:()=>({dataset:{cmd:'graphics'}})},detail:1});
  assert.match(modal.innerHTML,/Graphics setting could not be saved/);
  assert.match(modal.innerHTML,/Graphics after reload · Software/);
});
