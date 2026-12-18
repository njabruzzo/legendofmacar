'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

async function restore(dust){
  const {game:g}=await boot();
  g.s.flags.dust=true;
  g.s.combat={round:1,dust};
  const data=new Map([[id,JSON.stringify(g.s)]]);
  return boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
}

for(const [die,ac,reroll] of [[1,7,true],[20,30,false],[2,18,true],[18,10,false]]){
  test('Dust checks the actual hit result for '+die+' vs AC '+ac,async()=>{
    const {game:g}=await restore(true);
    const rolls=[die,19];
    g.roll=()=>rolls.shift();
    g.dice=()=>3;
    g.blow(0,{name:'Orc',hp:100,ac},false);
    assert.equal(g.fx.die,reroll?19:die);
    assert.equal(g.s.combat.dust,!reroll);
  });
}

for(const [dust,ready] of [['false',false],['1',true],[{},false],[false,false]]){
  test('Pack and attack agree on restored dust '+JSON.stringify(dust),async()=>{
    const {game:g,listeners,elements}=await restore(dust);
    const inspect=()=>{
      listeners.keydown({key:'i',preventDefault(){}});
      const sheet=elements.modal.innerHTML;
      listeners.keydown({key:'i',preventDefault(){}});
      return sheet;
    };
    assert.ok(inspect().includes(ready?'Reroll ready':'Spent this fight'));
    let rolls=0;
    g.roll=()=>{rolls++;return 1;};
    for(let i=0;i<2;i++)g.blow(0,{name:'Orc',hp:100,ac:18},false);
    assert.equal(rolls,ready?3:2);
    assert.ok(inspect().includes('Spent this fight'));
  });
}

test('Spent dust stays spent after load and refreshes at the next initiative roll',async()=>{
  const {game:g}=await restore('false');
  assert.equal(g.s.combat.dust,false);
  g.mobs=[];
  g.cleanup();
  assert.equal(g.s.combat,null);
  g.spawn(0,['orc'],false);
  g.alert(0);
  assert.equal(g.s.combat.dust,true);
});
