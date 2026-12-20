'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {expedition,walk,descend}=require('./Adventure.test');
const {Game}=require('./Adventure');
const {Expedition,bearing,dist,roomRoute}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Use the room-based campaign for I–VI, then resume in first person on VII.
function seventhFloor(){
  let g=expedition(2);
  for(const ix of [1,4,2,3]){walk(g,ix);g.act('use');}
  assert(g.chooseRing('macar'));
  for(let n=1;n<=6;n++){
    for(const room of g.rooms){
      walk(g,room.ix);
      g.act('search');
      if(g.active()==='crown')g.act('crown','wear');
      if(['toy','chest','tooth','pixie','bronze','ore','eggs'].includes(g.active()))g.act('use');
    }
    descend(g,false);
    g=new Game(book,JSON.parse(JSON.stringify(g.s)),g.rng);
  }
  assert.equal(g.s.n,7);
  assert.equal(g.teeth,6);
  assert.equal(g.allies,4);
  return JSON.stringify(g.s);
}

const start=seventhFloor();
const lord=g=>g.mobs.find(m=>m.key==='stoneLord');

for(const hz of [30,60,120])test('Stone Hall to Floor VIII through two reloads at '+hz+' Hz',()=>{
  const rewards=[],contacts=[];
  function load(snapshot){
    const game=new Expedition(book,JSON.parse(snapshot),()=>.68);
    const reward=game.reward.bind(game),receive=game.receive.bind(game);
    game.reward=dead=>{
      for(const m of dead)rewards.push([m.key,m.xp,m.ix]);
      return reward(dead);
    };
    game.receive=(m,...args)=>{
      const result=receive(m,...args);
      if(m.key==='stoneLord')contacts.push([m.attack,result]);
      return result;
    };
    return game;
  }
  let g=load(start),beforeSlam;
  const hall=lord(g).ix;

  // Play splits a 30 Hz frame into a 20 ms step and its remainder.
  const steps=hz===30?[.02,1/hz-.02]:[1/hz];
  function approach(act){
    for(let i=0;i<90*hz;i++){
      assert(!g.s.dead,'Macar died in '+g.room.name);
      const boss=lord(g);
      if(!beforeSlam&&boss?.wind>.05&&boss.wind<.45){
        assert.equal(boss.attack,'Slam');
        beforeSlam={kills:g.s.kills,xp:g.s.xp,gold:g.s.bag.gp};
        g=load(JSON.stringify(g.s));
        assert.equal(lord(g).wind,boss.wind);
        assert.equal(lord(g).hp,boss.hp);
        assert.equal(lord(g).attack,'Slam');
      }
      const enemy=g.mobs.filter(m=>m.hp>0&&m.mode==='chase')
        .sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0];
      const goal=g.items.find(o=>o.act===act);
      assert(goal,'Missing '+act+' in '+g.room.name);
      const next=roomRoute(g.rooms,g.s.ix,goal.ix)[1];
      const target=enemy||(g.s.ix===goal.ix?goal:g.world.areas[next]);
      g.p.yaw=bearing(g.p,target);
      const distance=dist(g.p,target);
      if(target===goal&&distance<1.55&&g.nearby()?.act===act)return;
      const input={forward:!enemy||distance>2.05?1:0,attack:!!enemy&&distance<2.5};
      for(const dt of steps)g.tick(dt,input);
    }
    assert.fail('Route to '+act+' stalled in '+g.room.name);
  }

  assert.equal(g.guide.goal.act,'tooth');
  assert.equal(g.guide.ix,hall);
  approach('tooth');
  assert(beforeSlam,'No mid-Slam reload');
  assert.equal(g.s.kills-beforeSlam.kills,2);
  assert.equal(g.s.xp-beforeSlam.xp,6370);
  assert.equal(g.s.bag.gp-beforeSlam.gold,10);
  assert.equal(g.floor.cleared.filter(ix=>ix===hall).length,1);

  // Clearing the hall already points the guide at the stairs. Collect the tooth first.
  assert.equal(g.guide.goal.act,'stair');
  const {xp,kills,bag:{gp}}=g.s;
  g.command('use');
  g=load(JSON.stringify(g.s));
  assert.equal(g.s.kills,kills);
  assert.equal(g.s.xp,xp+500);
  assert.equal(g.s.bag.gp,gp-1);
  assert.equal(g.teeth,7);
  assert.equal(g.s.found.filter(id=>id===g.data.quest.id).length,1);
  assert(!g.items.some(o=>o.act==='tooth'));
  assert(!lord(g));
  assert.equal(g.guide.goal.act,'stair');
  assert.equal(g.guide.name,'Stair Chamber');

  approach('stair');
  g.command('use');
  assert.equal(g.fx.travel,8);
  g.command('travel',g.fx.travel);
  assert.equal(g.s.n,8);
  assert.deepEqual(contacts,[['Slam','hit']]);
  assert.deepEqual(rewards.filter(r=>r[2]===hall).sort(),[['stoneLord',5090,hall],['xorn',1280,hall]]);
  assert.equal(g.teeth,7);
  assert.equal(g.guide.goal.act,'hammer');
  assert.equal(g.guide.name,'Beholder Lair');
});
