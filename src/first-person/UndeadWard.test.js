'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [key,legacy] of [['wight','silver or magic'],['wraith','magic']]){
  for(const restore of [false,true]){
    test(key+' requires a +1 bonus for full damage '+(restore?'after a text ward reload':'at spawn'),()=>{
      // A fixed roll of 17 hits without a critical. The d8 rolls 7, so
      // the iron hammer's 11 damage rounds up to 6 against the ward.
      for(const [weapon,might,damage] of [['iron',0,6],['star_hammer',0,12],['iron',1,12]]){
        let g=new Expedition(book,null,()=>.8);
        for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
        if(restore){
          g.mobs.find(m=>m.key===key).ward=legacy;
          g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.8);
        }
        const foe=g.mobs.find(m=>m.key===key);
        assert.equal(foe.ward,1);
        g.s.ix=foe.ix;
        Object.assign(g.p,{x:foe.x,y:foe.y+1.6,yaw:0});
        if(!g.s.gear.includes(weapon))g.s.gear.push(weapon);
        g.command('equip',weapon);
        g.s.talents.might=might;
        const hp=foe.hp;
        g.command('attack');
        assert.equal(g.pendingStrike?.target,foe);
        for(let i=0;i<25&&g.pendingStrike;i++)g.tick(.02);
        assert.equal(g.message.includes('Half damage · Needs +1'),damage===6);
        assert.equal(hp-foe.hp,damage,weapon+' with Might '+might);
      }
    });
  }
}
