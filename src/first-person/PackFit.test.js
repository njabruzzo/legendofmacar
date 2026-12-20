'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');

test('Pack text and accessible names compare each item with its own worn slot after a swap',async()=>{
  const {game:g,elements,listeners}=await bootPlay();
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  function check(id,detail,worn=false){
    const row=elements.modal.innerHTML.match(new RegExp('<button [^>]*data-cmd="equip" data-arg="'+id+'"[^>]*aria-label="([^"]+)"([^>]*)>(.*?)</button>'));
    assert.ok(row,'Missing equipment row for '+id);
    const [,label,attributes,body]=row;
    for(const text of [body.replace(/<[^>]+>/g,''),label]){
      assert.ok(text.includes(detail+(worn?'':' vs worn')),id+' expected '+detail+' in '+text);
      assert.ok(text.endsWith(worn?'Equipped':'Equip'),text);
    }
    assert.equal(attributes.includes('disabled'),worn);
  }

  g.s.gear.push('star_hammer','rune','plate','hide_cloak');
  click('pack');
  click('equip','star_hammer');
  click('equip','plate');
  check('star_hammer','+1 to hit and damage',true);
  check('plate','+2 armor class',true);
  check('iron','−1 to hit and damage');
  check('mail','−2 AC');
  // Both rune and plate grant +2, but only one improves the worn hammer.
  check('rune','+1 to hit and damage');
  check('hide_cloak','−1 AC');

  click('equip','iron');
  click('equip','mail');
  check('iron','1d8 bludgeoning',true);
  check('mail','Armor class 16',true);
  check('star_hammer','+1 to hit and damage');
  check('plate','+2 AC');
  check('rune','+2 to hit and damage');
  check('hide_cloak','+1 AC');
});
