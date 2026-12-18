'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true]){
  test('Recall living fighters from a solo battle without casting, touch='+coarse,async()=>{
    const data=new Map();
    const {game:g,elements,listeners}=await boot({coarse,localStorage:{
      getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
    }});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    for(const i of [1,2,3])g.s.party[i].up=true;
    g.s.party[3].hp=0;
    g.s.scout=0;
    g.s.combat={round:1};
    g.s.focus=0;
    g.scoutStep(0);
    for(const i of [0,3,4]){
      click('hero',String(i));
      assert.doesNotMatch(elements.modal.innerHTML,/data-cmd="guide"/);
      click('close');
    }
    click('hero','2');
    assert.match(elements.modal.innerHTML,/Call the company back/);
    assert.match(elements.modal.innerHTML,/data-cmd="guide" data-arg="2"/);
    assert.match(elements.modal.innerHTML,/data-cmd="power" data-arg="2"/);
    assert.equal(g.company.length,0);
    click('guide','2');
    assert.equal(elements.modal.open,false);
    assert.deepEqual(Array.from(g.company,a=>a.ally).sort(),[1,2]);
    assert.equal(g.s.focus,0);
    assert.equal(JSON.parse(data.get(id)).scout,2);
    click('hero','2');
    assert.doesNotMatch(elements.modal.innerHTML,/Call the company back/);
  });
}

for(const coarse of [false,true]){
  test('Only the displayed brother can change the formation, touch='+coarse,async()=>{
    const {game:g,elements,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.party[1].up=g.s.party[2].up=true;
    g.s.scout=1;
    click('hero','1');
    click('close');
    click('hero','2');
    click('guide','0');
    assert.equal(g.s.scout,1);
    assert(elements.modal.open);
    click('guide','2');
    assert.equal(g.s.scout,2);
    click('hero','2');
    click('guide','0');
    assert.equal(g.s.scout,0);
    g.s.combat={round:1};
    click('hero','1');
    click('guide','2');
    assert.equal(g.s.scout,0);
    assert(elements.modal.open);
    click('guide','1');
    assert.equal(g.s.scout,1);
    click('guide','0');
    assert.equal(g.s.scout,1);
  });
}
