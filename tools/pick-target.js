// Run with Node, Playwright and Chromium. Check the actual Search tools
// prompt beside the West Rats pick while the movement hint is visible.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const boot=require('../src/first-person/PlayHarness');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

async function check(){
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
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    const page=await browser.newPage({hasTouch:true,isMobile:true});
    await page.setContent(read('first-person.html').split('<script')[0].replace(/<link[^>]*>/g,''));
    await page.evaluate(({classes,prompt,hint})=>{
      document.querySelector('#loading').remove();
      document.querySelector('#game').className=classes;
      document.querySelector('#prompt').innerHTML=prompt;
      document.querySelector('#hint').innerHTML=hint;
    },{classes:elements.game.className,prompt:elements.prompt.innerHTML,hint:elements.hint.innerHTML});
    await page.addStyleTag({content:read('src/first-person/screen.css')
      .replaceAll('env(safe-area-inset-right)','59px').replaceAll('env(safe-area-inset-bottom,0px)','34px')});
    await page.setViewportSize({width:640,height:381});
    assert.equal(await page.locator('#actions').evaluate(el=>getComputedStyle(el).bottom),'34px');
    for(const [width,height] of [[480,280],[539,320],[540,280],[568,320]]){
      await page.setViewportSize({width,height});
      const {left,right,bottom,hint}=await page.evaluate(()=>{
        const {left,right,bottom}=document.querySelector('.tool-search').getBoundingClientRect();
        return {left,right,bottom,hint:document.querySelector('#hint').getBoundingClientRect().top};
      });
      assert(bottom<hint,'Search overlaps sneak hint at '+width);
      assert(left>width/2+16&&right<=width-59,'Search covers the pick or cutout at '+width);
    }
    // A bottom cutout and enlarged text squeeze the gap on both sides of Use.
    const barrel=await boot({coarse:true,audio:{innerWidth:640,innerHeight:381}});
    const prop=barrel.game.area.props.find(p=>p.name==='Barrel');
    Object.assign(barrel.game.p,{x:prop.x-1.5,y:prop.y,yaw:Math.PI/2});
    barrel.listeners.keydown({key:'c',code:'KeyC',preventDefault(){}});
    barrel.frame(80);barrel.frame(80);
    assert.match(barrel.elements.prompt.innerHTML,/Search supplies/);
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
    for(const hud of [elements,barrel.elements,seal.elements]){
      assert.match(hud.hint.innerHTML,/Moving quietly/);
      const sizes=[[640,381],[640,390],[640,400]];
      if(hud===seal.elements)sizes.push([480,280],[568,320],[639,381]);
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        const gaps=await page.evaluate(({prompt,classes,tip})=>{
          document.querySelector('#game').className=classes;
          document.querySelector('#prompt').innerHTML=prompt;
          const button=document.querySelector('#prompt button'),hint=document.querySelector('#hint');
          hint.textContent=innerHeight<=380?'':tip;
          for(const el of [button,hint]){
            el.style.fontSize='';
            el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)*1.5+'px';
          }
          const r=button.getBoundingClientRect(),x=r.left+r.width/2;
          return {above:r.top-document.querySelector('#reticle').getBoundingClientRect().bottom,
            below:(hint.textContent?hint:document.querySelector('#actions')).getBoundingClientRect().top-r.bottom,
            height:r.height,
            tappable:[r.top+r.height/2,r.bottom-1].every(y=>button.contains(document.elementFromPoint(x,y)))};
        },{prompt:hud.prompt.innerHTML,classes:hud.game.className,tip:hud.hint.innerHTML});
        assert(gaps.above>=1&&gaps.below>=1&&gaps.height>=44&&gaps.tappable,
          hud.prompt.innerHTML+' at '+width+'×'+height+'px '+JSON.stringify(gaps));
      }
    }
  }finally{await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
