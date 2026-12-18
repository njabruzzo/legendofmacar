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
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [caster]=g.mobs;
  Object.assign(caster,source);
  assert.equal(g.receive(caster,true,source),'parry');
  assert.equal(g.s.focus,Math.min(focus+1,3));
  assert.equal(g.message,focus===3?'Deflected · Runes full':'Deflected · Rune restored');
  assert.equal(g.receive(caster,false,source),'parry');
  assert.match(g.message,/double damage/);
}

for(const scenario of ['outside aim','other target','recovering','restored stamina']){
  const g=new Expedition(book,null,()=>.5);
  g.mobs=[];
  g.spawn(0,['orc','orc'],false);
  const [attacker,other]=g.mobs;
  Object.assign(g.p,{yaw:0,pitch:0,stamina:0});
  Object.assign(attacker,{x:g.p.x,y:g.p.y-1.5});
  Object.assign(other,{x:g.p.x,y:g.p.y-5});
  if(scenario==='outside aim')Object.assign(attacker,{x:g.p.x+1.5,y:g.p.y-.7});
  if(scenario==='other target'){
    Object.assign(other,{x:g.p.x+.5,y:g.p.y-1.4});
    g.locked=other;
  }
  if(scenario==='recovering')g.timers.swing=.3;
  g.guarding=true;
  g.timers.parry=.2;
  assert.equal(g.receive(attacker),'parry');
  assert.equal(attacker.stagger,1.05);
  assert.equal(g.canRiposte(attacker),scenario==='restored stamina',scenario);
  assert.equal(g.message.includes('Strike now'),g.canRiposte(attacker),scenario);
}
