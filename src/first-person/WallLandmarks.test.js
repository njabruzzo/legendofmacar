'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const {Expedition,offset,bearing,dist,gap}=MacarWorld;
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6);

for(const [level,room,act,spent,d] of [[3,'north-web','pixie','cutWeb',3],[7,'vein-cut','ore','mined',2]]){
  test(room+' wall interaction stays reachable and depletes once across saves',()=>{
    let g=new Expedition(book,null,()=>.6);
    for(let n=2;n<=level;n++){g.floor.lever=true;g.travel(n);}
    const ix=g.rooms.find(r=>r.id===room).ix;
    const a=g.world.areas[ix],item=g.items.find(i=>i.act===act);
    assert.equal(item.ix,ix);
    assert.equal(item.d,d);
    assert(dist(a,item)>a.size-.3);
    if(act==='ore')assert(item.x-a.x>gap+1.5,'South passage remains clear');
    else assert.equal(a.exits[d],-1,'Web spans a solid face');
    const mesh=MacarStone.build(g);
    assert(!mesh.dressing.some(p=>g.world.cell(p.x,p.y)===a),'No overlapping loot lookalikes');
    assert(!mesh.lights.some(p=>dist(p,item)<1.28),'No bracket in the interaction');
    assert(!mesh.lights.some(p=>g.world.cell(p.x,p.y)===a&&p.h===.61),'No decorative crystal cluster');
    if(act==='ore'){
      assert(!mesh.lights.some(p=>dist(p,item)<2.3),'Both sides of the seam stay clear');
      // Looking south through the vein, the finished stone must sit
      // strictly in front of the closed end of the adjoining bridge pit.
      const wall=[],cap=[];
      for(const b of mesh.batches){
        if(b.key!=='basalt')continue;
        const depths=b.ix===ix&&b.other==null?wall:b.other===ix&&b.ix===a.exits[d]?cap:null;
        if(!depths)continue;
        const v=b.data;
        for(let i=0;i<v.length;i+=8){
          if(Math.abs(v[i]-item.x)<.8&&v[i+2]>a.z+.5&&v[i+2]<a.z+2)depths.push(v[i+1]);
        }
      }
      assert(wall.length&&cap.length&&Math.max(...wall)<Math.min(...cap)-.005,'No coplanar surfaces behind ore');
    }
    g.s.ix=ix;
    // A save from before the wall relief can be inside its new item radius.
    Object.assign(g.p,offset(item,d,0,-.16),{yaw:d*Math.PI/2});
    const legacy=reload(g);
    assert.deepEqual(legacy.p,g.p);
    const escape=offset(legacy.p,d,0,-.12);
    legacy.slide(legacy.p,escape.x-legacy.p.x,escape.y-legacy.p.y,.29);
    assert(dist(legacy.p,item)>.25,'Can walk away from an old position at the wall');
    for(const u of [-.6,0,.6]){
      const approach=offset(item,d,u,-2);
      assert(g.world.free(approach.x,approach.y));
      Object.assign(g.p,approach,{yaw:bearing(approach,item)});
      assert.equal(g.nearby(),item);
    }
    Object.assign(g.p,offset(item,d,0,-2),{yaw:d*Math.PI/2});
    g.s.combat={round:1};
    g.command('use');
    assert(!g.floor.looted.includes(ix));
    g.s.combat=null;
    if(act==='pixie'){
      g.command('use');
      assert(!g.s.flags.dust,'Clear the nest before freeing the pixie');
      g.floor.cleared.push(ix);
      g.floor.foes[ix]=[];
    }
    g.floor.dig=2;
    g=reload(g);
    assert.equal(g.nearby()?.act,act);
    const {starmetal,ironstone}=g.s.bag;
    g.command('use');
    assert(g.floor.looted.includes(ix));
    if(act==='ore'){
      assert(g.timers.dig>0,'Mining drives the maul');
      assert(!reload(g).timers.ore,'Loading does not replay the break');
      const start=g.timers.ore;
      g.timers.swing=.1;
      g.tick(.05);
      assert.equal(g.timers.ore,start,'A queued stroke waits for the swing');
      for(let i=0;i<20;i++)g.tick(.05);
      assert.equal(g.timers.ore,0);
    }
    for(const game of [g,reload(g)]){
      const scar=game.items.find(i=>i.act===spent);
      assert(scar.spent&&!scar.art&&!scar.label&&scar.d===d&&dist(scar,item)===0);
      assert(!game.nearby());
      game.command('use');
      assert.equal(game.floor.dig,2,'The separate buried cache keeps its stage');
      assert.equal(game.s.bag.starmetal,starmetal+(act==='ore'?3:0));
      assert.equal(game.s.bag.ironstone,ironstone+(act==='ore'?3:0));
      assert.equal(!!game.s.flags.dust,act==='pixie');
    }
  });
}
