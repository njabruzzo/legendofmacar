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