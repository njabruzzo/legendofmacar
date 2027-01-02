'use strict';
// Stage a committed Sweep, then defend through the real input path.
// The forced range change isolates disengagement from ordinary movement.
module.exports=async function disengage(page,touch,priorDodge,retreat){
  await page.evaluate(prior=>{
    const g=window.observedGame,m=g.locked;
    if(!m?.chapelDuel||g.mobs.length!==1)throw Error('Expected solo Chapel opponent');
    Object.assign(g.p,{x:34.6,y:2.85,yaw:Math.PI/2,pitch:0});
    let now=performance.now()+3600000;
    step(now);
    Object.assign(m,{mode:'chase',x:36.1,y:2.85,yaw:-Math.PI/2,aim:-Math.PI/2,
      wind:.04,attack:'Sweep',duration:.58,casting:false,cd:1,recovery:0,stagger:0,
      counterWindow:0,evadedSlam:prior,caughtSweep:false,skeletonGuard:true});
    window.samplePursuit=(frames,separate)=>{
      if(separate)m.x=g.p.x-19;
      for(let i=0;i<frames;i++)step(now+=20);
      const el=document.querySelector('#notice'),r=el.getBoundingClientRect();
      const visible=el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&
        r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
      return {mode:m.mode,sweep:m.caughtSweep,slam:m.evadedSlam,guard:m.skeletonGuard,
        window:m.counterWindow,notice:visible?el.textContent:''};
    };
  },priorDodge);
  if(touch){
    const [x,y]=await page.$eval('[data-cmd="guard"]',el=>{
      const r=el.getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2];
    });
    await page.touchscreen.touchStart(x,y);
  }else await page.keyboard.down('2');
  const defended=await page.evaluate(()=>samplePursuit(3,false));
  const expected=priorDodge?'Guard open · Counter now':'Sweep defended · Read the blade';
  const earned=s=>s.mode==='chase'&&s.sweep===!priorDodge&&s.slam===false&&
    s.guard===!priorDodge&&(priorDodge?s.window>0:s.window===0);
  if(!earned(defended)||!defended.notice.includes(expected))throw Error('Missing earned notice');
  const after=await page.evaluate(separate=>samplePursuit(1,separate),retreat);
  if(touch)await page.touchscreen.touchEnd();
  else await page.keyboard.up('2');
  if(retreat){
    if(after.mode!=='return'||after.sweep||after.slam||after.window!==0||after.guard!==true)
      throw Error('Disengagement did not revoke defense credit');
  }else if(!earned(after)||!after.notice.includes(expected))throw Error('Active pursuit lost advice');
  const stale=retreat&&after.notice.includes(expected);
  return {priorDodge,retreat,defended,after,stale};
};
