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
      .replaceAll('env(safe-area-inset-right)','59px').replaceAll('env(safe-area-inset-bottom)','34px')});
    for(const [width,height] of [[480,280],[539,320],[540,280],[568,320]]){
      await page.setViewportSize({width,height});
      const {left,right,bottom,hint}=await page.evaluate(()=>{
        const {left,right,bottom}=document.querySelector('.tool-search').getBoundingClientRect();
        return {left,right,bottom,hint:document.querySelector('#hint').getBoundingClientRect().top};
      });
      assert(bottom<hint,'Search overlaps sneak hint at '+width);
      assert(left>width/2+16&&right<=width-59,'Search covers the pick or cutout at '+width);
    }
  }finally{await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
