'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const sentence='All four spirits stand with you.';
const brothers=['pordoom','fendur','orbo','talpor'];
const names={pordoom:'Pordum',fendur:'Fendur',orbo:'Orbo',talpor:'Talpor'};
const permutations=xs=>xs.length?xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>i!==j)).map(ys=>[x,...ys])):[[]];
const orders=permutations(brothers);
const click=(h,cmd,arg)=>h.listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});

async function awaken(order,coarse,ringChoice=null){
  const data=new Map(),localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({coarse,localStorage}),g=h.game;
  const startingXP=g.s.xp;
  for(const [i,key] of order.entries()){
    const item=g.items.find(a=>a.act===key);
    assert(item?.dormant,key);
    Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
    h.frame(100);
    click(h,'use');
    assert.equal(g.allies,i+1);
    for(let n=0;n<20&&!h.elements.modal.open;n++)h.frame(100);
    assert.equal(h.elements.modal.className,'speech');
    assert(h.elements.modal.open);
    const html=h.elements.modal.innerHTML,confirmed=html.split(sentence).length-1;
    assert.equal(confirmed,i===3?1:0,'one reunion confirmation only at fourth awakening');
    const title=html.match(/<h1 id="dialog-title">([^<]+)<\/h1>/)?.[1];
    assert.equal(title,names[key]+(i===3?' · 4/4 spirits':''),'speaker identified, count visible in existing dialog heading only at reunion');
    assert.equal(html.split('4/4 spirits').length-1,i===3?1:0,'one heading count only at reunion');
    assert.deepEqual([...html.matchAll(/data-cmd="([^"]+)"/g)].map(m=>m[1]),
      key==='pordoom'?['close','ring','ring','close']:['close','close'],'existing controls only');
    if(i===3)assert(html.includes(g.objective()[1]),'final quest direction retained');
    if(key==='pordoom'){
      assert.match(html,/This choice lasts for the rest of the expedition\./);
      for(const action of ['kin','macar'])assert(html.includes('data-arg="'+action+'"'));
      assert.match(html,/Decide later in the journal/);
    }
    if(ringChoice&&key==='pordoom')click(h,'ring',ringChoice);
    else click(h,'close');
    h.frame(100);
    assert(!h.elements.modal.open);
    assert.equal(g.s.xp,startingXP+250*(i+1));
  }
  h.listeners.pagehide({});
  const resumed=await boot({coarse,localStorage});
  assert.equal(resumed.game.allies,4);
  assert.equal(resumed.game.s.xp,startingXP+1000);
  assert.equal(resumed.game.s.flags.ring??null,ringChoice);
  click(resumed,'journal');
  assert.match(resumed.elements.modal.innerHTML,/All four answered your call\./);
}
for(const coarse of [false,true])for(const order of orders)test('Reunion after '+order.join(', ')+' — touch '+coarse,()=>awaken(order,coarse));
for(const coarse of [false,true])for(const ring of ['kin','macar'])test('Pordum last, ring '+ring+' — touch '+coarse,()=>awaken(['fendur','orbo','talpor','pordoom'],coarse,ring));

test('Speech headings reserve space beside Close for the reunion count',()=>{
  const css=require('node:fs').readFileSync(__dirname+'/screen.css','utf8');
  // Close is 36px wide and inset 10px. The short speech sheet already has 18px padding.
  assert.match(css,/\.speech \.inner h1\s*\{[^}]*padding-right:\s*34px/);
});
