'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,forkAnchor}=require('./Underworld');

test('West Cut gives the aimed pillar and crystal their own clues',()=>{
  const g=fresh();
  g.s.ix=2;
  Object.assign(g.p,{x:12.3,y:31.3,yaw:0,pitch:-.4});
  assert.equal(g.room.name,'West Cut');
  const crystal=g.area.crystals[0];
  assert(g.canReachProp(crystal));
  const before=JSON.stringify([g.s.bag,g.floor.searched,g.floor.pin]);
  g.command('use');
  assert.deepEqual(g.fx.stone,{...g.supplyClue(),pillar:true});
  g.face(bearing(g.p,crystal)-g.p.yaw);
  g.command('use');
  assert.deepEqual(g.fx.stone,g.stoneClue());
  assert.equal(JSON.stringify([g.s.bag,g.floor.searched,g.floor.pin]),before);
});

test('Direct aim distinguishes the broken pillar from the adjacent west crystal',()=>{
  const g=fresh(),misses=[];
  let count=0;
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    g.s.combat=null;
    g.mobs=[];
    g.floor.cleared=g.rooms.map(r=>r.ix);
    g.refresh();
    for(const a of g.world.areas){
      const pillar=a.props.find(o=>o.name==='Column_Broken');
      if(!pillar||!a.crystals)continue;
      const crystal=a.crystals[0];
      g.s.ix=a.ix;
      const where=n+' · '+g.room.name;
      // Both props fit the general use cone from just south of the pillar.
      Object.assign(g.p,{x:pillar.x,y:pillar.y+1.96,yaw:0});
      assert(g.world.free(g.p.x,g.p.y,.29),where);
      assert(g.canReachProp(pillar)&&g.canReachProp(crystal),where);
      count++;
      if(g.nearby()?.name!=='Column_Broken')misses.push(where);
      g.p.yaw=bearing(g.p,crystal);
      assert.equal(g.nearby()?.label,'Sound the stone',where);
      // Aim beyond both edges of the shaft and its offset fork.
      const forkYaw=bearing(g.p,forkAnchor(pillar));
      for(const yaw of [Math.min(0,forkYaw)-.2,Math.max(0,forkYaw)+.2]){
        g.p.yaw=yaw;
        assert.notEqual(g.nearby()?.name,'Column_Broken',where);
      }
    }
  }
  assert.equal(count,21);
  assert.deepEqual(misses,[]);
});

test('A nearby wall seal retains priority over the Drow Deep pillar',()=>{
  const g=fresh();
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  const pillar=g.area.props.find(o=>o.name==='Column_Broken');
  Object.assign(g.p,{x:10.6,y:47.5});
  g.p.yaw=bearing(g.p,pillar);
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(pillar));
  assert.equal(g.nearby()?.act,'panel');
});

for(const [side,dx,dy] of [['near east',.95,0],['east',1.6,0],['south',0,1.6]]){
  test('Aiming at the sounding fork from the '+side+' selects every cleared pillar',()=>{
    const g=fresh();
    let count=0;
    for(let n=1;n<=10;n++){
      if(n>1){g.floor.lever=true;g.travel(n);}
      g.s.combat=null;
      g.mobs=[];
      g.floor.cleared=g.rooms.map(r=>r.ix);
      g.refresh();
      for(const area of g.world.areas){
        const pillar=area.props.find(o=>o.name==='Column_Broken');
        if(!pillar)continue;
        g.s.ix=area.ix;
        const where=n+' · '+g.room.name;
        Object.assign(g.p,{x:pillar.x+dx,y:pillar.y+dy});
        assert(g.world.free(g.p.x,g.p.y,.29),where);
        g.p.yaw=bearing(g.p,forkAnchor(pillar));
        assert.equal(g.nearby()?.label,'Sound the pillar',where);
        g.command('use');
        assert.deepEqual(g.fx.stone,{...g.supplyClue(),pillar:true},where);
        count++;
      }
    }
    assert.equal(count,45);
  });
}
