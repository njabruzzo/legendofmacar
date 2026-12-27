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
