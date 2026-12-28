'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const n of [1,3,4,5,6,8,9,10])for(const coarse of [false,true]){
  test('Forge offers one shared rune independently of supplies, floor '+n+', touch='+coarse,async()=>{
    const {game:g,listeners,elements:{modal},frame}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({detail:0,target:{closest:()=>({dataset:{cmd,arg}})}});
    const hint=/either brazier/i;
    for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
    const ix=g.rooms.findIndex(r=>r.action==='forge');
    function checkHint(expected){
      click('forge');
      assert(modal.open);
      assert.equal(hint.test(modal.innerHTML),expected);
    }
    g.s.focus=1;
    checkHint(false);
    click('close');
    g.s.ix=ix;
    const bowls=g.area.props.filter(p=>p.brazier);
    assert.equal(bowls.length,2);
    const cmd=g.area.tools?'forgeSearch':'forgeBarrel';
    const arg=n+':'+ix;
    const search='data-cmd="'+cmd+'" data-arg="'+arg+'"';
    g.s.focus=3;
    checkHint(false);
    click('close');
    g.s.focus=1;
    checkHint(true);
    assert(modal.innerHTML.includes(search));
    click('close');
    assert.equal(g.s.focus,1);
    assert(!g.floor.searched.includes(ix));
    // Exercise both choices for the first draw on each floor.
    if(coarse)bowls.reverse();
    for(const bowl of bowls){
      Object.assign(g.p,{x:bowl.x,y:bowl.y-1.6,yaw:Math.PI,pitch:0});
      frame(80);
      listeners.keydown({key:'e',code:'KeyE',preventDefault(){}});
      listeners.keyup({key:'e',code:'KeyE'});
      frame(80);
      assert.equal(g.s.focus,2);
      assert.equal(g.floor.spentBraziers[ix],true);
    }
    checkHint(false);
    assert(modal.innerHTML.includes(search));
    click(cmd,arg);
    assert(g.floor.searched.includes(ix));
    assert(!modal.innerHTML.includes(search));
    assert.equal(g.s.focus,2);
  });
}

test('Search survives reload separately from the shared forge rune',async()=>{
  const db=new Map();
  const start=()=>boot({coarse:true,localStorage:{
    getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)
  }});
  let run=await start();
  const g=run.game;
  for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
  g.s.ix=13;
  g.s.focus=1;
  g.floor.visited.push(13);
  Object.assign(g.p,{x:g.area.x,y:g.area.y});
  const click=(cmd,arg)=>run.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd,arg}})}});
  click('forge');
  click('forgeSearch','3:13');
  click('close');
  for(const spent of [false,true]){
    run.frame(80);
    run.listeners.pagehide({persisted:false});
    run=await start();
    const {game,listeners,elements:{modal}}=run;
    assert(game.floor.searched.includes(13));
    assert.equal(game.floor.spentBraziers?.[13]===true,spent);
    assert.equal(game.s.focus,spent?2:1);
    click('forge');
    assert(modal.open);
    assert.doesNotMatch(modal.innerHTML,/forgeSearch/);
    assert.equal(/either brazier/i.test(modal.innerHTML),!spent);
    click('close');
    const bowl=game.area.props.filter(p=>p.brazier)[spent?1:0];
    Object.assign(game.p,{x:bowl.x,y:bowl.y-1.6,yaw:Math.PI,pitch:0});
    run.frame(80);
    listeners.keydown({key:'e',code:'KeyE',preventDefault(){}});
    listeners.keyup({key:'e',code:'KeyE'});
    run.frame(80);
    assert.equal(game.s.focus,2);
  }
});
