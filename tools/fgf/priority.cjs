'use strict';
// Each call gets a disposable browser context. Freeze simulation only.
module.exports=function priority(){
  const g=window.observedGame,p=g.p,marked=g.locked;
  const room=g.floor.foes[marked.ix],other=room.find(m=>m!==marked);
  if(!marked.chapelDuel||room.length!==2||!other||other.chapelDuel)throw Error('Expected Chapel pair');
  g.s.combat={round:0,initiative:0,dust:false};
  g.tick=()=>{};
  g.mobs=[marked,other];
  function pose(m,theta,d,attack,wind,offset,clear=true){
    const a=p.yaw+theta;
    Object.assign(m,{x:p.x+d*Math.sin(a),y:p.y-d*Math.cos(a),aim:a+Math.PI+offset,
      attack,wind,duration:.58,casting:false});
    if(g.world.clear(m,p)!==clear)throw Error('Blocked '+attack);
  }
  let now=performance.now()+3600000;
  const rows=[];
  const flank='Front left · Sweep · Block';
  const stay='Ahead · Slam · Stay clear';
  const secondary='Chapel · '+stay;
  const dodge='Ahead · Slam · Dodge';
  function sample(name,...expected){
    if(![p,marked,other].every(m=>g.world.free(m.x,m.y,.35)))throw Error('Invalid pose '+name);
    window.step(now+=20);
    const hud=document.querySelector('#game.battle');
    if(!hud?.querySelector('#focus > .enemy')||hud.classList.contains('touch')!==matchMedia('(pointer: coarse)').matches||
      hud.classList.contains('quiet')!==matchMedia('(prefers-reduced-motion: reduce)').matches)throw Error('Unexpected combat HUD '+hud?.className);
    const nodes=[...document.querySelectorAll('#focus > .warn:not(.opening)')];
    const labels=nodes.map(el=>el.innerText.trim().replace(/\s+/g,' '));
    const fail=why=>{throw Error(name+' '+why+' '+JSON.stringify(labels))};
    if(labels.length!==expected.length||labels.some((s,i)=>s!==expected[i]))fail('labels');
    const first=g.incoming(),second=g.incoming(marked);
    if((first?.source??null)!==(!labels.length?null:labels[0].startsWith('Front left')?other:marked)||
      !!second!==labels.some(s=>s.includes('Ahead')))fail('source');
    const boxes=[];
    const obstacles=[...hud.querySelectorAll('#focus > .enemy,#tools button')].map(e=>e.getBoundingClientRect())
      .filter(r=>r.width&&r.height);
    const bars=nodes.map((el,i)=>{
      if(el.classList.contains('chapel-secondary')!==(i===1)||
        el.classList.contains('chapel-primary')!==(i===0&&first.source===marked))fail('order');
      const bar=el.querySelector(':scope > i:empty');
      const percent=Math.round(100*(1-(i?second:first).seconds/.58));
      if(!bar||bar.style.width!==percent+'%')fail('meter');
      const rect=el.getBoundingClientRect();
      if([...boxes,...obstacles].some(b=>rect.left<b.right&&rect.right>b.left&&rect.top<b.bottom&&rect.bottom>b.top))
        fail('overlap');
      boxes.push(rect);
      const range=document.createRange();
      range.selectNodeContents(el);
      range.setEndBefore(bar);
      for(const part of [el,bar]){
        if(!part.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))fail('hidden');
      }
      const meter=bar.getBoundingClientRect(),text=range.getBoundingClientRect();
      const css=getComputedStyle(el);
      let base=rect.width-parseFloat(css.borderLeftWidth)-parseFloat(css.borderRightWidth);
      if(getComputedStyle(bar).position==='static')base-=parseFloat(css.paddingLeft)+parseFloat(css.paddingRight);
      if(Math.abs(meter.width-base*percent/100)>.1)fail('meter width');
      if(text.left<rect.left-1||text.right>rect.right+1||text.bottom>meter.top+1)fail('text overflow');
      for(const r of [rect,meter,text]){
        if(!r.width||!r.height||r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight)fail('bounds');
      }
      return percent;
    });
    rows.push({name,labels,bars,boxes:boxes.map(r=>[r.x,r.y,r.width,r.height])});
  }
  // Look east across the southeast Chapel post. Shift both actors and
  // Macar together to break sight without changing angle or distance.
  function stage(y,clear){
    Object.assign(p,{x:34.6,y,yaw:Math.PI/2});
    pose(marked,0,2.7,'Slam',.12,0,clear);
    pose(other,-Math.PI/3,1.3,'Sweep',.34,0);
  }
  stage(2.85,true);
  window.step(now+=60);
  for(const order of ['marked first','flanker first']){
    for(const wind of [.34,.12,.08]){
      other.wind=wind;
      window.step(now+=60);
      sample(order+' '+wind,flank,secondary);
    }
    g.mobs.reverse();
  }
  stage(2.85,true);
  window.step(now+=60);
  sample('range',flank,secondary);
  stage(3.95,false);
  sample('cover',flank);
  stage(2.85,true);
  sample('clear',flank,secondary);
  for(const key of ['shield','evade']){
    g.timers[key]=.12;
    sample(key+' tie',flank,secondary);
    g.timers[key]=.121;
    sample(key+' marked',flank);
    g.timers[key]=.341;
    sample(key+' both');
    g.timers[key]=0;
    sample(key+' expired',flank,secondary);
  }
  // Keep the marked attack connected during an active roll.
  other.wind=0;
  g.timers.evade=.20;
  pose(marked,0,2.7,'Sweep',.12,0);
  sample('rolling sweep','Ahead · Sweep · Step clear');
  other.wind=.08;
  sample('rolling past earlier flanker','Ahead · Sweep · Step clear');
  g.timers.evade=0;
  sample('earlier flanker and marked sweep',flank,'Chapel · Ahead · Sweep · Block');
  // A swing can delay Block without hiding the ordinary attack as a roll would.
  const saved=p.stamina;
  for(const stamina of [9,10,100]){
    p.stamina=stamina;
    for(const swing of [.120,.121]){
      g.timers.swing=swing;
      const ordinary=stamina<22?'Step clear':'Dodge';
      const markedHint=stamina<10||swing>.120?'Step clear':'Block';
      sample('delay '+stamina+' '+swing,'Front left · Sweep · '+ordinary,'Chapel · Ahead · Sweep · '+markedHint);
    }
  }
  p.stamina=saved;
  g.timers.swing=0;
  g.timers.evade=.20;
  other.wind=0;
  g.timers.shield=.20;
  sample('warded rolling sweep');
  g.timers.shield=0;
  stage(3.95,false);
  other.wind=0;
  marked.attack='Sweep';
  sample('covered rolling sweep');
  stage(2.85,true);
  other.wind=0;
  pose(marked,0,1.5,'Slam',.12,0);
  sample('rolling slam');
  pose(marked,0,1.5,'Sweep',.12,1.06);
  sample('outside rolling sweep');
  g.timers.evade=0;
  stage(2.85,true);
  window.step(now+=60);
  // Cross each arc with a 3 cm sidestep, keeping the committed aim fixed.
  pose(marked,0,1.5,'Slam',.12,.42);
  sample('angle',flank,secondary);
  p.y=2.82;
  sample('reentry',dodge);
  p.y=2.85;
  sample('exit',flank,secondary);
  other.wind=0;
  sample('alone',stay);
  p.y=2.82;
  sample('same source reentry',dodge);
  p.y=2.85;
  sample('same source exit',stay);
  pose(marked,0,1.5,'Sweep',.12,1.06);
  sample('sweep outside','Ahead · Sweep · Stay clear');
  p.y=2.82;
  sample('sweep inside','Ahead · Sweep · Block');
  p.x=34.3;
  pose(marked,0,3.1,'Slam',.12,0);
  pose(other,-Math.PI/3,1.3,'Sweep',.34,1.06);
  sample('Slam preview and ordinary miss',stay);
  p.x=33.4;
  pose(marked,0,4,'Slam',.12,0);
  pose(other,-Math.PI/3,1.3,'Sweep',.34,1.06);
  sample('distant and ordinary miss');
  p.x=34.3;
  pose(other,-Math.PI/3,1.3,'Sweep',.34,1.06);

  // A near miss can explain the committed swing without telling a player
  // holding Block to parry or dodge it. Check the two HUD channels together.
  g.guarding=true;
  function held(attack,offset,stamina,parry,advice,hint){
    p.y=2.85;
    p.stamina=stamina;
    g.timers.parry=parry;
    pose(marked,0,1.5,attack,.12,offset);
    window.step(now+=60);
    const name=['guard',attack,offset?'outside':'inside',stamina,parry].join(' ');
    sample(name,'Ahead · '+attack+' · '+advice);
    const el=document.querySelector('#hint');
    if(!document.querySelector('#reticle.guard')||el?.innerText.trim()!==hint||
      !el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))
      throw Error(name+' guard hint '+el?.innerText);
    const range=document.createRange();
    range.selectNodeContents(el);
    const r=range.getBoundingClientRect();
    if(!r.width||!r.height||r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight)
      throw Error(name+' guard hint bounds');
    rows.at(-1).hint=el.innerText.trim();
  }
  for(const stamina of [9,100]){
    const low=stamina<10;
    const baseline=low?'Release Block to recover stamina':'Guarding';
    held('Slam',.42,stamina,0,'Stay clear',baseline);
    const response=low?'Step clear':'Dodge';
    held('Slam',0,stamina,0,response,'Outside guard · '+response);
    held('Sweep',1.06,stamina,0,'Stay clear',baseline);
    held('Sweep',0,stamina,0,low?'Step clear':'Block',low?'Need 10 stamina to block':'Guarding');
    held('Sweep',1.06,stamina,.27,'Stay clear',baseline);
    held('Sweep',0,stamina,.27,'Parry','Parry ready · Hold Block');
  }
  return {reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,rows};
};
