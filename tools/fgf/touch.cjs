'use strict';
// From the repository root with Node 22+ and a local Chromium installation:
//   npm install --no-save --package-lock=false puppeteer-core@24.15.0
//   node tools/build-first-person.js /tmp/fgf.html
//   CHROME_PATH="$(command -v chromium)" node tools/fgf/touch.cjs /tmp/fgf.html
// Append --opener to add a one-frame Strike followed by timed defense.
// Run with browser sandboxing enabled as a regular user. This offline probe
// compares simulated time in the shipped UI with direct 20 ms combat ticks.
const fs=require('node:fs');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer-core');
const args=process.argv.slice(2);
const policies=['held','timed'];
if(args.includes('--opener'))policies.push('opener');
const html=fs.readFileSync(args.find(arg=>arg!=='--opener')||'Legend-of-Macar.html');

async function duel(browser,roll,policy,touch){
  const context=await browser.createBrowserContext();
  try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.setViewport({width:touch?640:960,height:touch?280:540,
      deviceScaleFactor:1,hasTouch:touch,isMobile:touch});
    await page.setOfflineMode(true);
    await page.setRequestInterception(true);
    page.on('request',request=>request.isNavigationRequest()
      ?request.respond({contentType:'text/html',body:html}):request.abort());
    await page.evaluateOnNewDocument(roll=>{
      localStorage.setItem('legendofmacar.underworld.book1.v2.options',JSON.stringify({
        behindMacar:false,software:true,sound:false,quiet:false,creatures:'Hybrid'
      }));
      Math.random=()=>roll;
      let view;
      Object.defineProperty(window,'MacarView',{get:()=>view,set(v){
        view=v;
        const render=v.render;
        v.render=function(game,...args){
          window.observedGame=game;
          return render.call(v,game,...args);
        };
      }});
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=callback=>callback.name==='frame'?(window.step=callback,1):raf(callback);
      window.eventsQA=[];
      for(const type of ['keydown','keyup','pointerdown','pointerup']){
        addEventListener(type,e=>eventsQA.push([type,e.isTrusted,e.key||e.target.closest('button')?.dataset.cmd]),true);
      }
    },roll);
    await page.goto('https://localhost/game.html?graphicsOnce=software',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.observedGame&&window.step&&loading.hidden&&!!scene.getContext('2d'),
      {timeout:35000,polling:100});
    const direct=await page.evaluate(({roll,policy})=>{
      let now=Math.floor(performance.now()+8000);
      step(now);
      function setup(game){
        const foe=game.mobs.find(m=>m.key==='fangedSkeleton');
        game.s.ix=foe.ix;
        Object.assign(game.p,{x:foe.x,y:foe.y+1.8,yaw:0});
        if(game.room.name!=='Chapel of Teeth'||!game.world.free(game.p.x,game.p.y,.29))
          throw Error('Chapel pose unavailable');
        return foe;
      }
      const sim=new MacarWorld.Expedition(MACAR_BOOK,null,()=>roll);
      const target=setup(sim);
      let parried=false,ms=0;
      while(ms<6000&&target.hp>0&&!sim.s.dead){
        const attack=policy==='held'||parried||(policy==='opener'&&ms===0);
        sim.tick(.02,{attack,block:!attack&&target.wind>0&&target.wind<=.15+1e-9});
        if(target.outcome==='parry')parried=true;
        ms+=20;
      }
      const g=observedGame,m=setup(g);
      window.framesQA=[];
      window.sampleQA=()=>{
        const stop=m.hp<=0||g.s.dead||framesQA.length>=300;
        const opening=policy==='opener'&&framesQA.length===0;
        const action=stop?'end':opening||policy==='held'||m.outcome==='parry'||window.parriedQA?'attack':
          m.wind>0&&m.wind<=.15+1e-9?'guard':'wait';
        return {action,ms:framesQA.length*20};
      };
      window.advanceQA=()=>{
        const action=sampleQA().action;
        do{
          step(now+=20);
          if(m.outcome==='parry')window.parriedQA=true;
          framesQA.push({hp:g.s.party[0].hp,foeHp:m.hp,wind:m.wind,outcome:m.outcome,
            guarding:g.guarding,stamina:g.p.stamina,kills:g.s.kills,target:g.pendingStrike?.target===m});
        }while(sampleQA().action===action);
        return sampleQA();
      };
      return {ms,hp:sim.s.party[0].hp,foeHp:target.hp,stamina:sim.p.stamina,parried};
    },{roll,policy});
    const key=cmd=>cmd==='attack'?'1':'2';
    async function press(cmd){
      if(!touch)return page.keyboard.down(key(cmd));
      const xy=await page.$eval('[data-cmd="'+cmd+'"]',el=>{
        const r=el.getBoundingClientRect();
        return [r.x+r.width/2,r.y+r.height/2];
      });
      await page.touchscreen.touchStart(...xy);
    }
    const changes=[];
    let state=await page.evaluate(()=>sampleQA());
    while(state.action!=='end'){
      const cmd=state.action;
      changes.push(state);
      if(cmd!=='wait'){
        await press(cmd);
        // Play dispatches Strike on the down event before the first tick.
        state.pendingBeforeTick=await page.evaluate(()=>!!observedGame.pendingStrike);
      }
      state=await page.evaluate(()=>advanceQA());
      if(cmd!=='wait'){
        if(touch)await page.touchscreen.touchEnd();
        else await page.keyboard.up(key(cmd));
      }
    }
    const {trace,events}=await page.evaluate(()=>({trace:framesQA,events:eventsQA}));
    const expected=changes.filter(c=>c.action!=='wait').flatMap(({action})=>touch
      ?[['pointerdown',true,action],['pointerup',true,action]]
      :[['keydown',true,key(action)],['keyup',true,key(action)]]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(events,expected);
    console.log(JSON.stringify({roll,policy,input:touch?'touch':'keyboard',changes,direct,
      ms:state.ms,deltaMs:state.ms-direct.ms,last:trace.at(-1)}));
    if(policy==='opener'){
      assert.equal(changes[0].action,'attack');
      assert.equal(changes[1]?.ms??state.ms,20,'Release the opening Strike after one frame');
    }
    assert(trace.some(frame=>frame.target),'No swing targeted the Chapel skeleton');
    return {changes,trace};
  }finally{await context.close()}
}
(async()=>{
  console.log('sha256',crypto.createHash('sha256').update(html).digest('hex'));
  const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,
    args:['--disable-gpu','--disable-component-update','--disable-background-networking',
      '--disk-cache-size=1','--disable-extensions','--mute-audio']});
  try{
    for(const roll of [.30,.60])for(const policy of policies){
      const keyboard=await duel(browser,roll,policy,false);
      const touch=await duel(browser,roll,policy,true);
      console.log(JSON.stringify({roll,policy,parity:JSON.stringify(keyboard)===JSON.stringify(touch)}));
      assert.deepEqual(touch,keyboard,'Keyboard and touch traces diverged');
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

