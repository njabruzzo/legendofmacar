'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const save='legendofmacar.underworld.book1.v2';

for(let floor=1;floor<=10;floor++)for(const act of ['chest','vault']){
  if(floor===4&&act==='chest')continue; // Only the secret vaults on IV.
  test('Floor '+floor+' · '+act+' records the actual starmetal once across reload',async()=>{
    const {game:g}=await boot();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    const vault=act==='vault';
    const ix=g.items.find(o=>o.act===(vault?'panel':'chest')).ix;
    g.s.ix=ix;
    function use(action){
      const o=g.items.find(i=>i.ix===ix&&i.act===action);
      const yaw=Math.atan2(o.x-g.area.x,g.area.y-o.y);
      Object.assign(g.p,{x:o.x-1.3*Math.sin(yaw),y:o.y+1.3*Math.cos(yaw),yaw});
      assert.equal(g.nearby()?.act,action);
      g.command('use');
    }
    if(vault){
      use('panel');
      for(let i=0;i<40;i++)g.tick(.025,{});
    }
    const {xp,bag:{gp,starmetal}}=g.s;
    const before={...g.s.bag};
    const count=Number(floor>=2)+Number(vault);
    use(act);
    const bag={...g.s.bag};
    assert.equal(bag.starmetal,starmetal+count);
    for(const key of ['potion','rations','resin','barley','ironstone','timber']){
      assert.equal(bag[key]-before[key],key==='barley'?2:1,key);
    }
    assert.equal(g.s.xp,xp+(vault?150:0));
    const label=vault?'Vault looted':'Chest opened';
    const receipt=g.s.log.find(line=>line.includes((bag.gp-gp)+' gold'));
    assert(receipt);
    assert.match(receipt,/a potion, rations, resin, 2 barley, ironstone and timber/);
    const raw=JSON.stringify(g.s);
    const {game:again,listeners,elements}=await boot({localStorage:{
      getItem:key=>key===save?raw:null,setItem(){}
    }});
    for(const game of [g,again]){
      assert(!game.items.some(o=>o.ix===ix&&o.act===act));
      game.command('use');
      assert.deepEqual({...game.s.bag},bag);
      assert.equal(game.s.xp,xp+(vault?150:0));
      assert.equal(game.s.log.filter(line=>line===receipt).length,1);
    }
    listeners.keydown({key:'j',preventDefault(){}});
    assert.equal(elements.modal.innerHTML.split('<p>'+receipt+'</p>').length,2);
    assert.equal((receipt.match(/\bstarmetal\b/gi)||[]).length,count?1:0,receipt);
    assert(receipt.startsWith(label+' · '),receipt);
    if(count)assert.match(receipt,new RegExp('\\b'+count+'\\sstarmetal\\b','i'));
  });
}
