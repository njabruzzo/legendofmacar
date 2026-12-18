'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stronger of [false,true]){
  test('Craft preview matches equipment and material spending, touch='+coarse+', stronger gear='+stronger,async()=>{
    const {game:g,elements,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:coarse?1:0});
    const open=()=>coarse?click('forge'):listeners.keydown({key:'k',preventDefault(){}});
    const row=id=>elements.modal.innerHTML.split('data-arg="'+id+'"')[1].split('</button>')[0];
    const label=id=>row(id).match(/aria-label="([^"]+)"/)[1];
    if(stronger){g.addGear('rune');g.addGear('plate');}
    open();
    assert.match(label('star_hammer'),/Missing/);
    assert.match(label('star_hammer'),/starmetal 0\/1/);
    click('close');
    const materials={starmetal:1,ironstone:2,timber:1,hide:2,silk:1};
    Object.assign(g.s.bag,materials);
    open();
    assert.match(label('star_hammer'),/starmetal 1\/1/);
    for(const [id,slot,better,preview] of [
      ['star_hammer','weapon','rune',stronger?'Weaker than Rune Hammer':'Replaces Seam hammer'],
      ['hide_cloak','armor','plate',stronger?'Weaker than Adamantine plate':'Replaces Miner’s mail']
    ]){
      assert.match(label(id),/Craft/);
      assert.ok(label(id).includes(preview));
      assert.ok(row(id).includes('>'+preview+'<'));
      click('craft',id);
      assert.equal(g.s[slot],stronger?better:id);
      assert.ok(g.s.gear.includes(id));
      assert.ok(label(id).includes(stronger?'Owned':'Equipped'));
      assert.match(row(id),/disabled/);
    }
    for(const key of Object.keys(materials))assert.equal(g.s.bag[key],0);
    // A repeated input must be harmless even when another set is affordable.
    Object.assign(g.s.bag,materials);
    click('craft','star_hammer');click('craft','hide_cloak');
    for(const [key,count] of Object.entries(materials))assert.equal(g.s.bag[key],count);
  });
}

test('Equipped gear missing from a partial pack cannot be crafted twice after reload',async()=>{
  const {game:{s}}=await boot();
  s.weapon='star_hammer';
  s.armor='hide_cloak';
  const materials={starmetal:1,ironstone:2,timber:1,hide:2,silk:1};
  Object.assign(s.bag,materials);
  const save=JSON.stringify(s);
  const localStorage={getItem:key=>key==='legendofmacar.underworld.book1.v2'?save:null,setItem(){}};
  const {game:g,listeners,elements}=await boot({localStorage});
  listeners.keydown({key:'k',preventDefault(){}});
  for(const id of [s.weapon,s.armor]){
    assert.ok(g.s.gear.includes(id));
    assert.match(elements.modal.innerHTML,new RegExp('data-arg="'+id+'"[^>]*Equipped[^>]*disabled'));
    g.command('craft',id);
  }
  for(const [key,count] of Object.entries(materials))assert.equal(g.s.bag[key],count);
});
