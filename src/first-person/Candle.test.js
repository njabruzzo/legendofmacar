'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=()=>new Expedition(book,null,()=>.5);

test('Reading a candle preserves resources and the compass until the player chooses',()=>{
  const g=fresh();
  Object.assign(g.p,{x:31.12,y:59.78,yaw:-Math.PI/2,pitch:-.15});
  g.command('pin',3);
  // Both are two passages away. Compass order breaks the tie.
  for(const ix of [6,16]){
    const before=JSON.stringify(g.s);
    assert.equal(g.nearby()?.label,'Read the flames');
    g.command('use');
    assert.deepEqual(g.fx.candle,{ix});
    assert.equal(JSON.stringify(g.s),before);
    g.floor.spentBraziers??={};
    g.floor.spentBraziers[ix]=true;
  }
  g.s.combat={round:1};
  assert.notEqual(g.nearby()?.act,'candle');
  g.command('use');
  assert.equal(g.fx.candle,undefined);
});

test('Every candle stand points to a nearest unspent brazier until the floor runs dry',()=>{
  const g=fresh();
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    const areas=g.world.areas;
    g.floor.visited=areas.map(a=>a.ix); // Let Adventure.route measure all paths.
    const fires=areas.filter(a=>a.props.some(p=>p.brazier));
    let stands=0;
    for(const a of areas){
      const candle=a.props.find(p=>p.name==='Candelabrum_tall');
      if(!candle)continue;
      stands++;
      g.s.ix=a.ix;
      if(g.hostile(g.room))g.floor.cleared.push(a.ix);
      Object.assign(g.p,{x:candle.x+1.5,y:candle.y,yaw:-Math.PI/2});
      assert.ok(g.world.free(g.p.x,g.p.y));
      assert.equal(g.nearby()?.act,'candle',n+' · '+g.room.name);
      const spent=g.floor.spentBraziers={};
      for(let i=0;i<fires.length;i++){
        const {ix}=g.candleClue();
        const remaining=fires.filter(f=>!spent[f.ix]);
        assert.ok(remaining.includes(areas[ix]));
        assert.equal(g.route(ix).length,Math.min(...remaining.map(f=>g.route(f.ix).length)));
        spent[ix]=true;
      }
      g.command('use');
      assert.deepEqual(g.fx.candle,{ix:null});
    }
    assert.ok(stands&&fires.length);
  }
});

test('The trail panel respects an existing marker and offers none after the last charge',async()=>{
  const {game:g,elements,listeners,frame}=await require('./PlayHarness')();
  Object.assign(g.p,{x:31.12,y:59.78,yaw:-Math.PI/2});
  g.command('pin',3);
  const use=()=>listeners.keydown({key:'e',preventDefault(){}});
  frame(80);frame(80);
  use();
  assert.match(elements.modal.innerHTML,/Replace compass marker/);
  assert.match(elements.modal.innerHTML,/2 passages away · Take the north exit/);
  assert.equal(g.floor.pin,3);
  use();
  assert.ok(!elements.modal.open);
  assert.equal(g.floor.pin,3);
  g.floor.spentBraziers=Object.fromEntries(g.world.areas.map(a=>[a.ix,true]));
  use();
  assert.match(elements.modal.innerHTML,/Every brazier/);
  assert.doesNotMatch(elements.modal.innerHTML,/data-cmd="pin"/);
});
