// Independent process-level audit. node impact-check.cjs < trials.jsonl
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const tool=path.join(__dirname,'impact.cjs');
const raw=fs.readFileSync(0,'utf8');
// Insert a matched failed contact while retaining the previous earned flag.
function stale(r,result){
 const c=r.stamina.contacts,prev=c.at(-2),last=c.at(-1);
 const ms=Math.floor((prev.ms+last.ms)/(2*r.frameMs))*r.frameMs;
 const source='target',move='Sweep',taken=result==='hit'?8:0;
 assert(prev.ms<ms-580&&ms<last.ms-580&&(prev.sweep||prev.slam));
 c.splice(-1,0,{...prev,ms,move,result});
 r.combat.push({ms:ms-580,kind:'wind',source,move},
  {ms,kind:'incoming',source,result,taken},{ms,kind:'resolved',source,move,result});
 r.combat.sort((a,b)=>a.ms-b.ms);
 r.end.hp-=taken;
 assert(r.end.hp>0);
}
const parry=(r,kind)=>r.combat.find(e=>e.source==='target'&&e.kind===kind&&e.result==='parry');
function expireDodge(r){
 const hit=r.stamina.contacts.find(c=>c.move==='Slam'&&c.result==='dodge');
 const a=r.stamina.attempts.find(e=>e.action==='dodge'&&e.committed&&e.ms<hit.ms&&hit.ms-e.ms<270);
 const old=a.ms;
 a.ms=hit.ms-280;
 for(const c of r.controls)if(c.cmd==='dodge'&&c.ms===old)c.ms=a.ms;
 for(const e of r.combat)if(e.kind==='evade'&&e.ms===old)e.ms=a.ms;
}
const tests=[
 ['original',()=>{},true],
 ['shuffled',rows=>rows.splice(0,4,rows[3],rows[0],rows[2],rows[1]),true],
 ['seven of nine',(_,r,g)=>g.gauntlets[0].fingers[2]=7/9,true],
 ['non-quantized patch',(_,r,g)=>g.gauntlets[0].palm=.95],
 ['wrong phase opacity',(_,r,g)=>g.opacity=.95],
 ['missing gauntlet',(_,r,g)=>g.gauntlets.pop()],
 ['offscreen anchor',(_,r,g)=>g.points[1].screenX=r.viewport[0]],
 ['ordinary attack roll',(_,r)=>r.rolls[0].blows=[{aim:'target',d20:[15]}]],
 ['wrong frame',(_,r)=>r.frameMs=10],
 ['wrong policy',(_,r)=>r.policy='tap'],
 ['wrong outcome',(_,r)=>r.outcome='timeout'],
 ['missing row',rows=>rows.pop()],
 ['duplicate row',(rows,r)=>rows[rows.indexOf(r)]=rows.find(x=>x.fixture==='room'&&x.input==='keyboard')],
 ['mixed seed',(_,r)=>r.seed=r.seed===0?1:0],
 ['mixed build',(_,r)=>r.sha256=(r.sha256[0]==='a'?'b':'a')+r.sha256.slice(1)],
 ['mixed motion',(_,r)=>r.reduced=!r.reduced],
 ['missing hit pose',(_,r,g)=>r.grips.splice(r.grips.indexOf(g),1)],
 ['duplicate hit pose',(_,r,g)=>r.grips.push(g)],
 ['noncontact',(_,r,g)=>g.phase='recovery'],
 ['unseen head',(_,r,g)=>g.head.inView=false],
 ['transparent head',(_,r,g)=>g.head.alpha=0],
 ['coincident grips',(_,r,g)=>g.points[1]=g.points[0]],
 ['hidden lower grip',(_,r,g)=>g.points[1].inView=false],
 ['missing upper finger',(_,r,g)=>g.gauntlets[0].fingers.pop()],
 ['weak lower finger',(_,r,g)=>g.gauntlets[1].fingers[3]=6/9],
 ['low patch',(_,r,g)=>g.gauntlets[0].thumb=6/9],
 ['clip',(_,r,g)=>g.gauntlets[1].offViewport=1],
 ['false counter roll',(_,r)=>r.rolls[0].counter=false],
 ['false counter swing',(_,r)=>r.combat.find(e=>e.kind==='swing').counter=false],
 ['roll time mismatch',(_,r)=>r.rolls[0].ms-=20],
 ['roll start mismatch',(_,r)=>r.rolls[0].startMs-=20],
 ['roll aim mismatch',(_,r)=>r.rolls[0].aim='other'],
 ['misaligned shaft',(_,r,g)=>g.points[1].screenX+=1],
 ['reversed grips',(_,r,g)=>g.points.reverse()],
 ['missing defense',(_,r)=>r.stamina.contacts=[]],
 ['unearned opening',(_,r)=>r.stamina.contacts.at(-2).sweep=r.stamina.contacts.at(-2).slam=false],
 ['stale credit after hit',(_,r)=>stale(r,'hit')],
 ['stale credit after miss',(_,r)=>stale(r,'miss')],
 ['unspent credit',(_,r)=>r.stamina.contacts.at(-1).slam=true],
 ['both credits guarded',(_,r)=>Object.assign(r.stamina.contacts[0],{sweep:true,slam:true})],
 ['resolved contradicts parry',(_,r)=>parry(r,'resolved').result='hit'],
 ['incoming contradicts parry',(_,r)=>Object.assign(parry(r,'incoming'),{result:'hit',taken:8})],
 ['missing dodge input',(_,r)=>r.controls=r.controls.filter(e=>e.cmd!=='dodge')],
 ['missing guard input',(_,r)=>r.controls=r.controls.filter(e=>e.cmd!=='guard')],
 ['missing dodge commitment',(_,r)=>r.stamina.attempts=r.stamina.attempts.filter(e=>e.action!=='dodge')],
 ['expired dodge',(_,r)=>expireDodge(r)],
 ['unpaid dodge',(_,r)=>r.stamina.attempts.filter(a=>a.action==='dodge').forEach(a=>a.after=a.before)],
 ['uncommitted strike',(_,r)=>r.stamina.attempts.find(a=>a.action==='strike').committed=false],
 ['missing windup',(_,r)=>r.combat=r.combat.filter(e=>e.kind!=='wind')],
 ['orphaned incoming',(_,r)=>r.combat.push({kind:'incoming',source:'target',ms:1,result:'hit',taken:8})],
 ['damage through parry',(_,r)=>parry(r,'incoming').taken=4],
 ['impossible window',(_,r)=>r.stamina.contacts.at(-1).window=999],
 ['inactive opening',(_,r)=>r.openings.forEach(e=>e.active=false)],
 ['absent opening',(_,r)=>r.openings=[]],
 ['absent attack',(_,r)=>r.controls=[]],
 ['deflection',(_,r)=>r.combat.find(e=>e.kind==='contact').deflected=true],
 ['dead player',(_,r)=>r.end.hp=0],
 ['wrong damage',(_,r)=>r.resolutions[0].damage=11]
];
const failed=[];
for(const [name,mutate,ok=false] of tests){
 const rows=raw.trim().split('\n').map(line=>JSON.parse(line));
 assert.equal(rows.length,4);
 const r=rows.find(x=>x.fixture==='room'&&x.input==='touch');
 assert(r,'Expected room touch trial');
 const g=r.grips.find(x=>x.ms===r.resolutions[0].ms);
 assert.equal(g.phase,'contact');
 mutate(rows,r,g);
 const input=rows.map(row=>JSON.stringify(row)).join('\n')+'\n';
 const p=spawnSync(process.execPath,[tool],{input,encoding:'utf8',timeout:10000});
 assert.ifError(p.error);assert.equal(p.signal,null);
 if((p.status===0)!==ok){
  failed.push(name);console.error('FAIL',name,'status',p.status,p.stderr.slice(0,250));
 }else console.log('PASS',name,ok?'accepted':'rejected');
}
assert.deepEqual(failed,[]);
console.log('PASS',tests.length,'cases including',tests.filter(t=>!t[2]).length,'negative controls');
