'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

const brothers=[[1,'pordoom'],[2,'fendur'],[3,'orbo'],[4,'talpor']];
for(const [index,art] of brothers)for(const flag of ['false','0','true','1',0,1,false,true,{},[],2,'unknown']){
  test(art+' respects saved recruitment flag '+JSON.stringify(flag),async()=>{
    const id='legendofmacar.underworld.book1.v2';
    const {game}=await boot();
    const recruited=[true,1,'1','true'].includes(flag);
    game.s.party[index].up=flag;
    if(!recruited)game.floor.looted.push(index);
    const data=new Map([[id,JSON.stringify(game.s)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,listeners}=await boot({localStorage});
    const body=g.items.find(o=>o.act===art);
    assert.equal(g.s.party[index].up,recruited);
    assert.equal(g.allies,recruited?1:0);
    assert.equal(!!body,!recruited);
    const xp=g.s.xp;
    if(body){
      Object.assign(g.p,{x:body.x,y:body.y+1.2,yaw:0});
      assert.equal(g.nearby(),body);
      g.command('use');
      assert.equal(g.fx.speech.brother,index);
      assert.equal(g.revivals.length,1);
    }
    listeners.pagehide({});
    const {game:restored}=await boot({localStorage});
    assert.equal(restored.allies,1);
    assert.equal(restored.s.xp,xp+(recruited?0:250));
    assert(!restored.items.some(o=>o.act===art));
  });
}
