'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function approach(g,room,side,prop,action){
  const yaw=side*Math.PI/2;
  Object.assign(g.p,{x:room.x+Math.sin(yaw)*(room.size+.35),
    y:room.y-Math.cos(yaw)*(room.size+.35),pitch:0});
  g.s.ix=g.world.cell(g.p.x,g.p.y).ix;
  assert(g.world.free(g.p.x,g.p.y,.29));
  let detour=false;
  for(let step=0;step<240;step++){
    g.p.yaw=bearing(g.p,prop);
    const target=g.nearby();
    // All barrels in a room draw from one search.
    if(g.s.ix===room.ix&&target?.act===action&&(action==='barrel'||dist(target,prop)<.01))return;
    const {x,y}=g.p;
    g.walk(.02,{forward:1});
    if(g.p.x===x&&g.p.y===y){
      if(detour)break;
      detour=true;
      for(let i=0;i<20;i++)g.walk(.02,{side:1});
    }
  }
  assert.fail('Unreachable '+action+' on floor '+g.s.n+' room '+room.ix+' entrance '+side);
}

function verifyUse(g,action){
  const {ix,bag}=g.s;
  const count=bag.potion;
  g.command('use');
  if(action==='barrel'||action==='tools'){
    assert.equal(bag.potion,count+1);
    g.command('search');
    assert.equal(bag.potion,count+1);
    assert.equal(g.floor.searched.pop(),ix);
  }else if(action==='brazier'){
    assert.equal(g.s.focus,2);
    assert.equal(g.brazierInReach(),null);
    delete g.floor.spentBraziers[ix];
    g.s.focus=1;
  }else assert(g.fx[action]);
}

test('Reach and use scenery from each cleared doorway on all ten floors',()=>{
  const g=new Expedition(book,null,()=>.5);
  const actions={Barrel:'barrel',Bones:'remains',Candelabrum_tall:'candle'};
  let checks=0;
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    g.floor.cleared=g.rooms.map(r=>r.ix);
    g.mobs=[];
    g.refresh();
    g.s.focus=1;
    for(const room of g.world.areas){
      const targets=room.props.map(p=>[p,p.brazier?'brazier':actions[p.name]]);
      if(room.tools)targets.push([room.tools,'tools']);
      for(const [prop,action] of targets){
        if(!action)continue;
        for(const [side,ix] of room.exits.entries()){
          if(ix<0)continue;
          approach(g,room,side,prop,action);
          verifyUse(g,action);
          checks++;
        }
      }
    }
  }
  assert(checks>=885);
});
