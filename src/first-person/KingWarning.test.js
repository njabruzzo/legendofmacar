'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

for(const [route,company] of [['stair','Orbo'],['lift','alone'],['stair','fallen'],['lift','unrecruited']]){
  test('The King’s warning on the '+route+' route · '+company,async()=>{
    const {game:g,elements,listeners}=await bootPlay();
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
    const modal=elements.modal;
    for(let n=2;n<=9;n++){
      g.floor.lever=true;
      g.command('travel',n);
    }
    const orbo=g.s.party[3];
    orbo.up=company!=='unrecruited';
    if(company==='fallen')orbo.hp=0;
    if(company==='alone')g.chooseScout(0);
    if(company==='Orbo')g.chooseScout(3);
    g.floor.guard=g.floor.lever=route==='lift';
    g.floor.boss=route==='stair';
    g.refresh();
    function approachExit(){
      const exit=g.items.find(i=>i.act===route);
      g.s.ix=exit.ix;
      const yaw=Math.atan2(exit.x-g.area.x,g.area.y-exit.y);
      Object.assign(g.p,{x:exit.x-1.2*Math.sin(yaw),y:exit.y+1.2*Math.cos(yaw),yaw});
      assert.ok(g.world.free(g.p.x,g.p.y));
      assert.equal(g.nearby(),exit);
      click('use');
      assert.equal(modal.className,'descend');
    }
    approachExit();
    assert.match(modal.innerHTML,/ward.*fade.*maul/i);
    assert.equal(modal.innerHTML.includes('Orbo'),company==='Orbo');
    assert.match(modal.innerHTML,/arrival lift/);
    click('go','10');
    assert.equal(g.s.n,10);
    click('journal');
    assert.match(modal.innerHTML,/ward.*rune damage.*maul/i);
    click('close');
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    assert.ok(g.floor.boss);
    click('journal');
    assert.doesNotMatch(modal.innerHTML,/ward.*rune damage/i);
    click('close');
    g.command('travel',9);
    approachExit();
    assert.doesNotMatch(modal.innerHTML,/ward.*fade.*maul/i);
  });
}
