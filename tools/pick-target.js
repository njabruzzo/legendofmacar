// Run with Node, Playwright and Chromium. Check the West Rats pick,
// then enlarged loot and seal prompts beside the movement stick.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const boot=require('../src/first-person/PlayHarness');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

async function check(browser){
  const {game:g,elements,frame,listeners}=await boot({coarse:true});
  g.floor.lever=true;
  g.travel(2);
  g.s.ix=3;
  g.alert(3);
  for(const foe of g.floor.foes[3])foe.hp=0;
  g.cleanup();
  g.s.steps=90;
  const pick=g.area.tools;
  Object.assign(g.p,{x:pick.x,y:pick.y+2,yaw:0,pitch:-.51});
  listeners.keydown({key:'c',code:'KeyC',preventDefault(){}});
  frame(80);frame(80);
  assert.match(elements.hint.innerHTML,/Moving quietly/);
  assert.match(elements.prompt.innerHTML,/Search tools/);
  // The standalone runner uses Playwright. CI shares its existing Puppeteer browser.
  const page=await browser.newPage({hasTouch:true,isMobile:true});
  const resize=size=>page.setViewportSize?page.setViewportSize(size):
    page.setViewport({...size,hasTouch:true,isMobile:true});
  try{
    await resize({width:640,height:381});
    await page.setContent(read('first-person.html').split('<script')[0].replace(/<link[^>]*>/g,''));
    await page.evaluate(({classes,prompt,hint})=>{
      document.querySelector('#loading').remove();
      document.querySelector('#game').className=classes;
      document.querySelector('#prompt').innerHTML=prompt;
      document.querySelector('#hint').innerHTML=hint;
    },{classes:elements.game.className,prompt:elements.prompt.innerHTML,hint:elements.hint.innerHTML});
    await page.addStyleTag({content:read('src/first-person/screen.css')
      .replace(/env\(safe-area-inset-(?:left|right)(?:,0px)?\)/g,'59px')
      .replace(/env\(safe-area-inset-bottom(?:,0px)?\)/g,'34px')});
    assert.equal(await page.$eval('#actions',el=>getComputedStyle(el).bottom),'34px');
    for(const [width,height] of [[480,280],[539,320],[540,280],[568,320]]){
      await resize({width,height});
      const {left,right,bottom,hint}=await page.evaluate(()=>{
        const {left,right,bottom}=document.querySelector('.tool-search').getBoundingClientRect();
        return {left,right,bottom,hint:document.querySelector('#hint').getBoundingClientRect().top};
      });
      assert(bottom<hint,'Search overlaps sneak hint at '+width);
      assert(left>width/2+16&&right<=width-59,'Search covers the pick or cutout at '+width);
    }
    // A bottom cutout and enlarged text squeeze the gap on both sides of Use.
    async function loot(ix,x,y,yaw,label){
      const run=await boot({coarse:true,audio:{innerWidth:640,innerHeight:381}});
      run.game.s.ix=ix;
      if(ix===13){run.game.floor.open[ix]=true;run.game.refresh();}
      Object.assign(run.game.p,{x,y,yaw});
      run.listeners.keydown({key:'c',code:'KeyC',preventDefault(){}});
      run.frame(80);run.frame(80);
      assert.ok(run.elements.prompt.innerHTML.includes('aria-label="'+label+'"'));
      return run.elements;
    }
    const vault=await loot(13,68.635,16,Math.PI/2,'Loot the secret vault');
    const barrel=await loot(0,33.23,59.05,Math.PI/2,'Search supplies');
    const chest=await loot(5,2.38,31.35,-Math.PI/2,'Open chest');
    const seal=await boot({coarse:true,audio:{innerWidth:640,innerHeight:381}});
    const world=seal.game;
    world.floor.lever=true;
    world.travel(2);
    world.s.ix=9;
    world.floor.searched.push(9);
    world.refresh();
    Object.assign(world.p,{x:68.71,y:47.44,yaw:.16,pitch:-.25});
    seal.listeners.keydown({key:'c',code:'KeyC',preventDefault(){}});
    seal.frame(80);seal.frame(80);
    assert.match(seal.elements.prompt.innerHTML,/Press the glowing seal/);
    for(const hud of [elements,vault,barrel,chest,seal.elements]){
      assert.match(hud.hint.innerHTML,/Moving quietly/);
      const sizes=[[480,280],[480,381],[520,320],[568,320],[639,381],[640,280],[640,319],
        [640,320],[640,360],[640,380],[640,381],[640,390],[640,400],[778,320],[844,390]];
      if(hud===elements)sizes.push([480,270],[533,266],[540,250],[640,270],[640,279]);
      for(const [width,height] of sizes){
        await resize({width,height});
        const gaps=await page.evaluate(({prompt,classes,tip,actions})=>{
          document.querySelector('#actions').innerHTML=actions;
          document.querySelector('#game').className=classes;
          document.querySelector('#prompt').innerHTML=prompt;
          const button=document.querySelector('#prompt button'),hint=document.querySelector('#hint');
          const tools=button.classList.contains('tool-search');
          hint.textContent=!tools&&innerHeight<=380?'':tip;
          for(const el of [button,hint]){
            el.style.fontSize='';
            el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)*1.5+'px';
          }
          const stick=document.querySelector('#stick');
          stick.className='sneak';
          stick.style.left='22vw';
          const r=button.getBoundingClientRect(),x=r.left+r.width/2;
          const pad=stick.getBoundingClientRect();
          const rim=document.elementFromPoint(pad.right-1,pad.top+pad.height/2);
          return {pick:r.left-innerWidth/2,above:r.top-document.querySelector('#reticle').getBoundingClientRect().bottom,
            below:(hint.textContent?hint:document.querySelector('#actions')).getBoundingClientRect().top-r.bottom,
            height:r.height,stick:r.left-pad.right,rimClear:!button.contains(rim),
            edge:innerWidth-r.right,
            tappable:[r.top+r.height/2,r.bottom-1].every(y=>button.contains(document.elementFromPoint(x,y)))};
        },{prompt:hud.prompt.innerHTML,classes:hud.game.className,tip:hud.hint.innerHTML,actions:hud.actions.innerHTML});
        // Tools sit beside the pick. Keep the full central 160px clear when space allows.
        if(hud===elements)assert(gaps.pick>=(width>=640?80:16),'Pick obscured at '+width+'×'+height);
        const clear=gaps.above>=1||(hud===elements&&height<=380);
        assert(clear&&gaps.below>=1&&gaps.height>=44&&gaps.edge>=59&&gaps.tappable&&gaps.rimClear&&gaps.stick>=8,
          hud.prompt.innerHTML+' at '+width+'×'+height+'px '+JSON.stringify(gaps));
      }
    }

    // Keep the same tap target as the last dose gives way to sneaking or silence.
    const snapshot=()=>({party:elements.party.innerHTML,hint:elements.hint.innerHTML,
      prompt:elements.prompt.innerHTML,classes:elements.game.className});
    g.timers.poison=.16;
    frame(80);
    const poisoned=snapshot();
    assert.match(poisoned.hint,/2 HP at risk/);
    assert.match(poisoned.party,/venom-risk/);
    frame(80);
    assert.equal(g.timers.poison,0);
    const quiet=snapshot();
    assert.match(quiet.hint,/Moving quietly/);
    listeners.keyup({key:'c',code:'KeyC'});
    frame(80);
    const clear=snapshot();
    assert.equal(clear.hint,'');
    for(const [width,height] of [[460,350],[540,350],[640,350],[640,390],[840,459]]){
      await resize({width,height});
      const rects=await page.evaluate(states=>{
        document.documentElement.style.webkitTextSizeAdjust='150%';
        const hint=document.querySelector('#hint');
        hint.style.fontSize='';
        return states.map(state=>{
          document.querySelector('#game').className=state.classes;
          document.querySelector('#party').innerHTML=state.party;
          document.querySelector('#prompt').innerHTML=state.prompt;
          hint.innerHTML=state.hint;
          const button=document.querySelector('.tool-search');
          const {left,top,right,bottom}=button.getBoundingClientRect();
          const hit=document.elementFromPoint(Math.round((left+right)/2),Math.ceil(bottom)-1);
          if(!button.contains(hit)||bottom-top<44||button.scrollWidth>button.clientWidth||
             left<innerWidth/2+(innerWidth>=640?80:16)||right>innerWidth-59)
            throw Error('Search tools edge obstructed at '+innerWidth+'×'+innerHeight);
          return {left,top,right,bottom};
        });
      },[poisoned,quiet,clear]);
      assert.deepEqual(rects[1],rects[0],'Search moved after poison at '+width);
      assert.deepEqual(rects[2],rects[0],'Search moved after sneaking at '+width);
    }
  }finally{await page.close();}
}

module.exports=check;
if(require.main===module){
  const {chromium}=require('playwright');
  chromium.launch({executablePath:process.env.CHROMIUM}).then(async browser=>{
    try{await check(browser);}finally{await browser.close();}
  }).catch(error=>{console.error(error);process.exitCode=1;});
}
