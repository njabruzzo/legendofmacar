'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const owner of [{key:{toString:null}},{key:'spider'}]){
  test('Resume an orc swing with unrelated owner data '+JSON.stringify(owner),async()=>{
    const {game}=await boot();
    const safe=JSON.stringify(game.s);
    game.spawn(0,['orc'],false);
    Object.assign(game.floor.foes[0][0],{mode:'chase',x:game.p.x,y:game.p.y-1.6,
      aim:Math.PI,attack:'Slam',wind:.25,duration:.91,owner});
    const data=new Map([[id,JSON.stringify(game.s)],[id+'.safe',safe]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,frame,listeners}=await boot({localStorage});
    frame(16);
    const orc=g.floor.foes[0][0];
    assert.equal(g.incoming().source,orc);
    assert.equal(g.incoming().venom,false);
    orc.casting=true;
    assert.equal(g.incoming().source,orc);
    assert.equal(g.incoming().venom,false);
    listeners.pagehide({});
    assert.equal(data.get(id+'.safe'),safe);
  });
}
