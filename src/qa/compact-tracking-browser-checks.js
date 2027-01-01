'use strict';
// Run with the same CHROME and puppeteer-core as protected-assets-render-smoke.js.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const puppeteer=require('puppeteer-core');
const boot=require('../first-person/PlayHarness');
const root=path.resolve(__dirname,'../..');

async function renderHud(page,elements){
  await page.evaluate(({classes,markup})=>{
    document.querySelector('#game').className=classes;
    for(const [id,html] of markup)document.getElementById(id).innerHTML=html;
  },{classes:elements.game.className,markup:['place','focus','party','tools','actions','quest','compass','notice']
    .map(id=>[id,elements[id].innerHTML])});
}

async function check(page,width,height,key,name,compact){
  await page.setViewport({width,height,isMobile:true,hasTouch:true});
  const {game:g,elements,frame,listeners}=await boot({coarse:true});
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const foe=g.mobs[0];
  Object.assign(foe,{key,name,x:g.p.x,y:g.p.y-2,hp:53,max:72,ac:17,mode:'chase',cd:5});
  g.s.combat={round:0};
  for(const locked of [false,true]){
    if(locked)listeners.keydown({key:'z',preventDefault(){}});
    frame(40);
    await renderHud(page,elements);
    const result=await page.evaluate(()=>{
      const $=s=>document.querySelector(s);
      const button=$('#focus [data-cmd="lock"]'),b=button.getBoundingClientRect();
      const rect=s=>$(s).getBoundingClientRect();
      const stats=[...document.querySelectorAll('#focus .numbers span')];
      const readable=[$('#focus h2'),$('#focus .hp'),...stats,button].every(el=>{
        const r=el.getBoundingClientRect();
        return r.height&&r.width&&r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
          el.scrollWidth<=el.clientWidth&&getComputedStyle(el).visibility==='visible';
      });
      return {name:$('#focus h2').textContent,stats:stats.map(el=>el.textContent.trim()),readable,
        pressed:button.getAttribute('aria-pressed'),button:button.textContent,
        reachable:button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),
        stacked:stats[0].getBoundingClientRect().bottom<=stats[1].getBoundingClientRect().top,
        alongside:rect('#focus .numbers').right<=b.left&&b.top<rect('#focus .numbers').bottom,
        clear:b.bottom<rect('#reticle').top};
    });
    const label=width+'×'+height+' '+name+' '+result.button;
    assert.equal(result.name,name,label);
    assert.deepEqual(result.stats,['53 / 72 HP','AC 17 · 2.0 m'],label);
    assert.equal(result.pressed,String(locked),label);
    assert.match(result.button,locked?/Release/:/Track/,label);
    assert(result.reachable&&result.readable&&result.clear,label+' must be readable, tappable and above the reticle');
    assert.equal(result.stacked,compact,label+' stat layout');
    if(compact)assert(result.alongside,label+' must sit beside the stats');
  }
}

async function checkQuietPounce(page,scenario='block'){
  const width=scenario==='exhausted'?460:480;
  const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:width,innerHeight:270},
    localStorage:{getItem:key=>key.endsWith('.options')?'{"quiet":true}':null,setItem(){}}});
  for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
  const queen=g.mobs.find(m=>m.key==='spiderQueen');
  g.mobs=[queen];
  g.s.ix=queen.ix;
  Object.assign(g.p,{x:queen.x,y:queen.y+2.2,yaw:0,pitch:0});
  g.alert(queen.ix);
  Object.assign(queen,{mode:'chase',cd:0,wind:0,yaw:Math.PI});
  listeners.keydown({key:'z',preventDefault(){}});
  assert.equal(g.locked,queen);
  if(scenario==='exhausted'){
    g.p.stamina=7;
    g.timers.poison=4;
  }
  if(scenario!=='parry')listeners.keydown({key:'2',preventDefault(){}});
  for(let i=0;i<30&&!queen.wind;i++)frame(1000/60);
  assert.match(elements.game.className,/pouncing quiet touch/);
  await page.setViewport({width,height:270,isMobile:true,hasTouch:true});
  const session=await page.createCDPSession();
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,bottom:34}});
  async function guardLayout(){
    await renderHud(page,elements);
    assert.match(elements.reticle.className,/\bguard\b/);
    return page.evaluate(({html,classes})=>{
      const reticle=document.querySelector('#reticle');
      reticle.className=classes;
      document.documentElement.style.webkitTextSizeAdjust='150%';
      const hint=document.querySelector('#hint');
      hint.innerHTML=html;
      const h=hint.getBoundingClientRect(),a=document.querySelector('#actions').getBoundingClientRect();
      const visible=hint.innerText.includes('Guarding')&&hint.checkVisibility({opacityProperty:true,visibilityProperty:true})&&
        h.width>0&&h.height>0&&h.left>=59&&h.right<=innerWidth-59&&h.top>=0&&a.height>0&&a.bottom<=innerHeight-34;
      const r=reticle.getBoundingClientRect();
      const ring=[reticle.offsetWidth,reticle.offsetHeight,Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];
      return {visible,left:h.left,gap:a.top-h.bottom,ring,dot:parseFloat(getComputedStyle(reticle,'::after').width)};
    },{html:elements.hint.innerHTML,classes:elements.reticle.className});
  }
  async function checkWarning(cue){
    const warning=await page.evaluate(()=>{
      const warn=document.querySelector('#focus .warn'),w=warn.getBoundingClientRect();
      const stats=document.querySelector('#focus .numbers').getBoundingClientRect();
      const captain=document.querySelector('.captain').getBoundingClientRect();
      const spoken=warn.querySelector('.spoken'),label=spoken?.nextElementSibling;
      return {clear:w.left>=59&&w.right<=innerWidth/2-54&&w.top>=stats.bottom&&w.bottom<=captain.top,
        position:[w.left,w.top,w.width,w.height],
        readable:(label||warn).checkVisibility({opacityProperty:true,visibilityProperty:true})&&warn.scrollWidth<=warn.clientWidth,
        visible:(label||warn).innerText.trim(),hidden:label?.ariaHidden,spoken:spoken?.textContent,progress:warn.querySelector('i')?.style.width};
    });
    assert(warning.clear,'Queen warning must fit between stats and captain, left of the crest');
    assert(warning.readable,cue+' warning must fit at 150% text');
    if(cue==='Opening · Strike')return assert.equal(warning.visible,cue);
    assert.equal(warning.hidden,'true');
    if(cue==='Riposte'){
      assert.equal(warning.visible,'Riposte · 2×');
      assert.equal(warning.spoken,'Riposte · Double damage');
      return warning.position;
    }
    assert.equal(warning.visible,'Venom · '+cue);
    assert.equal(warning.spoken,'Ahead · Venom pounce · '+cue);
    assert.equal(warning.progress,Math.round(g.incoming().progress*100)+'%');
  }
  async function failedStrike(expected){
    listeners.keydown({key:'1',preventDefault(){}});
    frame(30);
    assert(!elements.notice.hidden&&g.guarding);
    assert.match(elements.notice.innerHTML,/Strike requires 9 stamina/);
    assert.match(elements.hint.innerHTML,expected);
    if(queen.wind)assert.equal(g.guardCost(queen.attack),10);
    await renderHud(page,elements);
    const separation=await page.evaluate(html=>{
      const hint=document.querySelector('#hint'),notice=document.querySelector('#notice');
      hint.innerHTML=html;
      const lines=el=>{
        if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||!el.innerText.trim())return [];
        const range=document.createRange();
        range.selectNodeContents(el);
        return [...range.getClientRects()].filter(r=>r.width&&r.height);
      };
      const top=lines(notice),bottom=lines(hint);
      if(!top.length||!bottom.length)return null;
      return Math.min(...bottom.map(r=>r.top))-Math.max(...top.map(r=>r.bottom));
    },elements.hint.innerHTML);
    assert.match(await page.evaluate(()=>document.querySelector('#hint').innerText),expected);
    assert(separation!==null&&separation>=0,'Failed Strike must clear poison advice, gap '+separation+'px');
  }
  if(scenario==='exhausted'){
    for(let i=0;i<19;i++)frame(1000/60);
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,top:20,bottom:34}});
    await page.evaluate(()=>document.documentElement.style.webkitTextSizeAdjust='150%');
    await failedStrike(/10.*[Bb]lock.*Poisoned/);
    assert(queen.wind>0);
    await session.detach();
    return;
  }
  if(scenario==='parry'){
    // Time Block inside the parry window. Stagger outlasts recovery.
    for(let i=0;i<40&&queen.wind>.09;i++)frame(1000/60);
    listeners.keydown({key:'2',preventDefault(){}});
    for(let i=0;i<10&&queen.wind;i++)frame(1000/60);
    assert.equal(queen.outcome,'parry');
    assert(queen.recovery>0&&g.canRiposte(queen));
    await guardLayout();
    const position=await checkWarning('Riposte');
    for(let i=0;i<40&&queen.recovery;i++)frame(1000/60);
    assert(!queen.recovery&&g.canRiposte(queen));
    await renderHud(page,elements);
    assert.deepEqual(await checkWarning('Riposte'),position,'Riposte stays put through stagger');
    for(let i=0;i<40&&g.canRiposte(queen);i++)frame(1000/60);
    assert(!g.canRiposte(queen));
    assert.doesNotMatch(elements.focus.innerHTML,/Riposte/);
    await session.detach();
    return;
  }
  const firstWarning=elements.focus.innerHTML;
  for(let i=0;i<15&&elements.focus.innerHTML===firstWarning;i++)frame(1000/60);
  assert(g.incoming().progress>0);
  const {visible,left,gap,ring,dot}=await guardLayout();
  await checkWarning('Block');
  // Rotate with the same markup, before the next simulation frame.
  await page.setViewport({width:270,height:480,isMobile:true,hasTouch:true});
  assert.equal(await page.evaluate(()=>document.querySelector('#focus .warn').innerText.trim()),
    'Ahead · Venom pounce · Block');
  await page.setViewport({width,height:270,isMobile:true,hasTouch:true});
  await checkWarning('Block');
  const stamina=g.p.stamina;
  g.p.stamina=1;
  frame(1000/60);
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,top:20,bottom:34}});
  await renderHud(page,elements);
  await checkWarning('Step clear');
  const captainTop=()=>page.evaluate(()=>document.querySelector('.captain').getBoundingClientRect().top);
  const top=await captainTop();
  g.p.stamina=stamina;
  assert.deepEqual(ring,[24,24,240,135],'Guard ring stays centered while tracking the Queen');
  assert(dot>0&&dot<=6,'Guard dot must leave the Queen visible, got '+dot+'px');
  assert(visible,'Quiet Pounce must show Guarding inside the safe area');
  assert(gap>=0,'480×270 quiet Pounce hint must clear actions at 150% text, gap '+gap+'px');
  // The bite ends before the player releases Block. Track the handoff
  // independently of the duration of individual simulation frames.
  for(let i=0;i<40&&queen.wind;i++)frame(1000/60);
  assert.equal(queen.outcome,'block');
  assert(queen.recovery>0);
  await renderHud(page,elements);
  assert.equal(await captainTop(),top,'Captain stays put at impact');
  await checkWarning('Opening · Strike');
  for(let i=0;i<40&&queen.recovery;i++)frame(1000/60);
  assert.equal(queen.recovery,0);
  assert.equal(g.locked,queen);
  assert.doesNotMatch(elements.game.className,/\bpouncing\b/);
  const settled=await guardLayout();
  assert.equal(await captainTop(),top,'Captain stays put after recovery');
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,bottom:34}});
  assert.deepEqual([settled.left,settled.dot],[left,dot],'Guard hint and dot stay put as recovery ends');
  assert(settled.visible&&settled.gap>=0,'Held guard stays visible above the action bar');
  listeners.keyup({key:'2',preventDefault(){}});
  frame(1000/60);
  assert.doesNotMatch(elements.reticle.className,/\bguard\b/);
  await renderHud(page,elements);
  const clear=await page.evaluate(html=>{
    const hint=document.querySelector('#hint');
    hint.innerHTML=html;
    const h=hint.getBoundingClientRect(),stick=document.querySelector('#stick').getBoundingClientRect();
    return h.width>0&&h.left>stick.right&&h.bottom<=document.querySelector('#actions').getBoundingClientRect().top;
  },elements.hint.innerHTML);
  assert(clear,'Advice after releasing Block must clear the stick and actions');
  // A failed Strike and the continuing poison warning share the right edge.
  g.p.stamina=7;
  g.timers.poison=3;
  listeners.keydown({key:'2',preventDefault(){}});
  frame(30);
  await failedStrike(/Release Block.*Poisoned/);
  await session.detach();
}

async function checkUntargetedSpell(page){
  const {game:g,elements,frame}=await boot({coarse:true});
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.rooms.find(r=>r.name==='Priestess Shrine').ix;
  g.alert(g.s.ix);
  Object.assign(g.p,{x:g.area.x,y:g.area.y,yaw:0});
  // The priestess is outside the target cone, but her bolt is aimed at Macar.
  const foe=g.floor.foes[g.s.ix].find(m=>m.key==='drowPriestess');
  Object.assign(foe,{x:g.p.x+2,y:g.p.y-2,aim:-3*Math.PI/4,attack:'Cast',casting:true,wind:.54,duration:.8});
  frame(65);
  assert.equal(g.encounterTarget(),null);
  const session=await page.createCDPSession();
  await renderHud(page,elements);
  await page.evaluate(()=>document.documentElement.style.webkitTextSizeAdjust='150%');
  for(const [width,height,top=12] of [[460,250],[540,250],[480,280],[640,250],[844,320],[460,250,34],[640,250,34]]){
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,top,bottom:34}});
    await page.setViewport({width,height,isMobile:true,hasTouch:true});
    const result=await page.evaluate(inset=>{
      const warning=document.querySelector('#focus > .warn:only-child');
      const w=warning.getBoundingClientRect();
      const clear=selector=>{
        const box=document.querySelector(selector).getBoundingClientRect();
        return w.right<=box.left||w.left>=box.right||w.bottom<=box.top||w.top>=box.bottom;
      };
      return {text:warning.textContent.trim(),clear:clear('#tools')&&clear('#reticle')&&clear('.captain'),
        readable:w.width>0&&w.height>0&&w.left>=59&&w.right<=innerWidth-59&&w.top>=inset&&
          w.bottom<=innerHeight-34&&warning.scrollWidth<=warning.clientWidth&&
          getComputedStyle(warning).visibility==='visible'};
    },top);
    const label=width+'×'+height+' Priestess Shrine, top inset '+top;
    assert.match(result.text,/Front right.*Venom spell.*Block or dodge/,label);
    assert(result.readable,label+' warning must fit inside the safe area');
    assert(result.clear,label+' warning must clear the tools, reticle and captain');
  }
}

async function checkCombatNotices(page){
  const {game:g,elements,frame}=await boot({coarse:true});
  frame(40);
  // Pordum's reply may still be visible when combat begins.
  g.s.party[1].up=true;
  const tick=g.tick;
  g.tick=()=>g.chooseRing('macar');
  frame(16);
  g.tick=tick;
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y+2,cd:5});
  g.s.combat={round:0};
  frame(100);
  assert.match(elements.game.className,/\bbattle\b/);
  const session=await page.createCDPSession();
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,top:34,bottom:34}});
  await page.evaluate(()=>document.documentElement.style.webkitTextSizeAdjust='150%');
  for(const damage of [false,true]){
    if(damage){
      g.tick=()=>{g.fx={die:17};g.message='';g.wound(0,7);};
      frame(16);
    }
    await renderHud(page,elements);
    for(const width of [460,540,640]){
      await page.setViewport({width,height:250,isMobile:true,hasTouch:true});
      const result=await page.evaluate(()=>{
        const notice=document.querySelector('#notice'),tools=document.querySelector('#tools');
        const safe=el=>{
          const r=el.getBoundingClientRect();
          return r.width>0&&r.height>0&&r.left>=59&&r.right<=innerWidth-59&&r.top>=34&&
            r.bottom<=innerHeight-34&&getComputedStyle(el).visibility==='visible';
        };
        const buttons=[...tools.querySelectorAll('button')];
        return {text:notice.textContent,title:safe(document.querySelector('#place h1')),
          tools:buttons.length===4&&buttons.every(safe),
          clear:tools.getBoundingClientRect().bottom<=notice.getBoundingClientRect().top,
          inside:safe(notice)&&[...notice.querySelectorAll('span,b')].every(safe)&&
            notice.scrollWidth<=notice.clientWidth&&notice.scrollHeight<=notice.clientHeight};
      });
      const label=width+'×250 '+result.text;
      assert.match(result.text,damage?/17.*−7 HP/:/Pordum.*living hand/,label);
      assert(result.title&&result.tools,label+' title and tools must stay inside safe edges');
      assert(result.clear&&result.inside,label+' must fit below tools and inside safe edges');
    }
  }
}

async function checkCamp(page){
  await page.evaluate(()=>document.documentElement.style.webkitTextSizeAdjust='150%');
  const session=await page.createCDPSession();
  for(const die of [1,20]){
    const {game:g,frame,elements,listeners}=await boot({coarse:true});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=g.rooms.find(r=>r.name==='Camp').ix;
    const plate=g.area.trap;
    Object.assign(g.p,{x:plate.x,y:plate.y+1.25,yaw:0,pitch:-.35});
    g.alert(g.s.ix);
    const guard=g.mobs.find(m=>m.key==='goblinBoss');
    Object.assign(guard,{x:g.p.x,y:g.p.y-1.8,aim:Math.PI,attack:'Sweep',wind:.5,duration:.8});
    frame(65);
    for(const armed of [true,false]){
      if(!armed){
        g.rng=()=>die===1?0:.999;
        listeners.keydown({key:'e',preventDefault(){}});
      }
      await renderHud(page,elements);
      await page.evaluate(({prompt,notice})=>{
        document.querySelector('#prompt').innerHTML=prompt;
        const box=document.querySelector('#notice');
        box.innerHTML=notice;
        box.hidden=false;
      },{prompt:elements.prompt.innerHTML,notice:armed?'<span>Land a strike or guard to recharge your runes.</span>':elements.notice.innerHTML});
      for(const [width,height] of [[460,250],[480,280],[540,250],[640,250],[640,320],[740,320],[844,359],[920,250]]){
        await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,top:34,bottom:34}});
        await page.setViewport({width,height,isMobile:true,hasTouch:true});
        const issues=await page.evaluate(({armed,die})=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const n=rect('#notice'),errors=[];
          if(!document.querySelector('#focus .warn').textContent.includes('Sweep'))errors.push('attack');
          if(rect('.captain .hp').top<rect('#focus .enemy').bottom)errors.push('health');
          for(const s of ['#tools','#focus .enemy','#focus .warn','#actions',...(armed?['.disarm']:[])]){
            const r=rect(s);
            if(n.right>r.left&&n.left<r.right&&n.top<r.bottom&&n.bottom>r.top)errors.push(s);
          }
          if(n.right>innerWidth-59||n.bottom>innerHeight-34||!n.width)errors.push('bounds');
          if(armed){
            const d=rect('.disarm');
            if(d.left<=innerWidth/2+16||d.height<44||d.bottom>rect('#actions').top)errors.push('Disarm');
          }else if(document.querySelector('#notice .d20 b').textContent!==String(die))errors.push('die');
          return errors;
        },{armed,die});
        assert.deepEqual(issues,[],width+'×'+height+' Camp '+(armed?'Rune before Disarm':'roll '+die));
      }
    }
  }
}

(async()=>{
  const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const page=await browser.newPage();
    await page.setViewport({width:460,height:270,isMobile:true,hasTouch:true});
    // Load the HUD shell without starting the renderer or downloading game assets.
    const shell=fs.readFileSync(path.join(root,'first-person.html'),'utf8').split('<script')[0];
    await page.setContent(shell);
    await page.addStyleTag({path:path.join(root,'src/first-person/screen.css')});
    await page.evaluate(()=>document.querySelector('#loading').hidden=true);
    for(const [w,h] of [[460,270],[568,320],[390,844]])await check(page,w,h,'goblinBoss','Goblin chief bodyguard',w>h);
    await check(page,568,320,'firegiant','Fire giant',false);
    await check(page,568,320,'drowMatron','Drow Matron',false);
    await checkUntargetedSpell(page);
    await checkCombatNotices(page);
    await checkCamp(page);
    await checkQuietPounce(page);
    await checkQuietPounce(page,'parry');
    await checkQuietPounce(page,'exhausted');
    console.log('PASS quiet Queen Pounce hint clears actions at 150% text');
    console.log("PASS Camp Rune, Disarm and Sweep with cutouts");
    console.log('PASS combat notices inside cutouts with 150% text');
    console.log('PASS untargeted Priestess Shrine warning with 150% text and cutouts');
    console.log('PASS Track and Release on short landscapes, bosses and portrait');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
