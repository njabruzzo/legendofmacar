'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=state=>JSON.parse(JSON.stringify(state));

const game=new Expedition(book,null,()=>.5);
for(let n=2;n<=10;n++){game.floor.lever=true;game.travel(n);}
const hall=game.rooms.find(r=>r.foes.includes('king'));
const restore=()=>new Expedition(book,copy(game.s),()=>.5);
const foes=g=>g.floor.foes[hall.ix].map(m=>m.key);
game.floor.foes[hall.ix]=game.floor.foes[hall.ix].filter(m=>m.key==='king');
assert.deepEqual(foes(restore()),['king']);
game.floor.foes[hall.ix]=[];
const restored=restore();
assert.deepEqual(foes(restored),hall.foes);
assert.equal(restored.mobs.filter(m=>m.key==='king').length,1);
assert.equal(restored.s.xp,game.s.xp);
game.floor.boss=true;
assert.deepEqual(foes(restore()),[]);
game.floor.boss=false;
game.floor.cleared.push(hall.ix);
assert.deepEqual(foes(restore()),[]);
