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
  let count=0,closed=0;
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
      // On a closed wall stand southeast and look between the separated
      // targets. Elsewhere both still fit while looking straight north.
      const separate=a.exits[3]===-1&&a.secret?.d!==3;
      if(separate)closed++;
      Object.assign(g.p,separate?{x:pillar.x+1.6,y:pillar.y+1.6}:{x:pillar.x,y:pillar.y+1.96});
      const shaftYaw=bearing(g.p,pillar),crystalYaw=bearing(g.p,crystal);
      g.p.yaw=separate?(shaftYaw+crystalYaw)/2:shaftYaw;
      assert(g.world.free(g.p.x,g.p.y,.29),where);
      assert(g.canReachProp(pillar)&&g.canReachProp(crystal),where);
      count++;
      g.p.yaw=shaftYaw;
      if(g.nearby()?.name!=='Column_Broken')misses.push(where);
      g.p.yaw=crystalYaw;
      assert.equal(g.nearby()?.label,'Sound the stone',where);
      // Aim beyond both edges of the shaft and its offset fork.
      const forkYaw=bearing(g.p,forkAnchor(pillar));
      for(const yaw of [Math.min(shaftYaw,forkYaw)-.2,Math.max(shaftYaw,forkYaw)+.2]){
        g.p.yaw=yaw;
        assert.notEqual(g.nearby()?.name,'Column_Broken',where);
      }
    }
  }
  assert.equal(count,21);
  assert.equal(closed,7);
  assert.deepEqual(misses,[]);
});

test('Hulk Burrow · the west shards have a clear approach and give the ore clue',()=>{
  const g=fresh();
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.rooms.find(r=>r.id==='hulk-burrow').ix;
  for(const m of g.mobs)if(m.ix===g.s.ix)m.hp=0;
  g.cleanup();
  const [crystal]=g.area.crystals;
  Object.assign(g.p,{x:crystal.x+1.6,y:crystal.y,yaw:-Math.PI/2,pitch:-.24});
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert(g.world.clear(g.p,crystal,.29),'The pillar must not block a straight approach');
  assert.equal(crystal.y,g.area.y-.7);
  assert(g.canReachProp(crystal));
  assert.equal(g.nearby()?.label,'Sound the stone');
  g.command('use');
  assert.deepEqual(g.fx.stone,g.stoneClue());
  assert.equal(g.fx.stone.kind,'ore');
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

for(const floor of [5,8])for(const coarse of [false,true]){
  test('Aim down at the pillar beside the arrival seal on floor '+floor+', touch='+coarse,async()=>{
    const {game:g,frame,listeners:l,elements:{prompt,modal}}=await require('./PlayHarness')({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const pillar=g.area.props.find(o=>o.name==='Column_Broken');
    const seal=g.items.find(o=>o.ix===0&&o.act==='panel');
    Object.assign(g.p,{x:10.6,y:47.5,pitch:0});
    g.p.yaw=bearing(g.p,pillar);
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(pillar));
    assert.equal(g.nearby(),seal);
    g.p.pitch=-.4;
    frame(16);
    assert.match(prompt.innerHTML,/Sound the pillar/);
    const click=cmd=>l.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    function use(){
      if(coarse)return click('use');
      l.keydown({key:'e',preventDefault(){}});
      l.keyup({key:'e'});
    }
    use();
    assert(modal.open&&g.fx.stone?.pillar);
    assert(!g.floor.open[0]);
    click('close');
    g.p.yaw=bearing(g.p,seal);
    for(let i=0;i<6;i++)frame(50);
    assert.equal(g.nearby(),seal);
    use();
    frame(16);
    assert(g.floor.open[0]);
  });
}

for(const floor of [5,8])for(const [metal,height,side] of [['bronze',1.2,1],['near enamel',1.395,1],['far enamel',1.395,-1]]){
  test('Sound the '+metal+' tine above the arrival pillar on floor '+floor,async()=>{
    const coarse=floor===8||side<0;
    const {game:g,frame,document,listeners:l,elements:{modal}}=await require('./PlayHarness')({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    const pillar=g.area.props.find(o=>o.name==='Column_Broken');
    const seal=g.items.find(o=>o.ix===0&&o.act==='panel');
    // Aim at the metalwork drawn by Stonework.soundingFork.
    const a=forkAnchor(pillar),u=side*.125*pillar.h;
    const tine={x:a.x-u*Math.sin(pillar.angle),y:a.y+u*Math.cos(pillar.angle)};
    Object.assign(g.p,side>0?{x:10.5,y:47.14}:{x:10.48,y:47.09});
    const yaw=bearing(g.p,tine);
    const pitch=Math.atan2(g.area.z+height*pillar.h-g.eyeZ,Math.hypot(tine.x-g.p.x,tine.y-g.p.y));
    assert(g.world.free(g.p.x,g.p.y,.29));
    if(side>0)assert(yaw-bearing(g.p,pillar)>.15);
    for(const tilt of [-.01,0,.01,.25]){
      Object.assign(g.p,{yaw,pitch:tilt});
      assert.equal(g.nearby(),seal);
    }
    Object.assign(g.p,{yaw:yaw+.2,pitch});
    assert.equal(g.nearby(),seal);
    g.p.yaw=yaw;
    frame(16);
    assert.equal(g.nearby()?.label,'Sound the pillar');
    const click=cmd=>l.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    let id=0;
    function use(){
      if(coarse){
        const target={dataset:{cmd:'use'},closest(){return this;}};
        document.elementFromPoint=()=>target;
        id++;
        for(const type of ['pointerdown','pointerup','click']){
          l[type]({type,target,pointerId:id,pointerType:'touch',isPrimary:true,button:0,
            clientX:210,clientY:175,timeStamp:id*500,detail:type==='click'?1:0});
          if(id===1){
            assert.equal(!!modal.open,type!=='pointerdown');
            assert(!g.floor.open[0]);
          }
        }
        return;
      }
      l.keydown({key:'e',preventDefault(){}});
      l.keyup({key:'e'});
    }
    use();
    assert(modal.open&&g.fx.stone?.pillar&&!g.floor.open[0]);
    click('close');
    g.p.yaw=bearing(g.p,seal);
    for(let i=0;i<6;i++)frame(50);
    use();
    assert(g.floor.open[0]);
  });
}
