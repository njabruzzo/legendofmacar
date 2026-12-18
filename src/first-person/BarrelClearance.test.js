'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const g=new Expedition(book,null,()=>.5);
const copy=value=>JSON.parse(JSON.stringify(value));
let groups=0,checked=0,repairs=0;
for(let n=1;n<=10;n++){
  if(n>1){g.floor.lever=true;g.travel(n);}
  const world=g.world;
  for(const m of g.mobs)assert(world.free(m.x,m.y,.35),'Keep every enemy spawn clear');
  for(const area of world.areas){
    const barrels=area.props.filter(p=>p.name==='Barrel');
    if(!barrels.length)continue;
    groups++;
    for(const [i,b] of barrels.entries()){
      checked++;
      const where='Floor '+n+', '+g.rooms[area.ix].name;
      assert(b.x-b.r>=area.x+1.72-1e-8,'Keep the full corridor width at '+where);
      for(const p of area.posts){
        const dx=Math.max(0,Math.abs(b.x-p.x)-p.r);
        const dy=Math.max(0,Math.abs(b.y-p.y)-p.r);
        assert(Math.hypot(dx,dy)>=b.r+.009,'Cask must clear the post at '+where);
      }
      for(const p of area.props)if(p!==b)assert(dist(b,p)>b.r+p.r,'Overlapping props at '+where);
      const oldX=area.x+(i?3.08:2.73),oldR=i ? .39 : .56;
      if(b.x===oldX)continue;
      // Stand just west of the former collision circle in an old save.
      // The foe may have chased us here from a different room.
      for(const player of [true,false]){
        const radius=player ? .29 : .35;
        const pos={x:oldX-oldR-radius-.005,y:b.y};
        assert(!world.free(pos.x,pos.y,radius),where);
        const state=copy(g.s);
        const foe=g.mobs.find(m=>m.ix!==area.ix);
        const actor=player?state.eye:state.floors[n].foes[foe.ix][0];
        if(player)state.ix=area.ix;
        Object.assign(actor,pos);
        const loaded=new Expedition(book,state,()=>.5);
        const recovered=player?loaded.p:loaded.floor.foes[foe.ix][0];
        assert(world.free(recovered.x,recovered.y,radius),'Trapped saved actor at '+where);
        assert.equal(world.cell(recovered.x,recovered.y),area);
        assert(dist(recovered,pos)<.47,'No teleport to spawn at '+where);
        if(player){
          loaded.face(bearing(recovered,b)-recovered.yaw);
          loaded.floor.cleared.push(area.ix);
          assert.equal(loaded.nearby()?.act,'barrel',where);
        }else{
          assert.deepEqual({...recovered,...pos},{...foe,...pos},'Keep combat state');
        }
        repairs++;
      }
    }
  }
}
assert.equal(groups,97);
assert.equal(checked,147);
assert.equal(repairs,76);
console.log(checked,'barrels clear masonry and routes,',repairs,'legacy actor positions repaired');
