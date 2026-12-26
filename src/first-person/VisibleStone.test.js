'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');

// Use the renderer's portal fan and its post-search seal filter.
const view=fs.readFileSync(require.resolve('./View'),'utf8');
const sight=new Function(view.slice(view.indexOf('function sight('),view.indexOf('function spiritFade('))+';return sight')();
const select=new Function('mesh','seen','g',view.slice(view.indexOf('const roomBatches='),view.indexOf('geo.sort('))+';return geo');
const bytes=data=>Buffer.from(data.buffer,data.byteOffset,data.byteLength);

test('First sight builds the same lit stone in any visit order on all ten floors',()=>{
  const g=new MacarWorld.Expedition(book,null,()=>.7);
  let seals=0;
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.guard=g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    const full=MacarStone.build(g);
    // Count actual mesh allocations without replacing the process-wide constructor.
    const scope={MacarWorld};
    let allocated=0;
    if(n===2){
      const source=fs.readFileSync(require.resolve('./Stonework'),'utf8');
      new Function('globalThis','Float32Array',source)(scope,class extends Float32Array{
        constructor(buf){super(buf);allocated+=this.byteLength;}
      });
    }
    const mesh=(scope.MacarStone||MacarStone).build(g,true);
    for(const key of ['lights','dressing','shadows','hourglasses'])assert.deepEqual(mesh[key],full[key]);
    const cached=new Map();
    function check(seen){
      const expected=full.batches.filter(b=>seen.has(b.ix)||seen.has(b.other));
      const actual=mesh.visible(seen);
      assert.equal(actual.length,expected.length);
      expected.forEach((batch,i)=>{
        const got=actual[i];
        if(cached.has(batch)){
          assert.strictEqual(got,cached.get(batch),'A repeated view replaced a GPU cache key');
          return;
        }
        const {data,...meta}=batch,{data:buffer,...actualMeta}=got;
        assert.deepEqual(actualMeta,meta);
        assert(buffer instanceof Float32Array);
        assert(bytes(data).equals(bytes(buffer)),'Different baked mesh on floor '+n+' room '+batch.ix+' '+batch.key);
        cached.set(batch,got);
      });
      return actual;
    }
    check(new Set());
    assert.equal(allocated,0,'Unseen floor geometry was expanded before the first view');
    const entrance=sight(g,16/9,.93);
    const first=check(entrance);
    if(n===2){
      assert(first.length>0&&first.length<full.batches.length);
      assert.equal(allocated,first.reduce((sum,b)=>sum+b.data.byteLength,0),'Hidden rooms consumed mesh buffers');
      assert(first.some(b=>b.ix===g.s.ix));
    }
    // Start with a passage whose owner was outside the opening view.
    const link=full.batches.find(b=>b.other!=null&&!entrance.has(b.ix)&&!entrance.has(b.other));
    assert(link);
    const far=check(new Set([link.other]));
    assert(far.some(b=>b.ix===link.ix&&b.other===link.other));
    const rooms=g.world.areas.map(a=>a.ix).reverse();
    for(const ix of rooms)check(new Set([ix]));
    check(entrance);
    const all=check(new Set(rooms));
    assert.equal(all.length,full.batches.length);
    if(n===2)assert.equal(allocated,all.reduce((sum,b)=>sum+b.data.byteLength,0),'Repeated visits rebuilt geometry');
    const seal=all.find(b=>b.seal);
    if(seal){
      seals++;
      const seen=new Set([seal.ix]),before=select(mesh,seen,g);
      assert(before.includes(seal));
      g.floor.searched.push(seal.ix);
      const after=select(mesh,seen,g),remaining=before.filter(b=>!b.seal||b.ix!==seal.ix);
      assert.equal(after.length,remaining.length);
      after.forEach((b,i)=>assert.strictEqual(b,remaining[i]));
      check(seen);
      g.floor.searched.pop();
      assert(select(mesh,seen,g).includes(seal));
    }
  }
  assert(seals>0);
});

for(const change of ['move a barrel','travel to another floor']){
  test('Unseen stone keeps the original floor when we '+change,()=>{
    const g=new MacarWorld.Expedition(book,null,()=>.7);
    const full=MacarStone.build(g),mesh=MacarStone.build(g,true);
    const area=g.world.areas.find(a=>a.props.some(o=>o.name==='Barrel'));
    if(change==='move a barrel'){
      area.props.find(o=>o.name==='Barrel').x+=1;
    }else{
      const previous=g.world;
      g.floor.guard=g.floor.lever=true;
      g.travel(2);
      assert.notStrictEqual(g.world,previous);
      assert.equal(g.s.n,2);
    }
    const seen=new Set([area.ix]);
    const expected=full.batches.filter(b=>seen.has(b.ix)||seen.has(b.other));
    const actual=mesh.visible(seen);
    assert.equal(actual.length,expected.length);
    expected.forEach((batch,i)=>{
      assert(bytes(batch.data).equals(bytes(actual[i].data)),'Changed '+batch.key+' after '+change);
    });
  });
}
