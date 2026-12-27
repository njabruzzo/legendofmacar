'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const cache of [false,true]){
  test('Touch search keeps the wall and '+(cache?'cache':'timber')+' result together',async()=>{
    const {game:g,elements,listeners}=await boot({coarse:true});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const {notice}=elements;
    for(let n=1;n<=10;n++){
      if(n>1){g.floor.lever=true;g.travel(n);}
      const room=g.world.areas.find(a=>a.secret);
      const wall=['North','East','South','West'][room.secret.d]+' wall';
      g.s.ix=room.ix;
      g.refresh();
      if(!g.floor.visited.includes(room.ix))g.floor.visited.push(room.ix);
      const fendur=g.s.party[2];
      fendur.up=true;
      fendur.hp=cache?fendur.max:0;
      // The same six finds the cache only with Fendur on his feet.
      g.rng=()=>.25;
      const before={...g.s.bag};
      click('map');
      click('mapSearch','room-'+n+'-'+room.ix);
      assert.equal(notice.className,'supplies');
      assert(notice.innerHTML.includes('<strong>'+wall+'</strong>'));
      assert(notice.innerHTML.includes('A draught comes from the '+wall.toLowerCase()));
      assert(notice.innerHTML.includes(cache?'6 + 5 vs 11':'6 + 2 vs 11'));
      assert(notice.innerHTML.includes(cache?'Cache · '+(5+n)+' gold':'Timber'));
      assert.equal(g.s.bag.gp-before.gp,cache?5+n:0);
      assert.equal(g.s.bag.timber-before.timber,cache?0:1);
      assert.equal(g.s.bag.potion-before.potion,cache?1:0);
      click('journal');
      assert(elements.modal.innerHTML.includes('Draught · '+wall));
      click('close');
    }
  });
}

test('A spent seal does not advertise a draught when supplies remain',async()=>{
  const {game:g,elements,listeners}=await boot({coarse:true});
  const room=g.world.areas.find(a=>a.secret);
  g.s.ix=room.ix;
  g.floor.open[room.ix]=true;
  g.refresh();
  listeners.keydown({key:'f',preventDefault(){}});
  assert.equal(elements.notice.className,'supplies');
  assert.doesNotMatch(elements.notice.innerHTML,/wall|draught/i);
});
