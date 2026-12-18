'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test'); // Installs the original campaign globals.
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition,bearing,dist,axes}=require('./Underworld');

function fresh(seed=22){
  return new Expedition(book,null,()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
}
function clear(g){
  for(let ticks=0;g.s.combat;ticks++){
    assert(ticks<2500,'Encounter stalled on floor '+g.s.n);
    const foe=g.mobs.filter(m=>m.mode==='chase').sort((a,b)=>dist(g.p,a)-dist(g.p,b))[0];
    if(foe){
      g.face(bearing(g.p,foe)-g.p.yaw);
      if(!g.timers.swing){
        if(g.s.focus)g.command('power',0);
        else if(dist(g.p,foe)<2.7)g.command('attack');
      }
      const hp=g.s.party[0];
      if(hp.hp<hp.max*.5&&g.s.bag.potion)g.command('potion');
    }
    g.tick(.025,{forward:foe&&dist(g.p,foe)>2.6?1:0});
    assert(!g.s.dead,'Macar died at '+g.room.name);
  }
}
function walk(g,to){
  let count=0;
  while(dist(g.p,to)>.14){
    assert(++count<420,'Could not reach '+JSON.stringify({p:g.p,to,room:g.room.name}));
    g.face(bearing(g.p,to)-g.p.yaw);
    g.tick(.025,{forward:1});
    clear(g);
  }
}
function traverse(g,ix){
  const paths=[[g.s.ix]],seen=new Set([g.s.ix]);
  for(const path of paths){
    const last=path[path.length-1];
    if(last===ix){
      for(const index of path){
        walk(g,g.world.areas[index]);
        if(g.s.party[0].hp<g.s.party[0].max*.75)g.command('camp');
      }
      assert.equal(g.s.ix,ix);return;
    }
    for(const j of g.rooms[last].exits)if(j>=0&&!seen.has(j)){seen.add(j);paths.push([...path,j]);}
  }
  assert.fail('No route to '+ix);
}
function use(g,action=g.active()){
  const item=g.items.find(o=>o.ix===g.s.ix&&o.act===action);
  assert(item,'Missing '+g.active());
  if(dist(g.p,item)>2.5){
    const diff=dist(g.p,item);
    walk(g,{x:g.p.x+(item.x-g.p.x)*(diff-1.6)/diff,y:g.p.y+(item.y-g.p.y)*(diff-1.6)/diff});
  }
  g.face(bearing(g.p,item)-g.p.yaw);
  assert.equal(g.nearby().act,item.act);
  g.command('use');
}
function explore(){
  const g=fresh(),p=g.p;
  g.face(Math.PI);g.command('use');assert.equal(g.allies,0,'Cannot awaken a brother behind Macar');g.face(-p.yaw);
  g.tick(.02,{forward:1});assert.equal(g.s.ix,0);assert(p.y<66.45&&p.y>66.3);
  g.tick(.02,{turn:1,side:1});assert(p.yaw>0&&p.yaw<.1);assert(p.x>32);
  g.tick(.02,{run:true,forward:1});assert(p.stamina<100);
  const a=g.area;
  g.command('pin',1);assert.equal(g.guide.ix,1);assert.equal(g.s.ix,0);
  walk(g,a);g.face(-Math.PI/2-p.yaw);
  for(let i=0;i<100;i++)g.tick(.02,{forward:1});
  assert(p.x>a.x-a.size&&p.x<a.x-a.size+.4);
  assert.equal(g.nearby().act,'panel');g.command('use');
  assert(g.floor.open[0]);for(let i=0;i<34;i++)g.tick(.025);assert.equal(g.nearby().act,'vault');
  const before=g.s.bag.gp;g.command('use');assert(g.s.bag.gp>before);
  assert.equal(g.nearby(),null);
  const save=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
  assert.deepEqual(save.p,g.p);assert(save.floor.vaults[0]);
  assert.equal(g.world.free(a.posts[0].x,a.posts[0].y),false);
  const approach=fresh();
  traverse(approach,1);traverse(approach,4);traverse(approach,3);
  approach.face(-approach.p.yaw);
  for(let i=0;i<95&&!approach.approach();i++)approach.tick(.025,{forward:1,sneak:true});
  assert.equal(approach.approach().name,'Bluff the sentry');
  approach.rng=()=>.99;approach.command('check');assert(approach.floor.cleared.includes(7));
  assert.equal(approach.s.kills,0);
}
function resumeExpedition(g){
  return new Expedition(book,JSON.parse(JSON.stringify(g.s)),g.rng);
}
function lootFloorVaults(g){
  for(const {ix,secret} of g.world.areas){
    if(!secret)continue;
    const where='Floor '+g.s.n+' · '+g.rooms[ix].name;
    traverse(g,ix);
    assert.equal(g.s.ix,ix,where);
    g.command('search');
    g=resumeExpedition(g);
    assert(g.floor.searched.includes(ix),where);
    use(g,'panel');
    assert(g.floor.open[ix],where);
    // Let the stone slide away before reaching through the opening.
    for(let t=0;t<34;t++)g.tick(.025);
    clear(g);
    const metal=g.s.bag.starmetal;
    use(g,'vault');
    assert(g.floor.vaults[ix]&&g.s.bag.starmetal>metal,where);
    const reward={...g.s.bag},xp=g.s.xp;
    g=resumeExpedition(g);
    assert(!g.items.some(item=>item.ix===ix&&item.act==='vault'),where);
    g.command('search');
    assert.deepEqual(g.s.bag,reward,where);
    assert.equal(g.s.xp,xp,where);
    walk(g,g.area);
  }
  return g;
}

function campaign(seed=482,onArrival,{solo=false,allVaults=false}={}){
  let g=fresh(seed),count=0;
  for(let n=1;n<=10;n++){
    assert.equal(g.s.n,n);
    for(const a of g.world.areas){
      count++;
      assert(g.world.free(a.x,a.y));
      for(const [i,ix] of a.exits.entries()){
        if(ix<0)continue;
        const b=g.world.areas[ix];assert(g.world.clear(a,b));
        const [x,y]=axes[i];
        for(let t=0;t<16;t+=.15)assert(g.world.free(a.x+x*t,a.y+y*t));
      }
    }
    if(n===1){
      for(const ix of [1,4,2,3])use(g,g.rooms[ix].action);
      assert.equal(g.allies,4);
      if(solo)g.command('scout',0);
    }
    if(allVaults)g=lootFloorVaults(g);
    const item=g.rooms.find(r=>['crown','tooth','hammer','anvil','ritual'].includes(r.action));
    traverse(g,item.ix);
    if(n===1){use(g);assert.equal(g.fx.panel,'crown');g.command('crown','wear');}
    if(solo){
      assert.equal(g.s.scout,0,'Walk alone was lost on floor '+n);
      assert.equal(g.company.length,0);
    }
    if(n>=2)assert(g.floor.boss);
    use(g);
    if(n===10){
      assert.equal(g.active(),'smash');
      for(let i=0;i<7;i++)use(g);
      assert(g.s.won);break;
    }
    const lift=n%2===1;
    const exit=g.rooms.find(r=>r.action===(lift?'door':'stair'));
    traverse(g,exit.ix);
    if(lift){
      use(g);assert(g.s.combat);assert.equal(g.floor.foes[exit.ix].length,n===1?6:1);
      g=resumeExpedition(g);
      if(solo)assert.equal(g.s.scout,0);
      clear(g);assert(g.floor.guard);use(g);assert(g.floor.lever);
    }
    use(g);assert.equal(g.fx.travel,n+1);
    g.command('travel',g.fx.travel);
    onArrival?.(g);
  }
  assert.equal(g.teeth,7);assert.equal(count,137);assert.equal(g.s.smashes,7);
  return g;
}
function allRooms(){
  const g=fresh();
  let rooms=0;
  for(let n=1;n<=10;n++){
    // Exercise every branch independently of the separate campaign exit test.
    if(n>1){g.floor.lever=true;g.travel(n);}
    if(n===1)for(const ix of [1,4,2,3])use(g,g.rooms[ix].action);
    for(const r of g.rooms){
      traverse(g,r.ix);
      assert.equal(g.s.ix,r.ix);rooms++;
      if(['chest','bronze','ore','toy','eggs','pixie','tooth','hammer','anvil','noz','forge','return'].includes(g.active()))use(g);
    }
    assert.equal(g.floor.visited.length,g.rooms.length);
  }
  assert.equal(rooms,137);
}
function tactics(){
  const g=fresh(),p=g.s.party[0],max=p.max;
  const foe=g.monster('orc');
  foe.x=g.p.x;foe.y=g.p.y-1.2;
  g.s.focus=1;
  g.tick(.025,{block:1});g.receive(foe);
  assert.equal(p.hp,p.max);assert.equal(g.s.focus,2);assert(foe.cd>2);
  const x=g.p.x;
  g.command('dodge',{side:1});g.tick(.025);g.receive(foe);
  assert(g.p.x>x);assert.equal(p.hp,p.max);assert(g.p.stamina<100);
  g.command('train','might');assert.equal(g.bonus,0);
  g.xp(100000);assert(g.points>=3);
  const available=g.points;
  for(const key of ['might','vigor','lore'])g.command('train',key);
  assert.equal(g.points,available-3);assert.equal(g.bonus,1);
  assert.equal(p.max,max+8*(g.s.lv-3)+6);
  const saved=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
  assert.deepEqual(saved.s.talents,g.s.talents);
  const a=g.world.areas.find(a=>a.trap);
  assert(a);g.s.ix=a.ix;Object.assign(g.p,a.trap);
  g.rng=()=>.99;g.pressure(true);
  assert(g.floor.traps[a.ix]);assert(!g.items.find(o=>o.ix===a.ix&&o.act==='trap'));
}

// Every possible first guide and awakening order must survive a real lift
// crossing. Reload mid-rise and again on arrival, without seeding party flags.
function kinCrossings(){
  const keys=globalThis.Chambers.kin.slice(1).map(k=>k.key);
  const restore=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),g.rng);
  function check(g,recruits){
    assert.equal(g.allies,recruits.length);
    assert.deepEqual(g.company.map(a=>a.art).sort(),[...recruits].sort());
    assert.equal(g.scout?.art,recruits[0]);
    assert.equal(g.revivals.length,0);
    assert.ok(!g.items.some(o=>o.dormant&&recruits.includes(o.act)));
  }
  function cross(order){
    let g=fresh(482);
    const xp=g.s.xp;
    for(const [i,key] of order.entries()){
      use(g,key);
      assert.equal(g.revivals[0].art,key);
      g=restore(g);
      check(g,order.slice(0,i+1));
      assert.equal(g.s.xp,xp+250*(i+1));
    }
    traverse(g,g.rooms.find(r=>r.action==='door').ix);
    use(g,'door');
    assert.ok(g.s.combat);
    clear(g);
    assert.ok(g.floor.guard);
    use(g,'lever');
    use(g,'lift');
    assert.equal(g.fx.travel,2);
    g.command('travel',g.fx.travel);
    assert.equal(g.s.n,2);
    check(g,order);
    check(restore(g),order);
  }
  function visit(order){
    if(order.length===4){cross(order);return 1;}
    return keys.filter(k=>!order.includes(k)).reduce((n,k)=>n+visit([...order,k]),0);
  }
  assert.equal(visit([]),24);
}

if(require.main===module){
  kinCrossings();
  campaign(482,null,{solo:true});
  explore();tactics();allRooms();const g=campaign();
  console.log('3D campaign · 137 rooms, collision, stealth, vault, 4 kin, 10 floors, both exits, combat saves, '+g.s.steps+' paces, '+g.s.kills+' kills, 7 teeth, victory');
}
module.exports={campaign,explore,fresh};

// The final fraction of a dodge still moves, even on an exact timer boundary.
for(const dt of [.02,1/60,1/144,.015]){
  const g=fresh(),start={...g.p};
  g.mobs=[];
  g.dodge(1,0);
  for(let i=0;i<Math.ceil(.3/dt);i++)g.tick(dt,{});
  assert.ok(Math.abs(dist(start,g.p)-2.7)<1e-6,'Dodge distance at step '+dt);
}

// Followers retain their travel heading when Macar looks back, but still
// face the player when explicitly assembled and retain committed attack aim.
function companionHeading(){
  const a={x:0,y:0,art:globalThis.Chambers.kin[1].key,yaw:0,travelled:0,slot:{x:0,y:-3}};
  const g={s:{scout:1},p:{x:0,y:2,yaw:0},world:{clear:()=>true},allies:1,company:[a],
    time:1,livingKin:()=>[1],leadStep(){this.scout=null;},station:()=>a.slot,
    slide(actor){actor.x+=.4;},kinTarget:()=>({x:0,y:-4})};
  const step=dt=>Expedition.prototype.scoutStep.call(g,dt);
  step(.3);
  assert.ok(Math.abs(a.yaw-Math.PI/2)<1e-8,'Face resolved wall-slide displacement');
  g.slide=()=>{};g.p.yaw=Math.PI;step(.3);
  assert.ok(Math.abs(a.yaw-Math.PI/2)<1e-8,'Idle follower holds travel heading');
  const previousSlot=a.slot;
  a.slot={x:a.x,y:a.y};
  step(.3);step(.3);
  assert.ok(Math.abs(a.yaw-Math.PI/2)<1e-8,'Settled follower retains its last travel heading');
  assert.equal(a.walking,false,'Settled follower does not stride');
  a.slot=previousSlot;
  g.s.combat={};a.wind=.2;a.aim=-Math.PI/2;a.enemy={x:0,y:-4};
  step(.3);step(.3);
  assert.ok(Math.abs(a.yaw+Math.PI/2)<1e-8,'Face committed attack bearing');
  g.s.combat=null;g.assembly={...g.p,until:2};g.p.x=a.x;g.assembly.x=a.x;
  step(.3);step(.3);
  assert.ok(Math.abs(Math.abs(a.yaw)-Math.PI)<1e-8,'Rallied follower faces player');
}
companionHeading();

// The active guide follows a separate path from the rear rank. A wall
// can redirect either diagonal approach into a purely lateral stride.
for(const side of [-1,1]){
  const guide={towards:{x:0,y:-6}};
  const scout={x:0,y:0,yaw:0,travelled:1,guide,next:2,destination:{x:side,y:-3}};
  const g={s:{scout:1,party:[null,{up:true,hp:1}]},p:{x:0,y:2},guide,scout,
    time:1,world:{clear:()=>true},slide(actor,dx){actor.x+=dx;}};
  for(let i=0;i<7;i++)Expedition.prototype.leadStep.call(g,.05);
  assert.ok(Math.abs(scout.yaw-side*Math.PI/2)<1e-8,'Guide faces actual wall-slide direction');
  assert.ok(Math.abs(scout.travelled-1-Math.abs(scout.x))<1e-8,'Guide gait tracks resolved steps');
  const before=scout.travelled;
  g.slide=()=>{};
  Expedition.prototype.leadStep.call(g,.05);
  assert.equal(dist(scout,g.p),0,'Stranded guide catches up');
  assert.equal(scout.walking,false,'Catch-up does not animate a stride');
  assert.equal(scout.travelled,before,'Catch-up preserves guide gait');
}

// A grazing spell can cross the hit circle between simulation samples.
// Warnings and collision must agree even when the spell is already inside it.
function spellSweep(){
  const p={x:0,y:0,yaw:0},owner={attack:'Cast'};
  function check(x,y,vx,vy,dt,hit){
    let hits=0;
    const g={s:{},p,eyeZ:1.6,mobs:[],shots:[{x,y,z:1,vx,vy,life:1,owner}],
      world:{free:()=>true,clear:()=>true},receive(from,spell){assert.equal(from,owner);assert.equal(spell,true);hits++;}};
    const warning=Expedition.prototype.incoming.call(g);
    assert.equal(!!warning,hit);
    if(hit)assert(warning.seconds<dt);
    Expedition.prototype.projectiles.call(g,dt);
    assert.equal(hits,hit?1:0);
    assert.equal(g.shots.length,hit?0:1);
  }
  check(-.1375,.51,5.5,0,.05,true); // both endpoints outside, interior intersects
  check(-.1375,.53,5.5,0,.05,false);
  check(.49,0,5.5,0,.05,true); // overlapping and moving away
}
spellSweep();
