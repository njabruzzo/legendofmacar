// Independent process-level audit. node impact-check.cjs < trials.jsonl
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const tool=path.join(__dirname,'impact.cjs');
const raw=fs.readFileSync(0,'utf8');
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
