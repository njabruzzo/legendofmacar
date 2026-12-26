'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const manual of [true,false]){
  test('All 14 pressure plates stay safe after '+(manual?'disarming':'triggering')+' and reload',()=>{
    const g=fresh(482);
    let sites=0;
    for(let n=1;n<=10;n++){
      if(n>1){g.floor.lever=true;g.travel(n);}
      for(const foe of g.mobs)foe.hp=0;
      g.cleanup();
      for(const area of g.world.areas){
        if(!area.trap)continue;
        sites++;
        const {ix,trap}=area;
        const where='Floor '+n+' room '+ix;
        g.s.ix=ix;
        // Both endpoints miss the plate. Only the swept stride reaches the rim.
        for(const radius of [.6795,.6805]){
          const x=trap.x+radius;
          Object.assign(g.p,{x,y:trap.y-.2});
          assert.equal(g.crossesPlate(trap,x,trap.y+.2,false),radius<.68,where);
          assert.equal(g.crossesPlate(trap,x,trap.y+.2,true),false,where);
        }
        const side=Math.sign(area.y-trap.y);
        const start={x:trap.x,y:trap.y+side*.7,yaw:side>0?0:Math.PI,pitch:-.9};
        Object.assign(g.p,start);
        assert.equal(g.nearby()?.act,'trap',where);
        const xp=g.s.xp,hp=g.s.party[0].hp,bag={...g.s.bag};
        g.roll=()=>manual?20:1;
        if(manual)g.command('use');
        else g.walk(1/60,{forward:1});
        const saved=JSON.parse(JSON.stringify(g.s));
        for(const game of [g,new Expedition(book,saved,g.rng)]){
          assert.equal(game.floor.traps[ix],true,where);
          assert.deepEqual(game.world.areas[ix].trap,trap,where);
          assert(!game.items.some(o=>o.ix===ix&&o.act==='trap'),where);
          Object.assign(game.p,start);
          assert.equal(game.nearby(),null,where);
          game.command('use');
          game.walk(1/60,{forward:1});
          assert(Math.hypot(game.p.x-trap.x,game.p.y-trap.y)<.68,where);
          assert.equal(game.s.xp,xp+(manual?90:0),where);
          assert.equal(game.s.party[0].hp,hp-(manual?0:n+1),where);
          assert.deepEqual(game.s.bag,bag,where);
        }
      }
    }
    assert.equal(sites,14);
  });
}
