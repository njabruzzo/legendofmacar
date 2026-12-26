'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

// Observe the same billboard submissions used by both renderers.
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=view.indexOf('function altarFires(');
const altarFires=new Function(view.slice(start,view.indexOf('const candleWicks',start))+'return altarFires;')();
function checkFires(g){
  const cards=[];
  altarFires(g.nearby(),g.altarTeeth,0,1,0,(...args)=>cards.push(args));
  const count=key=>cards.filter(c=>c[0]===key).length;
  assert.equal(count('riteCoal'),7);
  const sockets=cards.filter(c=>c[0]==='riteCoal');
  const teeth=cards.filter(c=>c[0]==='tooth');
  assert.equal(teeth.length,7-g.s.smashes);
  assert.deepEqual(teeth.map(c=>c[1]),sockets.slice(0,teeth.length).map(c=>c[1]));
  assert.equal(count('wildfire'),7-g.s.smashes);
  assert.equal(count('glare'),7-g.s.smashes);
}

test('The final rite tracks teeth and draws the Holy Hammer after a weapon change',async()=>{
  const {game:g,elements,listeners}=await bootPlay();
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  function use(action){
    const item=g.items.find(i=>i.act===action);
    g.s.ix=item.ix;
    Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
    assert.equal(g.nearby(),item);
    click('use');
  }
  function inventory(carried,altar){
    click('pack');
    assert.ok(elements.modal.innerHTML.includes('<span>'+carried+' electrum teeth</span>'));
    if(g.s.flags.set)assert.match(elements.modal.innerHTML,/On the altar/);
    click('close');
    click('journal');
    assert.ok(elements.modal.innerHTML.includes('Electrum teeth carried / at altar</span><strong>'+carried+' / '+altar+'</strong>'));
    const status=g.s.flags.set?g.s.smashes+' of 7 teeth shattered':'Prepare the altar';
    assert.ok(elements.modal.innerHTML.includes('Grond’s altar</span><strong>'+status+'</strong>'));
    click('close');
  }
  // Clear the combat encounters and alternate taking and leaving teeth.
  for(let n=1;n<=10;n++){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(n<=7&&n%2===0)use('tooth');
    if(n===8)use('hammer');
    if(n===9)use('anvil');
    if(n<10){g.floor.lever=true;g.command('travel',n+1);}
  }
  inventory(3,4);
  assert.equal(g.objective()[1],'Prepare the altar with both holy relics');
  const history=JSON.stringify([g.s.found,g.s.altar]);
  use('ritual');
  inventory(0,7);
  const xp=g.s.xp;
  for(let i=0;i<7;i++){
    click('pack');
    click('equip','iron');
    click('close');
    assert.equal(g.s.weapon,'iron');
    assert.match(elements.prompt.innerHTML,/Holy Hammer/);
    // The original save format has just the acquisition lists, set flag
    // and strike count. Reload it with the starter weapon still equipped.
    g.s=JSON.parse(JSON.stringify(g.s));
    g.reload();
    assert.equal(g.s.smashes,i);
    assert.equal(g.timers.rite,undefined);
    checkFires(g);
    assert.equal(g.objective()[1],'Strike the teeth with the Holy Hammer');
    assert.equal(g.objective()[2],i+' / 7');
    use('smash');
    assert.ok(g.timers.rite>0);
    assert.equal(g.timers.swing,0);
    assert.equal(g.s.maulRecovery,undefined);
    if(i<6)assert.match(g.message,/Its flame dies/);
    assert.equal(g.s.weapon,'holy_hammer');
    if(i<6)inventory(0,6-i);
  }
  assert(g.s.won);
  assert.equal(g.objective()[1],'The curse of Grond is broken');
  assert.equal(g.s.xp,xp+10000);
  assert.equal(JSON.stringify([g.s.found,g.s.altar]),history);
  assert.equal(g.altarTeeth,0);
  checkFires(g);
  g.s=JSON.parse(JSON.stringify(g.s));
  g.reload();
  assert.equal(g.s.smashes,7);
  assert.equal(g.altarTeeth,0);
  checkFires(g);
});

test('The journal distinguishes the arrival lift from the optional ruby lift and the final altar',async()=>{
  const {game:g,elements,listeners}=await bootPlay();
  function journal(){
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    click('journal');
    const html=elements.modal.innerHTML;
    click('close');
    return html;
  }
  assert.doesNotMatch(journal(),/Arrival lift/);
  assert.match(journal(),/Stair<\/span><strong>Throw the ruby lever/);
  for(let n=2;n<=10;n++){
    g.floor.lever=true;
    g.command('travel',n);
    assert.equal(g.s.n,n);
    assert.ok(g.items.some(i=>i.act==='return'&&i.ix===0));
    const html=journal();
    assert.match(html,/Arrival lift<\/span><strong>Choose any visited floor/);
    assert.match(html,/Ruby lift<\/span><strong>Touch the ruby and defeat its guard/);
    if(n<10)assert.match(html,/Stair<\/span>/);
    else {
      assert.doesNotMatch(html,/Stair<\/span>/);
      assert.match(html,/Grond’s altar<\/span><strong>Defeat the Undying King/);
    }
  }
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
  assert.match(journal(),/Grond’s altar<\/span><strong>Relics incomplete/);
  assert.match(journal(),/Take the lift to floors 8 and 9/);
});

test('Trading the bronze tooth leaves the electrum count unchanged',async()=>{
  const {game:g,elements:{modal},listeners}=await bootPlay();
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  g.floor.lever=true;
  g.command('travel',2);
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
  function use(act){
    const item=g.items.find(i=>i.act===act);
    g.s.ix=item.ix;
    Object.assign(g.p,{x:item.x,y:item.y+1.3,yaw:0});
    assert.equal(g.nearby(),item);
    click('use');
  }
  function check(count,bronze){
    click('pack');
    const label=count===1?'1 electrum tooth':'0 electrum teeth';
    assert.ok(modal.innerHTML.includes('<span>'+label+'</span>'));
    assert.equal(modal.innerHTML.includes('Bronze tooth'),bronze);
    assert.equal(modal.innerHTML.includes('Trade with Noz'),bronze);
    click('close');
    click('journal');
    assert.ok(modal.innerHTML.includes('Electrum teeth carried / at altar</span><strong>'+count+' / 1</strong>'));
    click('close');
  }
  use('bronze');
  check(0,true);
  use('tooth');
  check(1,true);
  const gold=g.s.bag.gp;
  use('noz');
  click('trade','bronze');
  click('trade','bronze');
  assert.equal(g.s.bag.gp,gold+50);
  click('close');
  check(1,false);
});
