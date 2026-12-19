'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,offset,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const load=s=>new Expedition(book,s?JSON.parse(JSON.stringify(s)):null,()=>.5);

for(const [floor,action] of [[1,'chest'],[1,'crown'],[3,'pixie'],[10,'ritual'],
  ...Array.from({length:6},(_,i)=>[i+2,'tooth'])]){
  test('Floor '+floor+' living defenders protect '+action+' after a stale clear',()=>{
    const seed=load();
    for(let n=2;n<=floor;n++){seed.floor.lever=true;seed.travel(n);}
    const a=seed.items.find(item=>item.act===action&&seed.rooms[item.ix].foes.length);
    const ix=a.ix;
    seed.s.ix=ix;
    Object.assign(seed.p,offset(a,a.d??0,0,-1.5));
    seed.p.yaw=bearing(seed.p,a);
    seed.floor.cleared.push(ix);
    if(action==='ritual')seed.s.found.push('holy_hammer','holy_anvil');
    const game=load(seed.s);
    assert.equal(game.nearby()?.act,action);
    assert(!game.s.combat);
    game.command('use');
    assert.match(game.message,/guarded/);
    assert(!game.floor.looted.includes(ix)&&!game.s.flags.set&&!game.s.flags.dust);
    assert(!game.fx.panel);
    for(const foe of game.floor.foes[ix])foe.hp=0;
    game.cleanup();
    const cleared=load(game.s);
    assert.equal(cleared.floor.cleared.filter(i=>i===ix).length,1);
    assert.equal(cleared.nearby()?.act,action);
    cleared.command('use');
    if(action==='ritual')assert(cleared.s.flags.set);
    else if(action==='crown')assert.equal(cleared.fx.panel,'crown');
    else if(action==='pixie')assert(cleared.s.flags.dust);
    else if(action==='tooth')assert(cleared.s.found.includes(cleared.data.quest.id));
    else assert(cleared.floor.looted.includes(ix));
  });
}
