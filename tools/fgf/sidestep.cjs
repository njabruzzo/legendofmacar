'use strict';
const assert=require('node:assert/strict');

// Record only public input edges. Observe simulation state to verify the
// fixed recording, never to choose when to move, save, or release.
module.exports=async function sidestep(page,touch,duration){
  await page.evaluate(()=>{
    const g=window.observedGame,marked=g.locked;
    const room=g.floor.foes[marked.ix];
    if(!marked.chapelDuel||room.length!==2||!room.includes(marked))throw Error('Expected Chapel pair');
    g.mobs=room.slice();
    const other=g.mobs.find(m=>m!==marked);
    let now=performance.now()+3600000;
    window.edges=[];
    for(const type of ['keydown','keyup','touchstart','touchmove','touchend']){
      addEventListener(type,e=>window.edges.push([type,e.key,e.isTrusted,Math.round(g.time*1000)]),true);
    }
    window.sampleDuel=()=>{
      const game=window.observedGame,m=game.locked;
      const labels=[...document.querySelectorAll('#focus > .warn:not(.opening)')].map(el=>{
        if(!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))throw Error('Hidden warning');
        const rect=el.getBoundingClientRect();
        if(!rect.width||!rect.height||rect.x<0||rect.y<0||rect.right>innerWidth||rect.bottom>innerHeight)
          throw Error('Warning outside viewport');
        return el.innerText.trim().replace(/\s+/g,' ');
      });
      return {ms:Math.round(game.time*1000),hp:game.s.party[0].hp,labels,
        wind:Math.round(m.wind*1000),aim:m.aim,x:game.p.x,y:game.p.y,
        outcome:m.outcome,guard:m.skeletonGuard,evaded:m.evadedSlam,caught:m.caughtSweep,counter:m.counterWindow,
        ...(game===g?{flank:other.outcome}:{})};
    };
    window.advanceDuel=ms=>{
      for(let t=0;t<ms;t+=20)window.step(now+=20);
      return window.sampleDuel();
    };
    window.primeRestore=()=>{
      if(window.observedGame===g||window.observedGame.mobs.length!==1||
        !window.observedGame.locked?.chapelDuel)throw Error('Expected solo practice restore');
      window.step(now+=20);
      return window.sampleDuel();
    };
    window.step(now);
  });
  const advance=ms=>page.evaluate(n=>window.advanceDuel(n),ms);
  const start=await advance(6500);
  if(touch){
    await page.touchscreen.touchStart(88,182);
    await page.touchscreen.touchMove(146,182);
  }else await page.keyboard.down('d');
  await advance(duration);
  if(touch)await page.touchscreen.touchEnd();
  else await page.keyboard.up('d');
  const edges=await page.evaluate(()=>window.edges);
  const end=6500+duration;
  assert.deepEqual(edges,touch?
    [['touchstart',null,true,6500],['touchmove',null,true,6500],['touchend',null,true,end]]:
    [['keydown','d',true,6500],['keyup','d',true,end]]);
  const dual=await advance(6720-end),last=await advance(20),primary=await advance(20),before=await advance(140);
  const outside=duration===220,slam='Ahead · Slam · '+(outside?'Stay clear':'Dodge');
  for(const r of [dual,last]){
    assert.deepEqual(r.labels,['Front left · Sweep · Block','Chapel · '+slam]);
    assert.equal(r.aim,start.aim);
  }
  assert.equal(primary.flank,'miss');
  assert.deepEqual(primary.labels,[slam]);
  assert.deepEqual([before.ms,before.hp,before.wind,before.labels],[6900,14,180,[slam]]);

  async function command(selector){
    const el=await page.waitForSelector(selector,{visible:true,timeout:3000});
    if(touch){
      await el.scrollIntoView();
      await el.tap();
    }else{
      await el.focus();
      await page.keyboard.press('Enter');
    }
  }
  async function menu(){
    if(touch)await command('button.tool[data-cmd=menu]');
    else await page.keyboard.press('Escape');
  }
  await menu();
  await command('#modal[open] [data-cmd=save]');
  assert.equal(await page.$eval('#notice',el=>el.innerText.trim()),'Checkpoint saved.');
  await menu();
  await command('#modal[open] [data-cmd=load]:enabled');
  await command('#modal[open] [data-cmd=restore]:enabled');
  const restored=await page.evaluate(()=>window.primeRestore());
  assert.deepEqual([restored.ms,restored.hp,restored.wind,restored.labels],[0,14,180,[slam]]);
  for(const key of ['x','y','aim'])assert.equal(restored[key],before[key]);
  const next=await advance(20);
  assert.equal(next.ms,outside?20:0);
  const boundary=await advance(outside?140:420);
  assert.equal(boundary.ms,outside?160:0);
  const released=await advance(20);
  assert.equal(released.ms,outside?180:10);
  const pending=outside?boundary:await advance(160);
  assert.deepEqual([pending.ms,pending.wind,pending.hp],outside?[160,20,14]:[170,10,14]);
  const contact=outside?released:await advance(20);
  assert.deepEqual([contact.ms,contact.wind],outside?[180,0]:[190,0]);
  assert.deepEqual([contact.outcome,contact.hp,contact.guard,contact.evaded,contact.caught,contact.counter],
    [outside?'miss':'hit',outside?14:2,true,false,false,0]);
  const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  return {duration,edges,start,dual,last,primary,before,restored,next,boundary,released,pending,contact,reduced};
};
