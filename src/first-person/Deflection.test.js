'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=state=>JSON.parse(JSON.stringify(state));

for(const focus of [0,2,3]){
  const g=new Expedition(book,null,()=>.5);
  g.s.focus=focus;
  g.guarding=true;
  g.timers.parry=.2;
  g.p.yaw=0;
  const source={x:g.p.x,y:g.p.y-2};
  const caster=g.mobs[0];
  assert.equal(g.receive(caster,true,source),'parry');
  assert.equal(g.s.focus,Math.min(focus+1,3));
  assert.equal(g.message,focus===3?'Deflected · Runes full':'Deflected · Rune restored');
  assert.equal(g.receive(caster,false,source),'parry');
  assert.match(g.message,/double damage/);
}
