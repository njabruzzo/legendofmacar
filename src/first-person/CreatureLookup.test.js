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
