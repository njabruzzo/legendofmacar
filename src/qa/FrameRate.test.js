'use strict';
/**
 * The simulation must play the same at any display rate. A faster screen must
 * not move, swing or recover faster, and a stutter must not change a fight.
 * Covers the simulation only, not animation or real display timing.
 */
const assert=require('node:assert/strict');
const {descend,frame,fresh}=require('./PlaySim');
const {dist}=require('../first-person/Underworld');

const rates={'30 Hz':()=>1000/30,'60 Hz':()=>1000/60,'75 Hz':()=>1000/75,'120 Hz':()=>1000/120,'144 Hz':()=>1000/144,'240 Hz':()=>1000/240,
  // Frame times from a struggling phone, up to Play.js's 50 ms cap.
  stutter:i=>[8,16,33,50,12][i%5]};
function run(rate,seconds,{setup,input={},each}={}){
  const g=fresh(5);
  setup?.(g);
  let left=seconds*1000;
  for(let i=0;left>1e-6;i++){const ms=Math.min(rate(i),left);frame(g,ms,input,each);left-=ms;}
  return g;
}
const moved=g=>{const {x,y}=fresh(5).p;return dist(g.p,{x,y});};
const measures={
  'walking distance':[.02,rate=>moved(run(rate,2,{input:{forward:1}}))],
  'sprint distance':[.02,rate=>moved(run(rate,2,{input:{forward:1,run:true}}))],
  'sprint stamina':[.1,rate=>run(rate,1.5,{input:{forward:1,run:true}}).p.stamina],
  'turn angle':[.01,rate=>run(rate,1,{input:{turn:.5}}).p.yaw],
  'stamina recovery':[.1,rate=>run(rate,3,{setup:g=>{g.p.stamina=20;}}).p.stamina],
  'dodge distance':[.02,rate=>moved(run(rate,1,{setup:g=>g.command('dodge',{side:0,forward:1})}))],
  // A timer ends on the first step after it expires, so allow one 20 ms step.
  'swing length':[.0201,rate=>{let end;run(rate,2,{setup:g=>g.command('attack'),each:g=>{if(!g.timers.swing)end??=g.time;}});return end;}],
  'swings in ten seconds':[0,rate=>{let n=0,was=0;run(rate,10,{input:{attack:true},each:g=>{if(g.timers.swing>was+.05)n++;was=g.timers.swing;}});return n;}]
};
for(const [name,[tolerance,measure]] of Object.entries(measures)){
  const expected=measure(rates['60 Hz']);
  assert(expected>0,name+' measured nothing');
  for(const [label,rate] of Object.entries(rates)){
    const value=measure(rate);
    assert(Math.abs(value-expected)<=tolerance,name+' at '+label+': '+value+', expected '+expected);
  }
}

// Enemy pressure on a motionless Macar, averaged over seeded fights.
function pressure(rate,floor){
  let hits=0,damage=0;
  const fights=10,seconds=15;
  for(let seed=1;seed<=fights;seed++){
    const g=descend(fresh(seed*31),floor),hero=g.s.party[0];
    const den=Object.entries(g.floor.foes).sort((a,b)=>b[1].length-a[1].length)[0],area=g.world.areas[den[0]];
    g.p.x=area.x;g.p.y=area.y;g.s.ix=area.ix;g.s.scout=0;g.refresh();
    hero.max=hero.hp=1e5;
    let last=hero.hp,left=seconds*1000;
    for(let i=0;left>1e-6;i++){
      const ms=Math.min(rate(i),left);left-=ms;
      frame(g,ms,{},()=>{if(hero.hp<last)hits++;last=hero.hp;});
    }
    damage+=1e5-hero.hp;
  }
  return {hits:hits/fights/seconds,damage:damage/fights/seconds};
}
for(const floor of [1,5,9]){
  const base=pressure(rates['60 Hz'],floor);
  assert(base.hits>.05,'Floor '+floor+' enemies never hit');
  for(const label of ['30 Hz','144 Hz','stutter']){
    const now=pressure(rates[label],floor);
    assert(Math.abs(now.hits/base.hits-1)<.1,'Floor '+floor+' hit rate at '+label+': '+now.hits.toFixed(3)+', expected '+base.hits.toFixed(3));
    // Damage dice add noise on top of the hit rate.
    assert(Math.abs(now.damage/base.damage-1)<.2,'Floor '+floor+' damage at '+label+': '+now.damage.toFixed(2)+', expected '+base.damage.toFixed(2));
  }
}
console.log('Frame rate · '+Object.keys(measures).length+' measures at '+Object.keys(rates).length+' rates, enemy pressure on 3 floors');
