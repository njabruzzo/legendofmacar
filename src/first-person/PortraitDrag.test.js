'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function miniature(){
  const {view,elements,listeners,document}=await boot({coarse:true});
  const canvas=document.getElementById('preview'),range=document.getElementById('rotation');
  range.value='0';
  range.step='3';
  canvas.clientWidth=360;
  const captured=new Set();
  canvas.setPointerCapture=id=>captured.add(id);
  canvas.hasPointerCapture=id=>captured.has(id);
  const figure={nextElementSibling:{},querySelector:q=>q==='input'?range:canvas};
  elements.modal.querySelector=q=>q==='.turntable'?figure:null;
  const paints=[];
  view.gallery=()=>{paints.push(+range.value);return true;};
  listeners.click({target:{closest:()=>({dataset:{cmd:'hero',arg:'0'}})},detail:1});
  const send=(type,pointerId,clientX)=>canvas.events[type]?.({pointerId,clientX});
  return {send,range,captured,paints,canvas};
}

for(const angle of [180,-180]){
  test('A stationary miniature tap keeps the slider at '+angle,async()=>{
    const {send,range,paints,canvas}=await miniature();
    range.value=String(angle);
    paints.length=0;
    for(const width of [360,313]){
      canvas.clientWidth=width;
      send('pointerdown',0,80);
      send('pointerup',0,80);
      assert.equal(+range.value,angle);
      assert.deepEqual(paints,[]);
    }
  });
}

for(const end of ['pointerup','pointercancel','lostpointercapture']){
  test('Miniature follows one touch until '+end,async()=>{
    const {send,range,captured}=await miniature();
    send('pointerdown',0,10);
    captured.add(1); // Touch gets implicit capture even without a request.
    send('pointerdown',1,160);
    send('pointermove',1,190);
    assert.equal(+range.value,0);
    send('pointercancel',1);
    send('pointermove',0,55);
    assert.equal(+range.value,45);
    // The last delta can arrive with pointerup, after the final move.
    send(end,0,76);
    const angle=end==='pointerup'?66:45;
    assert.equal(+range.value,angle);
    captured.delete(0);
    send('pointerdown',2,100);
    send('pointermove',2,130);
    assert.equal(+range.value,angle+30);
  });
}
