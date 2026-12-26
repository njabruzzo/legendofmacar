// Check the final rite's real prompt in Chromium with Playwright.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const boot=require('../src/first-person/PlayHarness');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

async function check(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    for(const coarse of [false,true]){
      const {game:g,elements,frame}=await boot({coarse});
      for(let n=1;n<=10;n++){
        for(const m of g.mobs)m.hp=0;
        g.cleanup();
        if(n<10){g.floor.lever=true;g.command('travel',n+1);}
      }
      g.s.flags.set=true;
      g.reload();
      const altar=g.items.find(o=>o.act==='smash');
      g.s.ix=altar.ix;
      Object.assign(g.p,{x:altar.x,y:altar.y+1.55,yaw:0,pitch:-.27});
      frame(80);frame(80);
      const page=await browser.newPage({hasTouch:coarse,isMobile:coarse});
      await page.setContent(read('first-person.html').split('<script')[0].replace(/<link[^>]*>/g,''));
      await page.evaluate(({classes,prompt})=>{
        document.querySelector('#loading').remove();
        document.querySelector('#game').className=classes;
        document.querySelector('#prompt').innerHTML=prompt;
      },{classes:elements.game.className,prompt:elements.prompt.innerHTML});
      const css=read('src/first-person/screen.css');
      await page.addStyleTag({content:coarse?css.replaceAll('env(safe-area-inset-right)','59px')
        .replaceAll('env(safe-area-inset-bottom)','34px'):css});
      const button=page.getByRole('button',{name:'Strike with the Holy Hammer',exact:true});
      for(const [width,height] of coarse?[[480,280],[540,280],[840,480]]:[[800,500],[800,600],[900,650],[960,540],[1024,768],[1280,720]]){
        await page.setViewportSize({width,height});
        const box=await button.boundingBox();
        assert(box,'Missing hammer control');
        if(coarse){
          assert(box.x>width*.65&&box.x+box.width<=width-59,'Cutout or altar overlap at '+width);
          assert(box.height>=44&&box.width>=44);
        }else assert(box.y+box.height<height*.4,'Covered altar at '+width);
      }
      await page.close();
    }
  }finally{await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
