'use strict';
/**
 * Render smoke for protected sprites: each one must draw non-zero pixels at
 * its spot. Minimum: the Bone Crown on the teeth-chapel altar.
 * Run: node src/qa/protected-assets-render-smoke.js [baseUrl]
 *   (no baseUrl: serves this checkout on a free local port)
 * Needs puppeteer-core (PUPPETEER_CORE=/path/to/puppeteer-core) and Chrome
 * (CHROME=/usr/bin/google-chrome). Viewports: laptop 1280x800, phone 390x844.
 */
const http=require('http'),fs=require('fs'),path=require('path');
const puppeteer=require(process.env.PUPPETEER_CORE||'puppeteer-core');
const root=path.join(__dirname,'../..');
const W=ms=>new Promise(r=>setTimeout(r,ms));
const VP={laptop:{width:1280,height:800},phone:{width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true}};
const MIN={altarCrown:150,altarCrownTouched:150,chapelFace:500,restCard:150,restCardCrown:150};
const shotDir=process.env.SHOT_DIR||'';
function serve(){ return new Promise(res=>{ const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
  const s=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/')u='/index.html'; const f=path.join(root,u); if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();} r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
  s.listen(0,'127.0.0.1',()=>res(s)); }); }
async function run(base,vp,browser){
  const ctx=await browser.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport(VP[vp]);
  const errs=[]; p.on('pageerror',e=>errs.push(String(e.message||e)));
  await p.goto(base+'/index.html?classic=1',{waitUntil:'load',timeout:120000});
  await p.waitForFunction(()=>typeof G!=='undefined'&&typeof startChapter==='function'&&typeof buildTeethCrownRoom==='function',{timeout:60000});
  await p.evaluate(()=>{ startChapter(1); G.scene='play'; G.talk=null; const L=G.lvl; const sec=(L.secrets||[]).find(s=>s.kind==='teeth');
    if(sec){ sec.open=1; if(typeof applyCrownEntranceFrame==='function') applyCrownEntranceFrame(L); }
    buildTeethCrownRoom(L,sec); for(const r of L.seen) r.fill(1); L.flags.teethIntro=1;
    const h=G.ents.find(e=>e.hero); h.x=103.2; h.y=5.6; G.ents=G.ents.filter(e=>e.hero); G.cam={x:h.x,y:h.y};
    ['bone_crown','bone_crown_scene','altar_teeth','demon_dwarfface','restCardMacar','restCardMacarCrown'].forEach(k=>loadSpriteKeyNow(k)); });
  await W(2500); await p.evaluate(()=>{G.talk=null;}); await W(500);
  const r=await p.evaluate(()=>{
    const cv=document.createElement('canvas'); cv.width=VW; cv.height=VH; const g=cv.getContext('2d');
    const draw=()=>{ g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.globalCompositeOperation='source-over'; g.fillStyle='#000'; g.fillRect(0,0,VW,VH); drawWorld(g,G.lvl); return g.getImageData(0,0,VW,VH).data; };
    function diff(kind, near){ const tgt=G.props.find(q=>q.k===kind&&!q.gone); if(tgt){ G.cam={x:tgt.x+0.6,y:tgt.y+1.2}; if(typeof syncCamProj==='function') syncCamProj(); } const base=draw(); const hit=G.props.filter(q=>q.k===kind&&!q.gone); hit.forEach(q=>q.gone=1); const off=draw(); hit.forEach(q=>q.gone=0);
      let n=0,inSpot=0; const s=tgt?w2s(tgt.x,tgt.y):null; const R=Math.max(VW,VH)*0.35;
      for(let i=0;i<base.length;i+=4){ if(Math.abs(base[i]-off[i])+Math.abs(base[i+1]-off[i+1])+Math.abs(base[i+2]-off[i+2])>24){ n++; const x=(i/4)%VW,y=(i/4/VW)|0; if(!s||Math.hypot(x-s.x,y-s.y)<R) inSpot++; } }
      return {props:hit.length,px:n,inSpot}; }
    const altarCrown=diff('bonecrown',null);
    const chapelFace=diff('demonface',null);
    const altar=G.props.find(a=>a&&a.k==='altar'&&a.teethAltar&&!a.gone);
    const crown=G.props.find(q=>q&&q.k==='bonecrown');
    G.lvl.flags=G.lvl.flags||{};
    G.lvl.flags.crownTouched=1;
    G.lvl.flags.crownTaken=0;
    G.lvl.flags.crownDestroyed=0;
    if(crown){ crown.gone=0; crown.taken=0; crown.destroyed=0; }
    const seated=!!(altar&&crown&&Math.abs(crown.x-altar.x)<0.2&&Math.abs(crown.y-altar.y)<0.2&&!crown.gone&&!crown.taken);
    const altarCrownTouched=diff('bonecrown',null);
    altarCrownTouched.seated=seated?1:0;
    if(!seated) altarCrownTouched.props=0;
    function cardPx(crowned){
      G.equipped=G.equipped||{};
      const prev=G.equipped.helmet;
      G.equipped.helmet=crowned?{boneCrown:1,n:'Bone Crown',slot:'helmet'}:null;
      G.sleepShow={t:2,dur:5};
      const cv=document.createElement('canvas'); cv.width=VW; cv.height=VH; const g=cv.getContext('2d');
      const frame=()=>{ g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.globalCompositeOperation='source-over'; g.fillStyle='#000'; g.fillRect(0,0,VW,VH); drawSleepRest(g); return g.getImageData(0,0,VW,VH).data; };
      const base=frame();
      const keepB=SPR.restCardMacar, keepC=SPR.restCardMacarCrown, keepBlit=blitLivingMacar;
      SPR.restCardMacar=null; SPR.restCardMacarCrown=null; blitLivingMacar=function(){return null;};
      const off=frame();
      SPR.restCardMacar=keepB; SPR.restCardMacarCrown=keepC; blitLivingMacar=keepBlit;
      G.equipped.helmet=prev; G.sleepShow=null;
      let n=0; for(let i=0;i<base.length;i+=4){ if(Math.abs(base[i]-off[i])+Math.abs(base[i+1]-off[i+1])+Math.abs(base[i+2]-off[i+2])>24) n++; }
      const im=crowned?keepC:keepB;
      return {props:im&&im.width?1:0, px:n, inSpot:n};
    }
    return {altarCrown, altarCrownTouched, chapelFace,
      restCard:cardPx(false), restCardCrown:cardPx(true),
      sprites:['bone_crown','bone_crown_scene','demon_dwarfface','restCardMacar','restCardMacarCrown'].map(k=>k+':'+(SPR[k]&&SPR[k].width?SPR[k].width+'x'+SPR[k].height:'MISSING'))}; });
  if(shotDir) await p.screenshot({path:path.join(shotDir,'smoke-'+vp+'.png')});
  await ctx.close(); return {vp,r,errs};
}
// Observe the real soundscape signal boundary; this is routing evidence,
// not a speaker/headphone listening test. The next recovery fixture reloads.
async function checkKinCall(p,vp){
  await p.evaluate(()=>{
    window.kinTick=MacarWorld.Expedition.prototype.tick;
    window.kinSignal=MacarScore.signal;window.kinSignals=[];
    MacarWorld.Expedition.prototype.tick=function(...args){
      window.kinGame=this;return window.kinTick.apply(this,args);
    };
    MacarScore.signal=function(...args){
      window.kinSignals.push({pan:args[3],volume:args[4]});
      return window.kinSignal.apply(this,args);
    };
  });
  try{
    await p.waitForFunction(()=>window.kinGame);
    await p.evaluate(()=>{
      const g=window.kinGame;window.kinPin=g.floor.pin;
      // An arrival fulfills the current room. Use the actual map command
      // and require a live, unreached pin before testing silence.
      g.command('pin',1);
      if(g.floor.pin!==1||g.guide?.ix!==1)throw Error('Missing remote pin');
      g.time+=13;window.kinSignals=[];window.kinStart=g.time;
    });
    await p.waitForFunction(()=>window.kinGame.time-window.kinStart>.3);
    if(await p.evaluate(()=>window.kinSignals.length))throw Error('Pinned room emitted a brother call');
    const expected=await p.evaluate(()=>{
      const g=window.kinGame;g.command('pin',1);g.time+=13;
      const goal=g.guide.goal;
      if(!goal.dormant)throw Error('Missing dormant compass goal');
      return Math.sin(Math.atan2(goal.x-g.p.x,g.p.y-goal.y)-g.p.yaw);
    });
    await p.waitForFunction(()=>window.kinSignals.length>0);
    const calls=await p.evaluate(()=>window.kinSignals);
    if(calls.length!==1||Math.abs(calls[0].pan-expected)>1e-8)throw Error('Brother call disagrees with compass target');
    console.log('PASS '+vp+' brother audio follows dormant compass goal and ignores pinned room');
  }finally{
    await p.evaluate(()=>{
      MacarWorld.Expedition.prototype.tick=window.kinTick;MacarScore.signal=window.kinSignal;
      if(window.kinGame){
        if(window.kinPin===undefined)delete window.kinGame.floor.pin;else window.kinGame.floor.pin=window.kinPin;
        window.kinGame.guidance();
      }
      for(const key of ['kinTick','kinSignal','kinSignals','kinGame','kinPin','kinStart'])delete window[key];
    });
  }
}
// Replay exact simulation poses through the live renderer. Sample both sides
// of the shaft at two heights and both ends of the steel head.
async function checkMaul(p,vp){
  const phases=await p.evaluate(async()=>{
    const book=await(await fetch('src/campaign/maps/campaign-levels.json')).json();
    let g=new MacarWorld.Expedition(book);
    const canvas=document.querySelector('#maul'),ctx=canvas.getContext('2d');
    const box=canvas.getBoundingClientRect();
    if(!box.width||!box.height||!canvas.checkVisibility({opacityProperty:true,visibilityProperty:true}))
      throw Error('Hidden maul layer');
    const {contact}=MacarMaul.timing;
    const phases=[];
    // Observe the actual pose, including altar strikes and third-person masking.
    // The retained layer can skip draw entirely when the previous pose matches.
    let lastPaint=null;
    function sample(quiet=false,striking=false){
      const {pose,draw}=MacarMaul;
      let rig,painted=false;
      MacarMaul.pose=motion=>{
        const result=pose(motion);
        // Mining also requests reference poses without the strike clock.
        if(motion&&Object.hasOwn(motion,'remaining'))rig=result;
        return result;
      };
      MacarMaul.draw=(layer,current)=>{
        draw(layer,current);
        painted=true;
        lastPaint={phase:current.phase,opacity:current.opacity};
      };
      try{
        MacarView.render(g,quiet);
      }finally{
        MacarMaul.pose=pose;
        MacarMaul.draw=draw;
      }
      if(!rig)throw Error('Missing maul pose during render');
      phases.push(rig.phase);
      if(!striking){
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        let count=0,peak=0;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
          count++;
          peak=Math.max(peak,pixels[i]);
        }
        if(count)throw Error('Unexpected weapon during '+rig.phase+' '+JSON.stringify({
          count,peak,phases,painted,lastPaint,opacity:rig.opacity,behind:g.behindMacar,
          remaining:g.timers.swing,rite:g.timers.rite,kind:g.swingKind,recovery:g.s.maulRecovery,won:g.s.won
        }));
        return rig.head;
      }
      function check(center,span,label){
        for(const side of [-1,1]){
          const x=center.x+span*side*Math.cos(rig.angle),y=center.y+rig.drop+span*side*Math.sin(rig.angle);
          const screenX=box.left+x*box.width/canvas.width,screenY=box.top+y*box.height/canvas.height;
          if(screenX<0||screenX>=innerWidth||screenY<0||screenY>=innerHeight)
            throw Error(label+' outside viewport during '+rig.phase);
          const pixels=ctx.getImageData(Math.round(x)-2,Math.round(y)-2,5,5).data;
          let opaque=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]>200)opaque++;
          if(opaque<20)throw Error('Missing '+label+' during '+rig.phase);
        }
      }
      check(rig.grips[0],5,'upper shaft');
      check(rig.grips[1],5,'lower shaft');
      check(rig.head,54,'maul head');
      return rig.head;
    }
    sample();
    for(let i=0;i<6;i++)g.tick(.02,{block:true});
    const start=sample();
    g.command('attack');
    const release=sample();
    if(Math.hypot(start.x-release.x,start.y-release.y)>.01)throw Error('Maul snapped on release');
    for(let i=1;i<=20;i++){
      g.tick(.02,{});
      // Both shaft samples have entered the frame by 100 ms and remain through early recovery.
      if(i===5||i===6||i===Math.round(contact/.02)||i===15)sample(false,true);
      if(i===Math.round(contact/.02)){
        sample(true,true);
        g.behindMacar=true;
        sample();
        g.behindMacar=false;
        sample(false,true);
      }
    }
    if(!phases.includes('windup')||!phases.includes('contact')||!phases.includes('recovery'))
      throw Error('Incomplete guarded attack '+phases.join(', '));
    for(let n=0;n<30;n++)g.tick(.02,{});
    sample(); // The retained canvas must clear after a visible strike.
    const site=g.items.find(item=>item.act==='dig'),area=g.world.areas[site.ix];
    g.s.ix=site.ix;
    Object.assign(g.p,{x:area.x,y:area.y,yaw:MacarWorld.bearing(area,site)});
    g.command('use');
    for(let n=0;n<15;n++)g.tick(.01,{});
    if(!g.timers.dig)throw Error('Dig failed to start');
    const before=[sample(false,true),sample(true,true)];
    g.behindMacar=true;
    sample();
    g.behindMacar=false;
    g.command('attack');
    if(g.timers.dig||!g.timers.swing)throw Error('Attack failed to interrupt dig');
    for(const quiet of [false,true]){
      const a=before[Number(quiet)],b=sample(quiet,true);
      if(Math.hypot(a.x-b.x,a.y-b.y)>.01)throw Error('Maul snapped out of dig');
    }
    for(let i=0;i<30;i++)g.tick(.02,{});
    g.s.party[3].up=true;
    g.command('power',3);
    if(g.swingKind!=='rune')throw Error('Shield wall failed to start');
    const rest=sample(true);
    for(let i=0;i<8;i++)g.tick(.02,{});
    const full=sample(),reduced=sample(true);
    const travel=head=>Math.hypot(head.x-rest.x,head.y-rest.y);
    if(travel(full)<35||travel(reduced)>6||!phases.includes('brace'))
      throw Error('Rune brace motion mismatch');
    g.dodge(1,0);
    g.tick(.02);
    const beforeSave=sample(true),original=g;
    g=new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(original.s)));
    const resumed=sample(true);
    if(g.swingKind!=='rune'||g.canDodge||!g.timers.evade||!g.timers.regen||
        Math.hypot(resumed.x-beforeSave.x,resumed.y-beforeSave.y)>.01)
      throw Error('Reload interrupted the rune brace or dodge');
    for(let step=0;step<40;step++){
      g.tick(.02);
      original.tick(.02);
      if(['swing','regen','evade'].some(k=>g.timers[k]!==original.timers[k])||
          g.p.stamina!==original.p.stamina||Math.hypot(g.p.x-original.p.x,g.p.y-original.p.y)>.001)
        throw Error('Reload diverged during dodge recovery at step '+step);
    }
    return phases;
  });
  console.log('PASS '+vp+' restored rune brace and dodge recovery');
  console.log('PASS '+vp+' hidden weapon during rune brace in both motion settings');
  console.log('PASS '+vp+' interrupted scoop in both motion settings');
  console.log('PASS '+vp+' continuous guard release');
  console.log('PASS '+vp+' shaft and maul head during strike only, sampled '+phases.join(', '));
}

// Exercise a restored full party in an isolated browser context. Capture
// actual mesh submissions and sample only the music bus, excluding UI sounds.
// Model a delayed activation of a button retained by the closed dialog.
// The next action in each fixture exercises the valid choice through live input.
async function checkDismissedChoice(page,selector){
  // A touch may finish before the browser delivers the resulting click.
  await page.waitForSelector(selector,{visible:true,timeout:8000});
  await page.$eval(selector,button=>{
    const dialog=button.closest('dialog');
    dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
    if(dialog.open)throw Error('Dialog did not dismiss');
    button.click();
  });
}

async function checkRubyRecovery(p,vp){
  await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const restore=state=>new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(state)),()=>.5);
    const game=restore(null);
    const awakening=restore(null);
    awakening.command('use');
    if(!awakening.revivals.length)throw Error('Entrance brother did not rise');
    awakening.mobs=[];
    awakening.spawn(0,['goblin'],false);
    awakening.alert(0);
    Object.assign(awakening.mobs[0],{x:awakening.p.x,y:awakening.p.y-1.6,
      sx:awakening.p.x,sy:awakening.p.y-1.6,hp:100,max:100,cd:10});
    for(let i=0;i<12;i++)awakening.tick(1/60);
    const awakeLoad=restore(awakening.saveSnapshot());
    for(let i=0;i<72;i++){
      awakeLoad.tick(1/60);
      if(awakeLoad.company[0]?.wind||awakeLoad.mobs[0].hp!==100)
        throw Error('Reload let Pordum attack before his rise ended');
    }
    awakeLoad.tick(1/60);
    if(!awakeLoad.company[0]?.wind||awakeLoad.s.xp!==awakening.s.xp)
      throw Error('Pordum failed to join combat on time');
    const soloRun=restore(null);
    soloRun.s.scout=4;
    soloRun.s.party[4].up=true;
    soloRun.mobs=[];
    soloRun.spawn(0,['goblin','goblin'],false);
    for(const [i,m] of soloRun.mobs.entries()){
      const x=soloRun.p.x+i*1.7,y=soloRun.p.y-1.8;
      Object.assign(m,{x,y,sx:x,sy:y,hp:100,max:100,cd:5});
    }
    soloRun.alert(0);
    soloRun.s.combat.kin=[0,0,0,0,0];
    soloRun.tick(.01);
    const soloCaster=soloRun.company.find(a=>a.ally===4);
    soloCaster.enemy.hp=0;
    soloRun.cleanup();
    for(let i=0;i<100&&soloCaster.wind;i++)soloRun.tick(.01);
    if(!(soloCaster.recovery>soloRun.s.combat.kin[4]))throw Error('Expected missed spell recovery');
    soloRun.chooseScout(0);
    const soloLoad=restore(soloRun.saveSnapshot());
    if(soloLoad.company.length)throw Error('Solo travel restored a hidden caster');
    soloLoad.chooseScout(4);
    if(soloLoad.s.combat.kin[4]!==soloCaster.recovery)throw Error('Solo travel skipped recovery');
    const pillarRun=restore(null);
    pillarRun.s.scout=1;
    pillarRun.s.party[1].up=true;
    pillarRun.mobs=[];
    pillarRun.spawn(0,['goblin'],false);
    Object.assign(pillarRun.p,{x:29.2,y:67.95});
    const pillarFoe=pillarRun.mobs[0];
    Object.assign(pillarFoe,{x:28.05,y:66.35,sx:28.05,sy:66.35,hp:100,cd:5});
    pillarRun.alert(0);
    pillarRun.s.combat.kin=[0,0,0,0,0];
    pillarRun.scoutStep(0);
    const fighter=pillarRun.company[0];
    Object.assign(fighter,{x:27,y:67.9});
    pillarRun.roll=()=>20;
    pillarRun.kinStep(1/60);
    for(let i=0;i<60&&fighter.wind;i++){
      pillarRun.scoutStep(1/60);
      pillarRun.kinStep(1/60);
    }
    const pillarLoad=restore(pillarRun.saveSnapshot()),returningFighter=pillarLoad.company[0];
    if(!fighter.contact||returningFighter.x!==fighter.x||returningFighter.y!==fighter.y||
      returningFighter.recovery!==fighter.recovery||pillarLoad.floor.foes[0][0].hp!==pillarFoe.hp)
      throw Error('Pillar interrupted recovery on reload');
    const victoryRun=restore(null);
    victoryRun.mobs=[];
    victoryRun.spawn(0,['goblin'],false);
    victoryRun.s.scout=1;
    victoryRun.s.party[1].up=true;
    const lastGuard=victoryRun.mobs[0];
    Object.assign(lastGuard,{x:victoryRun.p.x,y:victoryRun.p.y-1.8,sx:victoryRun.p.x,sy:victoryRun.p.y-1.8,cd:5,hp:1});
    victoryRun.alert(0);
    victoryRun.s.combat.kin=[0,0,0,0,0];
    victoryRun.roll=()=>20;
    for(let i=0;i<300&&victoryRun.s.combat;i++)victoryRun.tick(.01);
    const finisher=victoryRun.company.find(a=>a.ally===1);
    const victoryLoad=restore(victoryRun.saveSnapshot());
    if(!finisher?.recovery||victoryLoad.scout?.recovery!==finisher.recovery||
      victoryLoad.scout.x!==finisher.x||victoryLoad.scout.y!==finisher.y)
      throw Error('Guide lost finishing pose on reload');
    for(let i=0;i<60;i++)victoryLoad.tick(.01);
    if(victoryLoad.scout.recovery||victoryLoad.s.xp!==victoryRun.s.xp)
      throw Error('Guide did not resume cleanly after victory');
    const nextFight=restore(victoryRun.saveSnapshot());
    nextFight.spawn(0,['goblin'],false);
    Object.assign(nextFight.floor.foes[0][0],{x:nextFight.p.x+3,y:nextFight.p.y-2,cd:5,hp:100});
    nextFight.alert(0);
    const nextLoad=restore(nextFight.saveSnapshot());
    const firstBrother=run=>run.company.find(a=>a.ally===1);
    if(firstBrother(nextLoad)?.x!==finisher.x||firstBrother(nextLoad)?.y!==finisher.y)
      throw Error('Second alert moved the recovering guide');
    for(let i=0;i<120&&!firstBrother(nextFight).wind;i++){
      nextFight.tick(1/60);
      nextLoad.tick(1/60);
      if((firstBrother(nextLoad).wind||0)!==(firstBrother(nextFight).wind||0))
        throw Error('Reload changed the next strike timing');
    }
    if(!firstBrother(nextLoad).wind)throw Error('Guide never resumed attacking');
    victoryRun.s.party[2].up=true;
    victoryRun.chooseScout(2);
    const switchedRun=restore(victoryRun.saveSnapshot());
    const formerGuide=switchedRun.company.find(a=>a.ally===1);
    if(switchedRun.s.scout!==2||formerGuide?.recovery!==finisher.recovery||
      formerGuide.x!==finisher.x||formerGuide.y!==finisher.y)
      throw Error('Changing guides dropped the finishing blow');
    const locked=formerGuide.recovery;
    switchedRun.scoutStep(locked);
    if(formerGuide.x!==finisher.x||formerGuide.y!==finisher.y||formerGuide.recovery)
      throw Error('Former guide moved before recovery ended');
    const chase=restore(null);
    chase.mobs=[];
    chase.spawn(0,['wolf'],false);
    const wolf=chase.mobs[0];
    Object.assign(wolf,{x:chase.p.x,y:chase.p.y-4,yaw:0,mode:'chase',cd:2,hits:1,turnToChase:false,travelled:0});
    chase.s.combat={round:1};
    chase.enemyStep(wolf,1/60);
    const reverse={...wolf,travelled:-wolf.travelled,backstepDistance:0};
    const phase=m=>MacarCreatures.animation(m,0,false)[1];
    if(!(wolf.moveForward<0&&phase(wolf)===phase(reverse)))throw Error('Wolf ran forward while backing up');
    const turning=restore(null);
    turning.spawn(0,['orc'],false);
    const walker=turning.floor.foes[0][0];
    const stride=JSON.parse(JSON.stringify(turning.s));
    const step=stride.floors[1].foes[0][0];
    Object.assign(step,{walking:true,moveForward:-.8,moveSide:.6,travelled:2.25,phase:.4});
    const mesh=()=>MacarFigures.draw(restore(stride).floor.foes[0][0],0,0,false,0)[0].data.slice();
    const expected=mesh();
    for(const field of ['moveForward','moveSide','travelled','phase'])step[field]=String(step[field]);
    const actual=mesh();
    if(actual.length!==expected.length||actual.some((v,i)=>v!==expected[i]))throw Error('Backstep pose changed on reload');
    const post=turning.area.posts[1];
    Object.assign(walker,{x:post.x+1.4,y:post.y,mode:'chase',last:{x:post.x+1.4,y:post.y},
      travelled:0,yaw:-Math.PI/2+.1,cd:5,lost:1});
    Object.assign(turning.p,{x:walker.x+4,y:walker.y});
    turning.enemyStep(walker,1/60);
    if(!walker.pivoting)throw Error('Missing opening pivot');
    const heading=walker.yaw;
    walker.yaw=String(heading);
    const pivot=restore(turning.s);
    const actor=pivot.floor.foes[0][0];
    pivot.enemyStep(actor,1/60);
    if(!Number.isFinite(actor.yaw)||Math.abs(actor.yaw-heading)>7/60+1e-8||actor.walking)
      throw Error('Reload snapped a turning orc');
    const patrol=restore(null);
    patrol.spawn(0,['orc'],false);
    Object.assign(patrol.floor.foes[0][0],{x:patrol.p.x,y:patrol.p.y-1.5,mode:'chase',hits:' 1 ',cd:' 0.5 '});
    const resumed=restore(patrol.s);
    const orc=resumed.floor.foes[0][0];
    resumed.mobs=[orc];
    for(let i=0;i<60&&!orc.wind;i++){
      resumed.time=i/60;
      resumed.enemyStep(orc,1/60);
      if(orc.wind&&i<29)throw Error('Restored orc attacked before cooldown ended');
    }
    if(!orc.wind||orc.attack!=='Sweep')throw Error('Restored orc attack cycle changed');
    const warning=JSON.parse(JSON.stringify(resumed.s));
    const sweep=warning.floors[1].foes[0][0];
    for(const key of ['aim','wind','duration'])sweep[key]=' '+sweep[key]+' ';
    const loaded=restore(warning).floor.foes[0][0];
    if(loaded.wind!==orc.wind||loaded.aim!==orc.aim||loaded.attack!=='Sweep')
      throw Error('Committed sweep changed on reload');
    const door=game.rooms.find(r=>r.action==='door');
    game.s.ix=door.ix;
    game.s.look=null;
    game.use();
    for(const foe of game.floor.foes[door.ix]){
      foe.key='';
      foe.name='  '+foe.name+'  ';
      foe.hp=1;
    }
    const battle=restore(game.s);
    if(battle.active(door)!=='door')throw Error('Ruby battle skipped on reload');
    const saved=JSON.parse(JSON.stringify(battle.s));
    for(const foe of saved.floors[1].foes[door.ix])foe.hp=' 0 ';
    const defeated=restore(saved);
    defeated.cleanup();
    const reloaded=restore(defeated.s);
    reloaded.cleanup();
    if(reloaded.active(door)!=='lever'||reloaded.s.xp!==defeated.s.xp||defeated.s.xp<=battle.s.xp)
      throw Error('Saved guardian defeat was lost or rewarded twice');
    for(const foe of battle.floor.foes[door.ix])foe.hp=0;
    battle.cleanup();
    const cleared=restore(battle.s);
    cleared.cleanup();
    if(cleared.active(door)!=='lever'||cleared.s.xp!==battle.s.xp)
      throw Error('Ruby victory lost or repeated on reload');
    cleared.s.ix=door.ix;
    cleared.s.look=null;
    cleared.use();
    if(!restore(cleared.s).floor.lever)throw Error('Lift did not stay open');
    const hall=restore(null);
    hall.floor.lever=true;
    hall.travel(2);
    const scout=hall.mobs.find(m=>m.ix===13&&m.key==='goblin');
    const room=hall.world.areas[9];
    for(const offset of [3,3.1,4]){
      Object.assign(scout,{x:room.x-offset,y:room.y-offset,mode:'return',crossedHall:false});
      for(let i=0;i<1320&&scout.mode==='return';i++)hall.enemyStep(scout,1/60);
      if(scout.mode!=='idle'||Math.hypot(scout.x-scout.sx,scout.y-scout.sy)>.1)
        throw Error('Goblin stranded near the supplies at offset '+offset);
    }
    const doorwayRun=restore(null);
    doorwayRun.floor.lever=true;
    doorwayRun.travel(2);
    const doorwayGuard=doorwayRun.mobs.find(m=>m.ix===21&&m.key==='goblinShaman');
    const guardRoom=doorwayRun.world.areas[14];
    Object.assign(doorwayGuard,{x:guardRoom.x+4,y:guardRoom.y+4,mode:'return',crossedHall:false});
    for(let i=0;i<22*144&&doorwayGuard.mode==='return';i++){
      doorwayRun.time=i/144;
      doorwayRun.enemyStep(doorwayGuard,1/144);
    }
    if(doorwayGuard.mode!=='idle')throw Error('Shaman kept reversing at the doorway');
    const patrolBoss=hall.mobs.find(m=>m.ix===11&&m.key==='goblinBoss');
    const corner=hall.world.areas[6];
    Object.assign(patrolBoss,{x:corner.x-3.6,y:corner.y-3.6,mode:'return',crossedHall:false});
    for(let i=0;i<1320&&patrolBoss.mode==='return';i++)hall.enemyStep(patrolBoss,1/60);
    if(patrolBoss.mode!=='idle')throw Error('Goblin patrol trapped behind corner barrel');
    for(const [dx,dy] of [[4,-3],[3.6,-4]]){
      const sidePatrol=restore(null);
      const chiefPatrol=sidePatrol.mobs.find(m=>m.ix===15&&m.key==='koboldChief');
      const sideRoom=sidePatrol.world.areas[10];
      Object.assign(chiefPatrol,{x:sideRoom.x+dx,y:sideRoom.y+dy,mode:'return',crossedHall:false});
      for(let i=0;i<1320&&chiefPatrol.mode==='return';i++)sidePatrol.enemyStep(chiefPatrol,1/60);
      if(chiefPatrol.mode!=='idle'||Math.hypot(chiefPatrol.x-chiefPatrol.sx,chiefPatrol.y-chiefPatrol.sy)>.1)throw Error('Chief stuck at side wall');
    }
    const orcPatrol=restore(null);
    for(let n=2;n<=4;n++){orcPatrol.floor.lever=true;orcPatrol.travel(n);}
    const orcCaptain=orcPatrol.mobs.find(m=>m.ix===5&&m.key==='orcLeader');
    const guards=orcPatrol.world.areas[1];
    Object.assign(orcCaptain,{x:guards.x+2,y:guards.y+4,mode:'return',crossedHall:false});
    for(let i=0;i<3168&&orcCaptain.mode==='return';i++)orcPatrol.enemyStep(orcCaptain,1/144);
    if(orcCaptain.mode!=='idle'||Math.hypot(orcCaptain.x-orcCaptain.sx,orcCaptain.y-orcCaptain.sy)>.1)
      throw Error('Orc leader trapped between sentries');
    const returningShaman=run=>run.mobs.find(m=>m.ix===1&&m.key==='orcShaman');
    const rearRoom=orcPatrol.world.areas[12];
    Object.assign(returningShaman(orcPatrol),{
      x:rearRoom.x-3.85,y:rearRoom.y-3.95,mode:'return',crossedHall:true
    });
    const rejoined=restore(orcPatrol.s),homeward=returningShaman(rejoined);
    for(let i=0;i<1800&&homeward.mode==='return';i++)rejoined.enemyStep(homeward,1/60);
    if(homeward.mode!=='idle'||Math.hypot(homeward.x-homeward.sx,homeward.y-homeward.sy)>.1)
      throw Error('Stale crossing stranded the orc shaman');
    const pack=restore(null);
    for(let n=2;n<=4;n++){pack.floor.lever=true;pack.travel(n);}
    const returningWolf=pack.mobs.find(m=>m.ix===12&&m.key==='warg');
    const postRoom=pack.world.areas[1];
    Object.assign(returningWolf,{x:postRoom.x-3,y:postRoom.y-3.6,mode:'return',crossedHall:false});
    for(let i=0;i<1320&&returningWolf.mode==='return';i++){
      pack.time=i/60;
      pack.enemyStep(returningWolf,1/60);
    }
    if(returningWolf.mode!=='idle')throw Error('Warg pivoted in place beside the post');
    const patrolSave=restore(null);
    for(let n=2;n<=5;n++){patrolSave.floor.lever=true;patrolSave.travel(n);}
    const findDrow=run=>run.mobs.find(m=>m.ix===5&&m.key==='drow');
    const drowPatrol=findDrow(patrolSave),storeRoom=patrolSave.world.areas[2];
    Object.assign(drowPatrol,{x:storeRoom.x+4,y:storeRoom.y-4,mode:'return',crossedHall:false});
    for(let i=0;i<30;i++)patrolSave.enemyStep(drowPatrol,1/60);
    const continued=restore(patrolSave.s),resumedDrow=findDrow(continued);
    if(resumedDrow.x!==drowPatrol.x||resumedDrow.y!==drowPatrol.y||resumedDrow.mode!=='return')
      throw Error('Reload moved the returning drow');
    for(let i=0;i<1320&&resumedDrow.mode==='return';i++)continued.enemyStep(resumedDrow,1/60);
    if(resumedDrow.mode!=='idle'||Math.hypot(resumedDrow.x-drowPatrol.sx,resumedDrow.y-drowPatrol.sy)>.1)
      throw Error('Reload trapped the drow behind supplies');
    const king=hall.mobs.find(m=>m.boss);
    const escort=hall.mobs.find(m=>m.ix===king.ix&&!m.boss);
    Object.assign(king,{key:'',name:' '+king.name+' '});
    Object.assign(escort,{key:null,boss:true});
    hall.floor.boss=true;
    const pending=restore(hall.s);
    if(pending.stair)throw Error('Living King lost the exit on reload');
    const group=pending.floor.foes[king.ix];
    group.find(m=>m.key===null).hp=0;
    pending.cleanup();
    if(pending.stair)throw Error('Escort granted a premature victory');
    pending.mobs.find(m=>m.key==='goblinKing').hp=0;
    pending.cleanup();
    if(!restore(pending.s).stair)throw Error('King victory lost on reload');
  });
  console.log('PASS '+vp+' boss exit waits for the King');
  console.log('PASS '+vp+' goblin returns around supplies from three starting positions');
  console.log('PASS '+vp+' patrol escapes corner barrel');
  console.log('PASS '+vp+' chief escapes side wall from two positions');
  console.log('PASS '+vp+' orc leader passes sentries');
  console.log('PASS '+vp+' warg clears post without looping');
  console.log('PASS '+vp+' drow resumes detour after reload');
  console.log('PASS '+vp+' guide finishes victory pose after reload');
  console.log('PASS '+vp+' second alert preserves the next strike timing');
  console.log('PASS '+vp+' pillar recovery survives reload');
  console.log('PASS '+vp+' solo travel preserves missed spell recovery');
  console.log('PASS '+vp+' awakening delay survives combat reload');
  console.log('PASS '+vp+' former guide finishes in place after switching');
  console.log('PASS '+vp+' stale crossing no longer traps the shaman');
  console.log('PASS '+vp+' shaman passes doorway guard at 144 Hz');
  console.log('PASS '+vp+' wolf reverses stride during pursuit');
  console.log('PASS '+vp+' backstep mesh survives reload');
  console.log('PASS '+vp+' orc pivot stays planted on reload');
  console.log('PASS '+vp+' committed sweep survives reload');
  console.log('PASS '+vp+' restored orc waits then sweeps');
  console.log('PASS '+vp+' saved zero HP awards guardian victory once');
  console.log('PASS '+vp+' ruby guardian victory survives reload');
}

async function checkCompany(p,vp){
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const game=new MacarWorld.Expedition(book);
    for(let i=1;i<=4;i++)game.s.party[i].up=true;
    game.floor.looted.push(1,2,3,4);game.s.scout=1;
    // Keep the entrance party and its ring choice intact. Add a visited
    // lair so the long camp dialog also carries the dawn warning.
    const lair=new MacarWorld.Expedition(book);
    for(let n=2;n<=9;n++){lair.floor.lever=true;lair.travel(n);}
    Object.assign(lair.dragon,{breathsUsed:3,breathDay:game.s.days});
    game.s.floors[9]=lair.floor;
    game.s.party[0].hp=1;
    game.s.bag.rations=1;
    return game.s;
  });
  const companySeed=await p.evaluateOnNewDocument(s=>localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(s)),save);
  if(vp==='phone')await p.setViewport({width:844,height:390,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.reload({waitUntil:'load',timeout:60000});
  await p.removeScriptToEvaluateOnNewDocument(companySeed.identifier);
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  const reminder=await p.$eval('#notice',node=>node.textContent);
  if(!reminder.includes('Mam’s ring')||!reminder.includes(vp==='phone'?'Tap Journal':'Press J'))
    throw Error('Missing ring reminder on entrance reload: '+reminder);
  console.log('PASS '+vp+' journal reminder for undecided ring');
  if(vp==='phone'){
    // Use actual CSS layout after rotation, including labels and bottom insets.
    const clearance=await p.evaluate(()=>{
      const canvas=document.querySelector('#maul'),rig=canvas.getBoundingClientRect();
      const bar=document.querySelector('#actions').getBoundingClientRect();
      if(!rig.width||!bar.height||innerWidth<=innerHeight)throw Error('Missing landscape controls');
      const strike=document.querySelector('#actions [data-cmd="attack"]');
      const button=strike.getBoundingClientRect();
      if(!strike.contains(document.elementFromPoint(button.x+button.width/2,button.y+button.height/2)))
        throw Error('Strike button covered');
      let gap=Infinity;
      // Shaft samples enter and leave behind the controls. Check the full raised stroke
      // and every visible frame of the reduced-motion fade.
      for(const quiet of [false,true])for(let ms=0;ms<=570;ms+=5){
        const pose=MacarMaul.pose({remaining:ms/1000,quiet});
        if(!pose.opacity||pose.drop>0)continue;
        for(const point of pose.grips){
          const bottom=rig.top+(point.y+51)*rig.height/canvas.height;
          gap=Math.min(gap,bar.top-bottom);
        }
      }
      return gap;
    });
    if(!Number.isFinite(clearance)||!(clearance>0))throw Error('Maul intersects action bar: '+clearance);
    console.log('PASS phone landscape maul clearance',clearance);
  }
  const portraits=await p.evaluate(()=>{
    const draw=MacarFigures.draw,create=MacarScore.create;
    const mode=MacarScore.theme;
    MacarScore.theme=g=>window.testBattle?'battle':mode(g);
    window.drawn=new Set();
    MacarFigures.draw=(...args)=>{
      const mesh=draw(...args);
      if(args[0].spirit&&mesh[0].data.length>24)window.drawn.add(args[0].art);
      return mesh;
    };
    MacarScore.create=(ctx,out)=>{
      const analyser=ctx.createAnalyser();
      out.connect(analyser);
      window.sampleSong=()=>{
        const v=new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(v);
        return ctx.state==='running'&&v.some(x=>Math.abs(x)>.002);
      };
      const player=create(ctx,out);
      player.ready.then(ok=>{window.orchestraLoaded=ok;});
      return player;
    };
    return Array.from(document.querySelectorAll('#party button')).filter(b=>b.offsetWidth&&b.offsetHeight).length;
  });
  if(portraits!==5)throw Error('Missing party portraits: '+portraits);
  await p.keyboard.press('x');
  await p.waitForFunction(()=>['pordoom','fendur','orbo','talpor'].every(k=>window.drawn.has(k))&&window.orchestraLoaded&&window.sampleSong?.(),{timeout:20000});
  await p.evaluate(()=>{window.testBattle=true;});
  await W(1200);
  if(!await p.evaluate(()=>window.sampleSong()))throw Error('Silent battle arrangement');
  if(shotDir)await p.screenshot({path:path.join(shotDir,'company-'+vp+'.png')});
  // A save from before the ring decision can still choose in the journal.
  // Use a different input method and reward on each viewport.
  await p.keyboard.press('j');
  const who=vp==='phone'?'kin':'macar';
  const option='#modal button[data-cmd="ring"][data-arg="'+who+'"]';
  await p.waitForSelector(option,{visible:true,timeout:12000});
  await checkDismissedChoice(p,option);
  if(await p.evaluate(()=>JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2')).flags.ring))
    throw Error('Dismissed ring choice persisted');
  await p.keyboard.press('j');
  await p.waitForSelector(option,{visible:true,timeout:12000});
  console.log('PASS '+vp+' dismissed ring choice remains open for later');
  if(vp==='phone'){
    await p.$eval(option,b=>b.scrollIntoView({block:'center'}));
    await p.tap(option);
  }else await p.keyboard.press('2');
  await p.waitForFunction(who=>!document.querySelector('#modal').open&&
    JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2')).flags.ring===who,
    {timeout:12000},who);
  await p.keyboard.press('t');
  await p.waitForFunction(()=>document.querySelector('#modal').open&&
    document.querySelector('#modal blockquote')?.textContent.includes('Pordum'),{timeout:12000});
  const camp=await p.$eval('#modal.camp [data-cmd="rest"]',button=>{
    const modal=button.closest('dialog');
    button.scrollIntoView({block:'center',behavior:'instant'});
    const r=button.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return {text:modal.textContent,overflow:modal.scrollWidth-modal.clientWidth,reachable:button.contains(hit)};
  });
  if(!camp.reachable||camp.overflow>1||!camp.text.includes('0 of 3 breaths')||
     !/Macar · 1 → [0-9]+ HP at dawn/.test(camp.text))throw Error('Camp layout '+JSON.stringify(camp));
  console.log('PASS '+vp+' camp preview and dragon warning with reachable Rest');
  await p.keyboard.press('t');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  console.log('PASS '+vp+' deferred ring choice and camp memory '+who);
  await p.keyboard.press('Escape');
  await p.waitForSelector('#modal[open] [data-cmd="scout"]',{visible:true});
  await p.evaluate(()=>{
    const modal=document.querySelector('#modal');
    const controls=['scout','rally'].map(cmd=>modal.querySelector('[data-cmd="'+cmd+'"]'));
    if(controls.some(b=>!b||b.disabled))throw Error('Missing company action');
    const proto=MacarWorld.Expedition.prototype,command=proto.command;
    const actions=[];
    try{
      proto.command=function(cmd,...args){
        if(cmd==='scout'||cmd==='rally')actions.push(cmd);
        return command.call(this,cmd,...args);
      };
      modal.dispatchEvent(new Event('cancel',{cancelable:true}));
      if(modal.open)throw Error('Company menu did not dismiss');
      for(const button of controls)button.click();
      if(actions.length)throw Error('Dismissed company commands '+actions.join(','));
    }finally{proto.command=command;}
  });
  console.log('PASS '+vp+' cancelled menu preserves guide and formation');
  await p.keyboard.press('Escape');
  await p.waitForSelector('input[data-level="music"]',{visible:true});
  const levels=await p.evaluate(()=>{
    const slider=document.querySelector('input[data-level="music"]');
    slider.value=0;slider.dispatchEvent(new Event('input',{bubbles:true}));
    return JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2.options')).levels;
  });
  if(levels.music!==0||!levels.ambience||!levels.effects)throw Error('Volume channels are coupled');
  await p.waitForFunction(()=>!window.sampleSong(),{timeout:5000});
  // A second Enter must unmute, never send focus back to Resume.
  for(const [selector,key] of [['#modal [data-cmd="sound"]','Enter'],['#modal input[data-level="music"]','v']]){
    await p.focus(selector);
    for(const enabled of [false,true]){
      await p.keyboard.press(key);
      const ok=await p.evaluate((selector,enabled)=>{
        const menu=document.querySelector('#modal');
        const options=JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2.options'));
        return menu.open&&document.activeElement===document.querySelector(selector)&&
          menu.querySelector('[data-cmd="sound"]').textContent.trim()===(enabled?'Sound on':'Sound off')&&
          options.sound===enabled&&options.levels.music===0;
      },selector,enabled);
      if(!ok)throw Error('Lost mixer focus or independent mute with '+key+' on '+selector);
    }
  }
  // Cycle each setting back to its starting value using native keyboard input.
  for(const [cmd,count] of [['style',3],['speed',3],['motion',2],['camera',2]]){
    const selector='#modal [data-cmd="'+cmd+'"]';
    await p.focus(selector);
    const initial=await p.$eval(selector,b=>b.textContent);
    let previous=initial;
    for(let i=0;i<count;i++){
      await p.keyboard.press('Enter');
      const label=await p.evaluate(selector=>{
        const b=document.querySelector(selector);
        if(!document.querySelector('#modal').open||!b||b!==document.activeElement||
            b.getAttribute('aria-label')!==b.textContent)return null;
        return b.textContent;
      },selector);
      if(!label||label===previous)throw Error('Lost focus or unchanged label for '+cmd);
      previous=label;
    }
    if(previous!==initial)throw Error('Setting did not cycle back for '+cmd);
  }
  console.log('PASS '+vp+' settings focus and accessible labels through ten Enter presses');
  console.log('PASS '+vp+' Sound button and V retain mixer focus and volume');
  console.log('PASS '+vp+' four companion meshes, five portraits, orchestral playback and independent mute');
}

// Use the starting camera and real interaction key. Observe the meshes
// submitted by the game, without altering recruitment, position or time.
async function checkOpeningMaul(p){
  const original=p.viewport();
  try{
    await p.setViewport({...original,width:540,height:250,deviceScaleFactor:1});
    await p.evaluate(async()=>{
      await document.fonts.ready;
      const button=document.querySelector('#prompt > .awaken:only-child');
      const hint=document.querySelector('#hint'),actions=document.querySelector('#actions');
      if(!button?.innerText.includes('Pordum')||!hint?.innerText.includes('Left thumb')||
          !hint.checkVisibility({visibilityProperty:true,opacityProperty:true}))
        throw Error('Missing Awaken or movement instructions at 540×250');
      const box=button.getBoundingClientRect(),bar=actions.getBoundingClientRect();
      if(!button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))
        throw Error('Awaken tap target covered at 540×250');
      const text=document.createRange();
      text.selectNodeContents(hint);
      const lines=text.getClientRects();
      if(!lines.length||!bar.height)throw Error('Missing movement text or actions at 540×250');
      for(const line of lines)if(line.top<=box.bottom||line.bottom>=bar.top||line.left<0||line.right>innerWidth)
        throw Error('Movement hint needs space between Awaken and actions at 540×250 '+
          JSON.stringify({buttonBottom:box.bottom,line,actionsTop:bar.top}));
    });
    console.log('PASS movement hint clears Awaken Pordum and actions at 540×250');
    await p.setViewport({...original,width:480,height:270,deviceScaleFactor:1});
    const session=await p.createCDPSession();
    try{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,bottom:34}});
      await p.evaluate(()=>{
        const style=document.documentElement.style,previous=style.webkitTextSizeAdjust;
        try{
          style.webkitTextSizeAdjust='150%';
          const button=document.querySelector('#prompt > .awaken:only-child'),hint=document.querySelector('#hint');
          if(!button?.innerText.includes('Pordum')||!hint?.innerText.includes('Left thumb')||
              !hint.checkVisibility({visibilityProperty:true,opacityProperty:true}))
            throw Error('Missing Awaken or movement hint with landscape cutouts');
          const box=button.getBoundingClientRect(),stick=document.querySelector('#stick').getBoundingClientRect();
          const aim=document.querySelector('#reticle').getBoundingClientRect();
          const bar=document.querySelector('#actions').getBoundingClientRect();
          const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
          const text=document.createRange();
          text.selectNodeContents(hint);
          const lines=[...text.getClientRects()];
          if(!aim.width||!stick.width||!bar.height||!lines.length||overlaps(box,aim)||overlaps(box,stick)||
              lines.some(line=>overlaps(line,box)||overlaps(line,stick)||overlaps(line,bar))||
              !button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))
            throw Error('Crowded Awaken at 480×270 with 150% text '+JSON.stringify({box,aim,stick,bar,lines}));
        }finally{style.webkitTextSizeAdjust=previous;}
      });
    }finally{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
      await session.detach();
    }
    console.log('PASS Awaken clears reticle, stick and movement hint with landscape cutouts at 480×270');
    for(const [width,height] of [[640,320],[844,390]]){
      await p.setViewport({...original,width,height,deviceScaleFactor:1});
      const result=await p.evaluate(async()=>{
        await document.fonts.ready;
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const button=document.querySelector('#prompt [data-cmd="use"]');
        if(!button?.textContent.includes('Pordum'))throw Error('Missing first awakening control');
        const box=button.getBoundingClientRect();
        if(box.height<44||box.left<0||box.right>innerWidth||box.top<0||box.bottom>innerHeight||button.scrollWidth>button.clientWidth+10)
          throw Error('Clipped opening action at '+innerWidth);
        const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
        if(!button.contains(hit))throw Error('Opening Use control covered at '+innerWidth);
        const canvas=document.querySelector('#maul'),rect=canvas.getBoundingClientRect();
        if(!rect.width||!rect.height)throw Error('Missing strike canvas layout');
        const {duration,contact}=MacarMaul.timing;
        // Project pose centres into the real HUD without swinging at a fallen brother.
        const covered=remaining=>{
          const {grips,head}=MacarMaul.pose({remaining});
          return [head,...grips].map(pt=>{
            const x=rect.left+pt.x*rect.width/canvas.width;
            const y=rect.top+pt.y*rect.height/canvas.height;
            return x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom;
          });
        };
        return {width:innerWidth,height:innerHeight,raised:covered(duration-.12),contact:covered(duration-contact)};
      });
      if(result.raised.some(Boolean)||result.contact.some(Boolean))
        throw Error('Opening prompt covers the maul '+JSON.stringify(result));
      console.log('PASS opening Use hit target, overlap [head, upper shaft, lower shaft]',JSON.stringify(result));
    }
  }finally{
    await p.setViewport(original);
  }
}

async function checkBehindAwakening(p,vp){
  const original=p.viewport();
  const sizes=vp==='phone'?[[320,480],[320,568],[320,640],[360,568],[375,600],[375,667],[390,880],[430,932]]:[[1024,768],[1280,900]];
  await p.waitForFunction(()=>!!document.querySelector('#notice:is(.arrival,[hidden])'));
  const withCutout=async(check,top=44)=>{
    const session=await p.createCDPSession();
    try{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{top}});
      await check();
    }finally{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
      await session.detach();
    }
  };
  let toggled=false;
  try{
    if(vp==='phone')await withCutout(async()=>{
      // Round the projected first-person bounds of all four settled bodies outwards.
      for(const [width,top,bottom] of [[360,236,305],[430,229,308]]){
        await p.setViewport({...original,width,height:568});
        await p.evaluate((top,bottom)=>{
          const use=document.querySelector('#game.entrance.touch:not(.behind) #prompt > .awaken:only-child');
          if(!use)throw Error('Missing first-person awakening at '+innerWidth);
          const live=document.querySelector('#notice'),arrival=live.cloneNode(false);
          const style=document.documentElement.style,adjust=style.webkitTextSizeAdjust;
          arrival.className='arrival';arrival.hidden=false;
          arrival.appendChild(document.createElement('span')).textContent=MacarFirst.opening;
          live.replaceWith(arrival);
          try{
            style.webkitTextSizeAdjust='125%';
            const story=arrival.getBoundingClientRect(),button=use.getBoundingClientRect();
            if(!story.height||parseFloat(getComputedStyle(arrival).fontSize)<15||
               story.bottom>top||button.top<bottom||arrival.scrollHeight>arrival.clientHeight+1||
               !use.contains(document.elementFromPoint(button.x+button.width/2,button.y+button.height/2)))
              throw Error('First-person opening crowded at '+innerWidth+'×568: '+story.bottom+' / '+button.top);
            // Turning off Pordum clears the prompt before the story fades.
            const prompt=use.parentElement,empty=prompt.cloneNode(false);
            prompt.replaceWith(empty);
            try{
              const turned=arrival.getBoundingClientRect();
              if(!turned.height||turned.height>story.height||turned.bottom>top||arrival.scrollHeight>arrival.clientHeight+1)
                throw Error('Opening story covers fallen kin after turning at '+innerWidth+'×568: '+turned.bottom);
            }finally{
              empty.replaceWith(prompt);
            }
          }finally{
            style.webkitTextSizeAdjust=adjust;
            arrival.replaceWith(live);
          }
        },top,bottom);
      }
    });
    await p.keyboard.press('o');
    toggled=true;
    const checkSize=async(width,height,topInset=0)=>{
      await p.setViewport({...original,width,height});
      await p.evaluate((checkLargeText,inset)=>{
        const use=document.querySelector('#game.behind #prompt > .awaken:only-child');
        if(!use)throw Error('Missing Behind Macar awakening prompt');
        const rect=use.getBoundingClientRect();
        const reticle=document.querySelector('#reticle').getBoundingClientRect();
        const compass=document.querySelector('#compass').getBoundingClientRect();
        const story=document.querySelector('.touch #notice.arrival')?.getBoundingClientRect();
        // Only the shortest 320px cutout cases place Awaken below the reticle.
        const below=inset===44&&innerWidth===320&&[450,480,481].includes(innerHeight);
        const blocksReticle=below?rect.top<=reticle.bottom:rect.bottom>=reticle.top;
        if(blocksReticle||rect.top<=compass.bottom||story?.bottom>=rect.top||
           !use.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))
          throw Error('Blocked awakening or obscured hero at '+innerWidth+'×'+innerHeight);
        if(checkLargeText){
          const size=innerWidth+'×'+innerHeight+' (top inset '+inset+')';
          // The opening may already have faded. Probe its layout without resetting the timer.
          const live=document.querySelector('#notice'),arrival=live.cloneNode(false);
          const style=document.documentElement.style,adjust=style.webkitTextSizeAdjust;
          const hp=document.querySelector('.captain .bio small'),startingHP=hp.textContent;
          arrival.className='arrival';arrival.hidden=false;
          arrival.appendChild(document.createElement('span')).textContent=MacarFirst.opening;
          live.replaceWith(arrival);
          try{
            style.webkitTextSizeAdjust='125%';
            // Measure individual lines of text so empty space in the header or HP row is ignored.
            const range=document.createRange();
            const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
            const tools=[...document.querySelectorAll('#tools button')];
            const marks=[...document.querySelectorAll('#compass .scale span,#compass i')];
            if(tools.length!==4||marks.length<2)throw Error('Missing opening tools or compass marks');
            const obstacles=[...tools,...marks].map(el=>el.getBoundingClientRect());
            for(const tool of tools){
              const r=tool.getBoundingClientRect();
              if(!tool.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
                throw Error('Obstructed '+tool.dataset.cmd+' at 125% text size');
            }
            const floor=document.querySelector('#place small'),room=document.querySelector('#place h1');
            const checkHeader=()=>{
              for(const label of [floor,room]){
                range.selectNodeContents(label);
                const lines=[...range.getClientRects()];
                if(!lines.length||label.scrollWidth>label.clientWidth+1||
                   lines.some(line=>!line.width||!line.height||line.left<0||line.right>innerWidth||line.top<0||
                     obstacles.some(r=>overlaps(line,r))))
                  throw Error('Crowded header at 125% text size for '+label.textContent+' on '+size);
              }
            };
            checkHeader();
            if(innerHeight<568){
              const bearing=document.querySelector('#compass .bearing').getBoundingClientRect();
              const storyBox=arrival.getBoundingClientRect(),button=use.getBoundingClientRect();
              if(document.querySelector('#place').getBoundingClientRect().top<inset)
                throw Error('Header inside display cutout on '+size);
              if(storyBox.bottom>=button.top||
                 !use.contains(document.elementFromPoint(button.x+button.width/2,button.y+button.height/2)))
                throw Error('Obstructed Awaken at 125% text size on '+size+
                  ', story ends at '+storyBox.bottom+', button starts at '+button.top);
              if(parseFloat(getComputedStyle(room).fontSize)<20||!bearing.height||!storyBox.height||
                 bearing.bottom>=storyBox.top)
                throw Error('Expected enlarged room and clear compass above opening story on '+size);
              // Check the compact header with a save warning and a long room name.
              const originalFloor=floor.textContent,originalRoom=room.textContent;
              try{
                floor.textContent='Autosave paused \u00a0 · \u00a0 II';
                room.textContent='North East Goblins';
                checkHeader();
              }finally{
                floor.textContent=originalFloor;
                room.textContent=originalRoom;
              }
              return;
            }
            const caption=arrival.getBoundingClientRect(),button=use.getBoundingClientRect();
            if(!caption.height||!arrival.textContent||parseFloat(getComputedStyle(arrival).fontSize)<15||
               parseFloat(getComputedStyle(use).fontSize)<20)
              throw Error('Expected visible opening story and Awaken at 125% text size');
            if(caption.bottom>=button.top||button.bottom>=reticle.top)
              throw Error('Crowded enlarged arrival story at '+size+' ends at '+caption.bottom+', Awaken starts at '+button.top);
            if(!use.contains(document.elementFromPoint(button.x+button.width/2,button.y+button.height/2)))
              throw Error('Obstructed Awaken at 125% text size on '+size);
            if(innerWidth>=360&&innerWidth<=430&&innerHeight>=568&&innerHeight<640){
              arrival.className='';
              for(const message of [
                'Two quick knocks. One slow. Only stone answers. Turn back and awaken Pordum.',
                'Autosave paused because another tab changed this save. Reload to use that progress or save a checkpoint to keep this session.'
              ]){
                arrival.firstElementChild.textContent=message;
                const notice=arrival.getBoundingClientRect(),action=use.getBoundingClientRect();
                if(!notice.height||notice.bottom>=action.top||arrival.scrollHeight>arrival.clientHeight+1||
                   !use.contains(document.elementFromPoint(action.x+action.width/2,action.y+action.height/2)))
                  throw Error('Notice crowded against Awaken on '+size+' '+message);
              }
              arrival.className='arrival';
              arrival.firstElementChild.textContent=MacarFirst.opening;
            }
            for(const value of [startingHP,'108 / 108','116 / 116']){
              hp.textContent=value;
              range.selectNodeContents(hp);
              const text=range.getBoundingClientRect();
              const stamina=document.querySelector('#party .breath').getBoundingClientRect();
              const pips=[...document.querySelectorAll('.captain .pips i')].map(el=>el.getBoundingClientRect());
              if(!text.width||range.getClientRects().length!==1||!stamina.width||!stamina.height||text.bottom>=stamina.top||
                 pips.length!==3||pips.some(r=>!r.width||!r.height||overlaps(r,text)||overlaps(r,stamina)))
                throw Error('Crowded exploration resources at 125% text size for '+value+' HP on '+size);
              if(innerWidth>=360&&innerWidth<=430&&innerHeight<640){
                const awaken=use.getBoundingClientRect();
                if([text,stamina,...pips].some(r=>overlaps(r,awaken)))
                  throw Error('Awaken overlaps resources at 125% text size for '+value+' HP on '+size);
              }
            }
          }finally{
            hp.textContent=startingHP;
            style.webkitTextSizeAdjust=adjust;
            arrival.replaceWith(live);
          }
        }
      },vp==='phone',topInset);
    };
    for(const [width,height] of sizes)await checkSize(width,height);
    if(vp==='phone')await withCutout(async()=>{
      for(const height of [450,480,481])await checkSize(320,height,44);
      for(const [width,height] of [[360,568],[375,600],[430,639]])await checkSize(width,height,44);
    });
    if(vp==='phone')await withCutout(()=>checkSize(360,568,59),59);
  }finally{
    await p.setViewport(original);
    if(toggled)await p.keyboard.press('o');
  }
  console.log('PASS '+vp+' Behind Macar awakening clears reticle and compass');
}

function useSoftwareRenderer(){
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...rest){
    return type==='webgl'?null:get.call(this,type,...rest);
  };
}

// Boot without a fallback save. The occupied recovery slot keeps autosave paused.
async function checkPausedAwakening(base,browser){
  const ctx=await browser.createBrowserContext();
  try{
    const p=await ctx.newPage(),id='legendofmacar.underworld.book1.v2';
    const sizes=[[480,280,{right:44,bottom:34}],[460,256,{left:59,right:59,bottom:34},'150%'],[480,320],[640,320],
      [640,349,{right:59,bottom:34}],[640,350,{right:59,bottom:34}],
      [320,450,{top:44,bottom:34}],[320,480],[320,480,{top:44}]];
    const viewport=(width,height)=>({...VP.phone,width,height,deviceScaleFactor:1});
    await p.setViewport(viewport(...sizes[0]));
    await p.evaluateOnNewDocument(useSoftwareRenderer);
    await p.evaluateOnNewDocument(key=>{
      localStorage.setItem(key,'broken');
      localStorage.setItem(key+'.recovery','older');
      localStorage.setItem(key+'.options',JSON.stringify({behindMacar:true}));
    },id);
    const session=await p.createCDPSession();
    await p.goto(base+'/first-person.html',{waitUntil:'domcontentloaded',timeout:60000});
    await p.waitForFunction(()=>document.querySelector('#loading')?.hidden,{timeout:60000});
    for(const [width,height,insets={},adjust='125%'] of sizes){
      if(p.viewport().width!==width||p.viewport().height!==height)await p.setViewport(viewport(width,height));
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets});
      await p.evaluate((inset,adjust)=>{
        document.documentElement.style.webkitTextSizeAdjust=adjust;
        const warning=document.querySelector('#game.touch.behind #notice');
        const use=document.querySelector('#prompt > .awaken:only-child');
        if(!warning?.innerText.includes('Autosave is paused')||!warning.innerText.includes('Save a checkpoint')||!use)
          throw Error('Expected paused autosave advice alongside Awaken');
        const box=warning.getBoundingClientRect(),button=use.getBoundingClientRect();
        const bearing=document.querySelector('#compass .bearing').getBoundingClientRect();
        const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
        const blocked=innerWidth>innerHeight?overlaps(box,bearing)||overlaps(box,button):
          box.top<=bearing.bottom||box.bottom>=button.top;
        if(!box.height||box.left<0||box.right>innerWidth-(inset.right||0)||
           box.top<(inset.top||0)||box.bottom>innerHeight-(inset.bottom||0)||
           warning.scrollWidth>warning.clientWidth+1||warning.scrollHeight>warning.clientHeight+1||blocked||
           !use.contains(document.elementFromPoint(button.x+button.width/2,button.y+button.height/2)))
          throw Error('Obstructed recovery warning or Awaken at '+innerWidth+'×'+innerHeight+
            ' with '+adjust+' text and insets '+JSON.stringify(inset)+' (warning ends at '+box.bottom+', button starts at '+button.top+')');
        const hint=document.querySelector('#hint'),actions=document.querySelector('#actions').getBoundingClientRect();
        if(hint?.innerText&&hint.checkVisibility({visibilityProperty:true})){
          const text=document.createRange();
          text.selectNodeContents(hint);
          for(const line of text.getClientRects())if(overlaps(line,actions))
            throw Error('Movement hint overlaps actions at '+innerWidth+'×'+innerHeight+
              ' (text ends at '+line.bottom+', actions start at '+actions.top+')');
        }
      },insets,adjust);
    }
    await p.tap('#prompt > .awaken');
    await p.waitForFunction(()=>document.querySelectorAll('#party .member.fallen').length===3);
    if(!await p.evaluate(key=>localStorage.getItem(key)==='broken'&&localStorage.getItem(key+'.recovery')==='older',id))
      throw Error('Awakening overwrote a protected save');
    console.log('PASS paused autosave warning and movement hint at 480×280, 480×320, 640×320, 640×349, 640×350, 320×450 and 320×480 with 125% text and 460×256 at 150%');
    await checkLandscapeStick(p,session);
    const headers=[
      [480,280],[480,350],[540,280],[540,350],[639,280],[639,350],[540,280,{right:59}],
      [640,280],[640,350,{right:59}],[740,350],[840,350]
    ];
    for(const [width,height,cutout={left:59}] of headers){
      await p.setViewport(viewport(width,height));
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{...cutout,bottom:34}});
      await p.evaluate(inset=>{
        const size=innerWidth+'×'+innerHeight+' with 125% text and cutout '+JSON.stringify(inset);
        const floor=document.querySelector('#place small'),room=document.querySelector('#place h1');
        const diamond=document.querySelector('#compass b'),map=document.querySelector('#tools [data-cmd="map"]');
        const oldFloor=floor.textContent,oldRoom=room.textContent,oldLeft=diamond.style.left;
        const style=document.documentElement.style,adjust=style.webkitTextSizeAdjust;
        try{
          style.webkitTextSizeAdjust='125%';
          floor.textContent='Autosave paused \u00a0 · \u00a0 VIII';
          room.textContent='The Broken Watch';
          const quest=document.querySelector('#quest').getBoundingClientRect();
          const marks=[...document.querySelectorAll('#compass .scale span,#compass i')].map(el=>el.getBoundingClientRect());
          // Wider phones retain the larger 14px / 17px room type before enlargement.
          const minTitle=innerWidth>=640?(innerHeight<350?17:21):(innerHeight<350?16:17);
          if(!quest.height||marks.length<2||parseFloat(getComputedStyle(room).fontSize)<minTitle)
            throw Error('Expected visible objective, compass and enlarged landscape title at '+size);
          // The guide diamond clamps to either end as Macar turns.
          for(const left of ['1.5%','98.5%']){
            diamond.style.left=left;
            const mark=diamond.getBoundingClientRect();
            if(!mark.width||mark.right>=map.getBoundingClientRect().left)
              throw Error('Landscape compass diamond missing or touching Map at '+size+' ('+left+')');
            marks.push(mark);
          }
          const range=document.createRange();
          for(const label of [floor,room]){
            range.selectNodeContents(label);
            const lines=[...range.getClientRects()];
            if(!lines.length||label.scrollWidth>label.clientWidth+1||
               lines.some(line=>!line.width||line.left<(inset.left||0)||line.top<0||line.bottom>quest.top||
                 marks.some(m=>line.left<m.right&&line.right>m.left&&line.top<m.bottom&&line.bottom>m.top)))
              throw Error('Crowded landscape header at '+size+': '+label.textContent);
          }
        }finally{
          floor.textContent=oldFloor;
          room.textContent=oldRoom;
          diamond.style.left=oldLeft;
          style.webkitTextSizeAdjust=adjust;
        }
      },cutout);
    }
    console.log('PASS landscape room and compass from 480 to 840px wide with 125% text and 59px cutouts on either side');
  }finally{await ctx.close();}
}

// Start fresh in the disposable recovery tab so steering and Strike cannot
// affect the recruitment test or the campaign playthrough.
async function checkLandscapeStick(p,session){
  async function openEntrance(width,height){
    await p.setViewport({...VP.phone,width,height,deviceScaleFactor:1});
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{right:width===480?44:0,bottom:34}});
    await p.reload({waitUntil:'domcontentloaded',timeout:60000});
    await p.waitForSelector('#game.touch #prompt .awaken',{visible:true,timeout:60000});
    await p.$eval('#prompt > .awaken:only-child',button=>{
      // At normal text size, raising the button above its original line
      // hides the descending maul earlier on taller landscape phones.
      if(innerHeight>=350&&button.getBoundingClientRect().top<innerHeight*.59-1)
        throw Error('Awaken enters the maul path at '+innerWidth+'×'+innerHeight);
      document.documentElement.style.webkitTextSizeAdjust='125%';
    });
  }
  // A drag starting inside the upper right of the stick used to wake Pordum on release.
  const allFallen=()=>document.querySelectorAll('#party .member.fallen').length===4&&
    !document.querySelector('#modal[open]');
  const drags=[[480,350,100,244,100,212],[480,375,100,262,100,230],[540,350,115,242,139,222]];
  for(const [width,height,x,y,endX,endY] of drags){
    const size=width+'×'+height;
    await openEntrance(width,height);
    if(!await p.evaluate(allFallen)||!await p.$eval('#prompt .awaken',el=>el.innerText.includes('Pordum')))
      throw Error('Missing Pordum prompt before steering');
    const inside=await p.$eval('#stick',(stick,x,y)=>{
      const r=stick.getBoundingClientRect();
      return Math.hypot(x-r.x-r.width/2,y-r.y-r.height/2)<r.width/2;
    },x,y);
    if(!inside)throw Error('Steering contact outside the stick at '+size);
    const thumb=await p.touchscreen.touchStart(x,y);
    let active;
    try{
      await thumb.move(endX,endY);
      active=!!await p.$('#stick.active');
      if(active)await p.waitForFunction(diagonal=>{
        const dot=document.querySelector('#stick.active span');
        if(!dot)return false;
        const move=new DOMMatrix(getComputedStyle(dot).transform);
        return move.f<0&&(!diagonal||move.e>0);
      },{timeout:3000},endX>x);
    }finally{await thumb.end();}
    if(!await p.evaluate(allFallen))throw Error('Steering triggered Awaken at '+size);
    if(!active)throw Error('Awaken intercepted steering at '+size);
    // A slow browser can keep steering past Pordum while reporting the
    // stick state. Start the deliberate tap at the same entrance every time.
    await openEntrance(width,height);
    await p.tap('#prompt > .awaken');
    await p.waitForFunction(()=>document.querySelectorAll('#party .member.fallen').length===3&&
      document.querySelector('#party .member:not(.fallen)[aria-label^="Pordum"]'),{timeout:5000});
    if(width===480&&height===350){
      // Before Fendur comes within reach, Pordum’s guide must leave the party and stick usable.
      await p.waitForSelector('#modal.speech[open]',{timeout:20000});
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,bottom:34}});
      await p.tap('#modal.speech button.primary[data-cmd="close"]');
      await p.waitForSelector('#hint .directions',{visible:true,timeout:5000});
      await p.$eval('#hint .directions',button=>{
        const r=button.getBoundingClientRect();
        if(document.querySelector('#prompt .awaken')||!button.innerText.includes('Split stone')||
           !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error('Expected reachable directions before approaching Fendur');
        for(const selector of ['#party','.breath','#stick','#actions']){
          const box=document.querySelector(selector).getBoundingClientRect();
          if(r.left<box.right&&r.right>box.left&&r.top<box.bottom&&r.bottom>box.top)
            throw Error('Split stone guide covers '+selector+' at 480×350');
        }
      });
      // A guide over the center swallows look drags. Even its last pixel
      // can dismiss the guide instead of striking at the top of a button.
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,bottom:34}});
      for(const [w,h] of [[460,350],[540,350],[896,414]]){
        await p.setViewport({...VP.phone,width:w,height:h,deviceScaleFactor:1});
        await p.$eval('#hint .directions',guide=>{
          document.documentElement.style.webkitTextSizeAdjust='150%';
          const r=guide.getBoundingClientRect();
          const aim=document.querySelector('#reticle').getBoundingClientRect();
          if(!r.width||!r.height||r.right>innerWidth-59||r.top<0||
             (r.left<aim.right&&r.right>aim.left&&r.top<aim.bottom&&r.bottom>aim.top))
            throw Error('Timed guide obscures aim or leaves the safe area at '+innerWidth);
          for(const action of document.querySelectorAll('#actions button')){
            const a=action.getBoundingClientRect();
            if(a.width&&guide.contains(document.elementFromPoint(a.left+a.width/2,a.top+.5)))
              throw Error('Timed guide intercepts '+action.innerText+' at '+innerWidth);
          }
        });
      }
      // A drag beginning near the upper right of the stick must not read a crystal.
      await p.setViewport({...VP.phone,width:460,height:350,deviceScaleFactor:1});
      await p.evaluate(()=>{
        document.querySelector('#hint').textContent='Left thumb to move · Drag to look';
        const prompt=document.querySelector('#prompt');
        prompt.innerHTML='<button class="interact opening-stone" data-cmd="use"><kbd>E</kbd>Sound the stone</button>';
        const button=prompt.firstElementChild,r=button.getBoundingClientRect();
        const stick=document.querySelector('#stick').getBoundingClientRect();
        const tip=document.createRange();
        tip.selectNodeContents(document.querySelector('#hint'));
        if(r.bottom>tip.getBoundingClientRect().top)throw Error('Crystal prompt covers movement tip');
        if(!stick.width||r.left<stick.right||r.right>innerWidth-59||r.height<44||
           !button.contains(document.elementFromPoint(r.left+r.width*.15,r.top+r.height/2)))
          throw Error('Crystal prompt crowds steering at 460×350');
      });
      // On a short phone the last row of Search tools used to activate
      // Guard or Power. Check both edges before reloading the entrance.
      await p.setViewport({...VP.phone,width:460,height:250,deviceScaleFactor:1});
      await p.evaluate(()=>{
        document.querySelector('#hint').replaceChildren();
        const prompt=document.querySelector('#prompt');
        prompt.innerHTML='<button class="interact tool-search" data-cmd="use"><kbd>E</kbd>Search tools</button>';
        const button=prompt.firstElementChild,r=button.getBoundingClientRect();
        const row=document.querySelector('#actions').getBoundingClientRect();
        if(r.bottom>row.top||r.left<innerWidth/2||r.right>innerWidth-59||r.top<0||r.height<44)
          throw Error('Search tools outside its safe area at 460×250');
        for(const x of [r.left+r.width/3,r.right-r.width/3]){
          if(!button.contains(document.elementFromPoint(x,r.bottom-1)))
            throw Error('Action intercepts Search tools at 460×250');
        }
      });
    }
    if(width===540){
      // Move within reach of Fendur before closing Pordum’s speech so
      // his real Awaken button and the timed directions appear together.
      await p.waitForSelector('#modal.speech[open]',{timeout:20000});
      await p.evaluate(()=>{
        const proto=MacarWorld.Expedition.prototype,nearby=proto.nearby;
        proto.nearby=function(...args){
          proto.nearby=nearby;
          window.guideGame=this;
          const fendur=this.items.find(item=>item.act==='fendur');
          Object.assign(this.p,{x:fendur.x,y:fendur.y+2,yaw:0});
          return nearby.apply(this,args);
        };
      });
      await p.tap('#modal.speech button.primary[data-cmd="close"]');
      await p.waitForFunction(()=>document.querySelector('#hint .directions')?.innerText.includes('Split stone')&&
        document.querySelector('#prompt .awaken')?.innerText.includes('Fendur'),{timeout:5000});
      await p.setViewport({...VP.phone,width:460,height:250,deviceScaleFactor:1});
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,bottom:34}});
      const checkGuide=()=>p.evaluate(()=>{
        const style=document.documentElement.style,previous=style.webkitTextSizeAdjust;
        try{
          style.webkitTextSizeAdjust='150%';
          const guide=document.querySelector('#hint .directions'),wake=document.querySelector('#prompt .awaken');
          const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
          const obstacles=['#party','.breath','#stick','#actions','#reticle','.bearing','#tools'].map(s=>document.querySelector(s).getBoundingClientRect());
          if(!guide?.innerText.includes('Split stone')||!wake?.innerText.includes('Fendur')||
             overlaps(guide.getBoundingClientRect(),wake.getBoundingClientRect()))
            throw Error('Missing or overlapping directions and Awaken Fendur at 460×250');
          for(const button of [guide,wake]){
            const r=button.getBoundingClientRect();
            if(r.left<59||r.right>innerWidth-59||r.top<0||r.bottom>innerHeight-34||
               button.scrollHeight>button.clientHeight+1||button.scrollWidth>button.clientWidth+1||
               obstacles.some(box=>overlaps(r,box))||!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
              throw Error('Obstructed '+button.innerText+' at 460×250 with 150% text '+JSON.stringify({r,obstacles}));
          }
        }finally{style.webkitTextSizeAdjust=previous;}
      });
      await checkGuide();
      // Froren’s Workshop is the long destination offered by the entrance candle.
      await p.evaluate(()=>{window.guideGame.command('pin',6);});
      await p.waitForFunction(()=>document.querySelector('#hint .directions')?.innerText.includes('map pin')&&
        document.querySelector('#compass .bearing')?.innerText.includes('Froren’s Workshop'),{timeout:5000});
      await checkGuide();
      const destination=await p.evaluate(()=>{
        const game=window.guideGame;
        delete window.guideGame;
        game.command('pin',6);
        return game.guide.name;
      });
      await p.waitForFunction(name=>document.querySelector('#hint .directions')?.innerText.includes('Follow the compass diamond next.')&&
        document.querySelector('#compass .bearing')?.innerText.includes(name),{timeout:5000},destination);
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34}});
      // Return to 350px for the original first-tap recruitment check.
      for(const h of [280,350]){
        await p.setViewport({...VP.phone,width,height:h,deviceScaleFactor:1});
        await p.evaluate(()=>{
          const guide=document.querySelector('#hint .directions').getBoundingClientRect();
          for(const selector of ['#prompt .awaken','#party']){
            const box=document.querySelector(selector).getBoundingClientRect();
            if(guide.left<box.right&&guide.right>box.left&&guide.top<box.bottom&&guide.bottom>box.top)
              throw Error('Split stone guide overlaps '+selector+' at 540×'+innerHeight);
          }
          for(const selector of ['#hint .directions','#prompt .awaken']){
            const button=document.querySelector(selector),r=button.getBoundingClientRect();
            if(!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
              throw Error('Unreachable '+selector+' with Split stone and Awaken Fendur at 540×'+innerHeight);
          }
        });
      }
      await p.tap('#prompt .awaken');
      await p.waitForFunction(()=>document.querySelector('#party .member:not(.fallen)[aria-label^="Fendur"]'),{timeout:5000});
      console.log('PASS Split stone directions leave Awaken Fendur reachable at 540×350');
    }
  }
  console.log('PASS native stick drag leaves Pordum fallen until a deliberate tap at 480×350, 480×375 and 540×350');
  await openEntrance(480,280);
  await p.evaluate(()=>{
    const r=document.querySelector('#stick').getBoundingClientRect();
    if(Math.hypot(108-r.x-r.width/2,196-r.y-r.height/2)>=r.width/2)
      throw Error('The original edge contact is no longer inside the stick');
  });
  // Chrome can snap to Strike even when elementFromPoint returns the game.
  for(const [x,y] of [[108,196],[106,188],[109,204],[107,213],[103,220]]){
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    try{
      if(!await p.$('#stick.active'))throw Error('Stick missed native touch at '+x+','+y);
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-32}]});
      await p.waitForFunction(()=>document.querySelector('#stick.active span')?.style.transform,{timeout:3000});
    }finally{
      await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    }
  }
  if(!await p.$('#energy[aria-valuenow="100"]'))throw Error('Steering spent stamina');
  await p.tap('#actions [data-cmd="attack"]');
  await p.waitForFunction(()=>Number(document.querySelector('#energy').getAttribute('aria-valuenow'))===
    100-MacarWorld.strikeCost,{timeout:3000});
  console.log('PASS native stick edge steers and Strike spends stamina at 480×280 with 125% text');
}

async function checkFirstAwakening(p,vp){
  await p.waitForFunction(()=>document.querySelector('#compass[role="img"]')?.ariaLabel?.includes('Pordum,'),
    {timeout:5000});
  console.log('PASS '+vp+' compass names Pordum');
  if(vp==='phone')await checkOpeningMaul(p);
  await checkBehindAwakening(p,vp);
  await p.evaluate(()=>{
    if(document.querySelectorAll('#party .member.fallen').length!==4)throw Error('Expected four fallen brothers');
    const draw=MacarFigures.draw;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const probe=window.firstRise={draw,body:false,early:false,late:false,reduced,upright:false};
    MacarFigures.draw=(...args)=>{
      const mesh=draw(...args);
      const [actor,,time,quiet]=args;
      if(actor.art==='pordoom'&&mesh[0]?.data.length>24){
        const {fall}=MacarFigures.pose(actor,time,quiet);
        if(!actor.spirit&&fall===1)probe.body=true;
        if(actor.spirit&&actor.risingAt!=null){
          if(quiet&&fall===0)probe.upright=true;
          if(!quiet&&fall>.65)probe.early=true;
          if(fall<.35&&probe.early)probe.late=true;
        }
      }
      return mesh;
    };
  });
  try{
    await p.waitForFunction(()=>window.firstRise.body,{timeout:15000});
    if(vp==='laptop'){
      const original=p.viewport();
      try{
        await p.setViewport({...original,width:1024,height:576});
        await p.evaluate(()=>{
          const use=document.querySelector('#prompt > [data-cmd="use"]');
          const r=use.getBoundingClientRect(),compass=document.querySelector('#compass').getBoundingClientRect();
          if(r.top<=compass.bottom||r.bottom>=innerHeight/2||
             !use.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
            throw Error('Awakening prompt obstructed or in the swing path at 1024×576');
        });
      }finally{await p.setViewport(original);}
    }
    await p.keyboard.press('e');
    await p.waitForSelector('#modal.speech[open]',{timeout:20000});
    const result=await p.evaluate(()=>{
      const {early,late,reduced,upright}=window.firstRise;
      const saved=JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2'));
      return {early,late,reduced,upright,roster:saved.party.map(h=>h.up),fallen:document.querySelectorAll('#party .member.fallen').length};
    });
    const appeared=result.reduced?result.upright&&!result.early:result.early&&result.late;
    if(!appeared||result.fallen!==3||result.roster.join()!=='true,true,false,false,false')
      throw Error('Unexpected first awakening '+JSON.stringify(result));
    const reply='#modal.speech button.primary[data-cmd="close"]';
    const label=await p.$eval(reply,b=>b.textContent.trim());
    if(label.endsWith(' · E')!==(vp==='laptop'))throw Error('Unexpected awakening shortcut '+label);
    if(vp==='phone')await p.tap(reply);
    else await p.keyboard.press('e');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    const guide='#hint button[data-cmd="dismissGuide"]';
    await p.waitForSelector(guide,{visible:true,timeout:5000});
    const layout=await p.$eval(guide,b=>{
      const r=b.getBoundingClientRect();
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight,
        overflow:b.scrollWidth-b.clientWidth,reachable:b.contains(hit),copy:b.innerText};
    });
    if(layout.left< -1||layout.right>layout.width+1||layout.top<0||layout.bottom>layout.height+1||
       layout.overflow>1||!layout.reachable||!layout.copy.includes('Split stone'))
      throw Error('Awakening directions clipped or obstructed '+JSON.stringify(layout));
    if(vp==='phone'){
      try{
        for(const [width,height] of [[320,481],[320,568],[480,480],[800,600]]){
          await p.setViewport({...VP.phone,width,height,deviceScaleFactor:1});
          const clearance=await p.$eval(guide,b=>{
            const stick=document.querySelector('#stick').getBoundingClientRect();
            const box=b.getBoundingClientRect();
            const actions=document.querySelector("#actions").getBoundingClientRect();
            return {actionsGap:actions.top-box.bottom,gap:box.left-stick.right,right:innerWidth-box.right,overflow:b.scrollWidth-b.clientWidth};
          });
          if(clearance.actionsGap<0||clearance.gap<0||clearance.right<0||clearance.overflow>1)
            throw Error('Guide obstructs movement '+JSON.stringify({width,height,...clearance}));
          console.log('PASS awakening guide clears joystick',JSON.stringify({width,height,...clearance}));
        }
      }finally{await p.setViewport(VP.phone);}
    }
    if(vp==='phone'){
      const center=selector=>p.$eval(selector,el=>{
        const r=el.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2};
      });
      const stick=await center('#stick');
      const thumb=await p.touchscreen.touchStart(stick.x,stick.y);
      try{
        const point=await center(guide);
        const finger=await p.touchscreen.touchStart(point.x,point.y);
        await finger.end();
        await p.waitForSelector(guide,{hidden:true,timeout:5000});
        console.log('PASS second finger dismisses awakening directions');
      }finally{await thumb.end();}
    }else await p.click(guide);
    await p.waitForSelector(guide,{hidden:true,timeout:5000});
    console.log('PASS '+vp+' awakening directions fit and dismiss on first activation');
    console.log('PASS '+vp+' four fallen portraits, grounded Pordum, rising spirit and saved recruitment');
  }finally{
    await p.evaluate(()=>{MacarFigures.draw=window.firstRise.draw;delete window.firstRise;});
  }
}

// Finish recruiting from Pordum's actual save. Use deterministic movement
// and aim, but send E and X through Chrome's keyboard input.
async function checkPackCraft(p,vp){
  const meter=await p.$eval('#energy[role="meter"]',fill=>{
    const bar=fill.parentElement;
    const marks=['::before','::after'].map(pseudo=>{
      const style=getComputedStyle(bar,pseudo);
      return style.content==='none'?0:parseFloat(style.left)/bar.clientWidth;
    });
    return {marks,value:fill.getAttribute('aria-valuenow'),width:fill.style.width};
  });
  if(!meter.value||meter.width!==meter.value+'%'||
     !meter.marks.every((v,i)=>Math.abs(v-[.09,.22][i])<.01))
    throw Error('Stamina meter '+JSON.stringify(meter));
  console.log('PASS '+vp+' stamina meter and action thresholds');
  const activate=selector=>vp==='phone'?p.tap(selector):p.click(selector);
  const id='legendofmacar.underworld.book1.v2';
  await p.keyboard.press('i');
  const bag=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).bag,id);
  const before=await bag();
  await activate('#modal.pack[open] [data-cmd="forge"]');
  const recipe='#modal.forge[open] [data-cmd="craft"][data-arg="healing_potion"]:enabled';
  await checkDismissedChoice(p,recipe);
  const dismissed=await bag();
  if(['barley','resin','potion'].some(key=>dismissed[key]!==before[key]))
    throw Error('Dismissed recipe changed saved inventory');
  console.log('PASS '+vp+' dismissed recipe preserves ingredients');
  await p.keyboard.press('i');
  await activate('#modal.pack[open] [data-cmd="forge"]');
  await activate(recipe);
  await activate('#modal.forge[open] [data-cmd="pack"]');
  await p.waitForFunction(count=>document.querySelector('#modal.pack[open]')?.textContent.includes(count+' potions'),
    {timeout:5000},before.potion+1);
  const after=await bag();
  if(after.potion!==before.potion+1||after.barley!==before.barley-1||after.resin!==before.resin-1)
    throw Error('Unexpected saved potion or ingredient count');
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  console.log('PASS '+vp+' pack crafting round trip and saved ingredients');
}

async function checkTouchTraining(p){
  const original=p.viewport();
  const level=await p.evaluate(()=>{
    const g=window.recruitment.game;
    const previous=g.s.lv;
    g.s.lv=10;
    return previous;
  });
  try{
    await p.setViewport({...original,width:320,height:568,deviceScaleFactor:1});
    const selector='#quest .talent';
    await p.waitForSelector(selector,{visible:true,timeout:8000});
    const layout=await p.$eval(selector,b=>{
      const rect=b.getBoundingClientRect();
      const party=document.querySelector('#party').getBoundingClientRect();
      const stick=document.querySelector('#stick').getBoundingClientRect();
      return {members:document.querySelectorAll('#party .member:not(.fallen)').length,
        above:party.top-rect.bottom,below:stick.top-party.bottom,
        reachable:b.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2))};
    });
    if(layout.members!==5||layout.above<0||layout.below<0||!layout.reachable)
      throw Error('Narrow talent control or party obstructed '+JSON.stringify(layout));
    await p.tap(selector);
    await p.waitForSelector('#modal[open].hero [data-cmd="train"][data-arg="vigor"]:not(:disabled)',{timeout:5000});
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    console.log('PASS narrow phone talent tap with five portraits '+JSON.stringify(layout));
    async function checkLandscape(width,height,inset=0){
      await p.setViewport({...original,width,height,deviceScaleFactor:1});
      const landscape=await p.$eval(selector,(talent,inset)=>{
        const quest=document.querySelector('#quest').getBoundingClientRect();
        if(quest.top<document.querySelector("#place").getBoundingClientRect().bottom||quest.left<inset||quest.right>innerWidth)
          throw Error('Landscape objective outside safe area '+JSON.stringify({quest,inset}));
        const captain=document.querySelector('#party .captain');
        const points=window.recruitment.game.points;
        if(!points||talent.textContent!=='+ '+points+' talent points · Tap to train')
          throw Error('Missing landscape training prompt '+talent.textContent);
        const a=talent.getBoundingClientRect(),b=captain.getBoundingClientRect();
        // At higher levels the current and maximum HP both reach three digits.
        const hp=captain.querySelector('.bio small'),saved=hp.textContent;
        try{
          hp.textContent='106 / 106';
          const range=document.createRange();
          range.selectNodeContents(hp);
          if(range.getClientRects().length!==1||
             range.getBoundingClientRect().right>=captain.querySelector('.pips i').getBoundingClientRect().left)
            throw Error('Focus overlaps health at '+innerWidth);
        }finally{hp.textContent=saved;}
        const members=document.querySelectorAll('#party .member:not(.fallen):not(.down)');
        if(members.length!==5)throw Error('Expected five living party members');
        for(const button of [talent,...members]){
          const r=button.getBoundingClientRect();
          if(!r.width||!r.height||r.top<0||r.bottom>innerHeight||r.left<inset||r.right>innerWidth||
             document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')!==button)
            throw Error('Inaccessible landscape control '+button.getAttribute('aria-label'));
        }
        if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)
          throw Error('Training overlaps Macar '+JSON.stringify({a,b}));
        const stick=document.querySelector('#stick').getBoundingClientRect();
        const stamina=document.querySelector('#party .breath').getBoundingClientRect();
        const party=document.querySelector('#party').getBoundingClientRect();
        if(stick.left<inset)throw Error('Joystick inside display cutout');
        if(stick.right>document.querySelector('#actions [data-cmd=attack]').getBoundingClientRect().left)
          throw Error('Joystick overlaps Strike at '+innerWidth);
        if(!stick.width||!stamina.height||Math.max(party.bottom,stamina.bottom)>stick.top)
          throw Error('Party crowds joystick '+JSON.stringify({party,stamina,stick}));
        return {width:innerWidth,height:innerHeight,inset,quest:quest.toJSON(),talent:a.toJSON(),captain:b.toJSON()};
      },inset);
      console.log('PASS landscape talent and five party controls are reachable '+JSON.stringify(landscape));
    }
    for(const [width,height] of [[640,360],[460,270],[480,250],[540,279],[480,280],[540,280],[540,300]])await checkLandscape(width,height);
    const session=await p.createCDPSession();
    try{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44}});
      await checkLandscape(460,279,44);
      await checkLandscape(480,250,44);
      const checkPin=training=>p.evaluate(training=>{
        const quest=document.querySelector('#quest'),saved=[...quest.childNodes];
        const pin=document.createElement('span');
        pin.className='bearing';
        pin.textContent=training?'Lantern Bridge \u00a0 32 m ›':'‹ Salamander Chapel 128 m';
        const compass=document.querySelector('#compass'),original=[...compass.childNodes];
        try{
          quest.textContent='Descend to floor 2';
          if(training)quest.append(document.createElement('br'),saved.find(el=>el.matches?.('.talent')));
          compass.replaceChildren(...original.filter(el=>!el.matches?.('.bearing')),pin);
          const label=pin.getBoundingClientRect();
          if(label.left<quest.getBoundingClientRect().right||
             label.bottom>document.querySelector('#party').getBoundingClientRect().top)
            throw Error('Wrapped pin crowds objective or companions');
        }finally{
          compass.replaceChildren(...original);
          quest.replaceChildren(...saved);
        }
      },training);
      const previous=await p.evaluate(()=>{
        const style=document.documentElement.style,previous=style.webkitTextSizeAdjust;
        style.webkitTextSizeAdjust='150%';
        return previous;
      });
      try{
        await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44,right:44,bottom:34}});
        await checkLandscape(540,250,44);
        await p.evaluate(()=>{
          const prompt=document.querySelector('#prompt'),saved=[...prompt.childNodes];
          const button=document.createElement('button'),quest=document.querySelector('#quest'),objective=[...quest.childNodes];
          try{
            prompt.replaceChildren(button);
            for(const [kind,label] of [['dig','Dig loose earth · 1/3'],['seal','Press the glowing seal'],['loot-search','Search supplies']]){
              // The seal still needs to clear the party after spending the last point.
              if(kind==='seal')quest.querySelector('.talent').remove();
              button.className='interact '+kind;
              button.innerHTML='<kbd>E</kbd>'+label;
              const party=document.querySelector('#party').getBoundingClientRect(),box=button.getBoundingClientRect();
              if(box.bottom>document.querySelector('#actions').getBoundingClientRect().top||
                 box.left<=party.right||box.height<44||box.right>innerWidth-44||button.scrollWidth>button.clientWidth+1||
                 !button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))
                throw Error(label+' crowds the controls or is unreachable');
            }
          }finally{prompt.replaceChildren(...saved);quest.replaceChildren(...objective);}
        });
        await checkLandscape(480,280,44);
        await checkPin(true);
        // The long Chapel objective must leave room to steer before and after training.
        await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,bottom:34}});
        for(const [width,height] of [[480,280],[540,250],[540,350],[640,350],[840,350],[840,459]]){
          if(height>=350)await checkLandscape(width,height,59);
          else await p.setViewport({...original,width,height,deviceScaleFactor:1});
          await p.evaluate(()=>{
            const quest=document.querySelector('#quest'),saved=[...quest.childNodes];
            try{
              quest.innerHTML='<em>◆</em> Find the tooth in the Chapel of Teeth beyond the Ruby Door &nbsp; 0 / 7';
              const pad=document.querySelector('#stick').getBoundingClientRect();
              function checkPad(){
                const stamina=document.querySelector('#party .breath').getBoundingClientRect();
                if(!pad.width||!stamina.height||stamina.bottom+6>pad.top)
                  throw Error('Too little room to steer '+JSON.stringify({pad,stamina,quest:quest.textContent}));
              }
              checkPad();
              if(innerHeight>=350){
                quest.append(document.createElement('br'),saved.find(el=>el.matches?.('.talent')));
                checkPad();
              }
            }finally{quest.replaceChildren(...saved);}
          });
        }
        console.log('PASS enlarged Chapel objective keeps the stick free after training');
        // Poison can outlast pursuit. Check the actual text bounds at 150%.
        for(const [width,height] of [[460,250],[460,350],[480,280],[540,350],[640,350]]){
          await p.setViewport({...original,width,height,deviceScaleFactor:1});
          await p.evaluate(()=>{
            const hint=document.querySelector('#hint'),saved=[...hint.childNodes];
            const risk=document.createElement('span');
            risk.className='venom-risk';
            document.querySelector('#party .captain .hp').append(risk);
            try{
              hint.textContent='Poisoned · 4 HP at risk · Menu → Make camp';
              const range=document.createRange();
              range.selectNodeContents(hint);
              const text=range.getBoundingClientRect();
              const stick=document.querySelector('#stick').getBoundingClientRect();
              const bar=document.querySelector('#actions').getBoundingClientRect();
              if(!text.height||!stick.width||text.left<stick.right+4||text.right>innerWidth-59||text.bottom>bar.top)
                throw Error('Poison warning obscured '+JSON.stringify({text,stick,bar}));
            }finally{risk.remove();hint.replaceChildren(...saved);}
          });
        }
        // A short drag on the upper-right rim used to activate the answering stone.
        // At 460px a left-quarter Sound tap could open Train instead.
        for(const [width,height] of [[460,250],[460,350],[480,280],[540,250],[540,350],[540,390],[640,300],[640,350],[640,390],[840,300]]){
          await p.setViewport({...original,width,height,deviceScaleFactor:1});
          await p.evaluate(()=>{
            const game=document.querySelector('#game'),original=game.className;
            const prompt=document.querySelector('#prompt'),saved=[...prompt.childNodes];
            const stick=document.querySelector('#stick').getBoundingClientRect();
            try{
              prompt.innerHTML='<button class="interact sound-stone" data-cmd="use"><kbd>E</kbd>Sound</button>'+
                '<button class="interact" data-cmd="approach"><kbd>B</kbd>Approach</button>';
              for(const rear of [false,true]){
                game.classList.toggle('behind',rear);
                if(innerHeight>=350||innerWidth===460||innerWidth>=640){
                  // A dose expiring between touch down and release must not move either button.
                  const hint=document.querySelector('#hint'),prior=[...hint.childNodes];
                  const risk=document.createElement('span');
                  risk.className='venom-risk';
                  try{
                    document.querySelector('#party .captain .hp').append(risk);
                    hint.textContent='Poisoned · 4 HP at risk · Menu → Make camp';
                    const targets=[];
                    // The bottom pixel used to trigger Guard or drink a potion.
                    const range=document.createRange();
                    range.selectNodeContents(hint);
                    const text=range.getBoundingClientRect();
                    for(const button of prompt.children){
                      const r=button.getBoundingClientRect();
                      const x=Math.round(r.left+r.width/2),y=Math.ceil(r.bottom)-1;
                      targets.push({button,r,x,y});
                      const hit=document.elementFromPoint(x,y);
                      if(!button.contains(hit)||!text.height||r.bottom>text.top)
                        throw Error('Obscured '+button.dataset.cmd+' '+JSON.stringify({r,text,hit:hit?.dataset.cmd}));
                    }
                    risk.remove();
                    // A room hint can replace the warning immediately in rear view.
                    for(const caption of ['', 'Crystal Trail']){
                      hint.textContent=caption;
                      for(const {button,r,x,y} of targets){
                        const after=button.getBoundingClientRect();
                        if(after.top!==r.top||after.left!==r.left||after.bottom!==r.bottom||after.right!==r.right||
                           !button.contains(document.elementFromPoint(x,y)))
                          throw Error('Patrol choices moved when poison expired '+JSON.stringify({r,after,rear}));
                      }
                    }
                  }finally{risk.remove();hint.replaceChildren(...prior);}
                }
                const train=document.querySelector('#quest .talent');
                const t=train.getBoundingClientRect();
                const actions=document.querySelector('#actions').getBoundingClientRect();
                if(!t.width||!train.contains(document.elementFromPoint(t.left+t.width/2,t.top+t.height/2)))
                  throw Error('Crystal and patrol intercept Train at '+innerWidth);
                for(const button of prompt.children){
                  const r=button.getBoundingClientRect();
                  if(r.bottom>actions.top||!button.contains(document.elementFromPoint(r.x+r.width/4,r.y+r.height/2)))
                    throw Error('Unreachable '+button.textContent+' beside Train at '+innerWidth);
                  if(!stick.width||r.left<stick.right||r.right>innerWidth-59||r.width<44||r.height<44||
                     button.scrollWidth>button.clientWidth||!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
                    throw Error('Stone and patrol crowd steering '+JSON.stringify({rear,stick,r}));
                }
              }
            }finally{game.className=original;prompt.replaceChildren(...saved);}
          });
        }
      }finally{
        await p.evaluate(value=>{document.documentElement.style.webkitTextSizeAdjust=value;},previous);
      }
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44}});
      await checkLandscape(480,280,44);
      await checkPin(false);
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44,right:44,bottom:34}});
      await checkLandscape(320,240,44);
      // Chromium can redirect a touch to Strike even when elementFromPoint misses it.
      const {x,y}=await p.evaluate(()=>{
        for(const button of document.querySelectorAll('#tools button,#actions button')){
          const r=button.getBoundingClientRect();
          if(!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
            throw Error('Obstructed control '+button.dataset.cmd);
        }
        const stick=document.querySelector('#stick').getBoundingClientRect();
        if(!stick.width)throw Error('Missing landscape joystick');
        document.addEventListener('pointerdown',e=>{
          window.stickTarget=e.target.closest('button')?.dataset.cmd||'movement';
          e.stopPropagation();
        },{capture:true,once:true});
        return {x:stick.x+stick.width/2,y:stick.y+stick.height/2};
      });
      await p.touchscreen.tap(x,y);
      const target=await p.evaluate(()=>{const cmd=window.stickTarget;delete window.stickTarget;return cmd;});
      if(target!=='movement')throw Error('Joystick tap reached '+target);
      await p.evaluate(()=>{
        const r=document.querySelector('#stick').getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+r.width*.75,r.y+r.height/2);
        if(!hit||hit.closest('button'))throw Error('Joystick right side obstructed');
      });
    }finally{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
      await session.detach();
    }
  }finally{
    await p.evaluate(value=>{window.recruitment.game.s.lv=value;},level);
    await p.setViewport(original);
  }
}

// Scripted movement can finish before the HUD has painted the new action.
async function waitForUsePrompt(p,act){
  await p.waitForFunction(expected=>{
    const item=window.recruitment.game.nearby();
    return item?.act===expected&&document.querySelector('#prompt [data-cmd="use"]')?.getAttribute('aria-label')===item.label;
  },{timeout:15000},act);
}

async function checkCandleRoute(p,vp){
  const original=p.viewport();
  const previous=await p.evaluate(()=>{
    const g=window.recruitment.game;
    const previous={pin:g.floor.pin,pose:{x:g.p.x,y:g.p.y,yaw:g.p.yaw,pitch:g.p.pitch}};
    Object.assign(g.p,{x:31.12,y:59.78,yaw:-Math.PI/2,pitch:-.15});
    if(g.nearby()?.act!=='candle')throw Error('Candle route needs the entry stand');
    return previous;
  });
  try{
    if(vp==='phone')await p.setViewport({...original,width:320,height:568});
    await waitForUsePrompt(p,'candle');
    await p.keyboard.press('e');
    const selector='#modal[open] [data-cmd="pin"][data-arg="6"]';
    await p.waitForSelector(selector,{visible:true,timeout:8000});
    const valid=await p.$eval(selector,button=>{
      const dialog=button.closest('dialog');
      button.scrollIntoView({block:'center',behavior:'instant'});
      const r=button.getBoundingClientRect();
      return dialog.textContent.includes('2 passages away · Take the north exit')&&
        dialog.scrollWidth<=dialog.clientWidth+1&&
        button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    if(!valid)throw Error('Candle route or reachable pin missing');
    if(vp==='phone')await p.tap(selector);else await p.click(selector);
    await p.waitForFunction(()=>!document.querySelector('#modal').open&&window.recruitment.game.floor.pin===6);
    await p.keyboard.press('m');
    await p.waitForSelector('#modal[open] .atlas',{visible:true,timeout:8000});
    const fits=await p.$eval('#modal',m=>m.textContent.includes('2 passages away · Take the north exit')&&m.scrollWidth<=m.clientWidth+1);
    if(!fits)throw Error('Missing or overflowing pinned route');
    if(vp==='phone'){
      await p.tap('#modal .destinations summary');
      const remove='#modal .destinations [data-cmd="pin"][data-arg="6"]';
      await p.waitForSelector(remove,{visible:true,timeout:5000});
      const usable=await p.$eval(remove,b=>{
        b.scrollIntoView({block:'center',behavior:'instant'});
        const r=b.getBoundingClientRect();
        return b.textContent.includes('Remove compass marker')&&r.height>=44&&
          b.scrollWidth<=b.clientWidth+1&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      });
      if(!usable)throw Error('Room list marker is clipped or unreachable');
      await p.tap(remove);
      await p.waitForFunction(()=>window.recruitment.game.floor.pin==null,{timeout:5000});
      console.log('PASS narrow phone room list removes the compass marker');
    }else await p.keyboard.press('m');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    console.log('PASS '+vp+' candle route and reachable compass marker');
  }finally{
    if(vp==='phone')await p.setViewport(original);
    await p.evaluate(previous=>{
      const g=window.recruitment.game;
      Object.assign(g.p,previous.pose);
      if(previous.pin==null)delete g.floor.pin;
      else g.floor.pin=previous.pin;
      g.guidance();
      window.dispatchEvent(new Event('pagehide'));
    },previous);
  }
}

async function checkRemainingKin(p,vp){
  await p.evaluate(()=>{
    const tick=MacarWorld.Expedition.prototype.tick;
    const draw=MacarFigures.draw;
    const probe=window.recruitment={tick,draw,rising:new Set()};
    MacarWorld.Expedition.prototype.tick=function(...args){
      probe.game=this;return tick.apply(this,args);
    };
    MacarFigures.draw=(actor,...args)=>{
      const mesh=draw(actor,...args);
      if(actor.risingAt!=null&&actor.spirit&&mesh[0]?.data.length)probe.rising.add(actor.art);
      return mesh;
    };
  });
  try{
    await p.waitForFunction(()=>window.recruitment.game);
    const order=vp==='phone'?['talpor','orbo','fendur']:['fendur','talpor','orbo'];
    for(const [index,key] of order.entries()){
      await p.evaluate(key=>{
        const g=window.recruitment.game,target=g.items.find(a=>a.dormant&&a.act===key);
        if(!target)throw Error('No remains for '+key);
        for(let i=0;i<120;i++){
          g.face(MacarWorld.bearing(g.p,target)-g.p.yaw);
          if(g.nearby()===target){
            document.addEventListener('keydown',()=>{window.recruitment.started=g.time;},{once:true,capture:true});
            return;
          }
          g.tick(1/60,{forward:1});
        }
        throw Error('Could not approach '+key);
      },key);
      await waitForUsePrompt(p,key);
      await p.keyboard.press('e');
      try{
        // The game caps elapsed time per frame on slow software renderers.
        await p.waitForSelector('#modal.speech[open]',{timeout:45000});
      }catch(error){
        const state=await p.evaluate(()=>{
          const g=window.recruitment.game,modal=document.querySelector('#modal');
          return {hidden:document.hidden,focused:document.hasFocus(),panel:modal.open?modal.className:null,
            allies:g.allies,nearby:g.nearby()?.act,time:g.time,
            revivals:g.revivals.map(a=>({art:a.art,elapsed:g.time-a.risingAt,duration:a.riseDuration}))};
        });
        throw new Error(vp+' recruitment timed out for '+key+' '+JSON.stringify(state),{cause:error});
      }
      await p.evaluate((key,count)=>{
        const {game,rising,started}=window.recruitment;
        // Dialogue pauses simulation. Allow the 1.4 s rise plus one 20 ms tick.
        if(!Number.isFinite(started)||game.time-started>1.421)
          throw Error('Late dialogue for '+key+' after '+(game.time-started)+' game seconds');
        if(!rising.has(key)||game.allies!==count||game.items.some(a=>a.act===key))
          throw Error('Wrong spirit or roster after '+key);
      },key,index+2);
      await p.keyboard.press('e');
      await p.waitForFunction(()=>!document.querySelector('#modal').open);
    }
    // Only the injury is synthetic. Use native hit testing for both actions.
    const focus=await p.evaluate(()=>{
      const {s}=window.recruitment.game;
      s.party[2].hp=0;
      return s.focus;
    });
    async function activate(selector){
      await p.waitForSelector(selector,{visible:true,timeout:8000});
      await p.$eval(selector,el=>el.scrollIntoView({block:'center'}));
      if(vp==='phone')await p.tap(selector);
      else await p.click(selector);
    }
    const injured='#party button.down[data-cmd="hero"][data-arg="2"]';
    await p.waitForSelector(injured,{visible:true,timeout:8000});
    const mark=await p.$eval(injured,button=>{
      const portrait=button.querySelector('.portrait'),box=portrait.getBoundingClientRect();
      const layer=getComputedStyle(portrait,'::before');
      return {size:parseFloat(layer.width),paint:layer.backgroundImage.includes('linear-gradient'),
        reachable:button.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2))};
    });
    if(!(mark.size>=9&&mark.paint&&mark.reachable))throw Error('Missing revival cue '+JSON.stringify(mark));
    await activate(injured);
    // Phone coverage deliberately disables WebGL and uses painted portraits.
    if(vp==='laptop'){
      const canvas='#modal.hero[open] .turntable canvas';
      const angle=()=>p.$eval('#modal.hero .turntable input',el=>el.valueAsNumber);
      const {x,y,step}=await p.$eval(canvas,el=>{
        el.scrollIntoView({block:'center'});
        const r=el.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2,step:Math.round(r.width/5)};
      });
      if(step<10)throw Error('Hero miniature unavailable for touch rotation');
      const client=await p.createCDPSession();
      await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
      const first=await p.touchscreen.touchStart(x-step,y);
      try{
        const second=await p.touchscreen.touchStart(x,y);
        try{
          await second.move(x+step,y);
          if(await angle()!==0)throw Error('Second contact rotated the hero');
        }finally{await second.end();}
        await first.move(x,y);
        await p.waitForFunction(()=>{
          const degrees=document.querySelector('#modal.hero .turntable input').valueAsNumber;
          return degrees>55&&degrees<90;
        },{timeout:5000});
      }finally{
        await first.end();
        await client.send('Emulation.setTouchEmulationEnabled',{enabled:false});
        await client.detach();
      }
      console.log('PASS WebGL miniature follows the first touch');
    }
    await activate('#modal.hero[open] button[data-cmd="camp"]');
    const preview=await p.$eval('#modal.camp[open]',modal=>{
      const {s}=window.recruitment.game;
      const max=s.party[2].max;
      const dawn=s.bag.rations?max:Math.ceil(max*.4);
      return modal.textContent.includes('Fendur · '+dawn+' HP')&&modal.scrollWidth<=modal.clientWidth+1;
    });
    if(!preview)throw Error('Missing or clipped Fendur camp preview');
    await activate('#modal.camp[open] button[data-cmd="close"]');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    console.log('PASS '+vp+' Fendur dawn preview before prayer');
    await activate(injured);
    await activate('#modal[open] button[data-cmd="power"][data-arg="4"]');
    await p.waitForFunction(before=>{
      const saved=JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2'));
      return !document.querySelector('#modal[open],#party .down')&&
        saved.party[2].hp>0&&saved.focus===before-1;
    },{timeout:8000},focus);
    if(await p.$eval('#party [data-arg="2"] .portrait',el=>getComputedStyle(el,'::before').content!=='none'))
      throw Error('Revival cue remained after healing');
    console.log('PASS '+vp+' revival cue clears after healing',JSON.stringify(mark));
    console.log('PASS '+vp+' portrait revival saves health and spends one rune');
    // Freeze the empty encounter so combat cleanup cannot dismiss it during hit testing.
    await p.evaluate(()=>{
      const g=window.recruitment.game;
      g.tick=()=>{};
      g.s.combat={round:1};
      g.chooseScout(0);
      if(g.company.length)throw Error('Solo mode retained fighters');
    });
    // Let the HUD reflect the synthetic solo state before hit-testing a portrait.
    await p.waitForSelector('#party .captain.route-leader',{visible:true,timeout:8000});
    try{
      await activate('#party button[data-cmd="hero"][data-arg="2"]');
      const recall='#modal[open] button[data-cmd="guide"][data-arg="2"]';
      await checkDismissedChoice(p,recall);
      if(await p.evaluate(()=>window.recruitment.game.company.length))
        throw Error('Dismissed guide choice recalled the company');
      console.log('PASS '+vp+' dismissed guide choice preserves solo combat');
      await activate('#party button[data-cmd="hero"][data-arg="2"]');
      await activate(recall);
      await p.waitForFunction(before=>{
        const g=window.recruitment.game;
        const saved=JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2'));
        return !document.querySelector('#modal[open]')&&g.company.length===4&&
          saved.scout===2&&saved.focus===before-1;
      },{timeout:8000},focus);
      console.log('PASS '+vp+' solo portrait recall deploys four fighters without spending a rune');
    }finally{
      await p.evaluate(()=>{
        const g=window.recruitment.game;
        g.s.combat=null;
        delete g.tick;
        g.scoutStep(0);
      });
    }
    if(vp==='phone'){
      await p.setViewport({...VP.phone,width:844,height:390,deviceScaleFactor:1});
      try{
        // Hold the first tenth steady while measuring a real tap on the short toolbar.
        await p.evaluate(()=>{
          const g=window.recruitment.game;
          g.s.party[0].hp=1;
          g.s.bag.potion=3;
          g.tick=()=>{};
        });
        const drink='#actions [data-cmd="potion"]';
        await activate(drink);
        await p.waitForSelector(drink+'[data-wait]',{timeout:5000});
        const result=await p.$eval(drink,button=>{
          if(button.getAttribute('aria-description')!=='2 healing potions')throw Error('Stale potion count during cooldown');
          const counter=getComputedStyle(button,'::after');
          const count=button.querySelector('b');
          const top=button.getBoundingClientRect().top+parseFloat(counter.top);
          const bottom=top+(parseFloat(counter.height)+parseFloat(counter.paddingTop)+parseFloat(counter.paddingBottom))/2;
          return {gap:count.getBoundingClientRect().top-bottom,count:count.textContent,
            timer:button.dataset.wait,visible:counter.content!=='none'&&counter.display!=='none'};
        });
        if(!(result.gap>=0)||result.count!=='2'||result.timer!=='1.5'||!result.visible)
          throw Error('Drink countdown layout '+JSON.stringify(result));
        await p.keyboard.press('i');
        await p.waitForSelector('#modal.pack[open]',{timeout:5000});
        const pack=await p.$eval('#modal.pack',modal=>{
          const potion=modal.querySelector('[data-cmd="potion"]');
          const ale=modal.querySelector('[data-cmd="ale"]');
          return {
            paused:modal.textContent.includes('1.5 s of play remaining'),
            disabled:potion.disabled&&ale.disabled,
            preview:potion.textContent.includes(' HP'),
            overflow:modal.scrollWidth-modal.clientWidth
          };
        });
        if(!pack.paused||!pack.disabled||!pack.preview||pack.overflow>1)
          throw Error('Landscape Pack recovery '+JSON.stringify(pack));
        await p.keyboard.press('i');
        await p.waitForFunction(()=>!document.querySelector('#modal').open);
        console.log('PASS landscape Pack shares drink recovery and shows healing preview');
        await p.evaluate(()=>{delete window.recruitment.game.tick;});
        await p.waitForSelector(drink+':not([data-wait])',{timeout:20000});
        console.log('PASS landscape Drink countdown clears stock count '+JSON.stringify(result));
      }finally{
        await p.evaluate(()=>{delete window.recruitment.game.tick;});
        await p.setViewport(VP.phone);
      }
    }
    if(vp==='phone')await checkTouchTraining(p);
    await checkCandleRoute(p,vp);
  }finally{
    await p.evaluate(()=>{
      MacarWorld.Expedition.prototype.tick=window.recruitment.tick;
      MacarFigures.draw=window.recruitment.draw;
      delete window.recruitment;
    });
  }
  await p.reload({waitUntil:'load',timeout:60000});
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  const portraits=await p.evaluate(()=>document.querySelectorAll('#party .member:not(.fallen)').length);
  if(portraits!==5)throw Error('Restored party has '+portraits+' portraits');
  const marked=await p.$$eval('#party .route-leader',buttons=>{
    if(buttons.length!==1)return false;
    const button=buttons[0],portrait=button.querySelector('.portrait');
    const diamond=getComputedStyle(portrait,'::before');
    const saved=JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2'));
    return saved.scout===2&&button.dataset.arg==='2'&&button.getAttribute('aria-label').includes('Current guide')&&
      portrait.getBoundingClientRect().width>0&&parseFloat(diamond.width)>=7&&diamond.content!=='none';
  });
  if(!marked)throw Error('Restored guide diamond missing from Fendur');
  console.log('PASS '+vp+' saved portrait guide diamond');
  const activate=selector=>vp==='phone'?p.tap(selector):p.click(selector);
  await p.keyboard.press('m');
  const destination='#modal[open] .maplabel:not(.current)';
  await p.waitForSelector(destination,{visible:true,timeout:5000});
  await activate(destination);
  await p.waitForSelector('#modal[open]',{hidden:true,timeout:5000});
  await p.keyboard.press('j');
  const track='#modal.journal[open] [data-cmd="pin"]';
  await p.waitForSelector(track,{visible:true,timeout:5000});
  if(await p.$eval(track,b=>b.textContent.trim())!=='Track quest')throw Error('Journal quest action missing');
  await activate(track);
  await p.waitForFunction(()=>{
    const saved=JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2'));
    return !document.querySelector('#modal').open&&saved.floors[1].pin==null;
  },{timeout:5000});
  console.log('PASS '+vp+' map marker cleared from journal');
  await p.keyboard.press('x');
  await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Company gathered'));
  console.log('PASS '+vp+' four entrance interactions, saved roster and rally after reload');
}

// Exercise actual hit testing. Events dispatched directly onto #game
// would miss a character button intercepting the left thumb.
async function checkMovingDodge(p){
  const point=await p.evaluate(()=>{
    const proto=MacarWorld.Expedition.prototype;
    window.restoreDodge=proto.dodge;
    window.dodgeInputs=[];
    proto.dodge=function(x,y){
      window.dodgeGame=this;
      window.dodgeInputs.push([x,y]);
      return window.restoreDodge.call(this,x,y);
    };
    const r=document.querySelector('#actions [data-cmd="dodge"]').getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  });
  try{
    const finger=await p.touchscreen.touchStart(point.x,point.y);
    await finger.end();
    const inputs=await p.evaluate(()=>window.dodgeInputs);
    if(inputs.length!==1||inputs[0][1]<.9)
      throw Error('Moving thumb and second-finger Dodge expected one forward roll '+JSON.stringify(inputs));
    console.log('PASS native secondary touch triggers one directional dodge');
    const menu=await p.$eval('#tools [data-cmd="menu"]',button=>{
      const r=button.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2};
    });
    await p.evaluate(()=>document.addEventListener('pointerdown',e=>{
      window.menuTouchId=e.pointerId;
    },{once:true,capture:true}));
    const tap=await p.touchscreen.touchStart(menu.x,menu.y);
    await tap.end();
    await p.waitForSelector('#modal.menu[open]',{timeout:5000});
    await p.evaluate(()=>{
      const close=document.querySelector('#modal.menu [data-cmd="close"]');
      // Another contact arrives before the first finger's compatibility click.
      close.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',pointerId:window.menuTouchId+1}));
      close.dispatchEvent(new PointerEvent('click',{bubbles:true,detail:1,pointerType:'touch',pointerId:window.menuTouchId}));
      if(!document.querySelector('#modal.menu[open]'))throw Error('Secondary menu tap also resumed play');
      delete window.menuTouchId;
    });
    console.log('PASS secondary menu contact cannot also resume play');
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('#modal').open&&
      !document.querySelector('#stick span').style.transform,{timeout:5000});
    console.log('PASS native secondary touch pauses while steering and clears stick input');
    await p.evaluate(()=>{
      const game=window.dodgeGame;
      window.oldFocus=game.s.focus;
      window.actionButton=document.querySelector('#actions [data-cmd="dodge"]');
      window.actionButton.focus();
      game.s.focus=game.s.focus===3?2:3;
    });
    await p.waitForFunction(()=>Number(document.querySelector('#actions [data-cmd="power"] b').textContent)===window.dodgeGame.s.focus,{timeout:5000});
    if(!await p.evaluate(()=>document.activeElement===window.actionButton&&window.actionButton.isConnected))
      throw Error('Rune count update lost Dodge focus');
    console.log('PASS resource update retains Dodge focus');
  }finally{
    await p.evaluate(()=>{
      MacarWorld.Expedition.prototype.dodge=window.restoreDodge;
      delete window.restoreDodge;
      if(window.oldFocus!=null)window.dodgeGame.s.focus=window.oldFocus;
      delete window.oldFocus;
      delete window.dodgeGame;
      delete window.actionButton;
      delete window.dodgeInputs;
    });
  }
}

async function checkSupplyNiche(p,vp){
  const result=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    Object.assign(g.p,{x:31.12,y:59.78,yaw:-Math.PI/2,pitch:-.15});
    MacarView.render(g,true,'Hybrid');
    if(g.nearby()?.act!=='candle')throw Error('Entry stand prompt missing');
    g.command('pin',3);
    g.command('use');
    if(g.fx.candle?.ix!==6||g.floor.pin!==3)throw Error('Reading the stand replaced the compass marker or lost the nearest flame');
    const room=g.rooms.find(r=>r.name==='Supply Niche');
    const tools=g.world.areas[room.ix].tools;
    g.s.ix=room.ix;
    const pillar=g.area.props.find(o=>o.name==='Column_Broken');
    Object.assign(g.p,{x:pillar.x+1.6,y:pillar.y,yaw:-Math.PI/2,pitch:-.43});
    MacarView.render(g,true,'Hybrid');
    if(g.nearby()?.label!=='Sound the pillar')throw Error('Missing pillar prompt');
    const prior=JSON.stringify([g.s.bag,g.floor.searched]);
    g.command('use');
    if(!g.fx.stone?.pillar||g.fx.stone.ix!==room.ix||g.floor.pin!==3||
       JSON.stringify([g.s.bag,g.floor.searched])!==prior)throw Error('Unexpected pillar reward or marker');
    Object.assign(g.p,{x:tools.x-1.5,y:tools.y,yaw:Math.PI/2,pitch:-.4});
    if(g.nearby()?.act!=='tools')throw Error('Supply Niche prompt missing');
    const canvas=document.querySelector('#scene'),gl=canvas.getContext('webgl');
    function capture(){
      MacarView.render(g,true,'Hybrid');
      const {width,height}=canvas;
      if(!gl)return canvas.getContext('2d').getImageData(0,0,width,height).data;
      const pixels=new Uint8Array(width*height*4);
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return pixels;
    }
    const before=capture(),initial={...g.s.bag};
    g.command('use');
    if(g.fx.die!==11||g.s.bag.gp<=initial.gp||g.s.bag.potion!==initial.potion+1||
      g.s.bag.rations!==initial.rations+1)throw Error('Missing Supply Niche cache reward');
    if(!g.floor.searched.includes(room.ix)||g.nearby()?.act==='tools')throw Error('Tools remained searchable');
    const after=capture(),bag=JSON.stringify(g.s.bag);
    g.command('search');
    if(g.fx.die!=null||JSON.stringify(g.s.bag)!==bag)throw Error('Duplicate tool search');
    let changed=0;
    for(let i=0;i<after.length;i+=4){
      if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>24)changed++;
    }
    return changed;
  });
  if(result<30)throw Error('No visible change after searching the Supply Niche');
  console.log('PASS '+vp+' entry stand and Supply Niche search, changed pixels '+result);
}

async function checkThumbRelease(p,thumb,x,y){
  const point=await p.evaluate(()=>{
    const rect=document.querySelector('#actions [data-cmd="dodge"]').getBoundingClientRect();
    window.reverseInputs=[];
    window.originalDodge=MacarWorld.Expedition.prototype.dodge;
    MacarWorld.Expedition.prototype.dodge=(x,y)=>window.reverseInputs.push([x,y]);
    return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  });
  try{
    const finger=await p.touchscreen.touchStart(point.x,point.y);
    try{await thumb.end();}finally{await finger.end();}
    const inputs=await p.evaluate(()=>window.reverseInputs);
    if(inputs.length!==1||!(inputs[0][1]>.9))
      throw Error('Lost Dodge direction on thumb release '+JSON.stringify(inputs));
    console.log('PASS native Dodge retains direction when movement lifts first');
    const first=await p.touchscreen.touchStart(x,y);
    await first.move(x,y-42);
    const dodge=await p.touchscreen.touchStart(point.x,point.y);
    await first.end();
    const replacement=await p.touchscreen.touchStart(x,y);
    try{
      await replacement.move(x+42,y);
      await dodge.end();
      const moves=await p.evaluate(()=>window.reverseInputs);
      if(moves.length!==2||!(moves[1][0]>.9))throw Error('Stale Dodge after regrip '+JSON.stringify(moves));
      console.log('PASS native Dodge follows replacement thumb');
    }finally{await replacement.end();}
  }finally{
    await p.evaluate(()=>{
      MacarWorld.Expedition.prototype.dodge=window.originalDodge;
      delete window.originalDodge;
      delete window.reverseInputs;
    });
  }
}

async function checkReticle(p,vp){
  await p.evaluate(()=>{
    const aim=document.querySelector('#reticle'),original=aim.className;
    try{
      for(const state of ['','ready','hostile','inrange','inrange guard','guard','ready guard','hostile guard']){
        aim.className=state;
        const frame=getComputedStyle(aim),dot=getComputedStyle(aim,'::after');
        const open=state==='inrange',guard=state.includes('guard');
        if((dot.content==='none')!==open||(!open&&dot.backgroundColor!==frame.color))
          throw Error('Wrong reticle centre for '+state);
        if(open||guard){
          const color=guard?'rgb(154, 255, 255)':'rgb(255, 110, 78)';
          const side=guard?'24px':'15px';
          if(frame.borderTopColor!==color||frame.borderTopStyle!=='solid'||
              (open&&frame.borderTopWidth!=='2px')||
              frame.width!==side||frame.height!==side)
            throw Error('Missing combat outline for '+state);
        }
      }
    }finally{aim.className=original;}
  });
  console.log('PASS '+vp+' open attack reticle and filled guard and interaction cues');
}

// Keep the dragon's face below the pre-combat panel clear on short phones.
async function checkApproachTrack(p){
  const original=p.viewport();
  try{
    for(const [width,height] of [[640,350],[640,360],[840,459]]){
      await p.setViewport({...original,width,height,deviceScaleFactor:1});
      await p.evaluate(()=>{
        const game=document.querySelector('#game'),focus=document.querySelector('#focus');
        const classes=game.className,nodes=[...focus.childNodes];
        try{
          game.className='touch';
          focus.innerHTML='<div class="enemy"><h2>Red Dragon</h2><div class="hp"><i></i></div>'+
            '<div class="numbers"><span>66 / 66 HP</span><span> AC 21 · 9.0 m</span></div>'+
            '<button data-cmd="lock">Tap · Track</button></div>';
          const button=focus.querySelector('button');
          for(const label of ['Tap · Track','Tap · Release']){
            button.textContent=label;
            const panel=focus.getBoundingClientRect(),r=button.getBoundingClientRect();
            const hp=focus.querySelector('.hp').getBoundingClientRect();
            if(!hp.width||!hp.height||r.right>panel.right+1||panel.bottom>innerHeight*.034+110||
               hp.right>r.left||panel.height>46||r.width<44||r.height<44||
               !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
              throw Error('Obstructed approach '+label+' '+JSON.stringify({panel,r,hp}));
          }
        }finally{
          game.className=classes;focus.replaceChildren(...nodes);
        }
      });
    }
  }finally{await p.setViewport(original);}
}

// Measure the rendered warnings without racing the stun and parry timers.
async function checkGuardCaption(p,vp){
  if(vp!=='phone')return;
  try{
    for(const [width,height] of [[320,480],[320,568],[516,621],[640,360]]){
      await p.setViewport({...VP.phone,width,height,deviceScaleFactor:1});
      await p.evaluate(()=>{
        const game=document.querySelector('#game'),hint=document.querySelector('#hint');
        const prompt=document.querySelector('#prompt'),notice=document.querySelector('#notice');
        const original=game.className;
        const focus=document.querySelector('#focus');
        const saved=[hint,prompt,notice,focus].map(el=>[el,el.hidden,[...el.childNodes]]);
        try{
          const portrait=innerHeight>=innerWidth;
          prompt.hidden=false;
          const range=document.createRange();
          function checkCaption(label){
            const stick=document.querySelector('#stick').getBoundingClientRect();
            const actions=document.querySelector('#actions').getBoundingClientRect();
            if(!stick.width||!actions.height)throw Error('Touch controls hidden');
            range.selectNodeContents(label);
            const lines=range.getClientRects();
            if(!lines.length)throw Error('Missing caption '+label.textContent);
            for(const line of lines){
              const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
              const dx=Math.max(0,line.left-x,x-line.right);
              const dy=Math.max(0,line.top-y,y-line.bottom);
              if(!line.height||line.top<0||Math.hypot(dx,dy)<stick.width/2||
                 line.left<0||line.right>innerWidth||line.bottom>actions.top)
                throw Error('Obstructed '+label.textContent+' '+JSON.stringify({line,stick,actions}));
            }
          }
          // A distant brother has no Use button and no combat caption styling.
          game.classList.remove('battle','giant');
          prompt.replaceChildren();
          hint.innerHTML='<span class="kin-approach">Move closer to Fendur · Left thumb to move</span>';
          checkCaption(hint.firstElementChild);
          if(!portrait){
            // Keep a 160px opening around the reticle for the tool pile.
            prompt.innerHTML='<button class="interact tool-search" data-cmd="use"><kbd>E</kbd>Search tools</button>';
            const button=prompt.firstElementChild,box=button.getBoundingClientRect();
            const hit=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);
            const actions=document.querySelector('#actions').getBoundingClientRect();
            if(box.left<innerWidth/2+80||box.right>innerWidth||box.top<0||box.bottom>actions.top||
               !box.width||!box.height||!button.contains(hit))
              throw Error('Obstructed tool search '+JSON.stringify({box,actions}));
            prompt.replaceChildren();
          }
          game.classList.add('battle');
          if(portrait){
            const hp=document.querySelector('.captain .bio small');
            const savedSize=hp.style.fontSize,savedText=hp.textContent;
            const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
            try{
              hp.style.fontSize='20px';
              hp.textContent='116 / 116';
              range.selectNodeContents(hp);
              const text=range.getBoundingClientRect();
              const stamina=document.querySelector('#party .breath').getBoundingClientRect();
              const focusPips=[...document.querySelectorAll('.captain .pips i')].map(el=>el.getBoundingClientRect());
              if(!text.width||range.getClientRects().length!==1||!stamina.width||text.bottom>=stamina.top||
                 focusPips.length!==3||focusPips.some(r=>!r.width||intersects(r,text)||intersects(r,stamina)))
                throw Error('Crowded combat resources '+JSON.stringify({text,stamina,focusPips}));
            }finally{hp.style.fontSize=savedSize;hp.textContent=savedText;}
          }
          if(portrait)for(const warning of ['Guard broken · Step clear','Guard broken · Dodge',
            'Need 24 stamina to block','Parry ready · Hold Block','Release Block to recover stamina']){
            hint.textContent=warning+' · Poisoned';
            checkCaption(hint);
          }
          if(innerWidth===320&&innerHeight===568){
            // Measure the Floor V escape arrow before the Dodge window opens.
            hint.innerHTML='<div class="warn">Lightning · Step out of the circle →<i style="width:50%"></i></div>';
            checkCaption(hint.firstElementChild.firstChild);
          }
          focus.hidden=false;
          for(const [name,health,armor,ward] of [
            ['Ruby Guardian',120,23,''],
            ['Undying King',72,20,'<span class="ward">½ rune dmg · 1.8s</span>']
          ]){
            if(!portrait&&!ward)continue;
            game.classList.toggle('giant',name==='Undying King');
            focus.innerHTML='<div class="enemy"><h2>'+name+'</h2><div class="hp"><i></i></div>'+
              '<div class="numbers"><span>'+health+' / '+health+' HP</span>'+ward+
              '<span> AC '+armor+' · 12.5 m</span></div><button data-cmd="lock">Tap · Track</button></div>';
            const [hp,ac]=[...focus.querySelectorAll('.numbers span:not(.ward)')].map(el=>{
              range.selectNodeContents(el);
              if(range.getClientRects().length!==1)throw Error('Wrapped '+el.textContent);
              return range.getBoundingClientRect();
            });
            if(hp.top!==ac.top||ac.left-hp.right<4)throw Error('Crowded boss stats '+JSON.stringify({hp,ac,ward}));
          }
          if(!portrait){
            const ward=focus.querySelector('.ward');
            range.selectNodeContents(ward);
            if(range.getClientRects().length!==1||ward.offsetTop!==ward.previousElementSibling.offsetTop)
              throw Error('Wrapped landscape ward');
            return;
          }
          prompt.innerHTML='<button class="interact" data-cmd="use"><kbd>E</kbd>Draw one rune</button>';
          notice.hidden=false;
          notice.innerHTML='<span>Guard broken · −20 HP</span>';
          const rune=prompt.firstElementChild.getBoundingClientRect(),damage=notice.getBoundingClientRect();
          if(!rune.height||!damage.height||damage.top-rune.bottom<7.9)
            throw Error('Giant damage crowds rune prompt '+JSON.stringify({rune,damage}));
        }finally{
          for(const [el,hidden,nodes] of saved){el.hidden=hidden;el.replaceChildren(...nodes);}
          game.className=original;
        }
      });
    }
    await p.setViewport({...VP.phone,width:480,height:280,deviceScaleFactor:1});
    const session=await p.createCDPSession();
    try{
      for(const insets of [{},{left:44},{right:44},{left:44,bottom:34},{left:44,right:44,bottom:34}]){
        await session.send('Emulation.setSafeAreaInsetsOverride',{insets});
        await p.evaluate(({right=0,bottom=0})=>{
          const game=document.querySelector('#game'),focus=document.querySelector('#focus');
          const hint=document.querySelector('#hint'),notice=document.querySelector('#notice');
          const prompt=document.querySelector('#prompt');
          const original=game.className,saved=[focus,hint,notice,prompt].map(el=>[el,el.hidden,[...el.childNodes]]);
          try{
            game.classList.add('battle','giant','fire-giant');
            focus.hidden=false;
            focus.innerHTML='<div class="enemy"><h2>Fire giant</h2><div class="hp"><i></i></div>'+
              '<div class="numbers"><span>53 / 53 HP</span><span> AC 17 · 1.7 m</span></div>'+
              '<button data-cmd="lock" aria-pressed="false">Tap · Track</button></div>'+
              '<div class="warn"><span aria-hidden="true">↑</span> Ahead · Slam · Parry or dodge<i></i></div>';
            for(const el of focus.children){
              const r=el.getBoundingClientRect();
              if(!r.width||!r.height||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||
                 (r.left<innerWidth/2+15&&r.right>innerWidth/2-15))
                throw Error('Fire giant HUD obscures face or clips '+JSON.stringify(r));
            }
            const track=focus.querySelector('button'),r=track.getBoundingClientRect();
            if(!track.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
              throw Error('Fire giant Track is obstructed');
            notice.hidden=hint.hidden=false;
            notice.textContent='Parried · Strike now';
            hint.textContent='Release Block to recover stamina · Poisoned';
            const range=document.createRange();
            range.selectNodeContents(hint);
            const box=range.getBoundingClientRect();
            if(!box.width||box.right>innerWidth-right||notice.getBoundingClientRect().right>innerWidth-right)
              throw Error('Fire giant feedback clips at cutout');
            if(bottom===34&&!right){
              prompt.hidden=false;
              prompt.innerHTML='<button type="button" class="interact" data-cmd="use" data-arg="" aria-label="Draw one rune"><kbd>E</kbd>Draw one rune</button>';
              for(const battle of [true,false]){
                game.classList.toggle('battle',battle);
                const draw=prompt.firstElementChild,rect=draw.getBoundingClientRect();
                const bar=document.querySelector('#actions').getBoundingClientRect();
                const hit=document.elementFromPoint(rect.right-30,rect.bottom-3);
                if(!draw.contains(hit)||rect.bottom>bar.top)
                  throw Error('Draw one rune overlaps actions '+JSON.stringify({battle,rect,bar,cmd:hit?.closest('button')?.dataset.cmd}));
              }
              game.classList.add('battle');
              prompt.replaceChildren();
            }
            if(bottom===34){
              // Keep both choices clear of Macar and the poison warning.
              const style=document.documentElement.style,adjust=style.webkitTextSizeAdjust;
              const classes=game.className,hidden=prompt.hidden,children=[...prompt.childNodes],caption=hint.textContent;
              try{
                style.webkitTextSizeAdjust='125%';
                game.classList.remove('battle','giant','fire-giant');
                game.classList.add('behind');
                prompt.hidden=false;
                hint.textContent='Poisoned · 4 HP at risk · Menu → Make camp';
                prompt.innerHTML='<button class="interact draw-rune" data-cmd="use" aria-label="Draw one rune"><kbd>E</kbd>Draw</button>'+
                  '<button class="interact" data-cmd="approach" aria-label="Follow the slag"><kbd>B</kbd>Approach</button>';
                const stick=document.querySelector('#stick').getBoundingClientRect();
                const bar=document.querySelector('#actions').getBoundingClientRect();
                range.selectNodeContents(hint);
                const poison=range.getBoundingClientRect();
                const [a,b]=[...prompt.children].map(button=>button.getBoundingClientRect());
                if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)
                  throw Error('Overlapping rune actions '+JSON.stringify({a,b}));
                for(const button of prompt.children){
                  const r=button.getBoundingClientRect(),draw=button.dataset.cmd==='use';
                  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                  if(!stick.width||!bar.height||r.width<44||r.height<44||r.left<stick.right||r.right>innerWidth-right||
                     !poison.height||r.bottom>poison.top||r.top<0||r.bottom>bar.top||!button.contains(hit)||(r.right>innerWidth*.41&&r.left<innerWidth*.59)||
                     button.scrollWidth>button.clientWidth||button.scrollHeight>button.clientHeight)
                    throw Error('Obstructed rear rune pair '+JSON.stringify({draw,r,stick,bar,poison}));
                }
              }finally{
                style.webkitTextSizeAdjust=adjust;
                game.className=classes;hint.textContent=caption;
                prompt.hidden=hidden;prompt.replaceChildren(...children);
              }
            }
            game.classList.remove('giant','fire-giant');
            focus.innerHTML='<div class="enemy"><h2>Drow Matron</h2><div class="hp"><i></i></div>'+
              '<div class="numbers"><span>1 / 32 HP</span><span> AC 19 · 8.0 m</span></div>'+
              '<button data-cmd="lock">Tap · Track</button></div>';
            for(const button of [document.querySelector('#party [data-arg="2"]'),focus.querySelector('button')]){
              const rect=button.getBoundingClientRect();
              if(!button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))
                throw Error('Obstructed Fendur or Matron Track '+JSON.stringify(rect));
            }
          }finally{
            game.className=original;
            for(const [el,hidden,nodes] of saved){el.hidden=hidden;el.replaceChildren(...nodes);}
          }
        },insets);
      }
      // Four allies can intercept the stick outside boss combat too.
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34}});
      for(const [width,height] of [[320,450],[480,480]]){
        await p.setViewport({...VP.phone,width,height,deviceScaleFactor:1});
        await checkCombatSteering(p,'orc','Orc');
      }
      // Short boss layouts must keep every party control off the movement stick.
      const cutout={left:44,right:44,bottom:34};
      for(const [width,height,fire,insets={}] of [
        [320,480,false],[360,480,true,{left:44,bottom:34}],[480,480,false,{right:44,bottom:34}],
        [414,568,false],[540,600,true],
        [568,208,false],[568,208,false,cutout],[568,208,false,{left:0,right:59,bottom:47}],[540,240,true,cutout],
        [540,280,false,cutout],[640,280,false],[568,311,true,cutout],[540,350,true,cutout]
      ]){
        await p.setViewport({...VP.phone,width,height,deviceScaleFactor:1});
        await session.send('Emulation.setSafeAreaInsetsOverride',{insets});
        await p.evaluate(checkStickLayout,{fixture:true,fire,insets});
        if(!fire&&insets.right&&width>height)
          await p.evaluate(checkStickLayout,{fixture:true,ward:true,insets});
        if(height<280&&insets.right)await checkCombatSteering(p,fire?'firegiant':'king',fire?'Fire giant':'Undying King');
      }
    }finally{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
      await session.detach();
    }
    console.log('PASS narrow Fire giant framing and Track with side insets');
    console.log('PASS kin approach and poisoned guard captions clear phone controls');
  }finally{await p.setViewport(VP.phone);}
}

// Run in the page so native steering and staged HUD checks use the same
// browser hit tests. Keep synthetic boss markup local to a single evaluation.
function checkStickLayout({fixture=false,fire=false,ward=false,insets={}}={}){
  const box=el=>el.getBoundingClientRect();
  const party=document.querySelector('#party');
  const members=party.querySelectorAll('.member:not(.fallen)');
  if(members.length!==5)throw Error('Expected a full party');
  const portrait=innerHeight>=innerWidth;
  function probe(){
    const stick=box(document.querySelector('#stick'));
    if(!stick.width||stick.right>innerWidth*.41)throw Error('Stick outside the movement zone');
    if((innerWidth===320||fixture&&portrait)&&box(party).bottom>stick.top)
      throw Error('Portrait party extends into the movement stick');
    const x=stick.left+stick.width/2,y=stick.top+stick.height/2;
    function clear(u,v){
      const hit=document.elementFromPoint(u,v);
      if(!hit||hit.closest('button'))throw Error('Joystick obstructed at '+JSON.stringify({u,v,stick}));
    }
    // Shadows may intercept a touch even when the centre is clear.
    clear(x,y);
    clear(x,stick.top+4);
    clear(x,stick.bottom-4);
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,r=stick.width/2-2;
      clear(x+r*Math.cos(angle),y+r*Math.sin(angle));
    }
    if(innerWidth===320&&innerHeight===480)clear(27,333);
    return {x,y,stick};
  }
  if(!fixture){const {x,y}=probe();return {x,y};}
  const game=document.querySelector('#game'),original=game.className;
  const focus=document.querySelector('#focus'),notice=document.querySelector('#notice');
  const prompt=document.querySelector('#prompt'),hint=document.querySelector('#hint');
  const saved=[focus,notice,prompt,hint].map(el=>[el,el.hidden,[...el.childNodes]]);
  try{
    game.classList.add('battle','giant');
    game.classList.toggle('fire-giant',fire);
    focus.hidden=false;
    focus.innerHTML=ward?
      '<div class="enemy"><h2>Undying King</h2><div class="hp"><i></i></div>'+
      '<div class="numbers"><span>53 / 72 HP</span><span class="ward">½ rune dmg · 1.0s</span><span> AC 20 · 2.9 m</span></div>'+
      '<button data-cmd="lock" aria-pressed="false">Tap · Track</button></div>'+
      '<div class="warn arcane"><span aria-hidden="true">↖</span> Front left · Spell · Block or dodge<i></i></div>':
      '<div class="enemy"><h2>'+(fire?'Fire giant':'Undying King')+'</h2>'+
      '<div class="hp"><i></i></div><div class="numbers"><span>53 / 53 HP</span><span> AC 17 · 1.7 m</span></div>'+
      '<button data-cmd="lock">Tap · Track</button></div><div class="warn"><span aria-hidden="true">↑</span> Ahead · Slam · Parry or dodge<i></i></div>';
    const short=innerHeight<280&&insets.right;
    if(portrait){notice.hidden=true;hint.hidden=false;hint.textContent='Move closer for a maul hit';}
    if(portrait||short){
      prompt.hidden=false;
      prompt.innerHTML='<button class="interact" data-cmd="use"><kbd>E</kbd>Draw one rune</button>';
    }
    const square=innerWidth===innerHeight;
    if(short||square){
      hint.hidden=false;
      hint.textContent=ward?'Move closer for a maul hit':'Release Block to recover stamina · Poisoned';
      notice.hidden=ward;
      if(!ward)notice.innerHTML='<span class="d20"><b>18</b></span><span>Guard broken · −20 HP</span>';
    }
    const {stick}=probe(),actions=box(document.querySelector('#actions'));
    if(stick.left<(insets.left||0)||stick.bottom>innerHeight-(insets.bottom||0)||
       (portrait&&stick.bottom>actions.top))
      throw Error('Boss joystick outside safe area '+JSON.stringify(stick));
    if(ward){
      const stats=focus.querySelector('.numbers'),range=document.createRange();
      for(const span of stats.children){
        range.selectNodeContents(span);
        if(range.getClientRects().length!==1||box(span).right>box(stats).right+1)
          throw Error('Wrapped or clipped King stats '+span.textContent);
      }
    }
    if(square){
      const damage=box(notice),use=box(prompt.firstElementChild),range=document.createRange();
      range.selectNodeContents(hint);
      const text=range.getBoundingClientRect();
      const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
      if([damage,text,use].some(r=>!r.width||!r.height||r.left<(insets.left||0)||
         r.right>innerWidth-(insets.right||0)||r.top<0||r.bottom>actions.top)||
         overlaps(damage,use)||overlaps(damage,text)||overlaps(text,use))
        throw Error('Obstructed square boss feedback '+JSON.stringify({damage,use,text,actions}));
    }
    if(short){
      const tools=box(document.querySelector('#tools')),damage=box(notice),use=box(prompt.firstElementChild);
      const range=document.createRange();range.selectNodeContents(hint);
      const text=range.getBoundingClientRect();
      for(const panel of focus.children){
        const r=box(panel);
        if(!r.width||!r.height||r.left<insets.left||r.right>innerWidth/2-15||r.bottom>stick.top)
          throw Error('Boss panel obscures face or stick '+JSON.stringify({r,stick}));
      }
      if(!ward&&(!damage.height||damage.top<tools.bottom||damage.bottom>use.top||damage.right>innerWidth-insets.right))
        throw Error('Obstructed boss damage '+JSON.stringify({damage,tools,use}));
      if(!text.height||!use.height||use.right>innerWidth-insets.right||use.left<innerWidth/2+15||
         use.bottom>text.top||text.bottom>actions.top||text.left<stick.right||text.right>innerWidth-insets.right||
         !prompt.contains(document.elementFromPoint(use.x+use.width/2,use.y+use.height/2)))
        throw Error('Obstructed short boss feedback '+JSON.stringify({use,text,actions,stick}));
    }
    const buttons=[...members,focus.querySelector('button'),...document.querySelectorAll('#tools button,#actions button')];
    if(portrait||short)buttons.push(prompt.firstElementChild);
    for(const button of buttons){
      const r=box(button);
      if(!r.width||!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        throw Error('Obstructed boss control '+button.dataset.cmd);
    }
  }finally{
    game.className=original;
    for(const [el,hidden,nodes] of saved){el.hidden=hidden;el.replaceChildren(...nodes);}
  }
}

// Keep the encounter stable while a native touch travels from the resting
// stick to the simulation input boundary. Do not advance enemies or spend stamina.
async function checkCombatSteering(p,key,name){
  await p.evaluate((key,name)=>{
    const proto=MacarWorld.Expedition.prototype,tick=proto.tick;
    const probe=window.combatStick={restore(){proto.tick=tick;}};
    proto.tick=function(dt,input){
      if(!probe.game){
        const combat=this.s.combat;
        probe.game=this;
        this.s.combat={round:1};
        this.encounterTarget=()=>({key,name,
          x:this.p.x,y:this.p.y-1.7,hp:53,max:53,ac:17});
        probe.restore=()=>{proto.tick=tick;this.s.combat=combat;delete this.encounterTarget;};
      }
      if(input?.forward>.9)probe.forward=true;
    };
  },key,name);
  try{
    await p.waitForFunction((key,name)=>window.combatStick.game&&
      document.querySelector('#game.battle.touch #focus h2')?.textContent===name&&
      document.querySelector('#game').classList.contains('giant')===(key!=='orc'),
      {timeout:5000},key,name);
    const {x,y}=await p.evaluate(checkStickLayout);
    const touch=await p.touchscreen.touchStart(x,y);
    try{
      await touch.move(x,y-42);
      await p.waitForFunction(()=>window.combatStick.forward&&
        document.querySelector('#stick span').style.transform!=='',{timeout:5000});
    }finally{await touch.end();}
  }finally{
    await p.evaluate(()=>{window.combatStick.restore();delete window.combatStick;});
  }
  console.log('PASS native steering against '+name+' at '+p.viewport().width+'x'+p.viewport().height);
}

function checkLargeActionLabels(){
  const stick=document.querySelector('#stick');
  const actions=document.querySelector('#actions'),buttons=[...actions.querySelectorAll('.hot')];
  const sizes=buttons.map(button=>parseFloat(getComputedStyle(button).fontSize));
  const original=buttons.map(button=>button.style.fontSize);
  const knob=stick.querySelector('span'),direction=getComputedStyle(knob).transform;
  const bottom=knob.getBoundingClientRect().bottom;
  try{
    stick.style.setProperty('--bar-limit','initial');
    if(knob.getBoundingClientRect().bottom!==bottom)throw Error('Default stick differs without anchor support');
  }finally{stick.style.removeProperty('--bar-limit');}
  try{
    buttons.forEach((button,i)=>{button.style.fontSize=2*sizes[i]+'px';});
    const labels=buttons.map(button=>button.lastElementChild.getBoundingClientRect());
    if(labels[0].left<0||labels.at(-1).right>innerWidth||labels.some((r,i)=>i&&r.left<=labels[i-1].right))
      throw Error('Double-size action labels clip or overlap');
    for(const button of buttons){
      const r=button.getBoundingClientRect();
      if(!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        throw Error('Unreachable action '+button.dataset.cmd);
    }
    if(CSS.supports('top:anchor(--actions top)')&&knob.getBoundingClientRect().bottom+1>actions.getBoundingClientRect().top)
      throw Error('Low stick covers the enlarged action bar');
    if(getComputedStyle(knob).transform!==direction)throw Error('Larger labels changed steering');
  }finally{
    buttons.forEach((button,i)=>{button.style.fontSize=original[i];});
  }
}

async function checkLowStick(p,x){
  const lowY=await p.evaluate(()=>document.querySelector('#actions').getBoundingClientRect().top-24);
  const low=await p.touchscreen.touchStart(x,lowY);
  try{
    await low.move(x,lowY+42);
    await p.waitForFunction(()=>document.querySelector('#stick.active span')?.style.transform,{timeout:5000});
    await p.evaluate(()=>{
      const stick=document.querySelector('#stick'),actions=document.querySelector('#actions').getBoundingClientRect();
      // Check both styles at the same native deflection without timing a double tap.
      try{
        for(const mode of ['active','sneak']){
          stick.className=mode;
          const ring=stick.getBoundingClientRect(),knob=stick.querySelector('span').getBoundingClientRect();
          if(!ring.width||!knob.width||knob.bottom<=ring.bottom||Math.max(ring.bottom,knob.bottom)>actions.top)
            throw Error('Low '+mode+' stick lacks clear downward travel '+JSON.stringify({ring,knob,actions}));
        }
      }finally{stick.className='active';}
    });
    await p.evaluate(checkLargeActionLabels);
  }finally{await low.end();}
  await p.waitForFunction(()=>!document.querySelector('#stick').className&&
    getComputedStyle(document.querySelector('#stick')).backgroundColor!=='rgba(0, 0, 0, 0)',{timeout:5000});
}

async function checkShortPortraitStick(p){
  const session=await p.createCDPSession();
  try{
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34}});
    for(const [width,height] of [[320,320],[280,320],[390,390]]){
      await p.setViewport({...VP.phone,width,height,deviceScaleFactor:1});
      const {x,y}=await p.evaluate(()=>{
        const center=element=>{
          const r=element.getBoundingClientRect();
          return {x:r.left+r.width/2,y:r.top+r.height/2};
        };
        const buttons=document.querySelectorAll('#actions .hot');
        if(buttons.length!==6)throw Error('Missing action on short portrait screen');
        for(const button of buttons){
          const {x,y}=center(button);
          if(!button.contains(document.elementFromPoint(x,y)))throw Error('Action obscured: '+button.dataset.cmd);
        }
        return center(document.querySelector('#stick'));
      });
      // Native touch can snap to a nearby button even when hit testing looks clear.
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      try{
        await p.waitForSelector('#stick.active',{timeout:5000});
      }finally{
        // Cancel so the next size cannot turn the probe into a double tap for sneak.
        await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      }
      await p.waitForSelector('#stick:not(.active)',{timeout:3000});
    }
    console.log('PASS short portrait stick receives touch above six actions');
  }finally{
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
    await session.detach();
    await p.setViewport(VP.phone);
  }
}

async function checkPartyStick(p,vp){
  if(vp!=='phone')return;
  try{
    for(const [width,height,offset=0] of [[320,568],[375,520,-23],[800,600],[1024,768]]){
      await p.setViewport({...VP.phone,width,height,deviceScaleFactor:1});
      // Start just inside the left rim on compact phones. Chromium can snap
      // this touch to Talpor even when elementFromPoint reports clear space.
      const {x:center,y}=await p.evaluate(checkStickLayout);
      const x=center+offset;
      const touch=await p.touchscreen.touchStart(x,y);
      try{
        await touch.move(x,y-42);
        await p.waitForFunction(()=>document.querySelector('#stick span').style.transform!=='',{timeout:5000});
        if(width===320)await p.evaluate(()=>{
          const ring=document.querySelector('#stick'),knob=ring.querySelector('span');
          for(const el of [ring,knob]){
            const style=getComputedStyle(el);
            if(style.backgroundColor!=='rgba(0, 0, 0, 0)'||style.pointerEvents!=='none')
              throw Error('Held stick covers the weapon or intercepts touch');
          }
        });
        if(width===1024)await checkMovingDodge(p);
        if(width===800)await checkThumbRelease(p,touch,x,y);
      }finally{if(width!==800)await touch.end();}
      if(width===320){
        const edge=await p.touchscreen.touchStart(16,y);
        try{
          await edge.move(16,y-42);
          await p.waitForFunction(()=>document.querySelector('#stick span').style.transform!=='',{timeout:5000});
          await p.evaluate(()=>{
            const ring=document.querySelector('#stick'),knob=ring.querySelector('span');
            if(ring.getBoundingClientRect().left<0||knob.getBoundingClientRect().left<0)
              throw Error('Left edge clips the held stick');
          });
        }finally{await edge.end();}
        await checkLowStick(p,x);
        if(await p.evaluate(()=>CSS.supports('scale:calc(1px / 1px)'))){
          await p.setViewport({...VP.phone,width:280,height:568,deviceScaleFactor:1});
          await checkLowStick(p,45);
        }
      }
    }
    console.log('PASS narrow phone joystick clears five portraits and accepts touch');
    console.log('PASS tablet joystick clears full party and accepts a native touch drag');
  }finally{await p.setViewport(VP.phone);}
}

// Recover through the real boot path, including options initialization, camera
// migration and the first autosave. This context contains only synthetic saves.
async function checkStaleTab(p,ctx,base){
  // Last check in a disposable browser context. Use a second same-origin
  // document to write progress without racing another game loop.
  const peer=await ctx.newPage();
  try{
    await peer.goto(base+'/src/campaign/maps/campaign-levels.json',{waitUntil:'load'});
    const id='legendofmacar.underworld.book1.v2';
    const latest=await peer.evaluate(key=>{
      const state=JSON.parse(localStorage.getItem(key+'.checkpoint'));
      state.days+=7;
      const raw=JSON.stringify(state);
      localStorage.setItem(key,raw);
      return raw;
    },id);
    await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    const retained=await peer.evaluate(key=>localStorage.getItem(key),id);
    if(retained!==latest)throw Error('Closing an older tab replaced newer progress');
    console.log('PASS shared storage retains another tab’s newer expedition');
  }finally{await peer.close();}
}
async function checkManualRecovery(p){
  const id='legendofmacar.underworld.book1.v2';
  await p.evaluate(key=>{
    // Make a real camera change before testing quota failure. A clean pause
    // can legitimately skip the write when the previous save is identical.
    const game=document.querySelector('#game');
    for(const type of ['pointerdown','pointermove','pointerup']){
      game.dispatchEvent(new PointerEvent(type,{
        bubbles:true,pointerType:'pen',pointerId:94,button:0,buttons:type==='pointerup'?0:1,
        clientX:innerWidth*.6+(type==='pointerdown'?0:100),clientY:innerHeight*.5
      }));
    }
    const write=Storage.prototype.setItem;
    let rejected=false;
    try{
      Storage.prototype.setItem=function(k,value){
        if(k===key){
          rejected=true;
          throw new DOMException('Test quota','QuotaExceededError');
        }
        return write.call(this,k,value);
      };
      window.dispatchEvent(new Event('blur'));
    }finally{Storage.prototype.setItem=write;}
    if(!rejected)throw Error('Pause did not attempt an automatic save');
    const menu=document.querySelector('#modal[open]');
    if(!menu?.innerText.includes('Automatic saving failed')||!menu.querySelector('[data-cmd="save"]:enabled'))
      throw Error('Automatic write failure blocked the checkpoint or hid the warning');
  },id);
  await p.click('#modal [data-cmd="save"]');
  await p.waitForFunction(()=>!document.querySelector('#modal').open&&
    document.querySelector('#notice').textContent.includes('Checkpoint saved'));
  const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key+'.checkpoint')),id);
  if(saved?.n!==1)throw Error('Expected a Floor I checkpoint after the lift trip');
  console.log('PASS manual checkpoint after rejected automatic write');
}

async function checkGraphicsRecovery(p){
  await p.click('#modal button[data-cmd="close"]');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  const supported=await p.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl');
    const ext=gl?.getExtension('WEBGL_lose_context');
    if(!ext)return false;
    window.restoreTestScene=()=>ext.restoreContext();
    ext.loseContext();
    return true;
  });
  if(!supported){
    console.log('SKIP WebGL context loss extension unavailable');
    return;
  }
  await p.waitForSelector('#modal[open] [data-recovery]');
  await p.keyboard.press('Escape');
  await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
  await p.click('#modal button[data-cmd="close"]');
  await p.evaluate(()=>{
    if(!document.querySelector('#modal[open] [data-recovery]'))
      throw Error('Dismissed pause while the scene was unavailable');
    window.restoreTestScene();
    delete window.restoreTestScene;
  });
  await p.waitForFunction(()=>!document.querySelector('[data-recovery]'));
  if(!await p.$('#modal[open]'))throw Error('Graphics recovery resumed without player input');
  await p.click('#modal button[data-cmd="close"]');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  await p.evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const gl=document.querySelector('#scene').getContext('webgl');
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Scene failed after graphics recovery');
  });
  console.log('PASS Chrome WebGL loss, protected pause, restore and deliberate resume');
}
// Reuse the lift fixture to exercise the densest completed floor map.
async function checkPhoneWarrensMap(p){
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    g.floor.lever=true;
    g.travel(2);
    g.floor.visited=g.rooms.map(r=>r.ix);
    return g.s;
  });
  const seed=await p.evaluateOnNewDocument(state=>{
    localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(state));
  },save);
  try{await p.reload({waitUntil:'load',timeout:60000});}
  finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  await p.evaluate(()=>{document.documentElement.style.webkitTextSizeAdjust='150%';});
  try{await checkWarrensMap(p,26,320,568);}
  finally{await p.evaluate(()=>document.documentElement.style.removeProperty('-webkit-text-size-adjust'));}
}
async function checkWarrensMap(p,roomCount,width=1280,height=500){
  const viewport=p.viewport();
  try{
    await p.setViewport({...viewport,width,height});
    await p.keyboard.press('m');
    await p.waitForSelector('#modal.map[open] .maplabel',{visible:true});
    const checkSurvey=count=>{
      const labels=[...document.querySelectorAll('#modal .maplabel')];
      if(labels.length!==count)throw Error('Missing surveyed rooms in the Goblin Warrens');
      const modal=document.querySelector('#modal'),bounds=modal.getBoundingClientRect();
      for(const selector of ['.maplabel.current','.atlas .player','.dismiss','#dialog-title']){
        const el=modal.querySelector(selector),r=el?.getBoundingClientRect();
        if(!r||r.top<bounds.top||r.bottom>bounds.bottom||
           !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error('Not visible on the Warrens map: '+selector);
      }
      const boxes=labels.map(el=>el.getBoundingClientRect());
      for(const [i,label] of labels.entries()){
        const a=boxes[i];
        if(!a.width||!a.height||label.scrollWidth>label.clientWidth+1||
           boxes.some((b,j)=>i!==j&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom))
          throw Error('Crowded room marker: '+label.innerText);
      }
    };
    await p.evaluate(checkSurvey,roomCount);
    if(width<height){
      const resize=async(w,h)=>{
        await p.setViewport({...viewport,width:w,height:h});
        await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      };
      await resize(height,width);
      await p.evaluate(checkSurvey,roomCount);
      const scrolled=await p.evaluate(()=>{
        const map=document.querySelector('#modal');
        if(!document.activeElement.matches('.dismiss'))throw Error('Map lost Close focus after rotation');
        map.scrollTop=60;
        return map.scrollTop;
      });
      await resize(width,height);
      await p.evaluate(before=>{
        if(Math.abs(document.querySelector('#modal').scrollTop-before)>1)
          throw Error('Rotation reset the reader’s map position');
      },scrolled);
      // Follow keyboard focus through reflow, then deliberately scroll away.
      const openList=async name=>{
        for(let i=0;i<=roomCount+1;i++){
          await p.keyboard.press('Tab');
          if(await p.evaluate(group=>document.activeElement.matches('#modal .'+group+' summary'),name))break;
        }
        const summary=await p.evaluateHandle(()=>document.activeElement);
        if(!await p.evaluate((el,group)=>el.matches('#modal .'+group+' summary'),summary,name))
          throw Error('Could not tab to map list '+name);
        await resize(height,width);
        await p.evaluate(el=>{
          const map=document.querySelector('#modal'),r=el.getBoundingClientRect();
          if(el!==document.activeElement||!el.matches('#modal summary:focus-visible')||
             r.top<map.querySelector('h1').getBoundingClientRect().bottom||
             r.bottom>map.getBoundingClientRect().bottom||
             !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
            throw Error('Rotation hid the keyboard-selected Warrens map list');
        },summary);
        await p.keyboard.press('Enter');
        await p.evaluate(el=>{
          if(!el.parentElement.open)throw Error('Warrens map list did not open');
        },summary);
        await resize(width,height);
        await summary.dispose();
      };
      await openList('routes');
      await openList('supplies');
      await openList('destinations');
      const summary=await p.evaluateHandle(()=>document.activeElement);
      await p.evaluate(()=>{
        document.querySelector('#modal').scrollTop=0;
      });
      await resize(height,width);
      await p.evaluate(el=>{
        if(el!==document.activeElement||document.querySelectorAll('#modal details[open]').length!==3||
           document.querySelector('#modal').scrollTop>1)
          throw Error('Rotation moved a reader back to the open Warrens list');
      },summary);
      await summary.dispose();
    }
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    console.log('PASS surveyed Warrens map at '+width+'×'+height);
  }finally{await p.setViewport(viewport);}
}
async function checkLiftReturn(p){
  const fixture=await p.evaluate(async()=>{
    const g=new MacarWorld.Expedition(await (await fetch('src/campaign/maps/campaign-levels.json')).json());
    g.floor.lever=true;
    g.travel(2);
    g.floor.visited=g.rooms.map(r=>r.ix);
    const lift=g.items.find(i=>i.act==='return');
    g.face(MacarWorld.bearing(g.p,lift)-g.p.yaw);
    if(g.nearby()!==lift)throw Error('Expected the arrival lift behind Macar');
    return {save:g.s,tooth:g.data.quest.id};
  });
  const id='legendofmacar.underworld.book1.v2';
  // A room pin clears on arrival. The map must still lead to the mound.
  const dig=structuredClone(fixture.save);
  dig.ix=3;
  delete dig.eye;
  dig.floors[2].cleared.push(3);
  dig.floors[2].foes[3]=[];
  dig.floors[2].dig=2;
  const digSeed=await p.evaluateOnNewDocument((k,v)=>localStorage.setItem(k,JSON.stringify(v)),id,dig);
  try{await p.reload({waitUntil:'load',timeout:60000});}
  finally{await p.removeScriptToEvaluateOnNewDocument(digSeed.identifier);}
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  await p.keyboard.press('m');
  await p.waitForSelector('#modal.map[open] .maplabel.current[data-arg="3"]',{visible:true});
  await p.evaluate(()=>{
    const note=[...document.querySelectorAll('#modal p.sub')].find(el=>el.textContent.includes('Unearth cache'));
    if(!note||!note.textContent.includes('West Rats · Unearth cache · 2/3 · 3 m southeast · behind right')||
       note.scrollWidth>note.clientWidth+1)throw Error('Missing or clipped dig bearing: '+note?.textContent);
  });
  console.log('PASS unfinished dig bearing in West Rats');
  const seed=await p.evaluateOnNewDocument((key,state)=>localStorage.setItem(key,JSON.stringify(state)),id,fixture.save);
  await p.reload({waitUntil:'load',timeout:60000});
  await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  await checkWarrensMap(p,fixture.save.floors[2].visited.length);
  for(const action of ['close','go']){
    await p.keyboard.press('e');
    await p.waitForSelector('#modal.travel[open]');
    const panel=await p.evaluate(()=>document.querySelector('#modal').textContent);
    if(!panel.includes('The tooth left here will return to Grond’s altar'))throw Error('Missing lift warning');
    await p.click(action==='go'?'#modal [data-cmd="go"][data-arg="1"]':'#modal [data-cmd="close"]');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
  }
  await p.reload({waitUntil:'load',timeout:60000});
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),id);
  if(saved.n!==1||saved.altar.filter(t=>t===fixture.tooth).length!==1||saved.found.includes(fixture.tooth))
    throw Error('Lift return failed to preserve one unclaimed tooth at the altar');
  await p.keyboard.press('j');
  await p.waitForSelector('#modal.journal[open] .history p');
  const entries=await p.evaluate(()=>Array.from(document.querySelectorAll('#modal .history p'),row=>row.textContent));
  if(!entries[0]?.startsWith('Floor 1 ·')||!entries[1]?.includes('unclaimed tooth')||
      !entries[2]?.startsWith('Floor 2 ·'))
    throw Error('Restored journal lost the lift journey: '+JSON.stringify(entries.slice(0,3)));
  console.log('PASS lift warning, cancellation, return, altar persistence and restored journal');
}
async function checkRecovery(p,vp){
  const fixture=await p.evaluate(async()=>{
    const game=new MacarWorld.Expedition(await (await fetch('src/campaign/maps/campaign-levels.json')).json());
    game.s.party[1].up=true;game.floor.looted.push(1);
    game.s.bag.barley=game.s.bag.resin=2; // Two keyboard brews after recovery.
    game.s.bag.gp=123;game.s.steps=42;game.s.ix=1;delete game.s.eye;
    game.s.talents={might:2,lore:1}; // Legacy partial talent data must remain playable.
    game.s.party[0].hp=30; // Enable pack consumables for the keyboard pass.
    // The backup can contain damaged encounter metadata too. Both goblins
    // are outside the active room so they won't patrol during the autosave.
    const goblin=game.mobs.find(m=>m.key==='goblin');
    const home=goblin.ix;
    Object.assign(goblin,{ix:999,x:55,y:23,hp:3,cd:Number.MAX_VALUE,
      lost:{toString:null},last:{x:{toString:null},y:0},runeGuard:{toString:null}});
    return {save:game.s,room:game.rooms[1].name,home,formation:game.floor.foes[home].map(m=>[m.sx,m.sy])};
  });
  const damagedInventory=JSON.stringify({...fixture.save,gear:[...fixture.save.gear,'unknown_saved_item']});
  const damagedIdentity=structuredClone(fixture.save);
  damagedIdentity.floors[1].foes[fixture.home][0].key={toString:null};
  for(const [rejected,options,damage=null] of [
    ['{"version":1,"bag":','{}','safe'],
    ['{"steps":1','{}','both'],
    ['{bad json','true'],
    [JSON.stringify(damagedIdentity),'{}'],
    [damagedInventory,JSON.stringify({creatures:'<b>bad</b>',speed:'constructor'})]]){
    const source=structuredClone(fixture.save);
    if(damage==='both')delete source.party[1].max;
    // Seed after the outgoing page's pagehide autosave, before the new game boots.
    const seed=await p.evaluateOnNewDocument(({save,rejected,options,damage})=>{
      const id='legendofmacar.underworld.book1.v2';
      localStorage.removeItem(id+'.recovery'); // Synthetic test context only.
      localStorage.removeItem(id+'.safe.recovery');
      if(damage){
        if(damage==='both')localStorage.setItem(id,rejected);
        else localStorage.removeItem(id);
        localStorage.setItem(id+'.safe',damage==='both'?'{"steps":42':rejected);
        localStorage.setItem(id+'.checkpoint',JSON.stringify(save));
      }else{
        localStorage.setItem(id,rejected);
        localStorage.setItem(id+'.safe',JSON.stringify(save));
      }
      localStorage.setItem(id+'.options',options);
    },{save:source,rejected,options,damage});
    await p.reload({waitUntil:'load',timeout:60000});
    await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
    await p.waitForFunction(()=>document.querySelector('#loading')?.hidden&&
      document.querySelector('#notice')?.textContent.includes('Recovered your saved expedition'),{timeout:20000});
    await p.waitForFunction(rejected=>{
      try{
        const raw=localStorage.getItem('legendofmacar.underworld.book1.v2');
        if(raw===rejected)return false; // Wait for recovery autosave, not matching damaged progress.
        const s=JSON.parse(raw);return s.bag.gp===123&&s.party[1].up;
      }catch{return false;}
    },{timeout:10000},rejected);
    const result=await p.evaluate(home=>{
      const id='legendofmacar.underworld.book1.v2',s=JSON.parse(localStorage.getItem(id));
      return {original:localStorage.getItem(id+'.recovery'),room:s.ix,
        title:document.querySelector('#place h1')?.textContent,
        talents:s.talents,
        goblins:s.floors[1].foes[home].map(({ix,x,y,hp,cd,lost,last,runeGuard})=>({ix,x,y,hp,cd,lost,last,runeGuard})),
        camera:['x','y','yaw','pitch','stamina'].every(k=>Number.isFinite(s.eye[k]))};
    },fixture.home);
    if(result.original!==rejected||result.room!==1||result.title!==fixture.room||!result.camera||
      result.talents.might!==2||result.talents.vigor!==0||result.talents.lore!==1)
      throw Error('Save recovery failed: '+JSON.stringify(result));
    if(damage){
      const unchanged=await p.evaluate(save=>{
        const key='legendofmacar.underworld.book1.v2.checkpoint';
        const intact=localStorage.getItem(key)===JSON.stringify(save);
        localStorage.removeItem(key);
        return intact;
      },source);
      if(!unchanged)throw Error('Recovery changed the manual checkpoint');
      if(damage==='both'){
        const archived=await p.evaluate(()=>localStorage.getItem('legendofmacar.underworld.book1.v2.safe.recovery'));
        if(archived!=='{"steps":42')throw Error('Missing damaged secondary autosave');
        const member=await p.evaluate(()=>JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2')).party[1]);
        if(member.max!==fixture.save.party[1].max||member.hp!==fixture.save.party[1].hp)
          throw Error('Checkpoint recovery changed health or failed to rebuild its limit');
        console.log('PASS '+vp+' repaired missing checkpoint health limit');
        console.log('PASS '+vp+' retained both damaged autosaves');
      }else console.log('PASS '+vp+' retained truncated safe slot and manual checkpoint');
    }
    const [foe,mate]=result.goblins;
    if(foe.cd!==0||foe.lost!==0||foe.last!==undefined||foe.runeGuard!==0)
      throw Error('Damaged combat state survived reload '+JSON.stringify(foe));
    console.log('PASS '+vp+' restored enemy timers and pursuit memory');
    const inPlace=result.goblins.length===fixture.formation.length&&result.goblins.every((m,i)=>
      m.ix===fixture.home&&m.x===fixture.formation[i][0]&&m.y===fixture.formation[i][1]);
    if(!inPlace||foe.hp!==3||
       !(Math.hypot(foe.x-mate.x,foe.y-mate.y)>.9))
      throw Error('Recovered encounter lost its formation or health '+JSON.stringify(result.goblins));
    console.log('PASS '+vp+' recovered goblin position, room and health persisted');
    // All option-recovery paths must restore usable mode selectors.
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>document.querySelector('#modal [data-cmd="style"]')?.textContent==='Creatures · Hybrid'&&
      document.querySelector('#modal [data-cmd="speed"]')?.textContent==='Look speed · Normal');
    await p.click('#modal [data-cmd="style"]');
    await p.waitForFunction(()=>document.querySelector('#modal [data-cmd="style"]')?.textContent==='Creatures · Painted');
    await p.click('#modal [data-cmd="speed"]');
    await p.waitForFunction(()=>document.querySelector('#modal [data-cmd="speed"]')?.textContent==='Look speed · Fast');
    for(let i=0;i<2;i++){
      await p.click('#modal [data-cmd="style"]');
      await p.click('#modal [data-cmd="speed"]');
    }
    await p.waitForFunction(()=>document.querySelector('#modal [data-cmd="style"]')?.textContent==='Creatures · Hybrid'&&
      document.querySelector('#modal [data-cmd="speed"]')?.textContent==='Look speed · Normal');
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    // All recovery paths must produce a usable pack, not an invisible paused panel.
    await p.keyboard.press('i');
    await p.waitForFunction(()=>document.querySelector('#modal').open&&
      document.querySelector('#dialog-title').textContent==='Macar’s pack');
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
  }
  if(shotDir)await p.screenshot({path:path.join(shotDir,'recovery-'+vp+'.png')});
  console.log('PASS '+vp+' corrupt JSON/inventory recovery, usable pack, exact backup preservation, malformed options, partial talents and legacy room');
}

// Forced colors remove the HUD gradient. Keep the menu lines on an
// opaque system surface rather than directly over the dungeon.
async function checkForcedMenu(p,vp){
  const session=await p.createCDPSession();
  const menu='#tools [data-cmd="menu"]';
  try{
    await session.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});
    await p.$eval(menu,button=>{
      const background=getComputedStyle(button).backgroundColor;
      const stroke=getComputedStyle(button.querySelector('svg')).stroke;
      if(!matchMedia('(forced-colors:active)').matches||!background.startsWith('rgb(')||stroke===background)
        throw Error('Forced menu foreground '+stroke+' on '+background);
    });
    if(vp==='phone')await p.tap(menu);
    else {await p.focus(menu);await p.keyboard.press('Enter');}
    await p.waitForSelector('#modal.menu[open]',{visible:true,timeout:5000});
    if(vp==='phone')await p.tap('#modal [data-cmd="close"]');
    else await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('#modal').open,{timeout:5000});
  }finally{
    await session.send('Emulation.setEmulatedMedia',{features:[]});
    await session.detach();
  }
  console.log('PASS '+vp+' forced-color menu surface and activation');
}

// Exercise the default entry point separately from the preserved classic game.
// Tab opens the pack during play, but must never dismiss a paused dialog.
async function checkModalKeyboard(p,vp){
  await p.keyboard.press('Tab');
  await p.waitForFunction(()=>document.querySelector('#modal').open&&
    document.querySelector('#dialog-title').textContent==='Macar’s pack');
  for(const [key,focus] of [['Tab','ale'],['Shift+Tab','close']]){
    if(key==='Shift+Tab')await p.keyboard.down('Shift');
    try{await p.keyboard.press('Tab');}
    finally{if(key==='Shift+Tab')await p.keyboard.up('Shift');}
    if(!await p.evaluate(()=>document.querySelector('#modal').open))
      throw Error(key+' dismissed the pack instead of navigating focus');
    const command=await p.evaluate(()=>document.activeElement?.dataset.cmd);
    if(command!==focus)throw Error(key+' focused '+command+' instead of '+focus);
  }
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  await p.keyboard.press('i');
  await p.waitForFunction(()=>document.querySelector('#modal').open);
  await p.keyboard.press('i');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  console.log('PASS '+vp+' pack Tab/Shift+Tab navigation, Escape dismissal and I toggle');
  const menu='#tools [data-cmd="menu"]';
  await p.focus(menu);
  await p.keyboard.down('Shift');
  try{await p.keyboard.press('Tab');}
  finally{await p.keyboard.up('Shift');}
  if(!await p.evaluate(()=>!document.querySelector('#modal').open&&
    document.activeElement.matches('button[data-cmd]:focus-visible')))
    throw Error('Shift+Tab failed to reach a neighboring HUD button');
  await p.keyboard.press('Tab');
  if(!await p.evaluate(selector=>!document.querySelector('#modal').open&&
    document.activeElement.matches(selector),menu))
    throw Error('Tab failed to return to the HUD menu');
  console.log('PASS '+vp+' bidirectional HUD navigation');
  await p.keyboard.press('Enter');
  const slider=await p.waitForSelector('#modal[open] input[data-level]',{timeout:5000});
  try{
    await slider.focus();
    // Target the original node even if Chrome has already moved focus.
    const arrowOnSlider=()=>slider.evaluate(node=>node.dispatchEvent(new KeyboardEvent('keydown',{
      key:'ArrowRight',code:'ArrowRight',bubbles:true,cancelable:true
    })));
    if(!await arrowOnSlider())throw Error('Game intercepted an active volume slider');
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!document.querySelector('#modal').open,{timeout:5000});
    if(await arrowOnSlider())throw Error('Dismissed volume slider swallowed turn input');
    const unchanged=await slider.evaluate(node=>{
      const key='legendofmacar.underworld.book1.v2.options';
      const saved=localStorage.getItem(key);
      const label=node.nextElementSibling.textContent;
      node.value=node.value==='0'?'50':'0';
      node.dispatchEvent(new Event('input',{bubbles:true}));
      return localStorage.getItem(key)===saved&&node.nextElementSibling.textContent===label;
    });
    if(!unchanged)throw Error('Dismissed slider changed volume after Escape');
    console.log('PASS '+vp+' dismissed slider preserves saved volume');
  }finally{
    await p.keyboard.up('ArrowRight');
    await slider.dispose();
  }
  console.log('PASS '+vp+' volume slider releases arrow controls after Escape');
  await p.keyboard.press('k');
  await p.keyboard.press('i');
  await p.waitForSelector('#modal.pack[open]',{timeout:5000});
  await p.keyboard.press('k');
  await p.waitForSelector('#modal.forge[open]',{timeout:5000});
  console.log('PASS '+vp+' keyboard pack and crafting shortcuts');
  const recipe='#modal.forge[open] [data-cmd="craft"][data-arg="healing_potion"]';
  await p.focus(recipe);
  await p.keyboard.press('Enter');
  if(!await p.evaluate(selector=>document.activeElement?.matches(selector)&&
      document.activeElement.textContent.includes('resin 1/1'),recipe))
    throw Error('Keyboard brewing lost focus or spent the wrong ingredients');
  await p.keyboard.press('Enter');
  if(!await p.evaluate(selector=>document.querySelector(selector)?.disabled&&
      document.activeElement?.dataset.cmd==='close',recipe))
    throw Error('Exhausted recipe left another purchase focused');
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  console.log('PASS '+vp+' keyboard brewing keeps focus until ingredients run out');
}
// A repeated native Enter must not activate the newly focused button.
async function checkResetKeyboard(p,vp){
  await p.keyboard.press('Escape');
  const reset='#modal.menu [data-cmd="reset"]';
  await p.waitForSelector(reset,{visible:true});
  await p.focus(reset);
  try{
    await p.keyboard.down('Enter');
    await p.waitForSelector('#modal.reset [data-cmd="fresh"]',{visible:true});
    await p.keyboard.down('Enter');
    if(!await p.evaluate(()=>document.querySelector('#modal.reset')?.open&&
        document.activeElement?.matches('.choice.primary[data-cmd="close"]')))
      throw Error('Held Enter activated a command or failed to focus Cancel');
  }finally{await p.keyboard.up('Enter');}
  await p.keyboard.press('Enter');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  console.log('PASS '+vp+' held Enter keeps reset pending and fresh Enter cancels');
  await p.keyboard.down('Space');
  try{
    await p.keyboard.press('Escape');
    await p.waitForSelector(reset,{visible:true});
    await p.focus(reset);
    await p.keyboard.down('Space');
  }finally{await p.keyboard.up('Space');}
  if(!await p.$('#modal.menu[open]'))throw Error('Held Space activated Reset after pausing');
  await p.keyboard.press('Space');
  await p.waitForSelector('#modal.reset[open]',{timeout:5000});
  await p.keyboard.press('Enter');
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  console.log('PASS '+vp+' held Space ignored and fresh Space activates Reset');
}
// Simulate a failed first draw on a healthy canvas. Do not destroy the
// actual GPU context or rebuild resources during this UI recovery check.
async function checkGraphicsRetry(p,vp,live=false){
  const selector='#modal [data-cmd="retryGraphics"]';
  await p.evaluate(live=>{
    const scene=document.getElementById('scene');
    const {prepare,render}=MacarView;
    window.graphicsProbe={prepare,render,attempts:0};
    MacarView.prepare=()=>{};
    MacarView.render=(...args)=>{
      if(++window.graphicsProbe.attempts===1)throw Error('Simulated first draw failure');
      return render(...args);
    };
    if(!live){
      scene.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
      scene.dispatchEvent(new Event('webglcontextrestored'));
    }
  },live);
  try{
    await p.waitForSelector(selector,{visible:true,timeout:5000});
    if(!await p.$eval(selector,b=>document.activeElement===b))throw Error('Retry graphics lost focus');
    if(vp==='phone')await p.tap(selector);
    else await p.keyboard.press('Enter');
    await p.waitForFunction(()=>window.graphicsProbe.attempts===2&&document.querySelector('#modal.menu[open]')&&
      !document.querySelector('[data-recovery]'),{timeout:5000});
    await p.click('#modal [data-cmd="close"]');
    await p.waitForFunction(()=>window.graphicsProbe.attempts>2&&!document.querySelector('#modal').open,{timeout:5000});
    console.log('PASS '+vp+(live?' live draw':' simulated graphics')+' retry waits for explicit resume');
  }finally{
    await p.evaluate(()=>{
      const {prepare,render}=window.graphicsProbe;
      Object.assign(MacarView,{prepare,render});
      delete window.graphicsProbe;
    });
  }
}

// Observe inputs at the real simulation boundary while Chrome sends native
// key repeats across a menu pause. Restore the prototype after the probe.
async function checkPauseRepeat(p,vp){
  await p.evaluate(()=>{
    const proto=MacarWorld.Expedition.prototype;
    window.pauseTick=proto.tick;window.pauseFrames=[];window.pauseReleases=[];
    window.pauseKeyup=e=>window.pauseReleases.push({key:e.key,code:e.code});
    document.addEventListener('keyup',window.pauseKeyup);
    proto.tick=function(dt,input){
      window.pauseFrames.push({...input,frame:input});
      return window.pauseTick.call(this,dt,input);
    };
  });
  const keys=['w','1','2'];
  try{
    for(const key of keys)await p.keyboard.down(key);
    await p.waitForFunction(()=>window.pauseFrames.some(i=>i.forward&&i.attack&&i.block));
    await p.keyboard.press('Escape');
    await p.waitForSelector('#modal button[data-cmd="close"]',{visible:true});
    await p.click('#modal button[data-cmd="close"]');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    await p.evaluate(()=>{window.pauseFrames=[];});
    // A second down without up is an auto-repeat in Puppeteer/Chrome.
    for(const key of keys)await p.keyboard.down(key);
    await p.waitForFunction(()=>window.pauseFrames.length>=5);
    if(await p.evaluate(()=>window.pauseFrames.some(i=>i.forward||i.attack||i.block)))
      throw Error('Held key repeat rearmed gameplay after pause');
    for(const key of keys)await p.keyboard.up(key);
    await p.evaluate(()=>{window.pauseFrames=[];});
    for(const key of keys)await p.keyboard.down(key);
    await p.waitForFunction(()=>window.pauseFrames.some(i=>i.forward&&i.attack&&i.block));
    for(const key of keys)await p.keyboard.up(key);
    for(const [key,label,action] of [['Digit1','!','attack'],['Digit2','@','block']]){
      // Verify a held input reached the game before testing its release.
      // A down/up pair wholly between frames is a separate buffered tap.
      await p.evaluate(()=>{window.pauseReleases=[];window.pauseFrames=[];});
      await p.keyboard.down(key);
      await p.waitForFunction(action=>window.pauseFrames.some(i=>i[action]),{},action);
      await p.keyboard.down('ShiftLeft');
      await p.keyboard.up(key);
      if(!await p.evaluate((code,label)=>window.pauseReleases.some(e=>e.code===code&&e.key===label),key,label))
        throw Error('Missing shifted keyup '+key+' '+label);
      await p.evaluate(()=>{window.pauseFrames=[];});
      await p.waitForFunction(()=>window.pauseFrames.length>=5);
      if(await p.evaluate(action=>window.pauseFrames.some(i=>i[action]||!i.run),action))
        throw Error('Shifted '+action+' release left stale input');
      await p.keyboard.up('ShiftLeft');
    }
    // Deliver both transitions synchronously. Several simulation substeps
    // can share one input sample, but only the first frame may guard.
    await p.evaluate(()=>{
      window.pauseFrames=[];
      for(const type of ['keydown','keyup']){
        document.dispatchEvent(new KeyboardEvent(type,{key:'2',code:'Digit2',bubbles:true}));
      }
    });
    await p.waitForFunction(()=>new Set(window.pauseFrames.map(i=>i.frame)).size>=3);
    if(!await p.evaluate(()=>window.pauseFrames.every(i=>!!i.block===(i.frame===window.pauseFrames[0].frame))))
      throw Error('Quick guard tap lost or persisted across frames');
    await p.keyboard.down('ShiftLeft');await p.keyboard.down('ShiftRight');
    await p.keyboard.up('ShiftRight');
    await p.evaluate(()=>{window.pauseFrames=[];});
    await p.waitForFunction(()=>window.pauseFrames.length>=5);
    if(await p.evaluate(()=>window.pauseFrames.some(i=>!i.run)))throw Error('Releasing one Shift stopped the other');
    await p.keyboard.up('ShiftLeft');
    console.log('PASS '+vp+' pause repeat, shifted attack/guard release and dual-Shift controls');
  }finally{
    for(const key of [...keys,'ShiftLeft','ShiftRight'])await p.keyboard.up(key);
    await p.evaluate(()=>{MacarWorld.Expedition.prototype.tick=window.pauseTick;delete window.pauseTick;delete window.pauseFrames;document.removeEventListener('keyup',window.pauseKeyup);delete window.pauseKeyup;delete window.pauseReleases;});
  }
}
// Native Chrome mouse events with one deliberately suppressed pointerup model
// event loss. This does not reproduce a physical release outside the window.
async function checkDragRelease(p,vp){
  const point=await p.evaluate(()=>{
    const game=document.querySelector('#game'),proto=MacarWorld.Expedition.prototype;
    window.dragProbe={face:proto.face,lock:Object.getOwnPropertyDescriptor(game,'requestPointerLock'),
      calls:0,suppressed:0,moves:[]};
    const probe=window.dragProbe;
    proto.face=function(dx,dy){
      if(dx||dy)probe.calls++;
      return probe.face.apply(this,arguments);
    };
    Object.defineProperty(game,'requestPointerLock',{configurable:true,value:()=>{throw Error('Drag-look probe');}});
    probe.up=e=>{
      if(e.pointerType==='mouse'&&e.button===0&&!probe.suppressed){
        probe.suppressed++;e.stopImmediatePropagation();
      }
    };
    probe.move=e=>{if(e.pointerType==='mouse')probe.moves.push(e.buttons);};
    window.addEventListener('pointerup',probe.up,true);
    window.addEventListener('pointermove',probe.move,true);
    return {x:innerWidth*.55,y:innerHeight*.48};
  });
  let pressed=false;
  try{
    await p.mouse.move(point.x,point.y);
    await p.mouse.down();pressed=true;
    await p.mouse.move(point.x+30,point.y+10);
    await p.waitForFunction(()=>window.dragProbe.calls>0);
    await p.mouse.up();pressed=false;
    const before=await p.evaluate(()=>{
      if(window.dragProbe.suppressed!==1)throw Error('Missing synthetic pointerup suppression');
      if(document.pointerLockElement)throw Error('Drag probe unexpectedly acquired pointer lock');
      window.dragProbe.moves=[];return window.dragProbe.calls;
    });
    await p.mouse.move(point.x+50,point.y+10);
    await p.mouse.move(point.x+70,point.y+10);
    const released=await p.evaluate(()=>({calls:window.dragProbe.calls,moves:window.dragProbe.moves}));
    if(released.moves.length<2||released.moves.some(buttons=>buttons!==0))
      throw Error('Missing native buttons=0 movement after synthetic release loss');
    if(released.calls!==before)throw Error('Released manual drag still rotates the camera');
    await p.mouse.down();pressed=true;
    await p.mouse.move(point.x+40,point.y+20);
    await p.waitForFunction(count=>window.dragProbe.calls>count,{},before);
    await p.mouse.up();pressed=false;
    await p.evaluate(()=>{
      const game=document.querySelector('#game');
      const stylus=(type,x,buttons)=>game.dispatchEvent(new PointerEvent(type,{
        bubbles:true,pointerType:'pen',pointerId:77,clientX:x,clientY:140,
        button:type==='pointerdown'?0:-1,buttons
      }));
      const before=window.dragProbe.calls;
      stylus('pointerdown',200,1);
      stylus('pointermove',230,1);
      const held=window.dragProbe.calls;
      if(held<=before)throw Error('Stylus drag failed to turn');
      stylus('pointermove',260,0);
      if(window.dragProbe.calls!==held)throw Error('Stylus hover continued turning');
      for(const pointerType of ['mouse','touch','pen']){
        const count=window.dragProbe.calls;
        for(const type of ['pointerdown','pointerup']){
          const down=type==='pointerdown';
          game.dispatchEvent(new PointerEvent(type,{
            bubbles:true,pointerType,pointerId:78,button:0,buttons:down?1:0,
            clientX:innerWidth*.55+(down?0:32),clientY:innerHeight*.48
          }));
        }
        if(window.dragProbe.calls!==count+1)throw Error(pointerType+' missed release displacement');
      }
    });
    await p.evaluate(()=>{
      const proto=MacarWorld.Expedition.prototype,probe=window.dragProbe;
      probe.tick=proto.tick;probe.command=proto.command;
      probe.attacks=0;probe.blockFrames=0;
      proto.tick=function(dt,input){
        if(input?.block)probe.blockFrames++;
        probe.blocking=!!input?.block;
        probe.attacking=!!input?.attack;
        const result=probe.tick.apply(this,arguments);
        probe.guarding=this.guarding;
        return result;
      };
      proto.command=function(cmd){
        if(cmd==='attack')probe.attacks++;
        return probe.command.apply(this,arguments);
      };
    });
    await p.mouse.down();pressed=true;
    try{
      await p.mouse.down({button:'right'});
      await p.waitForFunction(()=>window.dragProbe.blockFrames>=2,{timeout:5000});
    }finally{await p.mouse.up({button:'right'});}
    await p.waitForFunction(()=>!window.dragProbe.blocking,{timeout:5000});
    await p.mouse.up();pressed=false;
    if(await p.evaluate(()=>window.dragProbe.attacks))throw Error('Guard chord fired an attack');
    console.log('PASS '+vp+' right click guards during drag without a tap attack');
    const priorTurns=await p.evaluate(()=>window.dragProbe.calls);
    await p.mouse.down({button:'right'});
    try{
      await p.mouse.down();pressed=true;
      await p.mouse.move(point.x+10,point.y+10);
      await p.waitForFunction(before=>window.dragProbe.calls>before&&window.dragProbe.blocking,
        {timeout:5000},priorTurns);
      await p.mouse.up();pressed=false;
    }finally{await p.mouse.up({button:'right'});}
    await p.waitForFunction(()=>!window.dragProbe.blocking,{timeout:5000});
    if(await p.evaluate(()=>window.dragProbe.attacks))throw Error('Guard-first drag fired an attack');
    console.log('PASS '+vp+' guard-first mouse drag turns without attacking');
    await p.hover('#actions [data-cmd="attack"]');
    await p.mouse.down();pressed=true;
    try{
      await p.mouse.down({button:'right'});
      await p.waitForFunction(()=>{
        const probe=window.dragProbe;
        return probe.attacking&&probe.blocking&&probe.guarding;
      },{timeout:8000});
      await p.mouse.up();pressed=false;
      await p.waitForFunction(()=>!window.dragProbe.attacking&&window.dragProbe.guarding,{timeout:5000});
    }finally{await p.mouse.up({button:'right'});}
    await p.waitForFunction(()=>!window.dragProbe.guarding&&!window.dragProbe.blocking,{timeout:5000});
    if(await p.evaluate(()=>window.dragProbe.attacks!==1))throw Error('Strike chord repeated attack input');
    console.log('PASS '+vp+' right click guards through Strike release');
    await p.hover('#actions [data-cmd="attack"]');
    await p.mouse.down({button:'right'});
    try{
      await p.waitForFunction(()=>window.dragProbe.blocking,{timeout:5000});
      await p.mouse.down();pressed=true;
      await p.waitForFunction(()=>window.dragProbe.attacking&&window.dragProbe.blocking,{timeout:5000});
    }finally{await p.mouse.up({button:'right'});}
    await p.waitForFunction(()=>window.dragProbe.attacking&&!window.dragProbe.blocking,{timeout:5000});
    await p.mouse.up();pressed=false;
    await p.waitForFunction(()=>!window.dragProbe.attacking,{timeout:5000});
    if(await p.evaluate(()=>window.dragProbe.attacks!==2))throw Error('Guard-first Strike did not dispatch once');
    console.log('PASS '+vp+' guard-first Strike survives right release');
    await p.evaluate(()=>{
      const control=document.querySelector('#actions [data-cmd="guard"]');
      control.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'pen',pointerId:81,button:0,buttons:1,bubbles:true}));
    });
    await p.waitForFunction(()=>window.dragProbe.blocking,{timeout:5000});
    await p.evaluate(()=>document.dispatchEvent(new PointerEvent('lostpointercapture',{
      pointerType:'pen',pointerId:81,buttons:0,bubbles:true
    })));
    await p.waitForFunction(()=>!window.dragProbe.blocking&&!window.dragProbe.guarding,{timeout:5000});
    console.log('PASS '+vp+' lost pen capture releases Block');
    console.log('PASS '+vp+' release displacement turns without a move event');
    console.log('PASS '+vp+' synthetic pen hover stops drag');
    console.log('PASS '+vp+' manual drag stops after synthetic release loss and rearms on a fresh native press');
  }finally{
    // Remove suppression before releasing any button left down by a failure.
    try{await p.evaluate(()=>window.removeEventListener('pointerup',window.dragProbe.up,true));}
    finally{
      try{if(pressed)await p.mouse.up();}
      finally{await p.evaluate(()=>{
        const probe=window.dragProbe,game=document.querySelector('#game');
        window.removeEventListener('pointermove',probe.move,true);
        MacarWorld.Expedition.prototype.face=probe.face;
        if(probe.tick){
          MacarWorld.Expedition.prototype.tick=probe.tick;
          MacarWorld.Expedition.prototype.command=probe.command;
        }
        if(probe.lock)Object.defineProperty(game,'requestPointerLock',probe.lock);
        else delete game.requestPointerLock;
        delete window.dragProbe;
      });}
    }
  }
}
// Synthetic multi-contact PointerEvents in a real phone-sized Chrome page.
// Physical touch hardware remains a separate acceptance check.
async function checkPortraitGuide(p){
  const original=p.viewport();
  try{
    await p.setViewport({...original,width:320,height:568});
    const gap=await p.evaluate(()=>{
      const box=id=>document.querySelector(id).getBoundingClientRect();
      const party=box('#party'),quest=box('#quest'),breath=box('.breath');
      if(!quest.height||!party.height||!breath.height)throw Error('Missing exploration HUD');
      return {quest:party.top-quest.bottom,stick:box('#stick').top-party.bottom,
        stamina:breath.top-party.top};
    });
    if(Object.values(gap).some(value=>value<0))throw Error('Portrait HUD overlap '+JSON.stringify(gap));
  }finally{
    await p.setViewport(original);
  }

  await p.tap('[data-cmd="menu"]');
  await p.waitForSelector('#modal[open] [data-cmd="help"]',{visible:true});
  await p.tap('#modal [data-cmd="help"]');
  const back='#modal[open] .inner [data-cmd="close"]';
  await p.waitForFunction(()=>document.querySelector('#dialog-title')?.textContent==='How to play');
  const layout=await p.evaluate(()=>{
    const guide=document.querySelector('#modal');
    const box=guide.getBoundingClientRect();
    return {overflow:guide.scrollWidth-guide.clientWidth,left:box.left,right:box.right,
      width:innerWidth,top:guide.scrollTop,copy:guide.innerText};
  });
  if(layout.overflow>1||layout.left<0||layout.right>layout.width+1||layout.top>1||
    !layout.copy.includes('Tap the stick')||!layout.copy.includes('Walk alone'))
    throw Error('Portrait guide layout or touch instructions failed '+JSON.stringify(layout));
  // Tap scrolls the bottom action into view and exercises its hit target.
  await p.tap(back);
  await p.waitForFunction(()=>!document.querySelector('#modal').open);
  console.log('PASS portrait touch guide fits horizontally and returns to gameplay');
}

async function checkTouchOwnership(p,vp){
  if(vp!=='phone')return;
  const result=await p.evaluate(()=>{
    const game=document.querySelector('#game'),proto=MacarWorld.Expedition.prototype;
    const face=proto.face,calls=[];
    proto.face=function(dx,dy){if(dx||dy)calls.push([dx,dy]);return face.apply(this,arguments);};
    const emit=(type,id,x,y)=>game.dispatchEvent(new PointerEvent(type,{
      bubbles:true,pointerType:'touch',pointerId:id,clientX:x,clientY:y,
      button:type==='pointerdown'?0:-1,buttons:type==='pointerup'||type==='pointercancel'?0:1
    }));
    const left=innerWidth*.15,right=innerWidth*.65,low=innerHeight*.60,high=innerHeight*.25;
    try{
      if(document.pointerLockElement||document.querySelector('#modal').open)throw Error('Touch fixture needs open gameplay');
      emit('pointerdown',101,left,low);
      emit('pointermove',101,left,low-40);
      emit('pointerdown',102,right,high);
      emit('pointermove',102,right+20,high);
      emit('pointerdown',103,right+50,high);
      emit('pointermove',103,right+75,high);
      emit('pointerup',103,right+75,high);
      emit('pointerdown',104,left+20,low);
      emit('pointermove',104,left+40,low);
      emit('pointerup',104,left+40,low);
      emit('pointermove',102,right+40,high);
      emit('pointerup',102,right+40,high);
      emit('pointerdown',105,right,high);
      emit('pointermove',105,right+20,high);
      emit('pointerup',105,right+20,high);
      return calls;
    }finally{
      for(const id of [101,102,103,104,105])emit('pointercancel',id,0,0);
      proto.face=face;
    }
  });
  if(result.length!==3||result.some(([dx,dy])=>Math.abs(dx-.116)>1e-6||Math.abs(dy)>1e-6))
    throw Error('Extra touch stole camera ownership: '+JSON.stringify(result));
  console.log('PASS '+vp+' synthetic multi-contact touch retains look owner, ignores extra movement contact and rearms');
}
// Verify held attack/guard ownership at the live simulation input boundary.
// The contacts are synthetic; a physical phone remains a separate QA gate.
async function checkTouchCombatOwnership(p,vp){
  if(vp!=='phone')return;
  await p.evaluate(()=>{
    const proto=MacarWorld.Expedition.prototype;
    window.touchCombatTick=proto.tick;window.touchCombatFrames=[];
    proto.tick=function(dt,input){
      window.touchCombatFrames.push({...input});
      return window.touchCombatTick.call(this,dt,input);
    };
    window.touchCombatEmit=(type,id,cmd)=>{
      const target=cmd?document.querySelector('#game [data-cmd="'+cmd+'"]'):document.querySelector('#game');
      if(!target)throw Error('Missing touch combat control '+cmd);
      target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,
        button:type==='pointerdown'?0:-1,buttons:type==='pointerdown'?1:0}));
    };
  });
  try{
    for(const [cmd,action,id] of [['attack','attack',201],['guard','block',203]]){
      await p.evaluate((cmd,id)=>{
        window.touchCombatFrames=[];
        window.touchCombatEmit('pointerdown',id,cmd);
        window.touchCombatEmit('pointerdown',id+1,cmd);
        window.touchCombatEmit('pointerup',id+1);
      },cmd,id);
      await p.waitForFunction(()=>window.touchCombatFrames.length>=3);
      if(!await p.evaluate(action=>window.touchCombatFrames.every(i=>i[action]),action))
        throw Error('Duplicate touch release interrupted held '+action);
      await p.evaluate(id=>{
        window.touchCombatFrames=[];window.touchCombatEmit('pointercancel',id);
      },id);
      await p.waitForFunction(()=>window.touchCombatFrames.length>=3);
      if(await p.evaluate(action=>window.touchCombatFrames.some(i=>i[action]),action))
        throw Error('Owner cancellation left held '+action);
    }
    console.log('PASS '+vp+' duplicate touch combat contacts preserve initiating owner; cancellation releases');
  }finally{
    await p.evaluate(()=>{
      for(const id of [201,202,203,204])window.touchCombatEmit('pointercancel',id);
      MacarWorld.Expedition.prototype.tick=window.touchCombatTick;
      delete window.touchCombatTick;delete window.touchCombatFrames;delete window.touchCombatEmit;
    });
  }
}
// Synthetic cover fixtures exercise the real threat calculation and HUD together.
async function checkSpellCue(p,vp){
  await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    g.spawn(0,['goblinShaman'],false);
    const caster=g.floor.foes[0][0];
    Object.assign(caster,{x:g.p.x,y:g.p.y-3,mode:'chase',aim:Math.PI,attack:'Cast',wind:.1,duration:.84,casting:true});
    g.s.combat={round:1};
    g.mobs=[caster];
    for(let i=0;i<12;i++)g.tick(1/60,{});
    const loaded=new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    if(loaded.shots.length!==1||!loaded.incoming()||loaded.incoming().seconds!==g.incoming().seconds)
      throw Error('Lost an incoming spell during reload');
    let hits=0;
    loaded.receive=()=>{hits++;};
    for(let i=0;i<30;i++)loaded.tick(1/60,{});
    if(hits!==1||loaded.shots.length)throw Error('Expected one restored spell contact');
  });
  console.log('PASS '+vp+' restored bolt warning and single impact');
  await p.evaluate(()=>{
    const proto=MacarWorld.Expedition.prototype;
    window.originalIncoming=proto.incoming;window.spellCover='beyond';
    proto.incoming=function(){
      const probe=Object.create(this);
      probe.p={x:3,y:.4,yaw:0};probe.shots=[];
      probe.mobs=[{x:0,y:0,aim:Math.PI/2,wind:.5,hp:5,casting:true,attack:'Cast'}];
      probe.world={free:()=>true,clear:(a,b)=>window.spellCover==='beyond'?b.x<2.9:b.y>.1};
      return window.originalIncoming.call(probe);
    };
  });
  try{
    await p.waitForFunction(()=>document.querySelector('#focus .warn.arcane')?.textContent.includes('Spell'));
    await p.evaluate(()=>{window.spellCover='path';});
    await p.waitForFunction(()=>!document.querySelector('#focus .warn.arcane'));
    console.log('PASS '+vp+' spell HUD warns before contact-side cover and clears for blocked trajectory');
  }finally{
    await p.evaluate(()=>{MacarWorld.Expedition.prototype.incoming=window.originalIncoming;delete window.originalIncoming;delete window.spellCover;});
  }
}
// Exercise real dialog dismissal without spending food or rolling for the pack.
async function checkCrowdAim(p,vp){
  const seed=await p.evaluateOnNewDocument(()=>localStorage.removeItem('legendofmacar.underworld.book1.v2'));
  try{await p.reload({waitUntil:'load',timeout:60000});}
  finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  // Hold the two actors still so only the camera changes their priority.
  await p.evaluate(()=>{
    MacarWorld.Expedition.prototype.tick=function(){
      if(window.crowdFixture)return;
      this.mobs=[];
      this.spawn(0,['orc','goblin'],false);
      this.s.combat={round:1};
      const [orc,goblin]=this.mobs;
      for(const [m,a] of [[orc,.1],[goblin,-.1]]){
        Object.assign(m,{x:this.p.x+5*Math.sin(a),y:this.p.y-5*Math.cos(a),mode:'chase',cd:8});
      }
      this.p.yaw=.1;
      window.crowdFixture=this;
    };
  });
  await p.waitForFunction(()=>document.querySelector('#focus h2')?.textContent==='Orc',{timeout:8000});
  const match=await p.evaluate(async()=>{
    const g=window.crowdFixture;
    g.p.yaw=-.1;
    await new Promise(requestAnimationFrame);
    return g.encounterTarget()?.name==='Goblin'&&document.querySelector('#focus h2')?.textContent==='Goblin';
  });
  if(!match)throw Error('Crowd target lagged behind aim');
  await p.keyboard.press('z');
  if(!await p.evaluate(()=>window.crowdFixture.locked?.name==='Goblin'))throw Error('Track selected the wrong foe');
  console.log('PASS '+vp+' crowd label and Track agree after turning');
  await p.keyboard.press('z');
  const shifted=await p.evaluate(async()=>{
    const g=window.crowdFixture;
    if(g.locked)return false;
    g.p.x+=1;
    await new Promise(requestAnimationFrame);
    return g.encounterTarget()?.name==='Orc'&&document.querySelector('#focus h2')?.textContent==='Orc';
  });
  if(!shifted)throw Error('Crowd target lagged after moving sideways');
  await p.keyboard.press('z');
  if(!await p.evaluate(()=>window.crowdFixture.locked?.name==='Orc'))throw Error('Track missed the nearer orc');
  console.log('PASS '+vp+' crowd label and Track agree after moving sideways');
  await p.keyboard.press('z');
  const overtaken=await p.evaluate(async()=>{
    const g=window.crowdFixture;
    const goblin=g.mobs.find(m=>m.name==='Goblin');
    Object.assign(goblin,{x:g.p.x+3.5*Math.sin(g.p.yaw),y:g.p.y-3.5*Math.cos(g.p.yaw),walking:true});
    await new Promise(requestAnimationFrame);
    return g.encounterTarget()===goblin&&document.querySelector('#focus h2')?.textContent==='Goblin';
  });
  if(!overtaken)throw Error('Stationary aim missed a moving contender');
  await p.keyboard.press('z');
  if(!await p.evaluate(()=>window.crowdFixture.locked?.name==='Goblin'))throw Error('Track missed a moving contender');
  console.log('PASS '+vp+' Track follows a moving contender');
  await p.keyboard.press('z');
  await p.evaluate(()=>{
    const g=window.crowdFixture;
    g.p.x-=1;
    g.p.yaw=0;
    const [orc,goblin]=g.mobs;
    Object.assign(orc,{x:g.p.x,y:g.p.y-15});
    Object.assign(goblin,{x:g.p.x,y:g.p.y+5,walking:false});
  });
  await p.waitForFunction(()=>document.querySelector('#focus h2')?.textContent==='Orc',{timeout:5000});
  await p.keyboard.press('z');
  await p.waitForFunction(()=>!window.crowdFixture.locked&&
    document.querySelector('#notice')?.textContent.includes('within 14 m'),{timeout:5000});
  console.log('PASS '+vp+' Track explains visible target distance');
  await p.evaluate(()=>{
    const g=window.crowdFixture;
    Object.assign(g.mobs[1],{x:g.p.x+5*Math.sin(.4),y:g.p.y-5*Math.cos(.4)});
  });
  const lock='#focus [data-cmd="lock"]';
  await p.waitForFunction(()=>document.querySelector('#focus h2')?.textContent==='Goblin'&&
    window.crowdFixture.runeTarget()?.name==='Goblin',{timeout:5000});
  if(vp==='phone')await p.tap(lock);
  else await p.keyboard.press('z');
  if(!await p.evaluate(()=>window.crowdFixture.locked?.name==='Goblin'))throw Error('Reachable foe hidden behind distant target');
  console.log('PASS '+vp+' Rune and Track agree across mixed ranges');
  await p.keyboard.press('z');
  await p.evaluate(()=>{
    const g=window.crowdFixture;
    g.p.yaw=0;
    Object.assign(g.mobs[1],{x:g.p.x+2*Math.sin(.65),y:g.p.y-2*Math.cos(.65)});
  });
  await p.waitForFunction(()=>document.querySelector('#focus h2')?.textContent==='Orc'&&
    window.crowdFixture.maulTarget?.name==='Goblin'&&
    document.querySelector('#hint')?.textContent.includes('↗'),{timeout:5000});
  await p.evaluate(()=>{window.crowdFixture.p.yaw=-.2;});
  await p.waitForFunction(()=>!document.querySelector('#hint')?.textContent.includes('↗'),{timeout:5000});
  console.log('PASS '+vp+' nearby strike cue clears after turning');
}

async function checkEyeAim(p,vp){
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book);
    for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
    return g.s;
  });
  const seed=await p.evaluateOnNewDocument(state=>localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(state)),save);
  try{await p.reload({waitUntil:'load',timeout:60000});}
  finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  // Hold the blink open while the HUD refreshes. The next test reloads the page.
  await p.evaluate(()=>{
    const tick=MacarWorld.Expedition.prototype.tick;
    MacarWorld.Expedition.prototype.tick=function(...args){
      if(window.eyeFixture && this!==window.eyeFixture)return tick.apply(this,args);
      if(window.eyeFixture)return;
      const eye=this.tyrant;
      this.s.ix=eye.ix;
      this.mobs=[eye];
      this.alert(eye.ix);
      this.setGaze(eye,false);
      Object.assign(this.p,{x:20.865,y:-3.829,yaw:3.84,pitch:0});
      window.eyeFixture=this;
    };
  });
  const expect=label=>p.waitForFunction(value=>document.querySelector('#hint').textContent.includes(value),{timeout:8000},label);
  await expect('Eye shut · Find a clear shot');
  await p.evaluate(()=>{
    const g=window.eyeFixture;
    Object.assign(g.p,{x:g.tyrant.x,y:g.tyrant.y+5,yaw:0,pitch:1});
  });
  await expect('Eye shut · Aim down');
  await p.evaluate(()=>{window.eyeFixture.p.pitch=0;});
  await expect('Eye shut · Cast now');
  console.log('PASS '+vp+' Eye cover, vertical correction and cast prompt');
}

async function checkWorgDecision(p,vp){
  const id='legendofmacar.underworld.book1.v2';
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
    Object.assign(g.p,{x:16,y:16,yaw:Math.PI/2});
    g.s.ix=3;
    for(let i=0;i<300&&!g.approach();i++)g.tick(.02,{forward:1});
    for(let i=0;i<15;i++)g.tick(.02,{forward:1});
    if(g.approach()?.ix!==12)throw Error('Missing first pen');
    g.s.bag.rations=3;
    return g.s;
  });
  if(vp==='phone')save.bag.rations=1;
  const seed=await p.evaluateOnNewDocument((k,state)=>localStorage.setItem(k,JSON.stringify(state)),id,save);
  try{await p.reload({waitUntil:'load',timeout:60000});}
  finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
  // Isolate the input sequence from patrol movement until the next reload.
  await p.waitForFunction(()=>document.querySelector('#loading').hidden);
  await p.evaluate(()=>{MacarWorld.Expedition.prototype.tick=()=>{};});
  const approach='#prompt [data-cmd="approach"]';
  const decision='#modal.approach[open] [data-arg="12"]';
  const activate=selector=>vp==='phone'?p.tap(selector):p.click(selector);
  for(const cmd of ['check','bait',null]){
    await p.waitForSelector(approach,{visible:true,timeout:5000});
    if(vp==='phone')await activate(approach);else await p.keyboard.press('b');
    const choice=decision+'[data-cmd="'+(cmd||'bait')+'"]';
    await p.waitForSelector(choice,{visible:true,timeout:5000});
    const warned=await p.$eval('#modal.approach',d=>d.textContent.includes('Last ration.'));
    if(warned!==(save.bag.rations===1))throw Error('Incorrect last ration warning');
    if(cmd)await checkDismissedChoice(p,choice);
    else await activate(choice);
  }
  const state=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),id);
  if(state.bag.rations!==save.bag.rations-1||!state.floors[4].cleared.includes(12)||state.combat)
    throw Error('Expected one peaceful ration trade');
  console.log('PASS '+vp+' dismissed pen decisions and one ration spent');
  if(vp!=='phone')return;
  save.bag.rations=0;
  const empty=await p.evaluateOnNewDocument((k,state)=>localStorage.setItem(k,JSON.stringify(state)),id,save);
  try{
    await p.reload({waitUntil:'load',timeout:60000});
    await p.waitForFunction(()=>document.querySelector('#loading').hidden);
    await p.evaluate(()=>{MacarWorld.Expedition.prototype.tick=()=>{};});
    await p.waitForSelector(approach,{visible:true,timeout:5000});
    await activate(approach);
    await p.waitForSelector(decision,{visible:true,timeout:5000});
    await p.setViewport({...VP.phone,width:320,height:480,deviceScaleFactor:1});
    const reconsider='#modal.approach[open] .choice[data-cmd="close"]';
    await p.evaluate(()=>{
      const dialog=document.querySelector('#modal.approach[open]');
      if(!dialog.textContent.includes('No rations left')||!dialog.querySelector('[data-cmd="bait"]:disabled'))
        throw Error('Empty pen offer still recommends bait');
    });
    for(const selector of [decision+'[data-cmd="check"]',reconsider]){
      await p.$eval(selector,button=>{
        button.scrollIntoView({block:'center'});
        const r=button.getBoundingClientRect();
        if(button.disabled||!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error('Blocked pen choice '+button.textContent);
      });
    }
    await p.tap(reconsider);
    await p.waitForFunction(()=>!document.querySelector('#modal').open,{timeout:5000});
    console.log('PASS narrow empty pen choices and reconsider');
  }finally{
    await p.removeScriptToEvaluateOnNewDocument(empty.identifier);
    await p.setViewport(VP.phone);
  }
}

async function checkNozShop(p,vp){
  if(vp!=='phone')return;
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    g.floor.lever=true;g.travel(2);
    const trader=g.items.find(o=>o.act==='noz');
    g.s.ix=trader.ix;
    g.floor.cleared.push(trader.ix);g.floor.foes[trader.ix]=[];
    Object.assign(g.p,{x:trader.x,y:trader.y+1.3,yaw:0});
    g.s.bag.gp=100;g.s.flags.bronze=true;
    return g.s;
  });
  const shop='#modal.shop[open]';
  const check=gold=>p.$eval(shop,(dialog,gold)=>{
    const balance=dialog.querySelector('.inner>small'),rows=dialog.querySelectorAll('.choice');
    if(balance.textContent!==gold+' gold'||rows.length!==4||dialog.scrollHeight>dialog.clientHeight+1||
       dialog.scrollWidth>dialog.clientWidth+1)throw Error('Noz stock or balance clipped at '+gold+' gold');
    for(const el of [balance,dialog.querySelector('.dismiss'),...rows]){
      const r=el.getBoundingClientRect();
      if(r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth||
         !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        throw Error('Obscured shop control '+el.outerHTML);
    }
  },gold);
  try{
    await p.setViewport({...VP.phone,width:480,height:280,deviceScaleFactor:1});
    const seed=await p.evaluateOnNewDocument(state=>localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(state)),save);
    try{await p.reload({waitUntil:'load',timeout:60000});}
    finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
    await p.waitForFunction(()=>document.querySelector('#loading').hidden);
    await p.evaluate(()=>document.addEventListener('pointerdown',e=>{
      window.shopUseId=e.pointerId;
    },{once:true,capture:true}));
    await p.tap('#prompt [data-cmd="use"]');
    await p.$eval(shop+' [data-arg="starmetal"]',item=>{
      const id=window.shopUseId;
      if(!Number.isInteger(id))throw Error('No opening touch recorded');
      // Replay a late Use click after another finger reaches the stock.
      item.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',pointerId:id+1}));
      item.dispatchEvent(new PointerEvent('click',{bubbles:true,detail:1,pointerType:'touch',pointerId:id}));
      delete window.shopUseId;
    });
    await check(100);
    console.log('PASS overlapping shop touches preserve gold');
    await p.tap(shop+' [data-arg="starmetal"]');
    await check(75);
    await p.tap(shop+' [data-arg="bronze"]');
    await check(125);
    const session=await p.createCDPSession();
    try{
      await p.setViewport({...VP.phone,width:320,height:240,deviceScaleFactor:1});
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44,right:44,bottom:34}});
      await p.$eval(shop,dialog=>{
        dialog.scrollTop=dialog.scrollHeight;
        for(const selector of ['.dismiss','.inner>small','[role=status]']){
          const el=dialog.querySelector(selector),r=el.getBoundingClientRect();
          if(r.left<44||r.right>innerWidth-44||r.bottom>innerHeight-34||r.top<0||
             !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
            throw Error('Noz control outside safe area: '+selector);
        }
      });
      await p.tap(shop+' .dismiss');
    }finally{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
      await session.detach();
    }
    await p.waitForSelector(shop,{hidden:true,timeout:5000});
    console.log('PASS short phone keeps Noz stock, balance and Close visible through purchase and sale');
  }finally{await p.setViewport(VP.phone);}
}

async function checkVeinCut(p){
  const original=p.viewport();
  try{
    await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
    const {save,ix}=await p.evaluate(async()=>{
      const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
      const g=new MacarWorld.Expedition(book,null,()=>.5);
      for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
      const ore=g.items.find(i=>i.act==='ore'),ix=ore.ix;
      g.s.ix=ix;
      g.floor.visited.push(ix);
      g.floor.cleared.push(ix);
      g.floor.foes[ix]=[];
      g.floor.pin=ix;
      Object.assign(g.p,MacarWorld.offset(ore,2,0,-2),{yaw:Math.PI,pitch:0});
      return {save:g.s,ix};
    });
    const seed=await p.evaluateOnNewDocument(state=>{
      localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(state));
    },save);
    try{await p.reload({waitUntil:'load',timeout:60000});}
    finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
    await p.waitForFunction(()=>document.querySelector('#loading').hidden);
    const use='#prompt [data-cmd="use"][aria-label="Mine the seam"]';
    for(const mined of [false,true]){
      await p.keyboard.press('m');
      await p.waitForSelector('#modal.map[open] .maplabel.current[data-arg="'+ix+'"]',{visible:true});
      await p.evaluate(spent=>{
        const note=[...document.querySelectorAll('#modal p.sub')].find(el=>el.textContent.includes('Mine the seam'));
        if(spent?!!note:!note?.textContent.includes('Mine the seam · 2 m south · ahead'))
          throw Error('Unexpected Vein Cut bearing after mining='+spent+' '+note?.textContent);
        if(!note)return;
        note.scrollIntoView({block:'center',behavior:'instant'});
        const r=note.getBoundingClientRect();
        if(note.scrollWidth>note.clientWidth+1||!note.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error('Clipped Vein Cut bearing');
      },mined);
      await p.keyboard.press('Escape');
      await p.waitForSelector('#modal[open]',{hidden:true});
      if(!mined){
        await p.waitForSelector(use,{visible:true});
        await p.tap(use);
        await p.waitForSelector(use,{hidden:true});
      }
    }
    console.log('PASS Vein Cut map before and after mining at 320×568');
  }finally{await p.setViewport(original);}
}

async function checkReward(p,level,act,label,room){
  const original=p.viewport();
  try{
    await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
    const {save,ix}=await p.evaluate(async(level,act)=>{
      const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
      const g=new MacarWorld.Expedition(book,null,()=>.5);
      for(let n=2;n<=level;n++){g.floor.lever=true;g.travel(n);}
      const item=g.items.find(i=>i.act===act),ix=item.ix;
      g.s.ix=ix;
      g.floor.visited.push(ix);
      g.floor.pin=ix;
      Object.assign(g.p,{x:item.x-2,y:item.y,yaw:Math.PI/2,pitch:0});
      return {save:g.s,ix};
    },level,act);
    const use='#prompt [data-cmd="use"][aria-label="'+label+'"]';
    for(const stage of ['guarded','clear','taken']){
      if(stage!=='taken'){
        if(stage==='clear'){
          if(level>=8)for(const member of save.party)member.up=true;
          save.floors[level].cleared.push(ix);
          save.floors[level].foes[ix]=[];
        }
        const seed=await p.evaluateOnNewDocument(state=>{
          localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(state));
        },save);
        try{await p.reload({waitUntil:'load',timeout:60000});}
        finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
        await p.waitForFunction(()=>document.querySelector('#loading').hidden);
      }
      await p.keyboard.press('m');
      await p.waitForSelector('#modal.map[open] .maplabel.current[data-arg="'+ix+'"]',{visible:true});
      await p.evaluate((stage,label,room,level)=>{
        const notes=[...document.querySelectorAll('#modal p.sub')].filter(el=>/Take the tooth|Altar guarded|Relic guarded|Claim the Holy (Hammer|Anvil)/.test(el.textContent));
        const guard=level===7?'Altar guarded · Clear the hall':'Relic guarded · Clear the hall';
        const expected=stage==='guarded'?guard:stage==='clear'?label+' · 2 m east · ahead':'';
        if(expected?notes.length!==1||notes[0].textContent!==expected:notes.length)
          throw Error(room+' '+stage+' '+notes.map(n=>n.textContent));
        if(!expected)return;
        const note=notes[0];
        note.scrollIntoView({block:'center',behavior:'instant'});
        const r=note.getBoundingClientRect();
        if(note.scrollWidth>note.clientWidth+1||!note.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error('Clipped '+room+' note');
      },stage,label,room,level);
      await p.keyboard.press('Escape');
      await p.waitForSelector('#modal[open]',{hidden:true});
      if(stage==='clear'){
        await p.waitForSelector(use,{visible:true});
        if(level>=8){
          await p.evaluate(()=>{document.documentElement.style.webkitTextSizeAdjust='125%';});
          const checkClaim=button=>{
            const r=button.getBoundingClientRect();
            if(r.height<44||r.left<innerWidth*.41-1||r.right>innerWidth||
               !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
              throw Error('Portrait relic button outside the tap area');
            for(const el of document.querySelectorAll('#stick,#notice:not([hidden]),#hint,#actions,#party')){
              const b=el.getBoundingClientRect();
              if(r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)
                throw Error('Portrait relic button overlaps '+el.id);
            }
            return [r.x,r.y,r.width,r.height].join(',');
          };
          const before=await p.$eval(use,checkClaim);
          await p.keyboard.press('f');
          await p.waitForSelector('#notice.supplies',{visible:true,timeout:5000});
          if(await p.$eval(use,checkClaim)!==before)throw Error('Search moved the relic button');
        }
        await p.tap(use);
        await p.waitForSelector(use,{hidden:true});
      }
    }
    console.log('PASS '+room+' guard, '+act+' bearing and pickup at 320×568');
  }finally{await p.setViewport(original);}
}

async function checkBonesAim(p){
  for(const stage of ['far','close','fire']){
    const save=await p.evaluate(stage=>{
      return fetch('src/campaign/maps/campaign-levels.json').then(r=>r.json()).then(book=>{
        const g=new MacarWorld.Expedition(book,null,()=>.5);
        for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
        const ix=g.items.find(o=>o.act==='anvil').ix;
        g.s.ix=ix;
        g.floor.visited.push(ix);
        g.floor.cleared.push(ix);
        g.floor.foes[ix]=[];
        g.s.focus=1;
        const bones=g.area.props.find(o=>o.name==='Bones');
        const target=stage==='fire'?g.area.props.find(o=>o.brazier&&o.x<bones.x):bones;
        const x=bones.x-.66,y=bones.y-(stage==='close'?2.3:2.4);
        Object.assign(g.p,{x,y,yaw:Math.atan2(target.x-x,y-target.y),pitch:stage==='fire'?-.07:-.47});
        return g.s;
      });
    },stage);
    const seed=await p.evaluateOnNewDocument(state=>{
      localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(state));
    },save);
    try{await p.reload({waitUntil:'load',timeout:60000});}
    finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
    await p.waitForFunction(()=>document.querySelector('#loading').hidden);
    if(stage==='far'){
      await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('Move closer to examine the bones'));
      if(await p.$('#prompt [data-cmd="use"]'))throw Error('Distant bones offered another action');
      await p.keyboard.press('e');
      await p.waitForSelector('[aria-label="1 of 3 runes"]');
    }else if(stage==='close'){
      await p.tap('#prompt [aria-label="Examine bones"]');
      await p.waitForSelector('#modal.remains[open]');
      await p.keyboard.press('Escape');
    }else{
      await p.tap('#prompt [aria-label="Draw one rune"]');
      await p.waitForSelector('[aria-label="2 of 3 runes"]');
    }
  }
}
async function checkFieldForge(p,vp){
  if(vp!=='phone')return;
  const original=p.viewport(),forge='#modal.forge[open]';
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
    g.s.ix=13;
    delete g.s.eye;
    g.s.focus=2;
    g.floor.visited.push(13);
    g.floor.cleared.push(13);
    g.floor.foes[13]=[];
    return g.s;
  });
  try{
    await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
    const seed=await p.evaluateOnNewDocument(state=>{
      localStorage.setItem('legendofmacar.underworld.book1.v2',JSON.stringify(state));
    },save);
    try{await p.reload({waitUntil:'load',timeout:60000});}
    finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
    await p.waitForFunction(()=>document.querySelector('#loading').hidden);
    await p.tap('#tools [data-cmd="menu"]');
    await p.tap('#modal [data-cmd="forge"]');
    const search=forge+' [data-cmd="forgeSearch"][data-arg="3:13"]';
    await p.waitForSelector(search,{visible:true});
    const check=()=>p.$eval(forge,dialog=>{
      const note=[...dialog.querySelectorAll('p')].find(el=>el.textContent.includes('either brazier'));
      if(!note||!note.offsetHeight||note.scrollWidth>note.clientWidth+1)
        throw Error('Missing or clipped shared rune hint');
    });
    await check();
    await p.tap(search);
    await p.waitForSelector(forge+' [role="status"]',{visible:true});
    if(await p.$(search))throw Error('Forge supplies already searched');
    await check();
    await p.tap(forge+' .dismiss');
    await p.waitForSelector(forge,{hidden:true});
    console.log('PASS Field Forge rune hint survives the tool search');
  }finally{await p.setViewport(original);}
}
async function checkCloakTap(p,vp){
  if(vp!=='phone')return;
  const id='legendofmacar.underworld.book1.v2',forge='#modal.forge[open]';
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    Object.assign(g.s.bag,{hide:2,silk:1,starmetal:1,ironstone:2,timber:1});
    return g.s;
  });
  const session=await p.createCDPSession();
  try{
    await p.setViewport({...VP.phone,width:480,height:280,deviceScaleFactor:1});
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44}});
    const seed=await p.evaluateOnNewDocument((k,state)=>localStorage.setItem(k,JSON.stringify(state)),id,save);
    try{await p.reload({waitUntil:'load',timeout:60000});}
    finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
    await p.waitForFunction(()=>document.querySelector('#loading').hidden);
    await p.tap('#tools [data-cmd="menu"]');
    await p.tap('#modal [data-cmd="forge"]');
    // Reuse the physical point even when the first craft removes the replacement text.
    const {x,y}=await p.$eval(forge+' [data-arg="hide_cloak"]:enabled',el=>{
      el.scrollIntoView({block:'center'});
      const r=el.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.floor(r.bottom-2);
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('Cloak edge obscured');
      return {x,y};
    });
    await p.touchscreen.tap(x,y);
    await p.touchscreen.tap(x,y);
    await p.$eval(forge,(dialog,k)=>{
      const {gear,bag}=JSON.parse(localStorage.getItem(k));
      if(!gear.includes('hide_cloak')||gear.includes('star_hammer')||bag.hide!==0||bag.silk!==0||
         bag.starmetal!==1||bag.ironstone!==2||bag.timber!==1)throw Error('Cloak taps spent the wrong materials');
      const receipt=dialog.querySelector('.sub [role="status"]');
      if(!receipt?.textContent.includes('Hide Cloak'))throw Error('Missing cloak receipt');
      for(const el of [receipt,dialog.querySelector('.dismiss')]){
        const r=el.getBoundingClientRect(),d=dialog.getBoundingClientRect();
        if(r.top<d.top||r.bottom>d.bottom||r.left<d.left||r.right>d.right||
           !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error('Obscured crafting feedback or exit '+el.outerHTML);
      }
    },id);
    await p.tap(forge+' .dismiss');
    await p.waitForSelector(forge,{hidden:true,timeout:5000});
    console.log('PASS repeated cloak taps preserve hammer materials with visible feedback and exit');
  }finally{
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
    await session.detach();
    await p.setViewport(VP.phone);
  }
}

async function checkNarrowTooth(p,vp){
  if(vp!=='phone')return;
  const id='legendofmacar.underworld.book1.v2';
  const save=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book,null,()=>.5);
    g.floor.lever=true;g.travel(2);
    g.s.ix=23;
    g.floor.cleared.push(23);
    g.floor.foes[23]=[];
    Object.assign(g.p,{x:49.5,y:14.5,yaw:1.663});
    g.s.gear=['iron','mail','star_hammer','plate','rune'];
    g.s.weapon='star_hammer';g.s.armor='plate';
    g.s.party[0].hp=1;g.s.bag.ale=g.s.bag.potion=1;
    return g.s;
  });
  try{
    await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
    const seed=await p.evaluateOnNewDocument((k,state)=>localStorage.setItem(k,JSON.stringify(state)),id,save);
    try{await p.reload({waitUntil:'load',timeout:60000});}
    finally{await p.removeScriptToEvaluateOnNewDocument(seed.identifier);}
    await p.waitForFunction(()=>document.querySelector('#loading').hidden);
    await p.evaluate(()=>{MacarWorld.Expedition.prototype.tick=()=>{};});
    await p.waitForSelector('#prompt [data-cmd="approach"]',{visible:true,timeout:5000});
    const checkPair=()=>{
      const bar=document.querySelector('#actions').getBoundingClientRect();
      for(const cmd of ['use','approach']){
        const b=document.querySelector('#prompt [data-cmd="'+cmd+'"]');
        const r=b.getBoundingClientRect(),x=r.x+r.width/2;
        if(r.left<0||r.right>innerWidth||!b.contains(document.elementFromPoint(x,r.y+r.height/2))||
           !b.contains(document.elementFromPoint(x,r.bottom-3))||r.bottom>bar.top)
          throw Error('Unreachable paired control '+cmd+' '+JSON.stringify({r,bar}));
      }
    };
    const session=await p.createCDPSession();
    try{
      await p.setViewport({...VP.phone,width:480,height:280,deviceScaleFactor:1});
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44,bottom:34}});
      await p.evaluate(checkPair);
    }finally{
      await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
      await session.detach();
      await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
    }
    await p.evaluate(checkPair);
    const adjust=await p.evaluate(()=>document.documentElement.style.webkitTextSizeAdjust);
    try{
      await p.evaluate(()=>{document.documentElement.style.webkitTextSizeAdjust='125%';});
      const dialog='#modal.approach[open]';
      const open=async()=>{
        await p.tap('#prompt [data-cmd="approach"]');
        await p.waitForSelector(dialog,{visible:true,timeout:5000});
      };
      const reconsider=async(left=0,bottom=0)=>{
        const {x,y}=await p.$eval(dialog,(d,left,bottom)=>{
          const box=d.getBoundingClientRect();
          if(d.scrollTop||d.querySelector('[data-cmd="bait"]'))throw Error('Expected unscrolled ability check');
          const visible=el=>{
            const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
            if(el.disabled||!r.width||!r.height||r.top<Math.max(0,box.top)||r.bottom>Math.min(innerHeight-bottom,box.bottom)||
               r.left<Math.max(left,box.left)||r.right>Math.min(innerWidth,box.right)||!el.contains(document.elementFromPoint(x,y)))
              throw Error('Obscured '+el.textContent+' at '+innerWidth+'×'+innerHeight+' with 125% text');
            return {x,y};
          };
          visible(d.querySelector('.inner > p.sub'));
          visible(d.querySelector('.choice[data-cmd="check"]'));
          return visible(d.querySelector('.choice[data-cmd="close"]'));
        },left,bottom);
        await p.touchscreen.tap(x,y);
        await p.waitForSelector(dialog,{hidden:true,timeout:5000});
      };
      await open();
      await reconsider();
      await open();
      const rotation=await p.createCDPSession();
      try{
        await p.setViewport({...VP.phone,width:568,height:320,deviceScaleFactor:1});
        await rotation.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44,bottom:34}});
        await reconsider(44,34);
      }finally{
        await rotation.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
        await rotation.detach();
        await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
      }
      console.log('PASS narrow ability check and Reconsider without scrolling at 125% text in both orientations');
    }finally{
      await p.evaluate(value=>{document.documentElement.style.webkitTextSizeAdjust=value;},adjust);
    }
    await p.evaluate(checkPair);
    await p.tap('#prompt [data-cmd="use"]');
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).found.includes('grond_tooth_electrum_2'),{timeout:5000},id);
    console.log('PASS narrow phone takes tooth beside distant approach');

    // Equipping the last weapon used to move Drink Ale under the next tap.
    await p.setViewport({...VP.phone,width:330,height:568,deviceScaleFactor:1});
    await p.tap('#tools [data-cmd="pack"]');
    const {x,y}=await p.$eval('#modal.pack [data-arg="rune"]',el=>{
      el.scrollIntoView({block:'center'});
      const r=el.getBoundingClientRect();
      return {x:Math.round(r.left+36),y:Math.floor(r.bottom-2)};
    });
    await p.touchscreen.tap(x,y);
    await p.touchscreen.tap(x,y);
    const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),id);
    if(s.weapon!=='rune'||s.bag.ale!==1||s.bag.potion!==1||s.party[0].hp!==1)
      throw Error('Repeated equip taps changed supplies or failed to equip the rune hammer');
    await p.tap('#modal.pack .dismiss');
    console.log('PASS repeat Rune Hammer taps preserve both drinks');

    await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
    // Keep the roar open for layout and real touch input. Only the current
    // expedition is frozen. The next fixture loads an independent save.
    await p.evaluate(()=>{
      const proto=MacarWorld.Expedition.prototype;
      const previous=proto.tick;
      proto.tick=function(){
        proto.tick=previous;
        this.tick=()=>{};
        for(let n=3;n<=4;n++){this.floor.lever=true;this.travel(n);}
        this.s.ix=this.chief.ix;
        Object.assign(this.p,{x:32,y:37.4,pitch:0});
        this.alert(this.chief.ix);
        this.p.yaw=MacarWorld.bearing(this.p,this.chief);
        this.toggleLock();
        if(this.locked!==this.chief)throw Error('Chief not tracked');
        window.narrowParty=this;
      };
    });
    const lock='#focus [data-cmd="lock"]';
    await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('Tap Release'),{timeout:8000});
    const width=await p.evaluate(()=>{
      const warning=document.querySelector('#hint .warn'),r=warning.getBoundingClientRect();
      const bar=document.querySelector('#actions').getBoundingClientRect();
      if(!r.width||r.left<0||r.right>innerWidth||r.bottom>bar.top||
          warning.scrollWidth>warning.clientWidth+1||!warning.textContent.includes('Bless'))
        throw Error('Clipped Bless cue '+JSON.stringify({r,bar}));
      return r.width;
    });
    await p.tap(lock);
    await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('Target the shaman'),{timeout:8000});
    console.log('PASS narrow phone releases chief during Bless',width);
    await p.evaluate(()=>{
      const g=window.narrowParty;
      for(let n=5;n<=9;n++){g.floor.lever=true;g.travel(n);}
      g.s.ix=3;
      Object.assign(g.p,{x:29,y:4,pitch:0});
      g.p.yaw=MacarWorld.bearing(g.p,g.dragon);
      g.alert(3);
    });
    for(const cue of ['Sidestep →','Move forward ↑']){
      await p.waitForFunction(text=>document.querySelector('#hint').textContent.includes(text),{timeout:8000},cue);
      await p.evaluate(()=>{
        const warning=document.querySelector('#hint .warn'),r=warning.getBoundingClientRect();
        const bar=document.querySelector('#actions').getBoundingClientRect();
        if(!r.width||r.left<0||r.right>innerWidth||r.bottom>bar.top||warning.scrollWidth>warning.clientWidth+1)
          throw Error('Clipped dragon exit '+JSON.stringify({r,bar}));
        window.narrowParty.p.yaw+=Math.PI/2;
      });
    }
    await p.evaluate(()=>{delete window.narrowParty;});
    console.log('PASS narrow phone dragon exit turns away from the pillar');
  }finally{await p.setViewport(VP.phone);}
}

async function checkPoisonPack(p,vp){
  if(vp!=='phone')return;
  const id='legendofmacar.underworld.book1.v2';
  const state=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const g=new MacarWorld.Expedition(book);
    g.spawn(0,['orc'],false);
    g.alert(0);
    g.floor.foes[0][0].cd=30;
    g.s.party[0].hp=1;
    g.s.poisonSeconds=.001;
    g.s.bag.ale=g.s.bag.potion=1;
    return JSON.stringify(g.s);
  });
  const seed=await p.evaluateOnNewDocument((key,value)=>localStorage.setItem(key,value),id,state);
  try{
    await p.setViewport({...VP.phone,width:480,height:280,deviceScaleFactor:1});
    await p.reload({waitUntil:'load',timeout:60000});
    await p.waitForSelector('#modal.pack #pack-poison',{visible:true,timeout:10000});
    await p.evaluate(()=>{
      const heading=document.activeElement;
      if(heading.id!=='dialog-title'||heading.getAttribute('aria-describedby')!=='pack-poison'||
         !document.querySelector('#pack-poison').textContent.includes('Ale may heal too little.'))
        throw Error('Poison warning missing from focused Pack heading');
      const toolbarDrink=document.querySelector('#actions [data-cmd="potion"]');
      toolbarDrink.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
      if(!document.querySelector('#modal.pack[open] #pack-poison'))
        throw Error('Delayed toolbar potion dismissed the emergency Pack');
    });
    for(const cmd of ['ale','potion']){
      const selector='#modal.pack [data-cmd="'+cmd+'"]';
      await p.$eval(selector,b=>{
        b.scrollIntoView({block:'center'});
        const r=b.getBoundingClientRect();
        if(b.disabled||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          throw Error('Unreachable emergency drink '+b.dataset.cmd);
      });
    }
    await p.tap('#modal.pack [data-cmd="potion"]');
    await p.waitForFunction(key=>{
      const s=JSON.parse(localStorage.getItem(key));
      return s.bag.potion===0&&s.bag.ale===1&&s.party[0].hp>0&&!s.poisonSeconds;
    },{timeout:10000},id);
    console.log('PASS landscape poison warning, heading focus and potion rescue');
  }finally{
    await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
    await p.setViewport(VP.phone);
  }
}

// Seed only this reload so the outgoing expedition cannot replace our fixture.
async function checkPursuitAutosave(p,vp){
  const id='legendofmacar.underworld.book1.v2';
  const fixture=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const game=new MacarWorld.Expedition(book);
    game.s.bag.gp=137;
    const safe=JSON.stringify(game.s);
    game.spawn(0,['orc'],false);
    Object.assign(game.floor.foes[0][0],{mode:'chase',cd:30,x:game.p.x,y:game.p.y-1.6,aim:Math.PI});
    game.s.bag.gp=138;
    delete game.s.combat;
    return {safe,current:JSON.stringify(game.s)};
  });
  const seed=await p.evaluateOnNewDocument((key,state)=>{
    localStorage.setItem(key,state.current);
    localStorage.setItem(key+'.safe',state.safe);
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,value){
      if(k===key)throw new DOMException('Combat quota','QuotaExceededError');
      return write.call(this,k,value);
    };
    window.restoreCombatWrites=()=>{Storage.prototype.setItem=write;};
  },id,fixture);
  try{
    await p.reload({waitUntil:'load',timeout:60000});
  }finally{
    await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
  }
  const badge='#game.battle #tools [data-cmd="menu"][data-save-warning]';
  try{
    await p.waitForSelector(badge,{visible:true,timeout:12000});
    const usable=await p.$eval(badge,menu=>{
      const r=menu.getBoundingClientRect();
      return menu.getAttribute('aria-label')==='Game menu · Autosave failed'&&
        getComputedStyle(menu,'::after').content==='"!"'&&
        menu.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    if(!usable)throw Error('Combat warning missing or menu obstructed');
  }finally{await p.evaluate(()=>window.restoreCombatWrites());}
  await p.waitForFunction((key,initial)=>localStorage.getItem(key)!==initial,{},id,fixture.current);
  await p.waitForSelector('#tools [data-cmd="menu"]:not([data-save-warning])',{visible:true});
  console.log('PASS '+vp+' combat save warning and recovery');
  const kept=await p.evaluate((key,safe)=>{
    const state=JSON.parse(localStorage.getItem(key));
    return localStorage.getItem(key+'.safe')===safe&&state?.bag.gp===138&&
      !!state.combat&&state._retry?.kind==='beforeFight'&&state._retry.state.bag.gp===137;
  },id,fixture.safe);
  if(!kept)throw Error('Pursuit autosave lost the pre-fight retry or current progress');
  console.log('PASS '+vp+' pursuit autosave keeps pre-fight retry');
  const track='#focus [data-cmd="lock"]';
  await p.waitForSelector(track,{visible:true,timeout:5000});
  await p.focus(track);
  for(const pressed of ['true','false']){
    await p.keyboard.press('Enter');
    await p.waitForFunction((selector,value)=>{
      const button=document.querySelector(selector);
      return button&&button===document.activeElement&&button.getAttribute('aria-pressed')===value;
    },{timeout:5000},track,pressed);
  }
  console.log('PASS '+vp+' keyboard focus survives tracking and release');
  // Swap identity only. Reuse the same stats, name and position.
  const detached=await p.evaluate(async selector=>{
    const proto=MacarWorld.Expedition.prototype,original=proto.encounterTarget;
    const first=document.querySelector(selector);
    let sampled=false;
    proto.encounterTarget=function(){
      const target=original.call(this);
      sampled=!!target;
      return target?{...target}:target;
    };
    try{
      await new Promise(resolve=>{
        let frames=0;
        const check=()=>sampled||++frames>60?resolve():requestAnimationFrame(check);
        requestAnimationFrame(check);
      });
      const next=document.querySelector(selector);
      return sampled&&!!next&&!first.isConnected&&document.activeElement!==next;
    }finally{proto.encounterTarget=original;}
  },track);
  if(!detached)throw Error('A different foe inherited the focused Track button');
  console.log('PASS '+vp+' identical opponents release Track focus');
}

// Use a synthetic retreat in the disposable checkpoint test context.
async function checkPoisonRetreat(p,vp){
  const id='legendofmacar.underworld.book1.v2';
  const safe=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    return new MacarWorld.Expedition(book).s;
  });
  const seed=await p.evaluateOnNewDocument((key,before)=>{
    localStorage.setItem(key+'.safe',JSON.stringify(before));
    localStorage.setItem(key,JSON.stringify({...before,poisonSeconds:4,
      _retry:{kind:'beforeFight',state:before}}));
  },id,safe);
  try{
    await p.reload({waitUntil:'load',timeout:60000});
  }finally{
    await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
  }
  await p.waitForFunction(()=>document.querySelector('#loading')?.hidden&&document.querySelector('#hint').textContent.includes('Poisoned'));
  await p.keyboard.press('t');
  const rest='#modal.camp[open] [data-cmd="rest"]';
  await p.waitForSelector(rest,{visible:true,timeout:5000});
  const intact=await p.evaluate((key,before)=>localStorage.getItem(key+'.safe')===JSON.stringify(before),id,safe);
  if(!intact)throw Error('Poison replaced pre-fight save');
  if(vp==='phone')await p.tap(rest);else await p.click(rest);
  await p.waitForFunction((key,day)=>{
    const state=JSON.parse(localStorage.getItem(key));
    return state.days===day+1&&!('poisonSeconds' in state)&&!('_retry' in state);
  },{timeout:5000},id,safe.days);
  console.log('PASS '+vp+' poison resumes and clears at camp');
}

// A restored encounter must keep its own retry history across a death reload.
// Only synthetic saves are written in this isolated browser context.
async function checkEndingBounds(p,kind){
  const session=await p.createCDPSession();
  try{
    await p.setViewport({...VP.phone,width:320,height:240,deviceScaleFactor:1});
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:44,right:44,bottom:34}});
    const reset='#modal.'+kind+'[open] [data-cmd="reset"]';
    await p.waitForSelector(reset,{visible:true,timeout:60000});
    await p.$eval(reset,button=>{
      const dialog=button.closest('dialog');
      dialog.scrollTop=dialog.scrollHeight;
      const r=button.getBoundingClientRect();
      if(dialog.scrollWidth>dialog.clientWidth||r.left<44||r.right>innerWidth-44||
         r.top<0||r.bottom>innerHeight-34||
         !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        throw Error('Expedition restart outside safe area: '+dialog.className);
    });
    console.log('PASS short phone restart after '+kind);
  }finally{
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
    await session.detach();
    await p.setViewport(VP.phone);
  }
}

async function checkVictoryCheckpoint(p,vp){
  const id='legendofmacar.underworld.book1.v2';
  const fixture=await p.evaluate(async id=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const live=new MacarWorld.Expedition(book).s;
    live.days=7;
    return {id,live,prior:localStorage.getItem(id+'.checkpoint')};
  },id);
  const seed=await p.evaluateOnNewDocument(({id,live})=>{
    localStorage.setItem(id,JSON.stringify({...live,days:9,won:true}));
    localStorage.setItem(id+'.checkpoint',JSON.stringify(live));
  },fixture);
  await p.reload({waitUntil:'load',timeout:60000});
  await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
  const press=async selector=>{
    await p.waitForSelector(selector,{visible:true,timeout:10000});
    if(vp==='phone')await p.tap(selector);
    else await p.click(selector);
  };
  if(vp==='phone'){
    // Check the opening view before the short-screen test scrolls to restart.
    try{
      await p.setViewport({...VP.phone,width:320,height:568,deviceScaleFactor:1});
      await p.waitForSelector('#modal.won[open] [data-cmd="load"]',{visible:true,timeout:60000});
      await p.$eval('#modal.won[open]',dialog=>{
        const bounds=dialog.getBoundingClientRect();
        for(const cmd of ['load','reset']){
          const button=dialog.querySelector('[data-cmd="'+cmd+'"]');
          const r=button?.getBoundingClientRect();
          if(!r||!r.width||!r.height||r.left<Math.max(0,bounds.left)||r.right>Math.min(innerWidth,bounds.right)||
             r.top<Math.max(0,bounds.top)||r.bottom>Math.min(innerHeight,bounds.bottom)||
             !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
            throw Error('Victory control clipped or covered at 320×568: '+cmd);
        }
      });
    }finally{await p.setViewport(VP.phone);}
    await checkEndingBounds(p,'won');
  }
  const load='#modal.won[open] [data-cmd="load"]';
  for(const confirm of [false,true]){
    await press(load);
    const cancel='#modal.load[open] .primary[data-cmd="close"]';
    await p.waitForSelector(cancel,{visible:true,timeout:5000});
    if(!await p.$eval(cancel,b=>document.activeElement===b))throw Error('Cancel lost checkpoint focus');
    if(confirm)await press('#modal.load[open] [data-cmd="restore"]');
    else{
      if(vp==='phone')await press(cancel);
      else await p.keyboard.press('Enter');
      await p.waitForSelector(load,{visible:true,timeout:5000});
      if(!await p.evaluate(id=>JSON.parse(localStorage.getItem(id)).won,id))
        throw Error('Cancel replaced victory');
    }
  }
  await p.waitForFunction(id=>!document.querySelector('#modal').open&&
    JSON.parse(localStorage.getItem(id)).days===7,{timeout:5000},id);
  await p.evaluate(({id,prior})=>{
    if(prior===null)localStorage.removeItem(id+'.checkpoint');
    else localStorage.setItem(id+'.checkpoint',prior);
  },fixture);
  console.log('PASS '+vp+' victory checkpoint cancel and restore');
}

async function checkCheckpointRetry(p,vp){
  const fixture=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const before=new MacarWorld.Expedition(book).s;
    before.bag.gp=123;before.xp=4101;
    const future=JSON.parse(JSON.stringify(before));future.bag.gp=999;future.xp=9999;
    const dead=JSON.parse(JSON.stringify(before));dead.party[0].hp=0;dead.dead=true;
    before.party[1].up=true;
    before.scout=1;
    before.kinRecovery=[{ally:1,x:30.68,y:64.9,yaw:0,aim:0,travelled:0,recovery:.35,
      contact:{x:32,y:64.65,z:.77}}];
    dead._retry={kind:'beforeFight',state:before};
    return {dead,future};
  });
  const interrupted=await p.evaluateOnNewDocument(({future})=>{
    const id='legendofmacar.underworld.book1.v2';
    window.previousSlot=localStorage.getItem(id+'.checkpoint');
    localStorage.removeItem(id);
    localStorage.removeItem(id+'.safe');
    delete future.log;
    window.offeredSlot=JSON.stringify(future);
    localStorage.setItem(id+'.checkpoint',window.offeredSlot);
  },fixture);
  try{
    await p.reload({waitUntil:'load',timeout:60000});
    await p.waitForSelector('#modal.load[open]',{timeout:8000});
    const preserved=await p.evaluate(()=>{
      const id='legendofmacar.underworld.book1.v2';
      window.dispatchEvent(new Event('blur'));
      window.dispatchEvent(new Event('pagehide'));
      return localStorage.getItem(id)===null&&localStorage.getItem(id+'.safe')===null&&
        localStorage.getItem(id+'.checkpoint')===window.offeredSlot;
    });
    if(!preserved)throw Error('Interrupted startup hid the only recoverable checkpoint');
    console.log('PASS '+vp+' interrupted startup preserves the checkpoint prompt');
    const backup=JSON.stringify({...fixture.future,days:22});
    await p.evaluate(raw=>localStorage.setItem('legendofmacar.underworld.book1.v2.safe',raw),backup);
    await p.click('#modal.load[open] [data-cmd="restore"]');
    await p.waitForFunction(()=>!document.querySelector('#modal').open,{timeout:8000});
    const protectedBackup=await p.evaluate(raw=>{
      const id='legendofmacar.underworld.book1.v2';
      window.dispatchEvent(new Event('pagehide'));
      return localStorage.getItem(id)===null&&localStorage.getItem(id+'.safe')===raw&&
        localStorage.getItem(id+'.checkpoint')===window.offeredSlot;
    },backup);
    if(!protectedBackup)throw Error('Startup restore displaced concurrent backup');
    console.log('PASS '+vp+' startup restore protects concurrent backup');
  }finally{
    await p.removeScriptToEvaluateOnNewDocument(interrupted.identifier);
    await p.evaluate(()=>{
      localStorage.removeItem('legendofmacar.underworld.book1.v2.safe');
      const key='legendofmacar.underworld.book1.v2.checkpoint';
      if(window.previousSlot===null)localStorage.removeItem(key);
      else if(window.previousSlot!==undefined)localStorage.setItem(key,window.previousSlot);
    });
  }
  const later=await p.evaluateOnNewDocument(({dead,future})=>{
    const id='legendofmacar.underworld.book1.v2';
    future.days=dead.days+1;
    dead._retry.state=future;
    window.originalDefeat=JSON.stringify(dead);
    window.previousArchive=localStorage.getItem(id+'.recovery');
    localStorage.removeItem(id+'.recovery');
    localStorage.setItem(id,window.originalDefeat);
  },fixture);
  try{
    await p.reload({waitUntil:'load',timeout:60000});
    await p.waitForSelector('#modal.dead[open]',{timeout:8000});
    const protectedSave=await p.evaluate(()=>{
      const key='legendofmacar.underworld.book1.v2.recovery';
      const kept=localStorage.getItem(key)===window.originalDefeat;
      if(window.previousArchive===null)localStorage.removeItem(key);
      else localStorage.setItem(key,window.previousArchive);
      return kept&&!document.querySelector('#modal [data-cmd="retry"]');
    });
    if(!protectedSave)throw Error('Later retry was offered or the original defeat was lost');
    console.log('PASS '+vp+' later retry archived on defeat');
  }finally{await p.removeScriptToEvaluateOnNewDocument(later.identifier);}
  const seed=await p.evaluateOnNewDocument(({dead,future})=>{
    const id='legendofmacar.underworld.book1.v2';
    localStorage.setItem(id,JSON.stringify(dead));
    localStorage.setItem(id+'.safe',JSON.stringify(future));
    const read=Storage.prototype.getItem;
    Storage.prototype.getItem=function(key){
      if(key===id+'.checkpoint')throw new Error('Interrupted checkpoint read');
      return read.call(this,key);
    };
    window.resumeCheckpointReads=()=>{Storage.prototype.getItem=read;};
  },fixture);
  await p.reload({waitUntil:'load',timeout:60000});
  await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
  await p.waitForFunction(()=>document.querySelector('#loading')?.hidden&&
    document.querySelector('#modal')?.open&&document.querySelector('#modal [data-cmd="retry"]'));
  if(vp==='phone')await checkEndingBounds(p,'dead');
  const check='#modal.dead [data-cmd="checkCheckpoint"]';
  await p.waitForSelector(check,{timeout:5000});
  await p.evaluate(()=>{
    window.resumeCheckpointReads();
    delete window.resumeCheckpointReads;
    const id='legendofmacar.underworld.book1.v2';
    const key=id+'.checkpoint';
    window.priorCheckpoint=localStorage.getItem(key);
    const fallen=JSON.parse(localStorage.getItem(id));
    delete fallen._retry;
    localStorage.setItem(key,JSON.stringify(fallen));
  });
  const activate=selector=>vp==='phone'?p.tap(selector):p.click(selector);
  await activate(check);
  const restore='#modal.dead [data-cmd="restore"]:enabled';
  await p.waitForSelector(restore,{timeout:5000});
  await activate(restore);
  const cancel='#modal.load [data-cmd="close"].primary';
  await p.waitForSelector(cancel,{timeout:5000});
  if(!await p.$eval('#modal.load',el=>el.innerText.includes('replace your current retry')))
    throw Error('Missing fallen checkpoint warning');
  await p.evaluate(()=>{
    const id='legendofmacar.underworld.book1.v2';
    const poisoned=JSON.parse(localStorage.getItem(id+'.safe'));
    poisoned.party[0].hp=3;poisoned.poisonSeconds=3;
    localStorage.setItem(id+'.checkpoint',JSON.stringify(poisoned));
  });
  await activate(cancel);
  await p.waitForSelector(restore,{timeout:5000});
  console.log('PASS '+vp+' cancelled fallen checkpoint keeps retry');
  await p.evaluate(()=>{
    const key='legendofmacar.underworld.book1.v2.checkpoint';
    if(window.priorCheckpoint===null)localStorage.removeItem(key);
    else localStorage.setItem(key,window.priorCheckpoint);
    delete window.priorCheckpoint;
  });
  const warning=await p.$eval('#modal.dead',el=>el.innerText);
  if(!warning.includes('Checkpoint poison · 4 HP at risk · Can be fatal'))throw Error('Missing fatal poison warning');
  console.log('PASS '+vp+' death screen checkpoint read recovered');
  const label=await p.$eval('#modal [data-cmd="retry"]',e=>e.textContent);
  if(label!=='Retry from before the fight')throw Error('Wrong retry label: '+label);
  // Capture the retry write before another animation frame can finish the pose.
  await p.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      const result=write.call(this,key,value);
      if(key==='legendofmacar.underworld.book1.v2'&&!JSON.parse(value).dead){
        Storage.prototype.setItem=write;
        window.retryPose=JSON.parse(value).kinRecovery?.[0];
      }
      return result;
    };
  });
  await p.click('#modal [data-cmd="retry"]');
  await p.waitForFunction(()=>{
    const s=JSON.parse(localStorage.getItem('legendofmacar.underworld.book1.v2'));
    return window.retryPose?.ally===1&&window.retryPose.recovery===.35&&
      s&&!s.dead&&s.party[0].hp>0&&s.bag.gp===123&&s.xp===4101&&!('_retry' in s)&&
      !document.querySelector('#modal').open;
  },{timeout:10000});
  const key='legendofmacar.underworld.book1.v2.checkpoint';
  const prior=await p.evaluate(k=>localStorage.getItem(k),key);
  try{
    await p.evaluate(k=>{
      const snapshot=JSON.parse(localStorage.getItem(k.slice(0,-'.checkpoint'.length)));
      snapshot.poisonSeconds=1;
      delete snapshot.log;
      localStorage.setItem(k,JSON.stringify(snapshot));
    },key);
    await p.keyboard.press('Escape');
    await p.waitForSelector('#modal.menu[open] [data-cmd="load"]:enabled',{timeout:5000});
    await p.click('#modal [data-cmd="load"]');
    const summary=await p.$eval('#modal.load',e=>e.textContent);
    if(!summary.includes('Checkpoint poison · 2 HP at risk')||summary.includes('Can be fatal'))
      throw Error('Incorrect poison preview');
    if(!summary.includes('empty chronicle'))throw Error('Missing checkpoint recovery warning');
    if(await p.evaluate(k=>'log' in JSON.parse(localStorage.getItem(k)),key))
      throw Error('Checkpoint preview changed stored history');
    console.log('PASS '+vp+' missing chronicle preview preserves checkpoint');
    console.log('PASS '+vp+' checkpoint poison previews');
    if(!summary.includes('The Deep Seam')||!summary.includes('42 HP'))throw Error('Checkpoint preview missing');
    await p.evaluate((k,state)=>localStorage.setItem(k,JSON.stringify(state)),key,fixture.future);
    await p.click('#modal [data-cmd="restore"]');
    await p.waitForSelector('#modal.checkpointChanged[open]',{timeout:5000});
    const kept=await p.evaluate(k=>JSON.parse(localStorage.getItem(k.slice(0,-'.checkpoint'.length))).bag.gp,key);
    if(kept!==123)throw Error('Changed checkpoint overwrote current expedition');
    await p.click('#modal [data-cmd="close"].primary');
    console.log('PASS '+vp+' changed checkpoint kept current expedition');
  }finally{
    await p.evaluate((k,raw)=>raw===null?localStorage.removeItem(k):localStorage.setItem(k,raw),key,prior);
  }
  console.log('PASS '+vp+' death reload and retry preserve checkpoint history instead of future safe progress');
  console.log('PASS '+vp+' retry restores the finishing guide pose');
}
// Exercise the entrance jamb in both renderers. Use an isolated expedition
// so the staged retreat cannot leak into the browser's saved campaign.
async function checkSprintReturn(p,vp){
  const result=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const {Expedition,dist}=MacarWorld;
    let seed=22;
    const g=new Expedition(book,null,()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
    g.s.ix=12;
    Object.assign(g.p,{x:34,y:16,yaw:Math.PI/2});
    for(const member of g.s.party)member.up=true;
    g.floor.looted.push(1,2,3,4);
    g.s.scout=1;
    g.reload();
    const previous=new Map();
    let fought=false,maxStep=0;
    for(let frame=0;frame<300;frame++){
      if(frame===60)g.p.yaw=-Math.PI/2;
      g.tick(1/30,frame<180?{forward:1,run:frame>=60}:{});
      if(g.s.combat)fought=true;
      for(const a of g.company){
        if(previous.has(a.art))maxStep=Math.max(maxStep,dist(a,previous.get(a.art)));
        previous.set(a.art,{x:a.x,y:a.y});
      }
      // Look back at the party without changing the simulation's next input.
      if([93,123,125,179,299].includes(frame)){
        const yaw=g.p.yaw;
        g.p.yaw=Math.PI/2;
        MacarView.render(g,false,'Hybrid');
        g.p.yaw=yaw;
      }
    }
    return {maxStep,escaped:fought&&!g.s.combat,
      regrouped:g.company.length===4&&g.company.every(a=>dist(a,g.p)<4)};
  });
  if(!result.escaped||!result.regrouped||!(result.maxStep<=8.2/30+1e-6))
    throw Error('Companion sprint '+JSON.stringify(result));
  console.log('ok    '+vp+' companion sprint '+JSON.stringify(result));
}

async function checkRestoredStrike(p,vp){
  await p.evaluate(async()=>{
    const book=await(await fetch('src/campaign/maps/campaign-levels.json')).json();
    const {Expedition}=MacarWorld;
    const seed=new Expedition(book,null,()=>.5);
    seed.spawn(0,['orc'],false);
    Object.assign(seed.floor.foes[0][0],{x:seed.p.x,y:seed.p.y-1.7,mode:'idle',hp:100,max:100});
    seed.s.flags.crownChoice='wear';
    seed.s.combat={round:{toString:null},initiative:{toString:null}};
    for(const action of ['attack','power']){
      const g=new Expedition(book,JSON.parse(JSON.stringify(seed.s)),()=>.5);
      const orc=g.floor.foes[0][0];
      g.alert(0);
      g.roll=()=>1;
      g.command(action,0);
      for(let n=0;n<12&&g.pendingStrike;n++)g.tick(.02,{});
      MacarView.render(g,false,'Hybrid');
      if(g.s.combat?.round!==1||orc.hp>=100||g.s.log.filter(t=>t.includes('Crown thrall')).length!==1)
        throw Error('Restored '+action+' missed the first round or crown assist');
    }
  });
  console.log('PASS '+vp+' restored combat counters and crown assist');
}

async function checkDoorwayStrike(p,vp){
  const cases=await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    // Retreat no longer consumes extra initiative rolls. Seed 2 now misses.
    return [[22,false],[2,false],[1,false],[1,true]].map(([initial,covered])=>{
      let seed=initial;
      const {Expedition,bearing,gap}=MacarWorld;
      const g=new Expedition(book,null,()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
      const m=g.mobs[0],room=g.world.areas[0],hp=m.hp;
      const x=room.x-gap+.105,y=room.y-room.size+.025;
      Object.assign(g.p,{x:x-.75,y:y+.75});
      Object.assign(m,{x:x+.75,y:y-.75});
      g.p.yaw=bearing(g.p,m);
      g.command('attack');
      if(g.pendingStrike?.target!==m)throw Error('Maul did not acquire the visible goblin');
      g.tick(.02,{});
      if(g.s.combat||m.mode!=='return')throw Error('Expected retreat before maul contact');
      if(covered)g.p.x-=.32;
      MacarView.render(g,false,'Hybrid');
      for(let i=0;i<12&&g.pendingStrike;i++)g.tick(.02,{});
      MacarView.render(g,false,'Hybrid');
      if(g.pendingStrike)throw Error('Unresolved maul strike');
      if(covered)return m.hp===hp&&g.fx.die==null&&/only air/.test(g.message);
      if(!Number.isInteger(g.fx.die))throw Error('Open swing did not roll');
      return initial===1?m.hp<hp&&g.fx.hit===true:m.hp===hp&&g.fx.hit===false;
    });
  });
  if(!cases.every(Boolean))throw Error('Expected a miss, a hit and a blocked swing');
  console.log('PASS '+vp+' retreat during maul swing and doorway cover');
}

async function checkDragonSilhouette(p){
  await p.evaluate(async()=>{
    const holder=document.createElement('div');
    holder.innerHTML=MacarView.picture('dragon');
    const img=holder.firstElementChild;
    await img.decode();
    const c=document.createElement('canvas');
    c.width=img.naturalWidth;c.height=img.naturalHeight;
    if(c.width!==412||c.height!==387)throw Error('Dragon atlas bounds changed');
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0);
    const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    const alpha=(x,y)=>pixels[(y*c.width+x)*4+3];
    for(const [x,y] of [[162,141],[290,144],[269,293],[59,250],[320,245],[351,251],[357,303]]){
      if(alpha(x,y)>0)throw Error('Opaque dragon wing gap at '+x+', '+y);
    }
    for(const [x,y] of [[245,128],[50,210],[340,210],[96,335],[289,335]]){
      if(alpha(x,y)<240)throw Error('Dragon detail lost at '+x+', '+y);
    }
  });
}

async function checkRestoredBodies(p,vp){
  await p.evaluate(async()=>{
    const book=await (await fetch('src/campaign/maps/campaign-levels.json')).json();
    const seed=new MacarWorld.Expedition(book);
    const body={art:'rat',size:1,y:seed.p.y-2,yaw:0};
    seed.floor.remains=[{...body,x:seed.p.x,key:{toString:0}},{...body,x:seed.p.x+.5,key:'rat'}];
    const before=JSON.stringify(seed.floor.remains);
    const game=new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(seed.s)));
    if(game.corpses.length!==2)throw Error('Missing restored bodies');
    for(const style of ['Hybrid','Prototype','Painted'])MacarView.render(game,false,style);
    if(JSON.stringify(game.floor.remains)!==before)throw Error('Rendering changed saved bodies');
  });
  console.log('PASS '+vp+' restored mixed bodies');
}

// Observe real WebGL uploads for revised settled meshes; do not substitute GL.
async function checkSettledUploads(p,vp){
  if(vp!=='laptop')return;
  const result=await p.evaluate(async()=>{
    const g=new MacarWorld.Expedition(await (await fetch('src/campaign/maps/campaign-levels.json')).json());
    const gl=document.querySelector('#scene').getContext('webgl'),original=gl.bufferData;
    const counts=[];g.time=5;
    try{
      for(const figure of [false,true]){
        const m={key:figure?'pordoom':'rat',art:figure?'pordoom':'rat',x:g.p.x+.5,y:g.p.y-.5,
          yaw:0,size:figure?1.8:1.1,fallenAt:0};
        g.corpses=[m];
        const z=g.world.floorAt(m.x,m.y)+.045;
        const batches=figure?MacarFigures.draw(m,z,g.time,true,0):[MacarCreatures.draw(m,z,g.time,true,0)];
        const uploads=batches.map(()=>0);
        gl.bufferData=function(target,data,usage){
          const i=batches.findIndex(b=>b.data===data);
          if(i>=0){if(usage!==gl.STATIC_DRAW)throw Error('Settled mesh streamed unexpectedly');uploads[i]++;}
          return original.call(this,target,data,usage);
        };
        const render=expected=>{
          MacarView.render(g,true,'Hybrid');
          if(uploads.some(n=>n!==expected))throw Error('Wrong settled uploads: '+JSON.stringify({figure,uploads,expected}));
        };
        render(1);render(1);m.x+=.25;render(2);render(2);
        counts.push({figure,uploads});
      }
    }finally{gl.bufferData=original;}
    return {counts,error:gl.getError()};
  });
  if(result.error)throw Error('WebGL error in settled upload fixture: '+result.error);
  console.log('PASS '+vp+' real WebGL refreshes changed settled creature/dwarf buffers once: '+JSON.stringify(result.counts));
}
// Exercise actual software Prototype submissions, using isolated synthetic
// actors. Pixel differences prove visibility, not visual quality or frame time.
async function checkSoftwareRigs(p,vp){
  if(vp!=='phone')return;
  const result=await p.evaluate(async()=>{
    const g=new MacarWorld.Expedition(await(await fetch('src/campaign/maps/campaign-levels.json')).json());
    const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d');
    if(!ctx)throw Error('Software fixture requires 2D scene');
    g.p.yaw=0;g.p.pitch=0;g.time=5;g.items=[];g.corpses=[];
    const capture=(quiet=true,style='Prototype')=>{MacarView.render(g,quiet,style);return ctx.getImageData(0,0,canvas.width,canvas.height).data;};
    function changedPixels(pixels,background){
      let changed=0;
      for(let i=0;i<pixels.length;i+=4){
        if(Math.abs(pixels[i]-background[i])+Math.abs(pixels[i+1]-background[i+1])+Math.abs(pixels[i+2]-background[i+2])>24)changed++;
      }
      return changed;
    }
    g.mobs=[];const empty=capture(),counts={};
    for(const art of ['goblin','orc','duergar','giant']){
      g.mobs=[{key:art,art,x:g.p.x,y:g.p.y-2.8,yaw:Math.PI,size:1.8,phase:0,mode:'idle',wind:0,recovery:0}];
      const changed=changedPixels(capture(),empty);
      if(changed<30)throw Error('Invisible software Prototype '+art+': '+changed);
      counts[art]=changed;
    }
    // A painted card also changes pixels. Start with a fresh caster so only
    // a jointed draw can supply its hand, then isolate that light's pixels.
    const drow={key:'drow',art:'elf',x:g.p.x,y:g.p.y-2.8,yaw:Math.PI,size:1.95,
      phase:0,mode:'chase',attack:'Cast',casting:true,duration:.84,wind:.42,recovery:0};
    g.mobs=[drow];
    const cast=capture(false),contact=MacarFigures.contact;
    const palm=contact(drow);
    if(!palm||![palm.x,palm.y,palm.z].every(Number.isFinite))throw Error('Missing drow hand contact');
    try{
      // Keep the pose unchanged and move just the hand glow outside the view.
      MacarFigures.contact=m=>m===drow?{...palm,z:palm.z+20}:contact(m);
      const unlit=capture(false);
      counts.drow=changedPixels(unlit,empty);
      counts.drowGlow=changedPixels(cast,unlit);
      if(counts.drow<30||counts.drowGlow<30)throw Error('Invisible drow or casting glow: '+JSON.stringify(counts));
    }finally{MacarFigures.contact=contact;}
    // On a new parry after switching renderers, the old mouth or weapon
    // anchor must not move (or suppress) the fallback's impact sparks.
    for(const [key,art,style] of [['drow','elf','Hybrid'],['wolf','wolf','Painted']]){
      const actor={key,art,x:g.p.x-1.3,y:g.p.y-2.6,yaw:Math.PI,size:1.8,phase:0,
        mode:'chase',attack:'Sweep',wind:0,recovery:.46,hits:1,outcome:'parry'};
      g.mobs=[actor];capture(false);
      if(!actor.muzzle&&!MacarFigures.contact(actor))throw Error('Missing modeled contact for '+key);
      actor.x+=1.55;actor.hits++;
      const switched=capture(false,style);
      g.mobs=[{...actor}];
      delete g.mobs[0].muzzle; // Compare against a fallback with no cached mouth position.
      const clean=capture(false,style);
      if(changedPixels(switched,clean))throw Error('Stale '+key+' contact after switching to '+style);
      g.mobs[0].outcome='miss';
      const sparks=changedPixels(clean,capture(false,style));
      if(sparks<30)throw Error('Missing '+key+' parry after switching to '+style);
      counts[key+'Parry']=sparks;
    }
    g.mobs=['goblin','orc','duergar'].map((art,i)=>({key:art,art,x:g.p.x+(i-1)*1.1,y:g.p.y-3.2,yaw:Math.PI,size:1.8,phase:0,mode:'idle',wind:0,recovery:0}));
    const frames=[];
    for(let i=0;i<25;i++){const start=performance.now();MacarView.render(g,true,'Prototype');if(i>=5)frames.push(performance.now()-start);}
    frames.sort((a,b)=>a-b);
    // A strike can pass through the camera even with every joint still attached.
    // Reproduce the King's close slam after timing the unrelated three-actor scene.
    g.floor.lever=true;g.travel(2);g.reload();
    const king=g.mobs.find(m=>m.art==='goblinKing');
    g.s.ix=king.ix;
    Object.assign(g.p,{x:king.x,y:king.y+2.5,yaw:0,pitch:.15});
    g.mobs=[];
    const hall=capture(false);
    Object.assign(king,{yaw:Math.PI,attack:'Slam',wind:0,recovery:.46});
    g.mobs=[king];
    const kingCoverage=changedPixels(capture(false),hall)/(canvas.width*canvas.height);
    if(kingCoverage<.05||kingCoverage>.65)throw Error('King slam outside visibility bounds: '+kingCoverage);
    return {counts,kingCoverage,width:canvas.width,height:canvas.height,renderMs:{p50:frames[9],p95:frames[18],max:frames[19]},actors:3,samples:20};
  });
  console.log('PASS '+vp+' software Prototype rig visibility '+JSON.stringify(result));
}
// Reuse the same Chrome process and viewports, with isolated saves for each.
async function runExpedition(base,vp,browser){
  const ctx=await browser.createBrowserContext();
  try{
    const p=await ctx.newPage();
    await p.setViewport(VP[vp]);
    if(vp==='phone')await p.evaluateOnNewDocument(useSoftwareRenderer);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e.message||e)));
    p.on('response',r=>{
      if(r.status()>=400&&/first-person|campaign|crafting/.test(r.url()))errors.push(r.status()+' '+r.url());
    });
    await p.goto(base+'/index.html',{waitUntil:'load',timeout:120000});
    await p.waitForFunction(()=>document.querySelector('#loading')?.hidden&&
      document.querySelector('#quest')?.textContent.includes('Pordum'),{timeout:60000});
    const state=await p.evaluate(()=>{
      const scene=document.querySelector('#scene');
      const gl=scene.getContext('webgl');
      return {renderer:gl?'WebGL':'software',width:scene.width,height:scene.height,
        art:Array.from(document.querySelectorAll('#art img')).every(im=>im.complete&&im.naturalWidth>0),
        controls:document.querySelectorAll('#actions button').length};
    });
    if(!state.art||state.controls<5||!state.width||!state.height)throw Error('Missing dungeon assets or controls');
    if(shotDir)await p.screenshot({path:path.join(shotDir,'expedition-'+vp+'.png')});
    // Probe a fresh expedition before the input fixtures can leave a live
    // attack running on this canvas. The probe checks recovery itself.
    await checkMaul(p,vp);
    if(vp==='phone')await p.tap('#actions button[data-cmd="powers"]');
    else await p.keyboard.press('r');
    await p.waitForFunction(()=>document.querySelector('#modal')?.open&&
      document.querySelector('#dialog-title')?.textContent==='Rune abilities',{timeout:20000});
    await p.evaluate(()=>{
      const rune=document.querySelector('#actions [data-cmd="power"]');
      rune.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
      if(!document.querySelector('#modal[open] [data-cmd="power"][data-arg="0"]'))
        throw Error('Late Rune shortcut dismissed the spell picker');
      const dodge=document.querySelector('#actions [data-cmd="dodge"]');
      dodge.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
      if(!document.querySelector('#modal[open] [data-cmd="power"][data-arg="0"]'))
        throw Error('Late Dodge dismissed the spell picker');
      for(const cmd of ['attack','guard']){
        document.querySelector('#actions [data-cmd="'+cmd+'"]').click();
        if(!document.querySelector('#modal[open] [data-cmd="power"][data-arg="0"]'))
          throw Error('Late '+cmd+' dismissed the spell picker');
      }
    });
    console.log('PASS '+vp+' late Rune shortcut leaves Spells open');
    console.log('PASS '+vp+' late Dodge preserves Spells');
    await p.click('#modal button[data-cmd="close"]');
    await p.waitForFunction(()=>!document.querySelector('#modal').open);
    if(vp==='phone'){
      await checkPortraitGuide(p);
      await checkShortPortraitStick(p);
    }
    await checkKinCall(p,vp);
    await checkFirstAwakening(p,vp);
    await checkRemainingKin(p,vp);
    await checkPackCraft(p,vp);
    await checkReticle(p,vp);
    if(vp==='phone')await checkApproachTrack(p);
    await checkGuardCaption(p,vp);
    await checkPartyStick(p,vp);
    await checkRecovery(p,vp);
    await checkModalKeyboard(p,vp);
    await checkForcedMenu(p,vp);
    await checkResetKeyboard(p,vp);
    await checkGraphicsRetry(p,vp);
    await checkGraphicsRetry(p,vp,true);
    await checkPauseRepeat(p,vp);
    await p.evaluate(()=>{
      const cast=document.querySelector('#actions [data-cmd="power"]');
      const drink=document.querySelector('#actions [data-cmd="potion"]');
      const count=drink.querySelector('b').textContent;
      if(cast.getAttribute('aria-description')!==cast.querySelector('b').textContent+' of 3 runes'||
        drink.getAttribute('aria-description')!==count+(count==='1'?' healing potion':' healing potions'))
        throw Error('Action descriptions disagree with the resource badges');
    });
    console.log('PASS '+vp+' rune and potion descriptions');
    await checkDragRelease(p,vp);
    await checkTouchOwnership(p,vp);
    await checkTouchCombatOwnership(p,vp);
    await checkSpellCue(p,vp);
    await checkSupplyNiche(p,vp);
    await checkRubyRecovery(p,vp);
    await checkCompany(p,vp);
    await checkCrowdAim(p,vp);
    await checkEyeAim(p,vp);
    await checkWorgDecision(p,vp);
    await checkNozShop(p,vp);
    await checkFieldForge(p,vp);
    await checkCloakTap(p,vp);
    await checkNarrowTooth(p,vp);
    await checkPoisonPack(p,vp);
    await checkPursuitAutosave(p,vp);
    await checkPoisonRetreat(p,vp);
    await checkVictoryCheckpoint(p,vp);
    await checkCheckpointRetry(p,vp);
    await checkSprintReturn(p,vp);
    await checkRestoredStrike(p,vp);
    await checkDoorwayStrike(p,vp);
    await checkSettledUploads(p,vp);
    await checkRestoredBodies(p,vp);
    await checkDragonSilhouette(p);
    await checkSoftwareRigs(p,vp);
    if(state.renderer==='WebGL'){
      const error=await p.evaluate(()=>document.querySelector('#scene').getContext('webgl').getError());
      if(error)throw Error('WebGL error after spirit pass: '+error);
    }
    if(vp==='laptop'){
      await checkLiftReturn(p);
      await checkGraphicsRecovery(p);
      await checkManualRecovery(p);
      await checkStaleTab(p,ctx,base);
    }else{
      await checkVeinCut(p);
      await checkReward(p,7,'tooth','Take the tooth','Stone Hall');
      await checkReward(p,8,'hammer','Claim the Holy Hammer','Beholder Lair');
      await checkReward(p,9,'anvil','Claim the Holy Anvil','Dragon Lair');
      await checkBonesAim(p);
      await checkPhoneWarrensMap(p);
    }
    if(errors.length)throw Error(errors.join(' | '));
    console.log('PASS expedition '+vp+' '+JSON.stringify(state));
  }finally{await ctx.close();}
}
(async()=>{
  let srv=null, base=process.argv[2];
  if(!base){ srv=await serve(); base='http://127.0.0.1:'+srv.address().port; }
  const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--mute-audio']});
  let failed=0;
  try{
    if(srv){
      await require('../../tools/pick-target')(browser);
      console.log('PASS  enlarged touch search, loot and seal clearance');
    }
    for(const vp of ['laptop','phone']){
      await runExpedition(base,vp,browser);
      if(vp==='phone')await checkPausedAwakening(base,browser);
      const {r,errs}=await run(base,vp,browser);
      console.log(vp+' sprites '+r.sprites.join(' '));
      for(const k of Object.keys(MIN)){ const v=r[k]; const pass=v.props>0&&v.inSpot>=MIN[k];
        const seat=k==='altarCrownTouched'?(v.seated?' seated':' NOT-SEATED'):'';
        console.log((pass?'ok    ':'FAIL  ')+vp+' '+k+' props='+v.props+' px='+v.px+' atSpot='+v.inSpot+seat+' (min '+MIN[k]+')'); if(!pass) failed++; }
      if(errs.length){ console.log('FAIL  '+vp+' page errors: '+errs.slice(0,3).join(' | ')); failed++; }
    }
  } finally { await browser.close(); if(srv) srv.close(); }
  if(failed){ console.error(failed+' render smoke check(s) failed'); process.exit(1); }
  console.log('protected sprites draw');
})().catch(e=>{ console.error(e); process.exit(2); });
