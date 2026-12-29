'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Game}=require('./Adventure');
const brothers=[
  ['pordoom','Pordum',1],['fendur','Fendur',2],
  ['orbo','Orbo',3],['talpor','Talpor',4]
];
function orders(items){
  if(!items.length)return [[]];
  return items.flatMap((item,i)=>orders(items.filter((_,j)=>j!==i)).map(tail=>[item,...tail]));
}
for(const order of orders(brothers))test('Awakening names only remaining brothers: '+order.map(b=>b[1]).join(', '),()=>{
  let g=new Game(book,null,()=>.7);
  for(let step=0;step<order.length;step++){
    const [act,name,origin]=order[step],xp=g.s.xp;
    g.use({act,origin});
    assert.equal(g.allies,step+1);
    assert.equal(g.fx.speech.name,name);
    assert.equal(g.fx.speech.art,act);
    assert.equal(g.s.xp,xp+250);
    const waiting=brothers.filter(b=>order.slice(step+1).includes(b)).map(b=>b[1]);
    const power=global.Chambers.kin[origin].power+' is now available in combat.';
    const expected=waiting.length?power+' Still to awaken: '+waiting.join(', ')+'.':
      power+' All four spirits stand with you. '+g.objective()[1]+'.';
    assert.equal(g.fx.speech.tail,expected);
    g=new Game(book,JSON.parse(JSON.stringify(g.s)),()=>.7);
    assert.equal(g.allies,step+1);
    g.use({act,origin});
    assert.equal(g.s.xp,xp+250,'No repeat recruitment award after reload');
    assert.equal(g.fx.speech,undefined,'No repeat awakening speech');
  }
});
