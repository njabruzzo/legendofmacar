'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {scenarioFactory}=require('../../tools/gauntlet');

for(const seed of [219,1,0,0xffffffff]){
  test('Each scene starts a matched random stream: '+seed,()=>{
    const make=rng=>[rng(),rng(),rng()];
    const a=scenarioFactory(make,seed), b=scenarioFactory(make,seed);
    const first=a.fresh();
    assert.deepEqual(first,b.fresh());
    for(let i=0;i<37;i++)a.random();
    for(let i=0;i<9;i++)b.random();
    assert.deepEqual(a.fresh(),first);
    assert.deepEqual(b.fresh(),first);
    assert.notEqual(a.random(),first[0]);
  });
}

const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {cleanRevision,frameHashes,matchedFrames}=require('../../tools/gauntlet');
test('Private evidence pins a clean worktree and rejects dirty captures',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'macar-gauntlet-'));
  try{
    const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
    git('init','-q');
    fs.writeFileSync(path.join(dir,'source.txt'),'baseline');
    git('add','source.txt');
    git('-c','user.name=Gauntlet QA','-c','user.email=qa@example.invalid','commit','-qm','baseline');
    assert.equal(cleanRevision(dir),git('rev-parse','HEAD'));
    fs.writeFileSync(path.join(dir,'source.txt'),'changed');
    assert.throws(()=>cleanRevision(dir),/Dirty capture checkout/);
    git('checkout','--','source.txt');
    fs.writeFileSync(path.join(dir,'untracked.txt'),'new');
    assert.throws(()=>cleanRevision(dir),/Dirty capture checkout/);
    fs.unlinkSync(path.join(dir,'untracked.txt'));
    assert.equal(cleanRevision(dir),git('rev-parse','HEAD'));
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('Frame evidence contains ordered hashes and detects unmatched scenarios',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'macar-frames-'));
  try{
    fs.writeFileSync(path.join(dir,'z.png'),'abc');
    fs.writeFileSync(path.join(dir,'a.png'),'abc');
    fs.writeFileSync(path.join(dir,'ignored.txt'),'not a frame');
    const hashes=frameHashes(dir);
    assert.deepEqual(Object.keys(hashes),['a.png','z.png']);
    assert.equal(hashes['a.png'],'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    assert.equal(matchedFrames(hashes,{...hashes}),2);
    fs.writeFileSync(path.join(dir,'a.png'),'different');
    assert.notEqual(frameHashes(dir)['a.png'],hashes['a.png']);
    assert.throws(()=>matchedFrames(hashes,{'a.png':hashes['a.png']}),/Capture scenarios do not match/);
    assert.throws(()=>matchedFrames({},{}),/No captured frames/);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Both skeleton variants have six matched windup, impact and recovery captures',()=>{
  require('../campaign/CampaignTable');
  require('../campaign/ExitRules');
  for(let n=2;n<=10;n++)require('../campaign/L'+n);
  require('../crafting/CraftingEngine');
  global.Chambers=require('../first-person/Chambers');
  const {Expedition}=require('../first-person/Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  const {attackCases,attackScene}=require('../../tools/gauntlet');
  assert.deepEqual(attackCases,['orc','wolf','spiderHuge','goblin','duergar','skeleton','fangedSkeleton']);
  const {fresh}=scenarioFactory(rng=>new Expedition(book,null,rng));
  for(const foe of ['skeleton','fangedSkeleton']){
    const frames=[];
    const game=fresh();
    attackScene(game,foe,(g,name)=>{
      const m=g.mobs[0];
      frames.push({name,wind:m.wind,hits:m.hits});
      assert.equal(m.key,foe);
      assert.equal(m.art,'skeleton');
    });
    assert.deepEqual(frames.map(f=>f.name),Array.from({length:6},(_,i)=>foe+'-'+i));
    assert(frames[0].wind>0);
    assert.equal(frames[0].hits,0);
    assert.equal(frames[5].hits,1);
  }
});

test('Skeleton collapse captures preserve corpse identity and heading at every phase',()=>{
  const {Expedition}=require('../first-person/Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  const {collapseBearings,collapseFrames,collapseScene}=require('../../tools/gauntlet');
  const {fresh}=scenarioFactory(rng=>new Expedition(book,null,rng));
  assert.deepEqual(collapseBearings.map(([label])=>label),['front','side','rear']);
  assert.deepEqual(collapseFrames,[0,.18,.42,.76,1]);
  for(const foe of ['skeleton','fangedSkeleton'])for(const [,heading] of collapseBearings){
    const samples=[];
    collapseScene(fresh(),foe,heading,(g,i)=>{
      const body=g.corpses.find(c=>c.key===foe);
      assert(body);
      assert.equal(body.art,'skeleton');
      assert.equal(body.yaw,heading);
      assert.equal(g.time-body.fallenAt,collapseFrames[i]);
      assert(!g.mobs.some(m=>m.key===foe));
      assert(g.floor.remains.some(m=>m.key===foe&&m.yaw===heading));
      samples.push(i);
    });
    assert.deepEqual(samples,[0,1,2,3,4]);
  }
});

test('Awakening capture uses real interactions and completes every distinct revival',()=>{
  const {Expedition}=require('../first-person/Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  const {awakenCompany,awakeningTicks}=require('../../tools/gauntlet');
  const {fresh}=scenarioFactory(rng=>new Expedition(book,null,rng));
  const g=fresh(),frames=[];
  const arts=['pordoom','fendur','orbo','talpor'];
  awakenCompany(g,(state,name)=>{
    const art=arts.find(a=>name.startsWith(a+'-'));
    const origin=arts.indexOf(art)+1;
    const phase=name.split('-').at(-1);
    frames.push(name);
    assert.equal(state.s.party.slice(1,origin).every(p=>p.up),true);
    assert.equal(state.s.party.slice(origin+1).every(p=>!p.up),true);
    assert.equal(state.items.some(o=>o.spirit&&o.origin===origin),phase==='before');
    assert.equal(state.s.party[origin].up,phase!=='before');
    const rising=state.revivals.some(a=>a.art===art);
    // At exactly 84 ticks floating-point accumulation may place a build
    // on either side of the boundary. Capture both neighboring ticks.
    if(phase!=='84')assert.equal(rising,phase!=='before'&&Number(phase)<84);
  });
  assert.deepEqual(frames,arts.flatMap(art=>[art+'-awake-before',...awakeningTicks.map(t=>art+'-awake-'+t)]));
  assert.deepEqual(g.company.map(a=>a.art).sort(),arts.sort());
  assert(!g.items.some(o=>o.spirit));
  assert.equal(g.revivals.length,0);
  const loaded=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
  assert(!loaded.items.some(o=>o.spirit));
  assert.equal(loaded.company.length,4);
});


test('Selected maul captures retain a separate world view and the default desktop layout',()=>{
  const {maulComparisonNames,composeMaul}=require('../../tools/gauntlet');
  assert.equal(maulComparisonNames.length,13);
  assert.equal(new Set(maulComparisonNames).size,13);
  assert(maulComparisonNames.includes('01-arrival')&&maulComparisonNames.includes('hall-084'));
  const maul={width:1280,height:960};
  for(const [width,height] of [[560,315],[800,600],[900,400]]){
    const scene={width,height},calls=[];
    const canvas={getContext:type=>{assert.equal(type,'2d');return {drawImage:(...args)=>calls.push(args)};}};
    const output=composeMaul((w,h)=>{assert.equal(w,width);assert.equal(h,height);return canvas;},scene,maul);
    assert.equal(output,canvas);
    assert.deepEqual(calls[0],[scene,0,0]);
    const w=Math.min(width,1.77778*height),h=w*.75;
    assert.deepEqual(calls[1],[maul,(width-w)/2,height-h*.75,w,h]);
    assert.equal(calls.length,2);
    assert.equal(maul.width,1280);
    assert.equal(maul.height,960);
  }
});
