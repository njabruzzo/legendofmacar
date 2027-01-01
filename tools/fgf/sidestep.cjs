'use strict';
const assert=require('node:assert/strict');

// Record only public input edges. Observe simulation state to verify the
// fixed recording, never to choose when to move, save, or release.
module.exports=async function sidestep(page,touch,duration,windMs=180,direction=null){
  const escape=direction!==null,explicit=escape&&direction!=='neutral';
  const windows=!escape?[180,190,200,210]:direction==='s'?[40,60,180,260,270,280]:[40,180];
  assert(windows.includes(windMs));
  await page.evaluate(()=>{
    const g=window.observedGame,marked=g.locked;
    const room=g.floor.foes[marked.ix];
    if(!marked.chapelDuel||room.length!==2||!room.includes(marked))throw Error('Expected Chapel pair');
    g.mobs=room.slice();
    const other=g.mobs.find(m=>m!==marked);
    let now=performance.now()+3600000;
    window.edges=[];
    window.fingers=[];
    for(const type of ['touchstart','touchmove','touchend']){
      addEventListener(type,e=>window.fingers.push(e.changedTouches[0].identifier),true);
    }
    for(const type of ['keydown','keyup','touchstart','touchmove','touchend']){
      addEventListener(type,e=>window.edges.push([type,e.key,e.isTrusted,Math.round(window.observedGame.time*1000)]),true);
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
      return {clock:game.time,rawWind:m.wind,seconds:game.incoming()?.seconds,ms:Math.round(game.time*1000),hp:game.s.party[0].hp,labels,
        wind:Math.round(m.wind*1000),aim:m.aim,x:game.p.x,y:game.p.y,
        outcome:m.outcome,guard:m.skeletonGuard,evaded:m.evadedSlam,caught:m.caughtSweep,counter:m.counterWindow,
        ...(game===g?{flank:other.outcome}:{})};
    };
    window.advanceDuel=ms=>{
      // Keep the seed recording at 20 ms. Only shorten a final partial step.
      for(let t=0;t<ms;t+=20)window.step(now+=Math.min(20,ms-t));
      return window.sampleDuel();
    };
    let previous=g;
    window.primeRestore=()=>{
      if(window.observedGame===previous||window.observedGame.mobs.length!==1||
        !window.observedGame.locked?.chapelDuel)throw Error('Expected solo practice restore');
      previous=window.observedGame;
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
  const dual=await advance(6720-end),last=await advance(20),primary=await advance(20),before=await advance(320-windMs);
  const outside=duration===220,slam='Ahead · Slam · '+(outside?'Stay clear':'Dodge');
  for(const r of [dual,last]){
    assert.deepEqual(r.labels,['Front left · Sweep · Block','Chapel · '+slam]);
    assert.equal(r.aim,start.aim);
  }
  assert.equal(primary.flank,'miss');
  assert.deepEqual(primary.labels,[slam]);
  assert.deepEqual([before.ms,before.hp,before.wind,before.labels],[7080-windMs,14,windMs,[slam]]);
  assert(Math.abs(before.rawWind-windMs/1000)<1e-9);
  // This is the countdown-derived tie that used to trigger a false pause.
  if(windMs===200)assert(before.rawWind<.2);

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
  async function restore(){
    await menu();
    await command('#modal[open] [data-cmd=load]:enabled');
    await command('#modal[open] [data-cmd=restore]:enabled');
    const state=await page.evaluate(()=>window.primeRestore());
    assert.deepEqual([state.ms,state.hp,state.wind,state.labels],[0,14,windMs,[slam]]);
    assert.equal(state.seconds,state.rawWind);
    for(const key of ['x','y','aim','rawWind'])assert.equal(state[key],before[key]);
    return state;
  }
  async function roll(){
    // Let the dialog close and native focus restoration finish. No game
    // frames run here. Space on a focused command activates that button.
    await page.evaluate(async()=>{
      for(let i=0;i<2;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
      if(document.querySelector('#modal[open]'))throw Error('Dialog still open');
      if(document.activeElement.matches('button[data-cmd]'))document.activeElement.blur();
      window.edges.length=window.fingers.length=0;
      // Neutral and explicit right share a path. Observe the axes at
      // dispatch to catch a lost right input without changing the command.
      const g=window.observedGame,command=g.command;
      window.axes=[];
      const own=Object.hasOwn(g,'command');
      window.finishObservation=()=>{if(own)g.command=command;else delete g.command;};
      g.command=function(...args){
        if(args[0]==='dodge')window.axes.push([args[1].side,args[1].forward]);
        return command.apply(this,args);
      };
    });
    if(touch){
      const [x,y]=await page.$eval('[data-cmd="dodge"]',el=>{
        const r=el.getBoundingClientRect();
        return [r.x+r.width/2,r.y+r.height/2];
      });
      let stick;
      if(explicit){
        stick=await page.touchscreen.touchStart(88,182);
        await stick.move(...({a:[30,182],d:[146,182],s:[88,240]})[direction]);
      }
      const button=await page.touchscreen.touchStart(x,y);
      await button.end();
      if(stick)await stick.end();
    }else{
      if(explicit)await page.keyboard.down(direction);
      await page.keyboard.press('Space');
      if(explicit)await page.keyboard.up(direction);
    }
    return page.evaluate(limit=>{
      window.finishObservation();
      const g=window.observedGame,m=g.locked;
      function sample(pathStart=false){
        const dx=g.p.x-m.x,dy=g.p.y-m.y,delta=Math.atan2(dx,-dy)-m.aim;
        return {...(pathStart?{yaw:g.p.yaw,dash:{...g.dash}}:{}),x:g.p.x,y:g.p.y,markedX:m.x,markedY:m.y,ms:Math.round(g.time*1000),distance:Math.hypot(dx,dy),
          offset:Math.atan2(Math.sin(delta),Math.cos(delta)),sight:g.world.clear(m,g.p),
          aim:m.aim,wind:Math.round(m.wind*1000),evade:Math.round(g.timers.evade*1000),
          stamina:g.p.stamina,hp:g.s.party[0].hp};
      }
      const path=[sample(true)];
      for(let t=0;t<limit;t+=20){
        window.advanceDuel(Math.min(20,limit-t));
        path.push(sample());
      }
      return {path,inputs:window.edges,axes:window.axes,fingers:window.fingers,contact:window.sampleDuel()};
    },windMs);
  }
  if(escape){
    // Resume from the save dialog before sending Space.
    assert.equal((await advance(20)).ms,before.ms);
    const direct=await roll();
    const restored=await restore();
    const replay=await roll();
    await restore();
    const idle=await advance(windMs+(!outside&&windMs<200?450:0));
    assert.deepEqual([idle.ms,idle.wind,idle.hp,idle.outcome,idle.evaded],
      [windMs,0,outside?14:2,outside?'miss':'hit',false]);
    for(const [trial,base] of [[direct,before.ms],[replay,0]]){
      const {inputs,path,contact}=trial;
      const expected=touch?
        [['touchstart',null,true,base],['touchend',null,true,base]]:
        [['keydown',' ',true,base],['keyup',' ',true,base]];
      if(explicit){
        if(touch){
          expected.unshift(['touchstart',null,true,base],['touchmove',null,true,base]);
          expected.push(['touchend',null,true,base]);
        }else{
          expected.unshift(['keydown',direction,true,base]);
          expected.push(['keyup',direction,true,base]);
        }
      }
      assert.deepEqual(inputs,expected);
      assert.deepEqual(trial.axes,[({neutral:[0,0],a:[-1,0],d:[1,0],s:[0,-1]})[direction]]);
      if(touch){
        const [first,,second]=trial.fingers;
        if(explicit)assert.notEqual(first,second);
        assert.deepEqual(trial.fingers,explicit?[first,first,second,second,first]:[first,first]);
      }
      const origin=path[0],impact=path.at(-1);
      assert.equal(origin.stamina,78);
      const yaw=origin.yaw+({neutral:1,d:1,a:-1,s:2})[direction]*Math.PI/2;
      const dx=Math.sin(yaw),dy=-Math.cos(yaw);
      assert(Math.hypot(origin.dash.x-dx,origin.dash.y-dy)<1e-9,'Incorrect roll direction');
      assert(Math.hypot(path[1].x-origin.x-.2*dx,path[1].y-origin.y-.2*dy)<1e-8);
      for(const [i,p] of path.entries()){
        const elapsed=Math.min(i*20,windMs);
        assert.deepEqual([p.ms,p.wind,p.evade,p.hp,p.aim,p.sight],
          [base+elapsed,windMs-elapsed,Math.max(0,270-elapsed),14,before.aim,true]);
      }
      const inSlam=p=>p.sight&&p.distance<2.22+.22&&Math.abs(p.offset)<.41;
      assert.equal(inSlam(origin),!outside);
      trial.exposedSamples=path.filter(inSlam).length;
      trial.creditWithoutExposure=!trial.exposedSamples&&contact.evaded;
      trial.travel=Math.hypot(impact.x-origin.x,impact.y-origin.y);
      if(direction==='s'){
        assert.equal(impact.distance<2.22+.22,windMs===40);
        // Backward movement clips the pier sooner on the longer sidestep.
        const deficit=Math.min(270,windMs)/100-trial.travel;
        if(windMs>=(outside?180:220))assert(deficit>.02&&deficit<.15);
        else assert(Math.abs(deficit)<1e-8);
      }else assert(Math.abs(trial.travel-windMs/100)<1e-8);
      if(outside&&direction!=='a')assert.equal(trial.exposedSamples,0);
      if(outside&&direction==='a')assert.equal(inSlam(impact),windMs===40);
      assert.deepEqual([contact.ms,contact.wind,contact.hp,contact.guard,contact.caught,contact.counter],
        [base+windMs,0,14,true,false,0]);
      const earned=windMs<270&&(!outside||inSlam(impact));
      assert.equal(contact.evaded,earned);
      assert.equal(contact.outcome,earned?'dodge':'miss');
    }
    for(const [i,p] of direct.path.entries()){
      for(const key of ['x','y','markedX','markedY','distance','offset'])
        assert(Math.abs(p[key]-replay.path[i][key])<1e-8,key+' drift after restore');
    }
    const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
    return {direction,duration,windMs,before,direct,restored,replay,idle,reduced};
  }
  const restored=await restore();
  const paused=!outside&&windMs<200;
  function checkClock(state,ms){
    assert(Math.abs(state.clock-ms/1000)<1e-9,'Expected '+ms+' ms after restore, got '+state.clock+' s');
  }
  checkClock(restored,0);
  const next=await advance(20);
  checkClock(next,paused?0:20);
  // With a pause, bracket its end at 440 and 460 ms. Otherwise
  // bracket contact with the last 20 ms of the committed swing.
  const boundary=await advance(paused?420:windMs-40);
  checkClock(boundary,paused?0:windMs-20);
  const released=await advance(20);
  checkClock(released,paused?10:windMs);
  const pending=paused?await advance(160):boundary;
  const pendingMs=paused?170:windMs-20;
  assert.deepEqual([pending.ms,pending.wind,pending.hp],[pendingMs,windMs-pendingMs,14]);
  const contact=paused?await advance(20):released;
  checkClock(contact,paused?190:windMs);
  assert.equal(contact.wind,0);
  assert.deepEqual([contact.outcome,contact.hp,contact.guard,contact.evaded,contact.caught,contact.counter],
    [outside?'miss':'hit',outside?14:2,true,false,false,0]);
  // Replay the same in-arc checkpoint. At 440 ms the idle branch still
  // has 10 ms of pause left. Input must consume a full 20 ms frame.
  const interruptions=[];
  if(paused)for(const action of ['guard','dodge']){
    await restore();
    assert.deepEqual(await advance(440),boundary);
    await page.evaluate(()=>{window.edges.length=0});
    const key=action==='guard'?'2':'Space';
    if(touch){
      const center=await page.$eval('[data-cmd="'+action+'"]',el=>{
        const r=el.getBoundingClientRect();
        return [r.x+r.width/2,r.y+r.height/2];
      });
      await page.touchscreen.touchStart(...center);
    }else await page.keyboard.down(key);
    const release=()=>touch?page.touchscreen.touchEnd():page.keyboard.up(key);
    const dodge=action==='dodge';
    if(dodge){
      await release();
      const spent=await page.evaluate(()=>{
        const g=window.observedGame;
        return [g.p.stamina,Math.round(g.timers.evade*1000)];
      });
      assert.deepEqual(spent,[78,270]);
    }
    const sample=async ms=>{
      const state=await advance(ms);
      const defense=await page.evaluate(()=>{
        const g=window.observedGame;
        return {blocking:g.guarding,evadeMs:Math.round(g.timers.evade*1000),stunMs:Math.round(g.timers.stun*1000)};
      });
      return {...state,...defense};
    };
    const first=await sample(20),lastWind=await sample(windMs-40),impact=await sample(20);
    if(!dodge)await release();
    const inputs=await page.evaluate(()=>window.edges);
    const upTime=dodge?0:windMs,button=dodge?' ':'2';
    assert.deepEqual(inputs,touch?
      [['touchstart',null,true,0],['touchend',null,true,upTime]]:
      [['keydown',button,true,0],['keyup',button,true,upTime]]);
    for(const [r,ms] of [[first,20],[lastWind,windMs-20]]){
      assert.deepEqual([r.guard,r.evaded,r.caught,r.counter],[true,false,false,0]);
      assert.deepEqual([r.ms,r.wind,r.blocking,r.evadeMs,r.hp],[ms,windMs-ms,!dodge,dodge?270-ms:0,14]);
    }
    assert.deepEqual([impact.ms,impact.wind,impact.outcome,impact.hp,impact.stunMs,impact.evadeMs],
      [windMs,0,dodge?'dodge':'hit',dodge?14:2,dodge?0:560,dodge?270-windMs:0]);
    assert.equal(impact.blocking,false);
    assert.deepEqual([impact.guard,impact.evaded,impact.caught,impact.counter],[true,dodge,false,0]);
    interruptions.push({action,inputs,first,lastWind,impact});
  }
  const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  return {duration,windMs,edges,start,dual,last,primary,before,restored,next,boundary,released,pending,contact,interruptions,reduced};
};
