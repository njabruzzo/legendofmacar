'use strict';
// From the repository root: node tools/fgf/replay.cjs > replays.json
// Record observations, never assert which policy should win.
const assert=require('node:assert/strict');
const load=require('node:module').createRequire(process.cwd()+'/package.json');
load('./src/first-person/Adventure.test'); // campaign globals, no test runner
const {Expedition,bearing}=load('./src/first-person/Underworld');
const book=load('./src/campaign/maps/campaign-levels.json');

const solo=process.argv.includes('--solo');
const policies=['held','timed'];
if(process.argv.includes('--opener'))policies.push('opener');
const poses={south:[0,1.8],east:[1.8,0],diagonal:[1.3,1.3]};
function duel(pose,stepMs,random,policy){
  const [type,value]=random.split(':');
  let seed=Number(value),draws=0;
  const g=new Expedition(book,null,()=>{
    draws++;
    if(type==='fixed')return Number(value);
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  });
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  assert.equal(g.room.name,'Chapel of Teeth');
  // The original room has a second attacker. Remove only that actor for
  // the controlled duel after campaign initialization consumes its rolls.
  if(solo)g.mobs=g.mobs.filter(m=>m===foe||m.ix!==foe.ix);
  const [dx,dy]=poses[pose];
  Object.assign(g.p,{x:foe.x+dx,y:foe.y+dy});
  g.p.yaw=bearing(g.p,foe);
  assert(g.world.free(g.p.x,g.p.y)&&g.world.clear(g.p,foe,.29));
  const actors=new Map(g.mobs.map((m,i)=>[m,i]));
  const inbound=[];
  const receive=g.receive;
  g.receive=function(m,...args){
    const before=this.s.party[0].hp;
    const result=receive.call(this,m,...args);
    inbound.push({actor:actors.get(m),target:m===foe,result,taken:before-this.s.party[0].hp});
    return result;
  };
  const player=g.s.party[0],startHp=player.hp,startFoe=foe.hp,startXp=g.s.xp,startKills=g.s.kills;
  const events=[];
  let ms=0,parried=false,minStamina=g.p.stamina;
  function state(){
    return {ms,hp:player.hp,foeHp:Math.max(0,foe.hp),stamina:g.p.stamina};
  }
  function record(kind,extra={}){
    events.push({...state(),kind,...extra});
  }
  record('start',{x:g.p.x,y:g.p.y,yaw:g.p.yaw,draws});
  while(ms<6000&&foe.hp>0&&!g.s.dead){
    // Give the skeleton a reason to guard, then wait for the same parry cue.
    const opening=policy==='opener'&&ms===0;
    const block=!opening&&policy!=='held'&&!parried&&foe.wind>0&&foe.wind<=.15+1e-9;
    const attack=opening||policy==='held'||parried;
    const guarded=foe.skeletonGuard===true;
    const before=state(),pending=g.pendingStrike,wind=foe.wind,recovery=foe.recovery;
    if(block&&!g.guarding)record('blockInput');
    g.tick(stepMs/1000,{block,attack});
    ms+=stepMs;
    minStamina=Math.min(minStamina,g.p.stamina);
    for(const hit of inbound)record('incoming',hit);
    inbound.length=0;
    if(!pending&&g.pendingStrike)record('swing',{onTarget:g.pendingStrike.target===foe});
    if(!wind&&foe.wind)record('windup',{duration:foe.duration});
    if(pending&&!g.pendingStrike)record('strikeEnd',{
      swingEffect:!!g.fx.swing,guardAtTickStart:guarded,feedback:g.message
    });
    if(guarded!==(foe.skeletonGuard===true))record(guarded?'guardDown':'guardUp');
    if(before.foeHp!==state().foeHp||before.hp!==player.hp)
      record('hpChange',{taken:before.hp-player.hp,dealt:before.foeHp-state().foeHp});
    if(wind&&!foe.wind){
      record('windEnd',{result:foe.outcome||'interrupted',recovery:foe.recovery,stagger:foe.stagger});
      if(foe.outcome==='parry')parried=true;
    }
    if(recovery&&!foe.recovery)record('recoveryEnd');
  }
  return {fixture:solo?'solo':'room',pose,stepMs,random,policy,...state(),minStamina,parried,draws,
    outcome:g.s.dead?'death':foe.hp<=0?'kill':'timeout',
    damageTaken:startHp-player.hp,damageDealt:startFoe-state().foeHp,
    kills:g.s.kills-startKills,xp:g.s.xp-startXp,events};
}

const rows=[];
for(const pose of Object.keys(poses))for(const step of [10,20,50])
  for(const random of ['fixed:0.25','fixed:0.3','fixed:0.6','fixed:0.875','fixed:0.95','seed:22','seed:482','seed:2026']){
    const group=policies.map(policy=>{
      const row=duel(pose,step,random,policy);
      assert.deepEqual(row,duel(pose,step,random,policy),'Replay diverged');
      return row;
    });
    for(const row of group.slice(1))assert.deepEqual(group[0].events[0],row.events[0],'Unequal opening');
    rows.push(...group);
  }
console.log(JSON.stringify(rows));
