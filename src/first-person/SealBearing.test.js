'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function setup(coarse){
  const {game:g,listeners,frame,elements:{modal}}=await boot({coarse});
  const click=cmd=>listeners.click({detail:coarse?1:0,target:{closest:()=>({dataset:{cmd}})}});
  function views(check){
    for(const cmd of ['map','journal']){
      click(cmd);
      assert(modal.open);
      check(modal.innerHTML,cmd);
      click('close');
    }
  }
  return {g,click,frame,views};
}

for(const coarse of [false,true]){
  test('The Deep Seam seal bearing is local to a searched, closed wall, touch='+coarse,async()=>{
    const {g,click,frame,views}=await setup(coarse);
    const {ix,secret}=g.area;
    assert.equal(secret.d,3);
    const pose={x:secret.x+3.25,y:secret.y,yaw:-Math.PI/2,pitch:0};
    Object.assign(g.p,pose);
    const hidden=(html,cmd)=>assert.doesNotMatch(html,/Blue seal · \d+ m|Draught · West wall/,cmd);
    views(hidden);
    g.command('search');
    assert(g.floor.searched.includes(ix));
    views((html,cmd)=>{
      assert.match(html,/Draught · West wall/,cmd);
      assert.match(html,/Blue seal · 4 m west · ahead/,cmd);
    });
    g.p.yaw=0;
    views((html,cmd)=>assert.match(html,/Blue seal · 4 m west · left/,cmd));

    const next=g.world.areas[g.room.exits.find(id=>id>=0)];
    g.s.ix=next.ix;
    Object.assign(g.p,{x:next.x,y:next.y});
    views(hidden);
    g.s.ix=ix;
    Object.assign(g.p,pose,{x:secret.x+1.5});
    frame(100);
    views((html,cmd)=>assert.match(html,/Blue seal · 2 m west · ahead/,cmd));
    assert.equal(g.nearby()?.act,'panel');
    click('use');
    assert(g.floor.open[ix]);
    views(hidden);
  });

  test('A guarded seal distinguishes defenders from a pursuing patrol, touch='+coarse,async()=>{
    const {g,views}=await setup(coarse);
    const watch=g.rooms.find(r=>r.name==='Goblin Watch');
    g.s.ix=watch.ix;
    g.floor.visited.push(watch.ix);
    g.refresh();
    const seal=g.area.secret;
    Object.assign(g.p,{x:seal.x,y:seal.y+2,yaw:0,pitch:0});
    g.command('search');
    assert(g.floor.searched.includes(watch.ix));
    assert(g.interactionGuarded('panel'));
    views((html,cmd)=>{
      assert.match(html.replace(/<[^>]+>/g,' '),/Draught · North wall\s+Clear the hall first/,cmd);
      assert.doesNotMatch(html,/Blue seal ·|Lose your pursuers first/,cmd);
    });

    for(const m of g.mobs)if(m.ix===watch.ix)m.hp=0;
    g.cleanup();
    g.mobs.find(m=>m.hp>0&&m.ix!==watch.ix).mode='chase';
    g.s.combat={round:1};
    views((html,cmd)=>{
      assert.match(html.replace(/<[^>]+>/g,' '),/Draught · North wall\s+Lose your pursuers first/,cmd);
      assert.doesNotMatch(html,/Blue seal ·|Clear the hall first/,cmd);
    });
    assert(!g.floor.open[watch.ix]);
  });
}
