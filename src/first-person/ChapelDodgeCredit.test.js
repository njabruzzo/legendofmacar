'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Underworld'),'utf8');
function load(s){
  const line=name=>s.split('\n').find(x=>x.startsWith('  const '+name+'='));
  const slice=(a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert.ok(start>=0&&end>start,a);return s.slice(start,end);};
  const geometry=slice('  const swingReach=','  const boltRadius=');
  const track=slice('    trackChapelDodge(','    walk(dt,input,');
  const credit=slice('    chapelContact(','    canRiposte(');
  const outcome=slice('              const contact=sight&&inSwing(m,p,d);','              // A missed roll');
  const restore=slice('          // Only an active saved roll','          // Missing patrol state');
  const shared=[line('angle'),line('dist'),line('bearing'),line('meleeReach'),line('beforeExpiry'),geometry].join('\n');
  return new Function('countdown',shared+'\nreturn {track:({'+track+'}).trackChapelDodge,credit:({'+credit+'}).chapelContact,resolve:function(m,p,d,sight,windRemaining,defense){'+outcome+'},restore:function(m){'+restore+'}};')((r,dt)=>Math.max(0,r-dt));
}
const {track,credit,resolve,restore}=load(source);
let cases=0;
for(const step of [.01,.02,.05])for(const attack of ['Slam','Sweep'])for(const marked of [true,false]){
  for(const [name,origin,visible,final,finalVisible,restart,expectedMark] of [
    ['retreat',{x:0,y:-1.9},true,{x:0,y:-3.5},true,false,true],
    ['sidestep',{x:0,y:-1.9},true,{x:2,y:-1.9},true,false,true],
    ['remote',{x:0,y:-10},true,{x:0,y:-10},true,false,false],
    ['rear',{x:0,y:1.9},true,{x:0,y:1.9},true,false,false],
    ['covered',{x:0,y:-1.9},false,{x:0,y:-1.9},false,false,false],
    ['unrelated second roll',{x:0,y:-1.9},true,{x:0,y:-3.5},true,true,false],
    ['reentry',{x:0,y:-3.5},true,{x:0,y:-1.9},true,false,false]
  ]){
    const m={x:0,y:0,aim:0,size:1.95,hp:10,wind:.2,attack,chapelDuel:marked,caughtSweep:true,cd:0};
    const g={p:origin,mobs:[m],world:{clear:()=>visible},timers:{evade:.2},receive:()=> 'dodge'};
    track.call(g,true);
    assert.equal(m.chapelRollInArc===true,marked&&attack==='Slam'&&(name==='unrelated second roll'||expectedMark),name+' origin');
    g.p=final;g.world.clear=()=>finalVisible;
    if(restart)track.call(g,true);
    const exposed=marked&&attack==='Slam'&&expectedMark;
    assert.equal(m.chapelRollInArc===true,exposed,name+' current roll');
    const saved=JSON.parse(JSON.stringify(m));restore.call(g,saved);
    assert.equal(saved.chapelRollInArc===true,exposed,name+' saved roll');
    const expired={...saved};restore.call({timers:{evade:0}},expired);
    assert.equal(expired.chapelRollInArc,undefined,name+' expired save');
    const malformed={...saved,chapelRollInArc:'true'};restore.call(g,malformed);
    assert.equal(malformed.chapelRollInArc,undefined,name+' malformed save');
    const d=Math.hypot(final.x,final.y);
    resolve.call(g,saved,final,d,finalVisible,step,{evade:step+.04});
    const expected=marked&&attack==='Slam'&&!exposed&&name!=='reentry'?'miss':'dodge';
    assert.equal(saved.outcome,expected,name+' resolution');
    if(marked&&attack==='Slam'){
      credit.call(g,saved,0);
      assert.equal(saved.counterWindow>0,expected==='dodge',name+' counter eligibility');
      assert.equal(saved.skeletonGuard,expected!=='dodge',name+' guard');
    }
    // In-contact receive is stubbed. Outside-contact expiry is real.
    const reach=2.22+(attack==='Slam'?.22:.5),arc=attack==='Slam'?.41:1.05;
    if(!finalVisible||d>=reach||Math.abs(Math.atan2(final.x,-final.y))>=arc){
      resolve.call(g,saved,final,d,finalVisible,step,{evade:step});
      assert.equal(saved.outcome,'miss',name+' exact expiry');
    }
    cases++;
  }
}
// A safe-origin roll that crosses the sector but finishes safely must not
// earn an opening merely because a finer frame happened to sample the arc.
// Exercise the actual optional pre-step hook in older source, if present.
const stepSource=source.slice(source.indexOf('    advanceStep(dt,input,allowAttack){'));
const samplesDuringStep=/this\.trackChapelDodge\(\)/.test(stepSource);
for(const schedule of [[.01,.01,.01,.01,.01],[.02,.02,.01],[.05]]){
  for(const [name,y,startX,endX,expected] of [
    ['reach-cap crossing',-2.43,-.25,.25,'miss'],
    ['angular crossing',-.56,-.25,.25,'miss'],
    ['wholly safe',-2.46,-.25,.25,'miss'],
    ['genuine retreat',-2.3,0,0,'dodge']
  ]){
    const m={x:0,y:0,aim:0,size:1.95,hp:10,wind:.05,attack:'Slam',chapelDuel:true,caughtSweep:true,cd:0};
    const g={p:{x:startX,y},mobs:[m],world:{clear:()=>true},timers:{evade:.27},
      receive:()=>{throw Error('Fixture unexpectedly contacted: '+name);}};
    track.call(g,true);
    let elapsed=0;
    for(const dt of schedule){
      if(samplesDuringStep)track.call(g);
      elapsed+=dt;
      g.p.x=startX+(endX-startX)*elapsed/.05;
      g.p.y=name==='genuine retreat'?y-10*elapsed:y;
    }
    resolve.call(g,m,g.p,Math.hypot(g.p.x,g.p.y),true,schedule[schedule.length-1],{evade:.22});
    assert.equal(m.outcome,expected,name+' '+schedule.join(','));
    credit.call(g,m,0);
    assert.equal(m.counterWindow>0,expected==='dodge',name+' counter');
    assert.equal(m.skeletonGuard,expected!=='dodge',name+' guard');
    cases++;
  }
}
console.log('Chapel dodge origin/credit cases:',cases);
