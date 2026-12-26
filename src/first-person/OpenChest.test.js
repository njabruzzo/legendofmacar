'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function location({ix,x,y,z,art,act}){
  return {ix,x,y,z,art,act};
}

test('Opened chests and vaults retain scenery without restoring Use or collision',()=>{
  const g=fresh(482);
  let chests=0,vaults=0;
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    for(const foe of g.mobs)foe.hp=0;
    g.cleanup();
    const opened=[];
    const targets=g.items.filter(o=>o.act==='panel'||o.act==='chest');
    for(const {ix,act} of targets){
      g.s.ix=ix;
      function face(action){
        const item=g.items.find(o=>o.ix===ix&&o.act===action);
        const yaw=bearing(g.area,item);
        Object.assign(g.p,{x:item.x-1.3*Math.sin(yaw),y:item.y+1.3*Math.cos(yaw),yaw});
        assert.equal(g.nearby(),item);
        return item;
      }
      const vault=act==='panel';
      if(vault){
        face('panel');
        g.command('use');
        for(let i=0;i<40;i++)g.tick(.025,{});
        vaults++;
      }else chests++;
      const chest=face(vault?'vault':'chest');
      const where='Floor '+n+' room '+ix+' '+chest.act;
      assert(g.itemBlocksEscape(chest),where);
      assert.equal(g.emptyChests?.length,opened.length,where);
      g.command('use');
      opened.push(location(chest));
      const bag={...g.s.bag},xp=g.s.xp;
      const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),g.rng);
      for(const game of [g,restored]){
        assert.equal(game.emptyChests.length,opened.length,where);
        for(const expected of opened){
          const matches=game.emptyChests.filter(o=>o.ix===expected.ix&&o.act===expected.act);
          assert.deepEqual(matches.map(location),[expected],where);
          assert(!game.items.some(o=>o.ix===expected.ix&&o.act===expected.act),where);
        }
        assert.equal(game.nearby(),null,where);
        game.command('use');
        assert.deepEqual(game.s.bag,bag,where);
        assert.equal(game.s.xp,xp,where);
        assert(!game.itemBlocksEscape(chest),where);
        const {x,y}=game.p;
        for(let i=0;i<13;i++)game.slide(game.p,(chest.x-x)/13,(chest.y-y)/13,.29);
        assert(dist(game.p,chest)<1e-6,where);
        Object.assign(game.p,{x,y});
      }
    }
  }
  assert.deepEqual([chests,vaults],[12,52]);
});
