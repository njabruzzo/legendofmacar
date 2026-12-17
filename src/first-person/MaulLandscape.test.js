'use strict';
const assert=require('node:assert/strict');
const {pose,point,timing}=require('./Maul');
const css=require('node:fs').readFileSync(__dirname+'/screen.css','utf8');
const phone=css.slice(css.lastIndexOf('@media (orientation:landscape) and (max-height:580px)'));
assert.match(phone,/#actions\s*\{bottom:var\(--action-bottom\)/);
const [,inset]=phone.match(/--action-bottom:max\(([\d.]+)vh,env\(safe-area-inset-bottom/);
const [,base,factor,maxW,maxH]=phone.match(/width:clamp\(min\(100vw,(\d+)vh\),calc\((\d+) \* var\(--bar-height\)\),min\((\d+)vw,(\d+)vh\)\)/);
assert.match(phone,/--bar-height:calc\(var\(--action-bottom\) \+ var\(--tile\) \+ 16px\)/);
assert.match(phone,/translate\(min\(-50%,calc\(50vw - 100%\)\)/);
const [,travel,reserve]=phone.match(/max\(0px,calc\(([\d.]+)% - var\(--action-bottom\) - var\(--tile\) - (\d+)px\)\)/);

// Project the hand and steel outlines throughout the swing, guard and dig.
// Include the extreme walk bob and sway, not just the held combat poses.
const corners=[[-113,-420],[-81,-455],[109,-455],[127,-432],[127,-375],[-101,-356]];
let lowest=0,highest=960,left=1280,right=0;
for(let i=0;i<=570;i++){
  for(const state of [{remaining:i/1000},{blocking:i/570},{digging:timing.dig*i/570}]){
    const rig=pose(state);
    for(const grip of rig.grips)lowest=Math.max(lowest,grip.y+44+7);
    for(const [u,v] of corners){
      const {x,y}=point(rig,u,v);
      highest=Math.min(highest,y-7);lowest=Math.max(lowest,y+7);
      left=Math.min(left,x-7);right=Math.max(right,x+7);
    }
  }
}
for(const [w,h,safe] of [[320,240,0],[320,240,34],[480,240,34],[740,256,34],[480,320,0],[568,320,0],[640,320,34],
  [812,375,21],[844,390,34],[1024,580,0],[1280,320,21]]){
  const tile=Math.min(w*.07,h*.11),bottom=Math.max(h*inset/100,safe);
  const needed=factor*(bottom+tile+16);
  const width=Math.max(Math.min(w,h*base/100),Math.min(needed,w*maxW/100,h*maxH/100));
  const scale=width/1280;
  const dy=Math.max(0,960*scale*travel/100-bottom-tile-reserve);
  const x=Math.min((w-width)/2,w-width),y=h-960*scale+dy;
  const bar=h-bottom-tile-4-12; // label gap and line height
  const size=w+'×'+h+' with '+safe+'px inset';
  assert(y+lowest*scale<bar,'Fist or head under actions at '+size);
  assert(x+left*scale>=0&&x+right*scale<=w&&y+highest*scale>=0,'Head cropped at '+size);
  assert(y+960*scale>=h-1e-6,'Sleeve ends visible at '+size);
}
console.log('Landscape maul clears actions and home indicator across short and ultrawide phones');
