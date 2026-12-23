'use strict';
/**
 * Independent whole-game QA for the first-person edition.
 *
 * The suites in src/first-person pin individual behaviors. This module checks
 * rules that must hold in every state, whatever the player does: finite
 * numbers, bodies outside walls, resources in range, progress that never runs
 * backwards and saves that restore the same expedition.
 *
 * It only calls the public simulation API: Expedition, tick, command and s.
 * Every run is reproducible from its seed. It has no display or real clock.
 */
const assert=require('node:assert/strict');

// Load the engine in page order without running another suite.
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
globalThis.Chambers??=require('../first-person/Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {recipeIds,tradeGoods}=require('../first-person/Adventure');
const {Expedition,bearing,dist}=require('../first-person/Underworld');

function random(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
const fresh=seed=>new Expedition(book,null,random(seed));
const copy=value=>JSON.parse(JSON.stringify(value));
/** Descend one floor at a time. The game ignores a request to skip floors. */
function descend(g,floor){
  while(g.s.n<floor){
    const next=g.s.n+1;
    // Credit both the guardian and lever. The loader rejects either alone.
    g.floor.guard=g.floor.lever=true;
    g.travel(next);
    assert.equal(g.s.n,next,'Setup could not reach floor '+next);
  }
  return g;
}
// Match Play.store: a fight is saved through combatSnapshot.
const saved=g=>copy(g.s.combat?g.combatSnapshot():g.s);
const restore=(state,rng)=>new Expedition(book,copy(state),rng);

// Match Play.frame: a long frame runs in simulation steps of at most 20 ms.
function frame(g,ms,input,each){
  let left=ms/1000;
  while(left>1e-9){
    const dt=left>.02&&left<.021?left/2:Math.min(left,.02);
    g.tick(dt,input);
    each?.(g);
    left-=dt;
  }
}

function badNumber(value,path){
  if(typeof value==='number')return Number.isFinite(value)?null:path+' = '+value;
  if(!value||typeof value!=='object')return null;
  for(const key of Object.keys(value)){
    const found=badNumber(value[key],path+'.'+key);
    if(found)return found;
  }
  return null;
}

/** Tracks one expedition and throws on the first broken rule. */
class Auditor{
  constructor(g){this.ticks=0;this.saves=0;this.rebase(g);}
  // A restored save is a new baseline: a retry may legitimately lose progress.
  rebase(g){
    const s=g.s,f=g.floor;
    this.last={n:s.n,xp:s.xp,lv:s.lv,kills:s.kills,won:!!s.won,teeth:g.teeth,
      up:s.party.map(a=>!!a.up),cleared:f.cleared.length,visited:f.visited.length,
      boss:!!f.boss,guard:!!f.guard,lever:!!f.lever};
  }
  // Cheap enough to run after every simulation step.
  step(g){
    this.ticks++;
    const {s,p,world,last}=this.view(g);
    const ok=(value,message)=>{if(!value)assert.fail(message+' · '+where(g));};
    ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.yaw)&&Number.isFinite(p.pitch),'Macar has a non-finite pose');
    ok(world.free(p.x,p.y,.2),'Macar is inside solid stone');
    ok(p.stamina>=0&&p.stamina<=100,'Stamina out of range: '+p.stamina);
    ok(world.cell(p.x,p.y)?.ix===s.ix,'Room index disagrees with position');
    for(const key in g.timers)ok(g.timers[key]>=0&&g.timers[key]<Infinity,'Timer '+key+' = '+g.timers[key]);
    for(const [i,a] of s.party.entries())ok(a.hp>=0&&a.hp<=a.max,'Party member '+i+' health '+a.hp+'/'+a.max);
    ok(!!s.dead===(s.party[0].hp<=0),'Death flag disagrees with health '+s.party[0].hp);
    ok(Number.isInteger(s.focus)&&s.focus>=0&&s.focus<=3,'Rune count '+s.focus);
    for(const m of g.mobs){
      ok(Number.isFinite(m.x)&&Number.isFinite(m.y)&&Number.isFinite(m.hp),m.name+' has a non-finite pose or health');
      ok(m.hp<=0||world.free(m.x,m.y,.2),m.name+' is inside solid stone');
    }
    for(const b of g.shots)ok(Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.life),'Bolt left the number line');
    if(s.n===last.n){
      ok(g.floor.cleared.length>=last.cleared,'A cleared room was forgotten');
      ok(g.floor.visited.length>=last.visited,'A visited room was forgotten');
      for(const key of ['boss','guard','lever'])ok(!last[key]||g.floor[key],'Floor progress lost: '+key);
    }
    ok(s.xp>=last.xp,'Experience fell from '+last.xp+' to '+s.xp);
    ok(s.lv>=last.lv,'Level fell from '+last.lv+' to '+s.lv);
    ok(s.kills>=last.kills,'Kill count fell');
    ok(g.teeth>=last.teeth&&g.teeth<=7,'Tooth count '+last.teeth+' → '+g.teeth);
    ok(!last.won||s.won,'Victory was revoked');
    for(const [i,up] of last.up.entries())ok(!up||s.party[i].up,'Recruited brother '+i+' was lost');
    this.rebase(g);
  }
  view(g){return {s:g.s,p:g.p,world:g.world,last:this.last};}
  // Slower rules. Sample these instead of running them on every step.
  deep(g){
    this.saves++;
    const fail=message=>assert.fail(message+' · '+where(g));
    // JSON writes NaN and Infinity as null, silently damaging a save.
    const bad=badNumber(g.s,'s');
    if(bad)fail('Save contains '+bad);
    for(const [key,n] of Object.entries(g.s.bag))if(!Number.isSafeInteger(n)||n<0)fail('Bag '+key+' = '+n);
    for(const key of ['cleared','visited'])if(new Set(g.floor[key]).size!==g.floor[key].length)fail('Duplicate room in '+key);
    if(new Set(g.s.gear).size!==g.s.gear.length)fail('Duplicate gear');
    // The HUD reads these on every refresh. They must not throw.
    g.nearby();g.incoming();g.guidance();g.approach();
    const state=saved(g),a=restore(state,random(7)),b=restore(saved(a),random(7));
    const same=(x,y,what)=>{
      try{assert.deepEqual(x,y);}catch(e){fail(what+'\n'+e.message);}
    };
    for(const [name,h] of [['first',a],['second',b]]){
      const label='Save round trip ('+name+') changed ';
      same(durable(h),durable(g),label+'progress');
      if(dist(h.p,g.p)>1e-6)fail(label+'position by '+dist(h.p,g.p));
      same(roster(h),roster(g),label+'the living enemies');
    }
  }
}
const foe=m=>({ix:m.ix,key:m.key,hp:m.hp,xp:m.xp,x:+m.x.toFixed(6),y:+m.y.toFixed(6)});
// Pursuers join the live list in arrival order. A save groups them by room.
const roster=g=>g.mobs.filter(m=>m.hp>0).map(foe).sort((a,b)=>a.ix-b.ix||(a.key<b.key?-1:a.key>b.key?1:0)||a.x-b.x||a.y-b.y);
function durable(g){
  const s=g.s,f=g.floor;
  return copy({n:s.n,ix:s.ix,xp:s.xp,lv:s.lv,kills:s.kills,days:s.days,focus:s.focus,bag:s.bag,gear:s.gear,
    weapon:s.weapon,found:s.found,altar:s.altar,talents:s.talents,smashes:s.smashes,won:!!s.won,dead:!!s.dead,
    party:s.party.map(a=>[a.hp,a.max,!!a.up]),combat:!!s.combat,
    floor:{cleared:f.cleared,visited:f.visited,searched:f.searched,boss:!!f.boss,guard:!!f.guard,lever:!!f.lever,vaults:f.vaults,open:f.open}});
}
function where(g){
  const {s,p}=g;
  return 'floor '+s.n+' '+g.rooms[s.ix]?.name+' ('+p.x.toFixed(3)+', '+p.y.toFixed(3)+') yaw '+p.yaw.toFixed(3)+' t='+g.time.toFixed(3);
}

/**
 * Hold random but plausible controls for random intervals. Half the time the
 * hands chase a nearby enemy or doorway so runs reach fights and new rooms.
 */
function fuzz({seed,floor=1,seconds=30,hz=60,trace}={}){
  const roll=random(seed^0x5bd1e995),pick=list=>list[Math.floor(roll()*list.length)];
  // Burn correlated first values from adjacent seeds.
  for(let i=0;i<8;i++)roll();
  let g=fresh(seed);
  descend(g,floor);
  if(roll()<.6)for(let i=1;i<=4;i++)if(roll()<.7)g.s.party[i].up=true;
  g=restore(saved(g),random(seed));
  // Start somewhere on the floor other than the entrance.
  const dens=g.world.areas.filter(a=>g.mobs.some(m=>m.ix===a.ix));
  const start=dens.length&&roll()<.6?pick(dens):pick(g.world.areas);
  if(roll()<.8&&g.world.free(start.x,start.y,.29)){g.p.x=start.x;g.p.y=start.y;g.s.ix=start.ix;g.refresh();}
  // Some runs begin worn down, so death and retry paths are reached too.
  if(roll()<.5)g.s.party[0].hp=1+Math.floor(roll()*g.s.party[0].max);
  const audit=new Auditor(g);
  const stats={floor:g.s.n,ticks:0,saves:0,deaths:0,reloads:0,fights:0,kills:0,rooms:new Set(),commands:0};
  let safe=saved(g),input={},hold=0,goal=null,nextDeep=1,fighting=false;
  const each=()=>{audit.step(g);if(g.s.combat&&!fighting)stats.fights++;fighting=!!g.s.combat;stats.rooms.add(g.s.n+':'+g.s.ix);};
  const command=(name,arg)=>{
    trace?.push({t:g.time,command:name,arg});
    stats.commands++;g.command(name,arg);
    const {travel,panel}=g.fx;
    audit.step(g);
    // Answer a panel as the interface would. Each choice is its own command.
    if(panel==='crown'){g.command('crown',pick(['wear','break']));audit.step(g);}
    else if(panel==='shop'){g.command('trade',pick([...tradeGoods.map(x=>x.id),'bronze']));audit.step(g);}
    else if(panel==='forge'){g.command('craft',pick(recipeIds));audit.step(g);}
    else if(travel&&roll()<.35){g.command('travel',travel);goal=null;audit.rebase(g);audit.step(g);}
  };
  for(let t=0;t<seconds*hz;t++){
    if(--hold<=0){
      hold=1+Math.floor(roll()*hz*.7);
      const mode=roll();
      input={forward:pick([1,1,1,0,-1,roll()*2-1]),side:pick([0,0,1,-1,roll()*2-1]),turn:mode<.35?roll()*2-1:0,tilt:roll()<.08?roll()*2-1:0,
        run:roll()<.4,sneak:roll()<.12,block:roll()<.18,attack:roll()<.35};
      const hunted=g.mobs.filter(m=>m.hp>0&&(m.mode==='chase'||m.ix===g.s.ix)).sort((a,b)=>dist(g.p,a)-dist(g.p,b))[0];
      const exits=g.room.exits.filter(ix=>ix>=0);
      // Keep heading for a doorway until it is reached, or nothing roams far.
      const travelling=exits.includes(goal?.ix)&&goal.ix!==g.s.ix&&goal.exits;
      if(mode<.2)goal=null;
      else if(hunted&&roll()<.75)goal=hunted;
      else if(!travelling)goal=roll()<.75?g.world.areas[pick(exits)]:pick(g.items.filter(o=>o.ix===g.s.ix))||null;
      if(goal?.exits){input.forward=1;input.side=0;input.block=false;hold=Math.floor(hz*(1+roll()*2));}
      // Pointer flicks can turn any distance in one event.
      if(roll()<.1)g.face((roll()-.5)*7,(roll()-.5)*2);
    }
    if(goal&&Number.isFinite(goal.x))g.face(bearing(g.p,goal)-g.p.yaw);
    if(roll()<3/hz)command(...pick([['use'],['use'],['use'],['attack'],['attack'],['power',0],['power',1],['power',2],['power',3],['power',4],
      ['dodge',{side:roll()*2-1,forward:roll()*2-1}],['dodge'],['potion'],['ale'],['search'],['camp'],['check'],['lock'],['rally'],
      ['scout',Math.floor(roll()*5)],['pin',Math.floor(roll()*g.rooms.length)],['train',pick(['might','vigor','lore'])],
      ['craft',pick(recipeIds)],['equip',pick(g.s.gear)]]));
    frame(g,1000/hz,input,each);
    if(g.s.dead||g.s.won){
      if(g.s.dead)stats.deaths++;
      audit.deep(g);
      g=restore(safe,g.rng);audit.rebase(g);goal=null;hold=0;fighting=false;
      continue;
    }
    if(g.time>=nextDeep){
      nextDeep=g.time+.4+roll()*2.2;
      audit.deep(g);
      if(!g.s.combat&&!g.s.poisonSeconds)safe=saved(g);
      // Resume from the save itself, as a refreshed tab would.
      if(roll()<.25){stats.reloads++;g=restore(saved(g),g.rng);audit.rebase(g);audit.step(g);goal=null;nextDeep=.5+roll();}
    }
  }
  return Object.assign(stats,{ticks:audit.ticks,saves:audit.saves,kills:g.s.kills,rooms:stats.rooms.size});
}

/** Stand among enemies without defending until Macar falls. */
function defeat({seed,floor=1,hz=60,seconds=120}={}){
  let g=fresh(seed);
  descend(g,floor);
  // The fight, not travel, is under test: begin beside the largest group.
  const groups=Object.entries(g.floor.foes).sort((a,b)=>b[1].length-a[1].length);
  const den=g.world.areas[groups[0][0]];
  g.p.x=den.x;g.p.y=den.y;g.s.ix=den.ix;g.s.scout=0;g.refresh();
  // Too tough to die to one group on the early floors otherwise.
  g.s.party[0].hp=Math.min(12,g.s.party[0].max);
  const audit=new Auditor(g);
  for(let t=0;t<seconds*hz&&!g.s.dead;t++)frame(g,1000/hz,{},()=>audit.step(g));
  assert(g.s.dead,'Enemies never defeated an idle Macar · '+where(g));
  assert.equal(g.s.party[0].hp,0,'Lethal damage left '+g.s.party[0].hp+' health');
  // Death must stay final until the player chooses a retry.
  const before=saved(g);
  frame(g,500,{forward:1,attack:true},()=>audit.step(g));
  for(const name of ['potion','camp','use','attack'])g.command(name);
  assert.deepEqual(saved(g),before,'A fallen Macar kept acting · '+where(g));
  assert(restore(before,random(7)).s.dead,'Reload revived Macar');
  return g.time;
}

/**
 * Play the whole book with ordinary controls. Deaths retry from the last safe
 * save as the game does, and are reported rather than treated as failures.
 * Throws only for a broken rule, a stall or an unreachable objective.
 * explore visits every room and uses everything in it before each descent.
 * pace adds seconds of hesitation before each attack. runes=false never casts.
 */
function campaign({seed,hz=60,kin=true,talents=true,retries=40,exit='mixed',pace=0,runes=true,explore=false,onFloor}={}){
  let g=fresh(seed),safe=saved(g),audit=new Auditor(g),frames=0,seconds=0;
  const ms=1000/hz,floors=[],check=g=>audit.step(g);
  class Death extends Error{}
  let row;
  function play(input){
    frame(g,ms,input,check);seconds+=ms/1000;
    if(++frames%997===0)audit.deep(g);
    if(g.s.dead)throw new Death();
  }
  function rest(){
    if(g.s.combat)return;
    if(g.s.party[0].hp<g.s.party[0].max*.75)g.command('camp');
    if(talents)for(const key of ['might','vigor','lore'])g.command('train',key);
    audit.step(g);
  }
  function fight(){
    let ready=pace;
    for(let t=0;g.s.combat;t++){
      assert(t*ms<90000,'Encounter stalled for 90 s · '+where(g));
      const m=g.mobs.filter(m=>m.mode==='chase'&&m.hp>0).sort((a,b)=>dist(g.p,a)-dist(g.p,b))[0];
      if(m){
        g.face(bearing(g.p,m)-g.p.yaw);
        if(g.timers.swing)ready=pace;
        else if((ready-=ms/1000)<=1e-9){
          if(runes&&g.s.focus)g.command('power',0);
          else if(dist(g.p,m)<2.7)g.command('attack');
        }
        const hero=g.s.party[0];
        if(hero.hp<hero.max*.5&&g.s.bag.potion)g.command('potion');
      }
      const before=g.s.party[0].hp;
      play({forward:m&&dist(g.p,m)>2.6?1:0});
      row.damage+=Math.max(0,before-g.s.party[0].hp);row.combat+=ms/1000;
    }
  }
  function walk(to,near=.2){
    let side=0,mark;
    for(let t=0;dist(g.p,to)>near;t++){
      assert(t*ms<25000,'Could not reach ('+to.x.toFixed(2)+', '+to.y.toFixed(2)+') · '+where(g));
      g.face(bearing(g.p,to)-g.p.yaw);
      // Step around an altar or post after a second without progress. Try the
      // other side next, so a corner cannot hold the bot either.
      if(t%hz===0){
        const moved=!t||dist(g.p,mark)>.2;
        mark={x:g.p.x,y:g.p.y};
        side=moved?0:side>0?-1:1;
      }
      play(side?{side}:{forward:1});
      if(g.s.combat){fight();t=-1;}
    }
  }
  function go(ix){
    // Reroute from the current room after every leg: a chase can cross rooms.
    for(let legs=0;g.s.ix!==ix||dist(g.p,g.world.areas[ix])>.3;legs++){
      assert(legs<200,'No progress towards room '+ix+' · '+where(g));
      const from=g.s.ix,parent={[from]:from},queue=[from];
      for(const at of queue)for(const j of g.rooms[at].exits)if(j>=0&&!(j in parent)){parent[j]=at;queue.push(j);}
      assert(ix in parent,'No route to room '+ix+' · '+where(g));
      let next=ix;
      while(parent[next]!==from&&next!==from)next=parent[next];
      if(dist(g.p,g.area)>.3&&next!==from)walk(g.area,.3);
      if(g.s.ix===from){walk(g.world.areas[next],.3);rest();}
    }
  }
  function use(action=g.active()){
    const item=g.items.find(o=>o.ix===g.s.ix&&o.act===action);
    assert(item,'Nothing to use for '+action+' · '+where(g));
    if(dist(g.p,item)>2.2)walk(item,1.6);
    g.face(bearing(g.p,item)-g.p.yaw);
    assert.equal(g.nearby()?.act,item.act,'Prompt mismatch · '+where(g));
    g.command('use');audit.step(g);
  }
  // Story choices and exits belong to objectives().
  const story=new Set(['return','door','stair','crown','tooth','hammer','anvil','ritual','smash']);
  function exploreFloor(){
    // Finish each room before the next. Opening one thing can reveal another.
    const used={};
    for(const {ix} of g.rooms){
      go(ix);
      for(let n=0;n<24;n++){
        const item=g.items.find(o=>o.ix===ix&&!o.spent&&o.act!=='dug'&&!story.has(o.act)&&(used[ix+o.act]||0)<3);
        if(!item)break;
        used[ix+item.act]=(used[ix+item.act]||0)+1;
        if(dist(g.p,item)>1.7)walk(item,1.6);
        // Close in until the prompt appears. A seal also needs time to open.
        for(let t=0;t<4*hz;t++){
          g.face(bearing(g.p,item)-g.p.yaw);
          if(g.nearby()?.act===item.act)break;
          play({forward:dist(g.p,item)>.9?1:0});
          if(g.s.combat)fight();
        }
        assert.equal(g.nearby()?.act,item.act,'No prompt for '+item.act+' at ('+item.x.toFixed(2)+', '+item.y.toFixed(2)+') · '+where(g));
        g.command('use');audit.step(g);
        if(g.s.combat)fight();
        rest();
      }
      // Leave a vault through its door before planning the next route.
      if(dist(g.p,g.world.areas[ix])>.3)go(ix);
    }
    const visited=new Set(g.floor.visited).size;
    assert.equal(visited,g.rooms.length,'Visited '+visited+' of '+g.rooms.length+' rooms · '+where(g));
    const shut=g.world.areas.filter(a=>a.secret&&!g.floor.vaults[a.ix]).map(a=>a.ix);
    assert.deepEqual(shut,[],'Secret vaults never looted · '+where(g));
    assert.deepEqual(g.items.filter(o=>o.act==='chest'||o.act==='vault').map(o=>o.ix),[],'Treasure left unreachable · '+where(g));
    row.rooms=visited;row.vaults=g.world.areas.filter(a=>a.secret).length;
  }
  const room=action=>g.rooms.find(r=>r.action===action)?.ix;
  function objectives(){
    const n=g.s.n;
    if(n===1&&kin)for(const ix of [1,4,2,3])if(!g.s.party.find((a,i)=>i&&a.up&&globalThis.Chambers.kin[i].key===g.rooms[ix].action))use(g.rooms[ix].action);
    const main=g.rooms.find(r=>['crown','tooth','hammer','anvil','ritual'].includes(r.action));
    const finished=()=>n===1?g.s.flags.crownChoice:n===10?false:g.active!==undefined&&(n<=7?g.s.found.includes(g.data.quest.id):n===8?g.s.gear.includes('hammer')||g.s.flags.hammer:g.s.flags.anvil);
    if(!finished()){
      go(main.ix);
      if(g.items.some(o=>o.ix===main.ix&&o.act===g.active())){
        use();
        if(n===1&&g.fx.panel==='crown'){g.command('crown','wear');audit.step(g);}
      }
    }
    if(explore)exploreFloor();
    if(n===10){
      if(g.s.ix!==main.ix)go(main.ix);
      // One preparation, then seven strikes. A lost strike must fail.
      const uses=[];
      for(let i=0;i<8&&!g.s.won;i++){use();uses.push(g.s.smashes);}
      assert(g.s.won,'The rite did not finish · '+where(g));
      assert.deepEqual(uses.filter(n=>n>0),[1,2,3,4,5,6,7],'Rite strikes went '+uses+' · '+where(g));
      return true;
    }
    const lift=n===1||exit==='lift'||exit==='mixed'&&n%2===1;
    if(lift){
      go(room('door'));
      if(!g.floor.guard){use();fight();}
      if(!g.floor.lever)use();
      assert(g.floor.lever,'The ruby lever did not move · '+where(g));
    }else go(room('stair'));
    use();
    assert.equal(g.fx.travel,n+1,'The way down did not open · '+where(g));
    audit.deep(g);
    const pack=durable(g);
    // A first arrival resupplies and heals the company, raises experience to
    // the pacing table and can add gear. Everything else must carry over.
    pack.bag.potion+=2;pack.bag.rations+=2;
    g.command('travel',n+1);
    for(const item of pack.gear)assert(g.s.gear.includes(item),'Travel lost '+item+' · '+where(g));
    for(const key of ['bag','found','kills','talents'])
      assert.deepEqual(durable(g)[key],pack[key],'Travel changed '+key+' · '+where(g));
    audit.rebase(g);audit.step(g);audit.deep(g);
    return false;
  }
  for(;;){
    const n=g.s.n,first=seconds;
    if(!floors[n-1])floors[n-1]={floor:n,deaths:0,damage:0,combat:0,seconds:0};
    row=floors[n-1];
    safe=saved(g);
    let done;
    for(;;){
      try{done=objectives();break;}
      catch(error){
        if(!(error instanceof Death))throw error;
        row.deaths++;
        if(row.deaths>retries){error=Error('Gave up after '+retries+' deaths on floor '+n);error.floors=floors;throw error;}
        // The next attempt continues the dice, as a new page load would.
        g=restore(safe,g.rng);audit.rebase(g);
      }
    }
    Object.assign(row,{seconds:seconds-first,level:g.s.lv,hp:g.s.party[0].hp,max:g.s.party[0].max,potions:g.s.bag.potion,gold:g.s.bag.gp});
    onFloor?.(g,row);
    if(done)break;
  }
  audit.deep(g);
  return {seed,hz,won:!!g.s.won,floors,deaths:floors.reduce((a,f)=>a+f.deaths,0),ticks:audit.ticks,seconds,kills:g.s.kills,level:g.s.lv};
}

module.exports={Auditor,badNumber,book,campaign,defeat,descend,frame,fresh,fuzz,random,restore,saved,where};
