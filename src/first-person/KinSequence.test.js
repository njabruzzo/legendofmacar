'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [50,60,90,120,144,240])for(const tie of [false,true]){
  test((tie?'Orbo wins a tie with Talpor':'Talpor hits before Orbo')+' at '+hz+' Hz',()=>{
    const g=new Expedition(book,null,()=>.95);
    g.mobs=[];
    g.spawn(0,['goblin'],false);
    g.s.scout=3;
    g.s.party[3].up=g.s.party[4].up=true;
    const m=g.mobs[0];
    Object.assign(m,{x:g.p.x,y:g.p.y-1.8,sx:g.p.x,sy:g.p.y-1.8,hp:100,max:100,yaw:Math.PI});
    g.alert(0);
    m.cd=.245;
    g.s.combat.kin=[0,10,10,.115,tie ? .045 : .035];
    g.s.combat.prayer=10;
    for(let i=0;i<150;i++)g.tick(.005);

    // Spirit fire lands at 5 ms (15 ms for a tie), bash at 15 ms, sweep at 75 ms.
    for(const ally of [3,4]){
      const a=g.company.find(actor=>actor.ally===ally);
      assert.equal(a.enemy,m);
      assert.ok(Math.abs(a.wind-(ally===4&&!tie ? .005 : .015))<1e-9);
    }
    assert.ok(Math.abs(m.wind-.075)<1e-9);
    // First companion crits, second misses. Only a successful bash stops the sweep.
    let rolls=0;
    g.rng=()=>++rolls===4?0:.95;
    const expected=g.s.party[0].hp-(tie?0:6);
    for(let t=0;t<.1-1e-9;t+=1/hz)g.tick(Math.min(1/hz,.1-t));
    assert.equal(m.hp,87);
    assert.equal(g.s.party[0].hp,expected);
    assert.equal(m.outcome,tie?'interrupted':'hit');
    const loaded=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.95);
    assert.equal(loaded.s.party[0].hp,expected);
  });
}
