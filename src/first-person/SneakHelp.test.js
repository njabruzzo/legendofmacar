'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Stealth help follows the active controls, touch='+coarse,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse});
  g.s.steps=23;
  frame(70);
  if(coarse)assert.match(elements.hint.innerHTML,/Tap the stick/);
  else assert.doesNotMatch(elements.hint.innerHTML,/Tap the stick/);
  listeners.click({target:{closest:()=>({dataset:{cmd:'help'}})},detail:0});
  const help=elements.modal.innerHTML;
  assert.match(help,coarse?/Tap the stick.*drag/:/Shift · C · Space/);
  if(!coarse){
    assert.match(help,/Shift\+Tab.*Tab.*Enter or Space/);
    assert.match(help,/Hold 1.*Hold 2/);
  }
  if(coarse)assert.doesNotMatch(help,/Shift\+Tab|WASD|Press G|Press X|right mouse/);
});
