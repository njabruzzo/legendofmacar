// Run with Node, Playwright and Chromium. Render the real combat markup with
// simulated top insets so the check works on a desktop browser too.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const bootPlay=require('../src/first-person/PlayHarness');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

async function check(foe){
  const {game:g,elements,frame}=await bootPlay({coarse:true});
  for(const member of g.s.party)member.up=true;
  g.mobs=[];
  g.spawn(0,[foe],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.8,yaw:Math.PI,mode:'chase',cd:0,runeGuard:2});
  g.s.combat={round:0};
  frame(70);frame(70);
  assert.match(elements.focus.innerHTML,/½ rune dmg/);
  assert.equal(elements.game.className.split(/\s+/).includes('giant'),foe!=='orc');
  const css=read('src/first-person/screen.css');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    const page=await browser.newPage({hasTouch:true,isMobile:true});
    const html=read('first-person.html').split('<script')[0].replace(/<link[^>]*>/g,'');
    await page.setContent(html);
    await page.evaluate(({classes,tools,focus,party,actions})=>{
      document.querySelector('#loading').remove();
      if(classes.split(/\s+/).includes('giant')){
        document.querySelector('#prompt').innerHTML='<button class="interact" data-cmd="use"><kbd>E</kbd>Draw one rune</button>';
        document.querySelector('#hint').textContent='Break the ward with a maul hit';
      }
      document.querySelector('#notice').innerHTML='<span class="d20"><b>20</b></span><span>Guard broken · −20 HP</span>';
      document.querySelector('#game').className=classes;
      for(const [id,markup] of Object.entries({tools,focus,party,actions}))
        document.getElementById(id).innerHTML=markup;
    },{classes:elements.game.className,tools:elements.tools.innerHTML,
      focus:elements.focus.innerHTML,party:elements.party.innerHTML,actions:elements.actions.innerHTML});
    for(const [width,height] of [[320,480],[320,521],[360,540],[320,568],[320,569],[516,621],[541,701],[375,667],[320,701],[540,751],[390,844],[768,1024]]){
      await page.setViewportSize({width,height});
      for(const top of [59,44,0]){
        const style=await page.addStyleTag({content:css.replaceAll('env(safe-area-inset-top)',top+'px').replaceAll('env(safe-area-inset-bottom)',top?'34px':'0px')});
        for(const scale of [1,1.5]){
          const bounds=await page.evaluate(scale=>{
            const text=[...document.querySelectorAll('#focus *,#party *,#notice,#notice *,#hint,#prompt .interact,#actions *')];
            const sizes=text.map(el=>parseFloat(getComputedStyle(el).fontSize));
            if(scale>1)text.forEach((el,i)=>el.style.fontSize=sizes[i]*scale+'px');
            const rect=s=>document.querySelector(s).getBoundingClientRect();
            const members=[...document.querySelectorAll('#party .member')];
            const rune=document.querySelector('#prompt .interact');
            const damage=rect('#notice');
            const coversMember=members.some(el=>{
              const box=el.querySelector('.portrait').getBoundingClientRect();
              return damage.left<box.right&&damage.right>box.left&&damage.top<box.bottom&&damage.bottom>box.top;
            });
            const result={coversMember,actions:document.querySelectorAll('#actions .hot').length,
              actionGap:rune?rect('#actions').top-rect('#hint').bottom:null,
              hintGap:rune?rect('#hint').top-damage.bottom:null,
              gap:rune?rect('#notice').top-rune.getBoundingClientRect().bottom:null,
              members:members.length,bottom:Math.max(...members.map(el=>el.getBoundingClientRect().bottom)),
              stick:rect('#stick').top,tools:rect('#tools').bottom,enemy:rect('#focus .enemy').top,
              warning:rect('#focus .warn').bottom,party:rect('#party').top,
              track:rect('#focus button').right};
            text.forEach(el=>el.style.removeProperty('font-size'));
            return result;
          },scale);
          const label=foe+' '+scale+'x '+width+'x'+height+' inset '+top+' '+JSON.stringify(bounds);
          assert.equal(bounds.actions,6,label);
          assert.ok(!bounds.coversMember,label);
          if(bounds.actionGap!==null)assert.ok(bounds.actionGap>=0,label);
          if(bounds.hintGap!==null)assert.ok(bounds.hintGap>=0,label);
          if(bounds.gap!==null)assert.ok(bounds.gap>=7.9,label);
          assert.ok(bounds.tools>top&&bounds.enemy>=bounds.tools,label);
          assert.ok(bounds.warning>bounds.enemy&&bounds.party>=bounds.warning,label);
          assert.ok(bounds.track>0&&bounds.track<=width,label);
          assert.ok(bounds.members===5&&bounds.bottom<=bounds.stick,label);
        }
        await style.evaluate(node=>node.remove());
      }
    }
    console.log(foe,'portrait combat clearance passed at twelve sizes, three top insets and two text scales.');
  }finally{await browser.close();}
}
async function main(){
  for(const foe of ['orc','firegiant','king'])await check(foe);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
