// Run with Node, Playwright and Chromium. Use the real HUD after a delayed
// rune brings gallery lightning and a venom bolt into the same frame.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const boot=require('../src/first-person/PlayHarness');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

async function check(){
  const {game:g,elements,frame,listeners}=await boot({coarse:true});
  g.rng=()=>.5;
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  for(const member of g.s.party)member.up=true;
  g.xp(g.data.pacing.cumulativeXp-g.s.xp);
  for(let i=0;i<3;i++)g.command('train','lore');
  const m=g.mobs.find(o=>o.key==='drowMatron');
  g.s.ix=m.ix;
  g.alert(m.ix);
  Object.assign(g.p,{x:g.area.x,y:g.area.y+7.8});
  g.face(Math.atan2(m.x-g.p.x,g.p.y-m.y)-g.p.yaw);
  for(let i=0;i<90;i++)g.tick(.02,{sneak:true});
  g.command('power',0);
  frame(50);frame(50);
  const css=read('src/first-person/screen.css');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    const page=await browser.newPage({hasTouch:true,isMobile:true});
    await page.setContent(read('first-person.html').split('<script')[0].replace(/<link[^>]*>/g,''));
    await page.evaluate(({classes,markup})=>{
      document.querySelector('#loading').remove();
      document.querySelector('#game').className=classes;
      document.querySelector('#notice').textContent='The south gate caved in. Only you survived. Two quick knocks. One slow.';
      for(const [id,html] of Object.entries(markup))document.getElementById(id).innerHTML=html;
    },{classes:elements.game.className,markup:Object.fromEntries(['party','hint','actions','tools'].map(id=>[id,elements[id].innerHTML]))});
    for(const label of ['Track','Release']){
      if(label==='Release')listeners.keydown({key:'z',preventDefault(){}});
      assert.ok(elements.focus.innerHTML.includes(label));
      assert.match(elements.focus.innerHTML,/Venom spell/);
      assert.match(elements.hint.innerHTML,/Lightning/);
      await page.evaluate(html=>document.querySelector('#focus').innerHTML=html,elements.focus.innerHTML);
      for(const [width,height] of [[479,280],[540,280],[840,270],[841,270],[915,319],[1024,280]]){
        await page.setViewportSize({width,height});
        for(const top of width<540?[0,20]:[0,20,44]){
          const style=await page.addStyleTag({content:css.replaceAll('env(safe-area-inset-top)',top+'px')
            .replaceAll('env(safe-area-inset-bottom)',top?'34px':'0px')});
          const result=await page.evaluate(()=>{
            const rect=s=>document.querySelector(s).getBoundingClientRect();
            const b=rect('#focus button'),spell=rect('#focus .warn.arcane');
            const center=innerWidth/2,notice=rect('#notice'),stats=rect('#focus .numbers');
            const outsideFace=r=>r.right<center-20||r.left>center+20;
            const hit=e=>{
              const r=e.getBoundingClientRect();
              return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            };
            const targets=[...document.querySelectorAll('#party .member,#focus button')];
            return {
              controls:targets.length===6&&targets.every(hit),
              face:outsideFace(b)&&(innerWidth<540||outsideFace(stats)),
              notice:b.right<notice.left||b.bottom<notice.top,
              warnings:spell.top>innerHeight/2+12&&spell.bottom<=rect('#hint .warn').top
            };
          });
          assert.deepEqual(result,{controls:true,face:true,notice:true,warnings:true},[label,width,height,top].join(' '));
          await style.evaluate(el=>el.remove());
        }
      }
    }
  }finally{await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
