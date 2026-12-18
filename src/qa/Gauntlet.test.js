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
