'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=state=>JSON.parse(JSON.stringify(state));


const game=new Expedition(book,null,()=>.5);
while(!game.items.some(i=>i.act==='dig')&&game.s.n<10){
  game.floor.lever=true;
  game.travel(game.s.n+1);
}
const site=game.items.find(i=>i.act==='dig');
assert(site);
game.s.ix=site.ix;
game.floor.cleared.push(site.ix);
Object.assign(game.p,{x:site.x,y:site.y-1,yaw:Math.PI});
const {gp,ironstone}=game.s.bag;
for(const [encoded,start] of [
  [0,0],[1,1],[2,2],[3,3],['2',2],['1',1],['0',0],['3',3],
  [false,0],[true,1],[1.5,1],[-1,0],[' 2 ',2],['2.0',2],['1.9',1],[3.5,3],['99',3],[' 0 ',0],['',3],[' \t\n',3],['unknown',3],[{},3]
]){
  const saved=copy(game.s);
  saved.floors[saved.n].dig=encoded;
  let g=new Expedition(book,saved,()=>.5);
  assert.equal(g.floor.dig,start);
  for(let stage=start;stage<3;stage++){
    assert.equal(g.nearby()?.stage,stage);
    assert(g.nearby().label);
    assert.equal(g.nearby()?.act,'dig');
    g.interact();
    assert.equal(g.s.bag.ironstone,ironstone+Number(stage===2));
    g=new Expedition(book,copy(g.s),()=>.5);
  }
  assert.equal(g.items.find(i=>i.act==='dug')?.stage,3);
  assert.notEqual(g.nearby()?.act,'dig');
  assert.equal(g.s.bag.gp,gp+(start<3?5+g.s.n:0));
}
