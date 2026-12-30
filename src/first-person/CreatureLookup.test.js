'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('function animal(m,z)');
const end=source.indexOf('const rigged=',start);
assert(start>=0&&end>start);
const render=new Function('root','g','style','p','quiet','dist','animalBatches',
  source.slice(start,end)+';return animal;');

test('Damaged creature keys fall back without interrupting a restored scene',async()=>{
  const {game}=await boot();
  const keys=[{toString:0},['rat'],'constructor','__proto__','toString',null,'future','rat'];
  game.floor.remains=keys.map(key=>({key,art:'rat',x:game.p.x,y:game.p.y-2,size:1}));
  const bytes=JSON.stringify(game.s);
  const {game:g}=await boot({localStorage:{getItem:k=>k===id?bytes:null,setItem(){}}});
  assert.equal(g.corpses.length,keys.length);
  for(const style of ['Hybrid','Prototype','Painted']){
    const batches=[];
    const root={MacarCreatures:{clips:{rat:{}},draw:m=>m.key}};
    const animal=render(root,g,style,g.p,false,()=>2,batches);
    for(const m of g.corpses)animal(m,0);
    assert.deepEqual(batches,style==='Painted'?[]:['rat']);
  }
  assert.equal(JSON.stringify(g.floor.remains),JSON.stringify(game.floor.remains));
});

test('Only the compact first-person touch view pitches the Queen’s hooks',()=>{
  const setup=new Function('root','g','style','p','quiet','dist','animalBatches','w','h','$',
    source.slice(start,end)+';return animal;');
  function pitch(w,h,{key='spiderQueen',quiet=false,behindMacar=false,touch=true}={}){
    const root={MacarCreatures:{clips:{spiderQueen:{},spider:{}},draw:(...args)=>args[7]??0}};
    const batches=[],game={classList:{contains:k=>k==='touch'&&touch}};
    const animal=setup(root,{behindMacar,time:1},'Hybrid',{x:0,y:0},quiet,()=>2.2,batches,w,h,()=>game);
    animal({key,x:0,y:-2.2,attack:'Pounce',recovery:.46},.015);
    return batches[0];
  }
  assert.equal(pitch(480,270),1.03);
  assert.equal(pitch(639,349),1.03);
  for(const [w,h] of [[459,270],[480,269],[640,349],[639,350],[390,844]])
    assert.equal(pitch(w,h),0);
  for(const opts of [{quiet:true},{behindMacar:true},{touch:false},{key:'spider'}])
    assert.equal(pitch(480,270,opts),0);
});
