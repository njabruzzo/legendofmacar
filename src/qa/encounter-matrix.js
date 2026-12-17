'use strict';
// Reproducible engine trials. Arena starts bypass the journey and are deliberately solo.
const assert=require('node:assert/strict');
const {fresh,campaign}=require('../first-person/Underworld.test');
const {bearing,dist}=require('../first-person/Underworld');
const builds=['mixed','lore'];

function arena(floor,seed,build){
  const g=fresh(seed);
  for(let n=2;n<=floor;n++){
    g.floor.lever=true;
    g.travel(n);
  }
  if(build==='lore')for(let i=0;i<3;i++)g.command('train','lore');
  if(floor===1){
    const door=g.items.find(i=>i.act==='door');
    g.s.ix=door.ix;
    Object.assign(g.p,{x:door.x,y:door.y+1.6,yaw:0});
    assert.equal(g.nearby(),door);
    g.command('use');
  }else{
    const room=g.world.areas.find(a=>a.boss);
    g.s.ix=room.ix;
    Object.assign(g.p,{x:room.x,y:room.y+7.8,yaw:0});
    g.reload();
  }
  assert(g.world.free(g.p.x,g.p.y),'Blocked arena entry on '+floor);
  return g;
}

function fight(floor,seed,build){
  const g=arena(floor,seed,build), foes=g.floor.foes[g.s.ix].slice();
  const hero=g.s.party[0], hp=hero.hp, initialDeficit=hero.max-hp, xp=g.s.xp, kills=g.s.kills;
  const lore=build==='lore';
  assert(foes.length>0,'Empty arena on '+floor);
  let last=-1,casts=0,swings=0;
  for(let frame=0;frame<1000;frame++){
    const target=foes.find(m=>m.hp>0);
    if(g.s.dead||(!target&&!g.shots.length))break;
    const input={};
    if(target){
      g.face(bearing(g.p,target)-g.p.yaw);
      const d=dist(g.p,target);
      if(!lore&&frame<18){
        if(d>2.45)input.forward=1;
      }else if(lore&&g.galleryDanger){
        g.face(-g.p.yaw);
        input.forward=1;
      }else if(!g.suspended(target)){
        if(!g.s.focus&&d>2.4)input.forward=1;
        if(!g.timers.swing&&(lore||g.time-last>=.92)){
          if(g.s.focus&&(!lore||!target.runeGuard)){
            g.command('power',0);
            if(g.fx.magic){casts++;last=g.time;}
          }else if(!g.s.focus&&d<=2.6){
            g.command('attack');
            swings++;
            last=g.time;
          }
        }
      }
    }
    g.tick(.02,input);
  }
  const remaining=foes.filter(m=>m.hp>0).map(m=>m.key);
  const result=g.s.dead?'dead':remaining.length||g.shots.length?'timeout':'clear';
  return {floor,seed,build,enemy:foes[0].key,lore:g.s.talents.lore,hp,hpLost:hero.max-hero.hp-initialDeficit,
    seconds:+g.time.toFixed(2),casts,swings,kills:g.s.kills-kills,xp:g.s.xp-xp,
    remaining,shots:g.shots.length,result};
}

function journey(seed,build){
  const g=campaign(seed,game=>{
    if(build==='lore'){
      for(let i=0;i<3&&game.points&&game.s.talents.lore<3;i++)game.train('lore');
    }
  });
  return {seed,build,won:g.s.won,kills:g.s.kills,paces:g.s.steps,teeth:g.teeth,strikes:g.s.smashes};
}

function run(quick){
  const encounters=[],campaigns=[];
  for(const build of builds){
    for(let floor=1;floor<=10;floor++){
      for(let i=0;i<(quick?1:24);i++)encounters.push(fight(floor,173+i*67,build));
    }
    for(const seed of quick?[482]:[482,22,777])campaigns.push(journey(seed,build));
  }
  return {encounters,campaigns};
}

if(require.main===module){
  const report=run(process.argv.includes('--quick'));
  console.log(JSON.stringify(report));
  if(report.encounters.some(r=>r.result!=='clear')||report.campaigns.some(r=>!r.won))process.exitCode=1;
}
module.exports={fight,run};
