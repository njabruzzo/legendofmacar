'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const {Expedition,angle}=require('./Underworld');

// A reversal must rotate the body before the feet resume their forward stride.
for(const hz of [30,60,120]){
  const a={x:0,y:0,art:global.Chambers.kin[1].key,yaw:0,travelled:0,slot:{x:0,y:3}};
  const g={s:{scout:1},p:{x:0,y:2,yaw:0},world:{clear:()=>true},allies:1,company:[a],
    time:1,livingKin:()=>[1],leadStep(){this.scout=null;},station:()=>a.slot,
    slide(actor,dx,dy){actor.x+=dx;actor.y+=dy;}};
  for(let i=0;i<hz;i++){
    const before=a.yaw;
    Expedition.prototype.scoutStep.call(g,1/hz);
    assert(Math.abs(angle(a.yaw-before))<=6/hz+1e-8);
    if(i===0)assert.equal(a.travelled,0,'Pivot starts with planted feet');
    if(a.walking)assert(a.moveForward>.7,'No backwards skating');
  }
  assert(a.y>2.8,'Resume following after pivot');
}

// Step through two corners and a reversal after rallying all four brothers.
// A waypoint just behind the shoulder used to start a backward stride.
const book=require('../campaign/maps/campaign-levels.json');
for(const hz of [30,60,90]){
  const game=new Expedition(book,null,()=>.5);
  for(const member of game.s.party)member.up=true;
  game.s.scout=1;
  game.floor.looted.push(1,2,3,4);
  game.refresh();
  game.mobs=[];
  game.rally();
  const path=[[0,1.6],[Math.PI/2,1.1],[Math.PI,1.2],[0,1.4],[-Math.PI/2,1.3],[Math.PI/2,1]];
  for(const [heading,seconds] of path){
    game.p.yaw=heading;
    for(let i=0;i<Math.round(hz*seconds);i++){
      game.tick(1/hz,{forward:1});
      assert.equal(game.company.length,4);
      assert.equal(new Set(game.company.map(a=>a.art)).size,4);
      for(const a of game.company){
        if(a.walking)assert(a.moveForward>=-1e-8,a.art+' stepped backwards at '+hz+' Hz');
      }
    }
  }
}

// A blocked diagonal can resolve toward the actor's rear even when the
// requested path is ahead. Plant before turning, then step along the wall.
for(const side of [-1,1]){
  const guide={towards:{x:0,y:-6}};
  const scout={x:0,y:0,yaw:-side*.63,travelled:0,guide,next:2,destination:{x:side,y:-3}};
  const game={s:{scout:1,party:[null,{up:true,hp:1}]},p:{x:0,y:2},guide,scout,
    time:1,world:{clear:()=>true},slide(actor,dx){actor.x+=dx;}};
  const step=()=>Expedition.prototype.leadStep.call(game,1/60);
  step();
  assert.equal(scout.travelled,0,'Plant before stepping along the wall');
  assert.equal(scout.x,0,'A pivot must not trigger catch-up');
  assert.equal(scout.y,0);
  for(let i=0;i<30;i++)step();
  assert(scout.x*side>0&&scout.moveForward>.7,'Turn and resume the resolved stride');
}

// When a rally breaks into combat, all four bodies should turn toward the
// approaching orc even while the new formation pulls them out to the sides.
for(const hz of [30,60,120]){
  const g=new Expedition(book,null,()=>.5);
  Object.assign(g.p,{x:32,y:66.4,yaw:0});
  for(const member of g.s.party)member.up=true;
  g.s.scout=1;g.floor.looted.push(1,2,3,4);
  g.refresh();g.rally();
  g.mobs=[];g.spawn(0,['orc'],false);
  const enemy=g.mobs[0];
  Object.assign(enemy,{x:g.p.x,y:g.p.y-5,sx:g.p.x,sy:g.p.y-5,hp:250,max:250,cd:2,mode:'chase',yaw:Math.PI});
  g.s.combat={round:0};
  const moving=new Set();
  for(let frame=0;frame<hz*.68;frame++){
    const prev=new Map(g.company.map(a=>[a.art,{yaw:a.yaw,aim:a.wind||a.recovery?a.aim:null}]));
    g.tick(1/hz,{turn:frame<hz/3?1:-1});
    for(const a of g.company){
      const before=prev.get(a.art);
      const facing=before.aim??Math.atan2(enemy.x-a.x,a.y-enemy.y);
      const gap=Math.abs(angle(facing-before.yaw));
      assert(Math.abs(angle(a.yaw-before.yaw))<=6/hz+1e-8,'Combat turn stays bounded');
      assert(Math.abs(angle(facing-a.yaw))<=Math.max(0,gap-6/hz)+1e-8,
        a.art+' turned away from the fight during a rank change at '+hz+' Hz');
      if(a.walking){
        moving.add(a.art);
        assert(Math.abs(Math.hypot(a.moveForward,a.moveSide)-1)<1e-8,'Stride keeps its resolved direction');
      }
    }
  }
  assert.equal(moving.size,4,'All four brothers moved into combat');
}
