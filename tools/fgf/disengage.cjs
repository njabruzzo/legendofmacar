'use strict';
// Stage a committed attack, then defend through the real input path.
// The forced range change isolates disengagement from ordinary movement.
module.exports=async function disengage(page,touch,prior,retreat,dodge=false){
  await page.evaluate(({prior,dodge})=>{
    const g=window.observedGame,m=g.locked;
    if(!m?.chapelDuel||g.mobs.length!==1)throw Error('Expected solo Chapel opponent');
    Object.assign(g.p,{x:34.6,y:2.85,yaw:Math.PI/2,pitch:0});
    let now=performance.now()+3600000;
    step(now);
    Object.assign(m,{mode:'chase',x:36.1,y:2.85,yaw:-Math.PI/2,aim:-Math.PI/2,
      wind:dodge ? .58 : .04,attack:dodge?'Slam':'Sweep',duration:.58,casting:false,cd:1,recovery:0,stagger:0,
      counterWindow:0,evadedSlam:!dodge&&prior,caughtSweep:dodge&&prior,skeletonGuard:true});
    const hp=g.s.party[0].hp,stamina=g.p.stamina;
    window.dodgeResult=()=>({outcome:m.outcome,spent:stamina-g.p.stamina,hurt:hp-g.s.party[0].hp});
    // The response clock observes only the displayed instruction.
    window.slamCue=frames=>{
      for(let i=0;i<frames;i++)step(now+=20);
      const el=document.querySelector('#focus .warn');
      if(!el?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return '';
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)return '';
      return el.innerText.replace(/\s+/g,' ').trim();
    };
    window.samplePursuit=(frames,separate)=>{
      if(separate)m.x=g.p.x-19;
      for(let i=0;i<frames;i++)step(now+=20);
      const el=document.querySelector('#notice'),r=el.getBoundingClientRect();
      const visible=el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&
        r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
      return {mode:m.mode,sweep:m.caughtSweep,slam:m.evadedSlam,guard:m.skeletonGuard,
        window:m.counterWindow,notice:visible?el.textContent:''};
    };
  },{prior,dodge});
  let cue;
  if(dodge){
    cue=await page.evaluate(()=>{
      document.activeElement?.blur();
      const first=slamCue(1);
      if(first!=='Ahead · Slam · Dodge')throw Error('Missing visible Slam: '+first);
      for(let i=0;i<20;i++)if(slamCue(1)!==first)throw Error('Interrupted Slam cue');
      return first;
    });
  }
  if(touch){
    const [x,y]=await page.$eval(dodge?'[data-cmd="dodge"]':'[data-cmd="guard"]',el=>{
      const r=el.getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2];
    });
    await page.touchscreen.touchStart(x,y);
    if(dodge)await page.touchscreen.touchEnd();
  }else if(dodge)await page.keyboard.press('Space');
  else await page.keyboard.down('2');
  const defended=await page.evaluate(n=>samplePursuit(n,false),dodge?9:3);
  const roll=dodge?await page.evaluate(()=>dodgeResult()):null;
  if(dodge&&(roll.outcome!=='dodge'||roll.hurt!==0||roll.spent!==22))
    throw Error('Unexpected Dodge result '+JSON.stringify(roll));
  const expected=prior?'Guard open · Counter now':
    dodge?'Heavy dodged · Read the blade':'Sweep defended · Read the blade';
  const earned=s=>s.mode==='chase'&&s.sweep===(!dodge&&!prior)&&s.slam===(dodge&&!prior)&&
    s.guard===!prior&&(prior?s.window>0:s.window===0);
  if(!earned(defended)||!defended.notice.includes(expected))throw Error('Missing earned notice');
  const after=await page.evaluate(separate=>samplePursuit(1,separate),retreat);
  if(!dodge){
    if(touch)await page.touchscreen.touchEnd();
    else await page.keyboard.up('2');
  }
  if(retreat){
    if(after.mode!=='return'||after.sweep||after.slam||after.window!==0||after.guard!==true)
      throw Error('Disengagement did not revoke defense credit');
  }else if(!earned(after)||!after.notice.includes(expected))throw Error('Active pursuit lost advice');
  const stale=retreat&&after.notice.includes(expected);
  return {...(dodge?{priorSweep:prior,cue,delayMs:400,roll}:{priorDodge:prior}),retreat,defended,after,stale};
};
