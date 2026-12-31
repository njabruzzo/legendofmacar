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
const contact=args.includes('--contact');
const deflect=args.includes('--deflect');
const reaction=args.includes('--reaction');
const release=args.includes('--release');
assert(!release||deflect,'Use --release with --deflect');
assert([contact,deflect,reaction,args.includes('--opener')].filter(Boolean).length<=1,'Choose one browser mode');
const html=fs.readFileSync(args.find(arg=>!arg.startsWith('--'))||'Legend-of-Macar.html');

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
      if(roll==='seed:22'){
        // Seed expedition rolls only, independently of presentation randomness.
        let world;
        Object.defineProperty(window,'MacarWorld',{get:()=>world,set(v){
          world=v;
          v.Expedition=class extends v.Expedition{
            constructor(book,state){
              let seed=22;
              super(book,state,()=>{
                seed=(Math.imul(1664525,seed)+1013904223)>>>0;
                return seed/4294967296;
              });
            }
          };
        }});
      }else Math.random=()=>roll;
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
      function text(selector){
        const el=document.querySelector(selector);
        if(!el?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return '';
        const r=el.getBoundingClientRect();
        return r.width&&r.height&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
          ?el.innerText.trim():'';
      }
      if(policy.frameMs){
        const g=observedGame,m=setup(g),xp=g.s.xp,kills=g.s.kills;
        const {frameMs,delayMs=0}=policy;
        if(policy.solo){
          g.mobs=g.mobs.filter(other=>other===m||other.ix!==m.ix);
        }
        let resumeAt=0;
        let ms=0,minStamina=g.p.stamina;
        const incoming=[],receive=g.receive;
        g.receive=function(actor,...args){
          const hp=g.s.party[0].hp;
          const result=receive.call(this,actor,...args);
          incoming.push({ms,source:actor===m?'target':'other',result,taken:hp-g.s.party[0].hp});
          return result;
        };
        window.framesQA=[];
        window.hudQA=[];
        window.sampleQA=()=>{
          if(ms>=6000||m.hp<=0||g.s.dead)return {action:'end',ms};
          // Model-aware timing control, not a claim that the flag is visible.
          return {action:policy.release&&(m.skeletonGuard||ms<resumeAt)?'wait':'attack',ms};
        };
        // Capture the resolution message before another substep can replace it.
        // The model guard flag alone cannot distinguish a block from a miss.
        const melee=g.meleeStep;
        g.meleeStep=function(...args){
          const strike=this.pendingStrike,before=m.hp,guard=!!m.skeletonGuard;
          const result=melee.apply(this,args);
          if(strike&&this.pendingStrike!==strike){
            framesQA.push({ms,target:strike.target===m,guard,guardAfter:!!m.skeletonGuard,
              swing:!!this.fx.swing,before,foeHp:Math.max(0,m.hp),feedback:this.message});
          }
          return result;
        };
        window.advanceQA=()=>{
          const action=sampleQA().action;
          minStamina=Math.min(minStamina,g.p.stamina);
          do{
            const count=framesQA.length,guard=!!m.skeletonGuard;
            ms+=frameMs;
            step(now+=frameMs);
            minStamina=Math.min(minStamina,g.p.stamina);
            const resolved=framesQA.length!==count,guarded=!!m.skeletonGuard;
            if(guard&&!guarded&&policy.release)resumeAt=ms+delayMs;
            const notice=text('#notice');
            if(resolved||guard!==guarded||ms===resumeAt||notice!==(hudQA.at(-1)?.notice??'')){
              hudQA.push({ms,resolved,guarded,notice,enemy:text('.enemy .numbers span:first-child'),
                warning:text('.warn'),hint:text('#hint')});
            }
          }while(sampleQA().action===action);
          window.endQA={ms,minStamina,incoming,hp:g.s.party[0].hp,foeHp:Math.max(0,m.hp),
            stamina:g.p.stamina,kills:g.s.kills-kills,xp:g.s.xp-xp};
          return sampleQA();
        };
        return;
      }
      if(roll==='seed:22'){
        const g=observedGame,m=setup(g),xp=g.s.xp,kills=g.s.kills;
        g.mobs=g.mobs.filter(other=>other===m||other.ix!==m.ix);
        let ms=0,cue=null,parry=null;
        window.framesQA=[];
        window.hudQA=[];
        window.sampleQA=()=>{
          const after=parry===null?null:ms-parry-policy;
          let action='wait';
          if(ms===0||after===0)action='attack';
          else if(after!==null&&after>=300)action='end';
          else if(parry===null&&cue!==null&&ms>=cue+450)action='guard';
          return {action,ms};
        };
        window.advanceQA=()=>{
          const action=sampleQA().action;
          do{
            step(now+=20);
            ms+=20;
            if(ms>6000)throw Error('No completed counter in six seconds');
            if(cue===null&&g.incoming()?.source===m)cue=ms;
            if(parry===null&&m.outcome==='parry')parry=ms;
            const frame={ms,hp:g.s.party[0].hp,foeHp:Math.max(0,m.hp),guarding:g.guarding,
              target:g.pendingStrike?.target===m,kills:g.s.kills-kills,xp:g.s.xp-xp,stamina:g.p.stamina};
            framesQA.push(frame);
            if(parry!==null&&ms-parry-policy>=180){
              hudQA.push({...frame,after:ms-parry-policy,enemy:text('.enemy .numbers span:first-child'),
                notice:text('#notice'),hint:text('#hint'),corpse:g.corpses.some(c=>c.key===m.key)});
            }
          }while(sampleQA().action===action);
          return sampleQA();
        };
        return;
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
    if(policy.frameMs){
      const {hud,end}=await page.evaluate(()=>({hud:hudQA,end:endQA}));
      const initial={action:'attack',ms:0,pendingBeforeTick:true};
      if(!policy.release)assert.deepEqual(changes,[initial]);
      else{
        assert.deepEqual(changes[0],initial);
        assert(changes.filter(c=>c.action==='attack').every(c=>c.pendingBeforeTick),
          'Expected a committed strike on re-engagement');
        const transitions=hud.filter((h,i)=>h.guarded!==(hud[i-1]?.guarded??false)&&h.ms<end.ms);
        assert.deepEqual(changes.slice(1).map(c=>[c.ms,c.action]),
          transitions.map(h=>[h.ms+(h.guarded?0:policy.delayMs??0),h.guarded?'wait':'attack'])
            .filter(([ms])=>ms<end.ms),'Input missed a guard transition');
      }
      assert(trace.length&&trace.every(t=>t.target&&t.swing),'Expected swings at the Chapel target');
      assert.deepEqual(hud.filter(h=>h.resolved).map(h=>h.ms),trace.map(t=>t.ms));
      assert(hud.some(h=>h.enemy),'No target HP panel observed');
      console.log(JSON.stringify({roll,frameMs:policy.frameMs,release:!!policy.release,solo:policy.solo,delayMs:policy.delayMs,
        input:touch?'touch':'keyboard',changes,trace,hud,end}));
      // Visible controls and wall-clock notices are recorded separately.
      return {changes,trace,end};
    }
    if(roll==='seed:22'){
      const samples=await page.evaluate(()=>hudQA);
      assert.deepEqual(changes.filter(c=>c.action!=='wait').map(c=>c.action),['attack','guard','attack']);
      assert(changes.filter(c=>c.action==='attack').every(c=>c.pendingBeforeTick));
      for(const press of changes.filter(c=>c.action==='attack')){
        assert(trace.some(f=>f.ms===press.ms+20&&f.target),'Strike did not target the Chapel skeleton');
      }
      assert.equal(samples.length,7);
      assert(samples[0].enemy,'Missing enemy HP panel before contact');
      console.log(JSON.stringify({roll,delayMs:policy,input:touch?'touch':'keyboard',changes,samples}));
      // Keep device-specific hints in the report. Compare the simulation and
      // target panel independently of control wording and notice timeouts.
      return {changes,trace,panel:samples.map(({after,enemy,corpse})=>({after,enemy,corpse}))};
    }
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
    const rolls=deflect||reaction?[.60,'seed:22']:contact?['seed:22']:[.30,.60];
    const trials=reaction?[true,false].flatMap(solo=>[null,120,220,320].map(delayMs=>
      ({frameMs:20,solo,delayMs,release:delayMs!==null}))):
      deflect?[10,20,50].map(frameMs=>({frameMs,release})):contact?[780,800,820,840,860,880,900]:policies;
    for(const roll of rolls)for(const policy of trials){
      const keyboard=await duel(browser,roll,policy,false);
      const touch=await duel(browser,roll,policy,true);
      console.log(JSON.stringify({roll,policy,parity:JSON.stringify(keyboard)===JSON.stringify(touch)}));
      assert.deepEqual(touch,keyboard,'Keyboard and touch traces diverged');
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

