'use strict';
const assert=require('node:assert/strict');
const {pose,point,timing}=require('./Maul');
const css=require('node:fs').readFileSync(__dirname+'/screen.css','utf8');

// Only the lone, unfocused first-person Awaken action shares this layout.
const media='@media (orientation:portrait) and (min-width:320px) and (max-width:430px) and (min-height:540px){';
assert(css.includes(media));
const rules=css.slice(css.lastIndexOf(media)).split('\n}')[0];
const game='#game.touch:not(.battle,.behind)';
function rule(selector){
  const start=rules.indexOf(selector+'{');
  assert(start>=0,'Missing '+selector);
  return rules.slice(start+selector.length+1).split('}')[0];
}
const prompt=rule(game+' #focus:empty + #prompt:has(> .awaken:only-child)');
const hand=rule(game+':has(#focus:empty + #prompt > .awaken:only-child) #world #maul.hand');
const [,top]=prompt.match(/top:([\d.]+)%/);
const [,limit,factor,reserve]=hand.match(/width:min\(([\d.]+)%,([\d.]+)vh - ([\d.]+)px\)/);
assert(hand.includes('width:min('+limit+'%,'+factor+'dvh - '+reserve+'px)'), 'Dynamic viewport must match fallback');
assert.match(hand,/left:50%;right:auto;transform:translateX\(-60%\)/);

// Outer vertices of the face, crown and cheek in Maul.draw. Sample the
// complete strike including lift and drop, at the highest walking bob.
const head=[[-113,-420],[-101,-437],[-81,-455],[109,-455],[127,-432],
  [127,-375],[107,-356],[-101,-356],[-113,-374]];
for(const quiet of [false,true]){
  let highest=Infinity;
  for(let ms=1;ms<timing.duration*1000;ms++){
    const rig=pose({remaining:timing.duration-ms/1000,quiet,walk:-1,time:Math.PI});
    if(!rig.opacity)continue;
    for(const [u,v] of head)highest=Math.min(highest,point(rig,u,v).y+rig.drop-1.5);
  }
  assert(Number.isFinite(highest),'Expected a visible strike');
  for(const w of [320,359,360,390,430]){
    for(let h=540;h<=960;h++){
      const width=Math.min(w*limit/100,h*factor/100-reserve);
      const headTop=h-(960-highest)*width/1280;
      const buttonTop=h*top/100;
      const size=w+'×'+h+' quiet='+quiet;
      assert(buttonTop>h/2+12,'Prompt covers guard reticle at '+size);
      // Reserve a 48px row for enlarged single-line text and its frame.
      assert(headTop>buttonTop+48,'Maul crosses Awaken at '+size);
    }
  }
}
console.log('Portrait swings clear lone Awaken and leave the reticle visible');
