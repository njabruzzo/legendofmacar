'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

test('Restoring the gallery respects both unused and spent lightning charges',()=>{
  const seed=new Expedition(book,null,()=>.5);
  for(let n=2;n<=5;n++){seed.floor.lever=true;seed.travel(n);}
  const restore=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  for(const [spent,values] of [[false,[false,0,'0',' False ']],[true,[true,1,'1','true']]]){
    for(const value of values){
      seed.floor.gallerySpent=value;
      const g=restore(seed);
      assert.equal(g.galleryReady,!spent,JSON.stringify(value));
      const matron=g.mobs.find(m=>m.key==='drowMatron');
      matron.hp=1;
      g.callGallery(matron);
      assert.equal(!!g.galleryStrike,!spent);
      if(!spent){
        g.floor.gallerySpent='false';
        const resumed=restore(g);
        assert(resumed.galleryStrike);
        assert.equal(resumed.galleryReady,false);
      }
    }
  }
});
