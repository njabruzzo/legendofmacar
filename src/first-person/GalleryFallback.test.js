'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const failure of ['open','rotate','unavailable']){
  test('Hero sheet keeps its portrait after miniature failure on '+failure,async()=>{
    const {view,elements,listeners,document}=await boot();
    const canvas=document.getElementById('preview'),range=document.getElementById('rotation');
    range.value='0';
    const portrait={hidden:false};
    const figure={hidden:true,nextElementSibling:portrait,querySelector:q=>q==='input'?range:canvas};
    elements.modal.querySelector=q=>q==='.turntable'?figure:null;
    let draws=0;
    view.gallery=()=>{
      if(++draws===1&&failure!=='open')return true;
      if(failure==='unavailable')return false;
      throw Error('preview context lost');
    };
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd,arg:'0'}})},detail:1});
    click('hero');
    if(failure!=='open'){
      assert.equal(figure.hidden,false);
      assert.equal(portrait.hidden,true);
      range.events.input();
    }
    assert.equal(figure.hidden,true);
    assert.equal(portrait.hidden,false);
    assert.ok(elements.modal.open);
    click('close');
    assert.equal(elements.modal.open,false);
  });
}
