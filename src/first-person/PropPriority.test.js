'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const bootPlay=require('./PlayHarness');

test('Aiming down at the bones in a cleared boss chamber preserves the nearby rune',()=>{
  const g=new Expedition(book,null,()=>.5);
  const floors=[];
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    const a=g.world.areas.find(a=>a.boss&&a.props.some(o=>o.brazier)&&a.props.some(o=>o.name==='Bones'));
    if(!a)continue;
    floors.push(n);
    const pile=a.props.find(o=>o.name==='Bones'),fire=a.props.find(o=>o.brazier);
    g.s.ix=a.ix;
    g.s.focus=1;
    Object.assign(g.p,{x:pile.x+1.3,y:pile.y,yaw:-Math.PI/2,pitch:-.70});
    assert(g.world.free(g.p.x,g.p.y));
    g.alert(a.ix);
    assert.equal(g.nearby()?.act,'brazier','In combat only the rune is available');
    for(const m of g.floor.foes[a.ix])m.hp=0;
    g.cleanup();
    assert.equal(g.s.combat,null);
    assert.equal(g.brazierInReach(),fire);
    assert.equal(g.nearby()?.act,'remains');
    g.command('use');
    assert(g.fx.remains);
    assert.equal(g.s.focus,1);
    assert(!g.floor.spentBraziers?.[a.ix]);
    g.p.pitch=0;
    g.p.yaw=bearing(g.p,fire);
    assert.equal(g.nearby()?.act,'brazier');
    g.command('use');
    assert.equal(g.s.focus,2);
    assert(g.floor.spentBraziers[a.ix]);
  }
  assert.deepEqual(floors,[2,6,9,10]);
});

for(const coarse of [false,true]){
  test('The Widow’s Walk exposes both actions on '+(coarse?'touch':'keyboard'),async()=>{
    const {game:g,frame,elements,listeners}=await bootPlay({coarse});
    g.s.ix=10;
    Object.assign(g.p,{x:16.84265,y:4.21707,yaw:-Math.PI/3.6});
    listeners.keydown({key:'c',preventDefault(){}});
    frame(80);frame(80);
    assert.equal(g.nearby()?.act,'trap');
    assert.equal(g.approach()?.name,'Slip through the web');
    assert.match(elements.prompt.innerHTML,/data-cmd="use".*aria-label="Disarm the pressure plate"/);
    assert.match(elements.prompt.innerHTML,/data-cmd="approach".*aria-label="Slip through the web"/);
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else listeners.keydown({key:'e',preventDefault(){}});
    assert.equal(g.floor.traps[10],true);
    assert.doesNotMatch(elements.prompt.innerHTML,/Disarm/);
    assert.match(elements.prompt.innerHTML,/Slip through the web/);
  });
}

for(const coarse of [false,true]){
  test('The stair remains usable beside a bluff on '+(coarse?'touch':'keyboard'),async()=>{
    const {game:g,frame,elements,listeners}=await bootPlay({coarse});
    g.s.ix=13;
    Object.assign(g.p,{x:61.60908,y:17.60824,yaw:-1.43712});
    listeners.keydown({key:'c',preventDefault(){}});
    for(const open of [false,true]){
      g.floor.lever=open;
      g.refresh();
      frame(80);frame(80);
      assert.equal(g.nearby()?.act,'stair');
      assert.match(elements.prompt.innerHTML,open?/aria-label="Take the stairs"/:/aria-label="Stair sealed · Throw the ruby lever"/);
      assert.match(elements.prompt.innerHTML,/data-cmd="use".*<\/kbd>Stair<\/button>/);
      assert.match(elements.prompt.innerHTML,/data-cmd="approach".*aria-label="Bluff the sentry"/);
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      if(open)assert.match(elements.modal.innerHTML,/Descending to floor II/);
      else assert.match(g.message,/Throw the ruby lever to open the stair/);
    }
  });
}

test('Second-finger interaction requires release on the original prompt',async()=>{
  const {game:g,document,listeners:l,frame}=await bootPlay({coarse:true});
  g.s.ix=13;
  Object.assign(g.p,{x:61.60908,y:17.60824,yaw:-1.43712});
  frame(80);
  const button={dataset:{cmd:'use'},closest:()=>button};
  const send=type=>l[type]({type,pointerType:'touch',isPrimary:false,pointerId:4,target:button});
  document.elementFromPoint=()=>button;
  send('pointerdown');send('pointercancel');send('pointerup');
  assert.doesNotMatch(g.message||'',/ruby lever/);
  document.elementFromPoint=()=>null;
  send('pointerdown');send('pointerup');
  assert.doesNotMatch(g.message||'',/ruby lever/);
  document.elementFromPoint=()=>button;
  send('pointerdown');send('pointerup');
  assert.match(g.message,/Throw the ruby lever/);
});

// A second encounter can be visible down the hall after the local fight ends.
for(const coarse of [false,true])for(const [floor,ix,x,y,yaw,label,effect] of [
  [1,15,1.5,-1,1.633,'Open chest','loot'],
  [2,5,14.5,31,-1.648,'Talk to Noz','panel'],
  [2,23,49.5,14.5,1.663,'Take the tooth','loot'],
  [3,3,17.5,15,1.633,'Touch the ruby','battle']
]){
  test(label+' remains available beside an approach, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await bootPlay({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    g.floor.cleared.push(ix);
    g.floor.foes[ix]=[];
    g.mobs=g.mobs.filter(m=>m.ix!==ix);
    g.refresh();
    Object.assign(g.p,{x,y,yaw});
    frame();frame(80);
    assert(g.approach());
    assert(elements.prompt.innerHTML.includes('aria-label="'+label+'"'));
    assert.match(elements.prompt.innerHTML,/data-cmd="approach"/);
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else listeners.keydown({key:'e',preventDefault(){}});
    assert(g.fx[effect]);
  });
}
