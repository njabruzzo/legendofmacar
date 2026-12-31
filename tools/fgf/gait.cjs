'use strict';
// Reapply solo browser inputs to the matching checkout's PlayHarness and View.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [root,file,bundle]=process.argv.slice(2);
assert(root&&file&&bundle&&process.argv.length===5,'Usage: node tools/fgf/gait.cjs DUEL_CHECKOUT full.jsonl STANDALONE');
const base=path.resolve(root,'src/first-person');
const boot=require(path.join(base,'PlayHarness'));
const {source,compileRig}=require(path.join(base,'FighterFixture'));
const start=source.indexOf('const rigged=');
const end=source.indexOf('if(m.wind&&!m.casting)card',start);
assert(start>=0&&end>start,'Review View.js actor dispatch');
const draw=compileRig('g','renderer','quiet','quad',`
  const style='Hybrid',t=quiet?0:g.time,p=g.p,source=g.world;
  const visible=()=>true,animal=()=>false,miniature=()=>false,shadow=()=>{},swingArc=()=>{};
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
`+source.slice(start,end)+'}');
const eps=1e-9;
const xy=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const sum=(rows,value)=>rows.reduce((s,r)=>s+value(r),0);

function ankles(g,m,soft,quiet){
  const faces=[];
  draw(g,{soft},quiet,(key,a,b,c,d)=>faces.push([key,a,b,c,d]));
  // Living skeleton. Each bone sector has three sides and two end caps.
  // Bind by shin continuity, facing and handedness before comparing poses.
  const stride=(soft?4:6)*5,cos=Math.cos(m.yaw),sin=Math.sin(m.yaw);
  const near=(a,b)=>a.length===3&&b.length===3&&a.every((v,i)=>Math.abs(v-b[i])<eps);
  return [7,14].map((index,side)=>{
    const offset=index*stride;
    const rear=faces[offset+3][1],toe=faces[offset+4][1];
    const lateral=(rear[0]-m.x)*cos+(rear[1]-m.y)*sin;
    assert((side?1:-1)*lateral>0,'Review skeleton foot side');
    const length=.116*.88*m.size;
    assert(near(toe,[rear[0]+sin*length,rear[1]-cos*length,rear[2]]),'Review foot direction');
    for(let j=offset;j<offset+stride;j+=5){
      const [a,b,c,r,t]=faces.slice(j,j+5);
      const shin=faces[j-stride+4];
      assert([a,b,c,r,t,shin].every(f=>f[0]==='bone'),'Review bone order');
      assert(r[1]===rear&&r[4]===rear&&t[1]===toe&&t[4]===toe,'Review foot caps');
      assert(shin[1]===shin[4]&&near(shin[1],rear),'Detached ankle');
      assert(a[1]===r[3]&&a[2]===r[2]&&c[4]===t[2]&&c[3]===t[3]&&
        a[4]===b[1]&&a[3]===b[2]&&b[4]===c[1]&&b[3]===c[2],'Broken foot ring');
    }
    const rim=Array.from({length:stride/5},(_,i)=>offset+i*5);
    for(const j of rim){
      const next=offset+(j+5-offset)%stride;
      assert(faces[j][2]===faces[next][1],'Broken radial order');
    }
    for(const [center,face,k] of [[rear,3,3],[toe,4,2]]){
      const avg=[0,1,2].map(axis=>sum(rim,j=>faces[j+face][k][axis])/rim.length);
      assert(near(avg,center),'Detached cap centre');
    }
    return rear;
  });
}

function sample(g,m,ms,prev){
  const root=[m.x,m.y];
  const feet=[false,true].map(soft=>{
    const normal=ankles(g,m,soft,false),neutral=ankles(g,m,soft,true);
    return normal.map((point,i)=>({point,lift:point[2]-neutral[i][2]}));
  });
  assert.deepEqual(feet[0],feet[1],'Mesh densities disagree');
  return {ms,root,move:prev?xy(root,prev.root):0,walk:!!m.walking,wind:!!m.wind,feet:feet[0],prev};
}

function summarize(rows){
  assert(rows.length&&!rows[0].walk,'Missing stationary baseline');
  const unflaggedPath=sum(rows.filter(r=>!r.walk),r=>r.move);
  const wind=rows.filter(r=>r.wind&&r.prev?.wind);
  assert(wind.length,'Missing windup control');
  const bouts=[];
  for(let i=1;i<rows.length;i++){
    if(!rows[i].walk||rows[i-1].walk)continue;
    let j=i;
    while(rows[j]?.walk)j++;
    assert(rows[j],'Missing first stopped frame');
    const run=rows.slice(i,j),steps=run.filter(r=>r.move>eps);
    const feet=[0,1].map(k=>{
      const travel=r=>xy(r.feet[k].point,r.prev.feet[k].point);
      const offset=r=>[r.feet[k].point[0]-r.root[0],r.feet[k].point[1]-r.root[1]];
      const low=r=>Math.abs(r.feet[k].lift)<eps;
      const support=steps.filter(r=>low(r)&&low(r.prev));
      return {relativePath:sum(steps,r=>xy(offset(r),offset(r.prev))),
        lowTicks:support.length,lowPath:sum(support,travel),lowRoot:sum(support,r=>r.move),
        peakLift:Math.max(...run.map(r=>r.feet[k].lift)),startShift:travel(rows[i]),stopShift:travel(rows[j])};
    });
    bouts.push({flag:rows[i].ms,firstMove:steps[0]?.ms??null,stop:rows[j].ms,
      startRoot:rows[i].move,stopRoot:rows[j].move,
      ticks:steps.length,rootPath:sum(steps,r=>r.move),feet});
  }
  const windPath=[r=>r.root,r=>r.feet[0].point,r=>r.feet[1].point].map(point=>
    sum(wind,r=>xy(point(r),point(r.prev))));
  return {windPath,unflaggedPath,bouts};
}

// Replay only recorded button edges. The sprinting stick uses the same drag as visible.cjs.
function controls(h,touch){
  let id=0;
  return ({ms,cmd,on})=>{
    const [key,code]={guard:['2','Digit2'],attack:['1','Digit1'],forward:['w','KeyW'],dodge:[' ','Space']}[cmd];
    const send=h.listeners;
    if(!touch){
      send[on?'keydown':'keyup']({key,code,preventDefault(){}});
      return;
    }
    if(on)id++;
    const stick=cmd==='forward';
    const target={dataset:{cmd},closest:()=>stick?null:target};
    const emit=(type,y)=>send[type]({type,target,pointerType:'touch',isPrimary:true,
      button:type==='pointermove'?-1:0,buttons:on?1:0,pointerId:id,clientX:stick?88:580,
      clientY:y,detail:1,timeStamp:100+ms,preventDefault(){}});
    emit(on?'pointerdown':'pointerup',stick?(on?182:124):230);
    if(on&&stick)emit('pointermove',124);
    if(!on&&cmd==='dodge')emit('click',230);
  };
}

async function replay(trace){
  const {seed,input,frameMs,sha256}=trace;
  assert(frameMs===20&&trace.outcome==='kill'&&!trace.setup,'Expected normal 20 ms solo win');
  assert(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff&&['keyboard','touch'].includes(input));
  assert(trace.end.ms>0&&trace.end.ms<=30000&&trace.end.ms%frameMs===0);
  assert(trace.end.kills===1&&trace.end.foeHp===0&&trace.end.xp===46,'Unexpected victory summary');
  assert(trace.combat.some(e=>e.kind==='swing'&&e.aim==='target'&&e.counter)&&
    trace.combat.some(e=>e.kind==='damage'&&e.source==='target'&&e.hp===0&&e.ms===trace.end.ms),
    'Missing counter or lethal contact');
  assert(trace.combat.every((e,i,events)=>e.ms>=0&&e.ms<=trace.end.ms&&(!i||e.ms>=events[i-1].ms)),
    'Out-of-order combat events');
  for(const e of trace.combat){
    if(['wind','resolved','incoming','damage'].includes(e.kind))assert.equal(e.source,'target','Expected solo opponent');
  }
  assert(trace.cues.length&&trace.cues.every((cue,i)=>cue.serial===i+1),'Missing or unordered cues');
  let held=null;
  for(const edge of trace.controls){
    assert(['guard','dodge','forward','attack'].includes(edge.cmd)&&typeof edge.on==='boolean',
      'Invalid command');
    // A button press can itself replace the warning at the same timestamp.
    const cue=trace.cues[edge.serial-1],next=trace.cues[edge.serial];
    assert(cue&&cue.serial===edge.serial&&cue.ms<=edge.ms&&(!next||next.ms>=edge.ms),'Invalid cue reference');
    assert.equal(held,edge.on?null:edge.cmd,'Unpaired button edge');
    held=edge.on?edge.cmd:null;
  }
  assert.equal(held,null,'Missing button release');
  let state=seed;
  const touch=input==='touch',math=Object.create(Math);
  math.random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const h=await boot({coarse:touch,duel:true,audio:{innerWidth:touch?640:960,innerHeight:touch?280:540,Math:math}});
  const send=controls(h,touch),g=h.game,m=g.locked,rows=[],moves=[];
  assert(m.chapelDuel&&g.mobs.length===1);
  const xp=g.s.xp;
  let n=0;
  h.frame(0);
  for(let ms=0;ms<trace.end.ms;ms+=frameMs){
    while(trace.controls[n]?.ms===ms)send(trace.controls[n++]);
    const winding=!!m.wind;
    h.frame(frameMs);
    if(winding!==!!m.wind)moves.push([ms+frameMs,m.attack,m.wind?'wind':m.outcome]);
    if(m.hp<=0){
      assert.equal(ms+frameMs,trace.end.ms,'Lethal contact changed');
      break;
    }
    rows.push(sample(g,m,ms+frameMs,rows.at(-1)));
  }
  assert.equal(n,trace.controls.length,'Unconsumed input');
  const expected=trace.combat.filter(e=>e.kind==='wind'||e.kind==='resolved')
    .map(e=>[e.ms,e.move,e.kind==='wind'?'wind':e.result]);
  assert.deepEqual(moves,expected,'Attack schedule or outcomes changed');
  assert.deepEqual([g.s.kills,g.s.xp-xp,g.s.party[0].hp,g.p.stamina,m.hp<=0],
    [1,trace.end.xp,trace.end.hp,trace.end.stamina,true],'Combat result changed');
  return {seed,input,frameMs,sha256,...summarize(rows)};
}

(async()=>{
  const html=fs.readFileSync(bundle,'utf8');
  const hash=require('node:crypto').createHash('sha256').update(html).digest('hex');
  for(const name of ['Play','View','Underworld']){
    const code=fs.readFileSync(path.join(base,name+'.js'),'utf8').replace(/<\/script/gi,'<\\/script');
    assert(html.includes(code),name+'.js differs from the standalone');
  }
  const traces=fs.readFileSync(file,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line))
    .filter(r=>r.fixture==='solo'&&r.policy==='full');
  assert(traces.length,'Missing full solo records');
  assert(traces.every(r=>r.sha256===hash),'Trial hash differs from the standalone');
  let walked=false;
  const seen=new Set(),reports=[];
  for(const trace of traces){
    const key=trace.seed+'/'+trace.input;
    assert(!seen.has(key),'Repeated trial '+key);
    seen.add(key);
    const report=await replay(trace);
    reports.push(report);
    const {windPath,bouts}=report;
    assert(report.unflaggedPath<eps,'Movement outside walking intervals');
    assert(windPath.every(n=>n<eps),'Unexpected motion during windup');
    for(const bout of bouts){
      if(!bout.ticks)continue;
      walked=true;
      assert(bout.feet.some(f=>f.peakLift>eps),'Walking without foot lift');
      assert(bout.feet.some(f=>f.relativePath>eps),
        'Feet move rigidly with the body');
    }
  }
  for(const {seed} of reports)assert(seen.has(seed+'/keyboard')&&seen.has(seed+'/touch'),
    'Expected paired keyboard and touch records for seed '+seed);
  assert(walked,'No walking coverage. Include a moving trial such as seed 44.');
  for(const report of reports)console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1});
