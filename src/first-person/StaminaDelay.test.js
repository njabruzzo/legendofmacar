'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,120,144])for(const vigor of [0,3]){
  test('Only elapsed time after recovery delay restores stamina at '+hz+' Hz, vigor='+vigor,()=>{
    const g=fresh();
    g.mobs=[];
    g.s.talents.vigor=vigor;
    g.dodge(1,0);
    for(let frame=1;frame<=hz;frame++){
      g.tick(1/hz);
      const expected=78+Math.max(0,frame/hz-.67)*(20+4*vigor);
      assert.ok(Math.abs(g.p.stamina-expected)<1e-7,'frame '+frame+' expected '+expected+' got '+g.p.stamina);
    }
  });
}
for(const delay of [0,.009,.023,.04])test('Queued Block stops recovery at cast expiry with delay '+delay,()=>{
  for(const hz of [30,50,60,120,144,240]){
    const g=fresh();
    g.mobs=[];
    g.p.stamina=50;
    g.swingKind='rune';
    g.timers.swing=.023;
    g.timers.regen=delay;
    for(let i=0;i<Math.ceil(hz/10);i++)g.tick(1/hz,{block:true});
    const expected=50+Math.max(0,.023-delay)*20;
    assert(g.guarding);
    assert(Math.abs(g.p.stamina-expected)<1e-7,hz+' Hz expected '+expected+' got '+g.p.stamina);
  }
});
