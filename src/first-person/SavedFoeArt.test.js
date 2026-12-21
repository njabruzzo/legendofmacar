'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
require('./Figures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [art,expected] of [['   ','orc'],[' orc ','orc'],[' goblin ','goblin']]){
  test('Restore a drawable enemy from '+JSON.stringify(art),()=>{
    const g=new Expedition(book,null,()=>.5);
    g.spawn(0,['orc'],false);
    const [foe]=g.floor.foes[0];
    foe.art=art;
    const loaded=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    const [actor]=loaded.floor.foes[0];
    assert.equal(actor.art,expected);
    assert.equal(actor.hp,foe.hp);
    for(const low of [true,false]){
      const parts=globalThis.MacarFigures.draw(actor,0,0,false,0,low);
      assert(parts?.length&&parts.every(part=>part.data.every(Number.isFinite)));
    }
  });
}
