'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Game}=require('./Adventure');
const fields=['open','vaults','traps','awake','spentBraziers'];
const copy=value=>JSON.parse(JSON.stringify(value));
const original=new Game(book,null,()=>.5).s;
let checks=0;
for(let n=1;n<=10;n++){
  for(const invalid of [false,true,0,1,17,'','false','true','corrupt']){
    const state=copy(original);
    const floor=state.floors[n]=copy(original.floors[1]);
    for(const key of fields)floor[key]=invalid;
    const loaded=new Game(book,state,()=>.5);
    for(const key of fields){
      assert.deepEqual(loaded.s.floors[n][key],{},'floor '+n+' '+key+' malformed map');
      loaded.s.floors[n][key][0]=true;
      assert.equal(loaded.s.floors[n][key][0],true);
      checks+=2;
    }
  }
  for(const shape of [{0:'true',1:'false',2:'1',3:'0'},['true','false','1','0']]){
    const state=copy(original);
    const floor=state.floors[n]=copy(original.floors[1]);
    for(const key of fields)floor[key]=copy(shape);
    const loaded=new Game(book,state,()=>.5);
    for(const key of fields){
      const map=loaded.s.floors[n][key];
      assert.equal(Array.isArray(map),Array.isArray(shape));
      assert.deepEqual([map[0],map[1],map[2],map[3]],[true,false,true,false]);
      checks+=2;
    }
  }
}
console.log('Room flag map recovery · '+checks+' assertions across ten floors');
