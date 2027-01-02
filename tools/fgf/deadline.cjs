'use strict';
// Each boundary gets a fresh practice context. Only starting pose and timers
// are staged. The real attack input and simulation resolve the contact.
module.exports=async function deadline(page,touch,windowMs,held){
  await page.evaluate(({windowMs,held})=>{
    const g=window.observedGame,m=g.locked;
    if(!m?.chapelDuel||g.mobs.length!==1||m.hp!==12)throw Error('Expected solo Chapel opponent');
    Object.assign(g.p,{x:34.6,y:2.85,yaw:Math.PI/2,pitch:0});
    let now=performance.now()+3600000;
    window.advanceEdge=()=>step(now+=20);
    step(now);
    Object.assign(m,{x:36.1,y:2.85,wind:0,cd:2,recovery:1,stagger:windowMs>200?.1:1,
      counterWindow:held?0:windowMs/1000,skeletonGuard:held||!windowMs});
    if(!g.canCounter(m))throw Error('Target unavailable');
    window.edge={ready:g.canRiposte(m),deflected:false};
    if(held)g.timers.swing=.04;
    const melee=g.meleeStep;
    g.meleeStep=function(...args){
      const pending=this.pendingStrike;
      const result=melee.apply(this,args);
      if(pending&&!this.pendingStrike)edge.deflected=this.fx.guardDeflection?.target===m;
      return result;
    };
    window.edgeFoe=m;
  },{windowMs,held});
  if(touch){
    const [x,y]=await page.$eval('[data-cmd="attack"]',el=>{
      const r=el.getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2];
    });
    await page.touchscreen.touchStart(x,y);
  }else await page.keyboard.down('1');
  const result=await page.evaluate(({windowMs,held})=>{
    const g=observedGame,m=edgeFoe;
    if(held){
      advanceEdge();
      if(g.pendingStrike||!g.holdingStrike)throw Error('Expected held input during recovery');
      m.counterWindow=windowMs/1000;m.skeletonGuard=false;
      edge.ready=g.canRiposte(m);
      advanceEdge();
    }
    const pending=g.pendingStrike;
    if(pending?.target!==m||pending.remaining!==.2)throw Error('Missing committed strike');
    edge.committed=pending.chapelCounter;
    for(let i=0;i<9;i++)advanceEdge();
    if(g.pendingStrike!==pending||m.hp!==12)throw Error('Early impact');
    advanceEdge();
    if(g.pendingStrike)throw Error('Late impact');
    return {...edge,hp:m.hp,cleared:!!g.s.chapelDuelCleared};
  },{windowMs,held});
  if(touch)await page.touchscreen.touchEnd();
  else await page.keyboard.up('1');
  const kill=!held&&windowMs>200;
  if(result.ready!==kill||result.committed!==(!held&&windowMs>0)||
    result.hp!==(kill?0:12)||result.cleared!==kill||result.deflected!==!kill)
    throw Error('Unexpected deadline '+JSON.stringify({windowMs,held,result}));
  return {windowMs,held,...result};
};
