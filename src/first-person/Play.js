/* Input, character sheets, audio and browser storage for Book I. */
(function () {
  'use strict';
  const {Game,actions,gear,recipeIds}=MacarFirst,{kin,cardinal,floors}=Chambers,V=MacarView;
  const $=id=>document.getElementById(id), html=(id,t)=>{$(id).innerHTML=t;};
  const saveId='legendofmacar.firstperson.book1.v1', checkpoint=saveId+'.checkpoint', tools=saveId+'.options';
  const pic=V.picture;
  const attr=t=>String(t).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n];
  const modal=$('modal');
  let g,book,panel='',detail=null,locked=false,storageOK=true,noticeTimer,sound,master;
  function read(key){
    try{return JSON.parse(localStorage.getItem(key));}catch(e){storageOK=false;return null;}
  }
  function store(key,obj){
    try{localStorage.setItem(key,JSON.stringify(obj));}catch(e){storageOK=false;}
  }
  function valid(s){
    return s&&s.version===1&&s.party?.length===kin.length&&s.floors?.[s.n]&&s.n>=1&&s.n<=10&&
      Number.isInteger(s.ix)&&s.ix>=0&&s.ix<Chambers.layout(s.n,book).length&&s.bag&&Array.isArray(s.log);
  }
  const opts=read(tools)||{sound:true,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches};
  function audioStart(){
    if(!opts.sound||sound||!window.AudioContext)return;
    try{
      sound=new AudioContext(); master=sound.createGain();master.gain.value=.18; master.connect(sound.destination);
      // Sustained perfect fifth, gently breathing below the short action sounds.
      for(const f of [55,82.41,110.08]){
        const osc=sound.createOscillator(),gain=sound.createGain(),lfo=sound.createOscillator(),depth=sound.createGain();
        osc.frequency.value=f; gain.gain.value=.043;
        lfo.frequency.value=.062+f/2200;depth.gain.value=.029;
        lfo.connect(depth).connect(gain.gain);osc.connect(gain).connect(master);osc.start();lfo.start();
      }
    }catch(e){sound=null;}
  }
  function play(notes,duration=.18,wave='sine'){
    if(!opts.sound||!sound||!master)return;
    if(sound.state==='suspended')sound.resume().catch(()=>{});
    for(const [i,f] of notes.entries()){
      const t=sound.currentTime+i*.08,osc=sound.createOscillator(),gain=sound.createGain();
      osc.type=wave; osc.frequency.value=f;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.38,t+.01);
      gain.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(gain).connect(master);osc.start(t);osc.stop(t+duration+.05);
    }
  }
  function chime(fx){
    if(fx.victory||fx.speech||fx.loot)play([293.66,440,587.33,880],.65);
    else if(fx.magic||fx.heal)play([440,659.25,880],.5);
    else if(fx.swing)play([112,fx.hit?63:160,54],.19,'triangle');
    else if(fx.battle)play([146,110,92],.45,'triangle');
    else if(fx.step!=null)play([65,48],.15,'triangle');
    else play([210],.09);
  }
  const paths={
    menu:'M4 6h16M4 12h16M4 18h16',
    close:'M5 5l14 14M19 5L5 19',
    up:'M5 13l7-8 7 8M12 5v15',down:'M5 11l7 8 7-8M12 19V4',
    left:'M5 10h8a6 6 0 0 1 6 6v3M10 4l-6 6 6 6',
    right:'M19 10h-8a6 6 0 0 0-6 6v3M14 4l6 6-6 6',
    back:'M20 12H4M11 5l-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',
    flee:'M11 4H5v16h6m0-8h10m-5-5 5 5-5 5',
    compass:'M12 2l6 18-6-4-6 4z',
    die:'M12 1 22 7v10l-10 6-10-6V7zM2 7l5 9h10l5-9M7 16l5-11 5 11M2 7l10-2 10 2M7 16l5 7 5-7',
    rune:'M12 1 6 9l6 7 6-7zM12 1v22M4 13l8 8 8-8',
    sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6'
  };
  const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
  const image=k=>paths[k]?svg(k):pic(k);
  function button(cmd,inner,label,cl='',arg='',disabled=false,hint=''){
    return '<button type="button" class="'+cl+'" data-cmd="'+cmd+'" data-arg="'+arg+'" aria-label="'+attr(label)+'"'+(hint?' data-hint="'+attr(hint)+'"':'')+(disabled?' disabled':'')+'>'+inner+'</button>';
  }
  const simple=(cmd,t,arg='',cl='',disabled=false)=>button(cmd,t,t,'choice '+cl,arg,disabled);
  const line=(a,b)=>'<div class="line"><span>'+a+'</span><strong>'+b+'</strong></div>';
  const badge=(art,t)=>'<div class="badge">'+pic(art)+'<span>'+t+'</span></div>';
  const runes=()=>'<span class="pips" aria-label="'+g.s.focus+' of 3 runes">'+[0,1,2].map(i=>'<i class="'+(i<g.s.focus?'lit':'')+'"></i>').join('')+'</span>';
  const hpBar=(p,cl='')=>'<div class="hp '+cl+'"><i style="width:'+Math.max(0,p.hp/p.max*100)+'%"></i></div>';
  function compass(){
    const dir=g.s.dir;
    let marks='';
    for(let i=-12;i<=12;i++){
      const major=i%8===0;
      marks+='<span class="'+(major?'wind':i%4===0?'half':'tick')+(i===0?' north':'')+'">'+(major?cardinal[(4+dir+i/8)%4][0]:'')+'</span>';
    }
    return '<div class="scale">'+marks+'</div><b></b>';
  }
  function party(){
    return kin.map((k,i)=>{
      const p=g.s.party[i],fallen=!p.up,down=p.up&&!p.hp;
      const title=k.name+' · '+(fallen?'Fallen':down?'Rest to revive':k.job);
      const label=fallen?'Fallen':down?'Dispersed':p.hp+' / '+p.max;
      return button('hero','<span class="portrait">'+pic('face'+i)+'</span><span class="bio"><strong>'+k.name+'</strong>'+
        (fallen?'<small>Fallen</small>':hpBar(p,i?'spirit':'')+'<small>'+label+'</small>')+(i?'':runes())+'</span>',
        title,'member '+(i===0?'captain ':'')+(fallen?'fallen':down?'down':''),i,false,title+' · View character');
    }).join('');
  }
  function tool(cmd,art,label,k){
    return button(cmd,image(art),label,'tool','',false,label+'  ['+k+']');
  }
  function hot(cmd,art,name,k,hint,arg='',disabled=false,count=''){
    return button(cmd,'<span class="frame">'+image(art)+'<kbd>'+k+'</kbd>'+(count!==''?'<b>'+count+'</b>':'')+'</span><span>'+name+'</span>',
      name,'hot',arg,disabled,hint);
  }
  function controls(){
    const {s}=g,b=s.combat;
    const potion=hot('potion','potion','Potion','4','Restore 2d8 + '+(s.lv+3)+' HP','',!s.bag.potion||s.party[0].hp===s.party[0].max,s.bag.potion);
    const common=hot('pack','pack','Pack','I','Equipment and supplies');
    if(b)return hot('attack','hammer','Attack','1','Roll d20 to hit · 1d8 + '+(4+g.bonus)+' damage')+
      hot('guard','shield','Guard','2','Half strike · Raise AC by 3, halve damage and recover a rune')+
      hot('powers','crystal','Runes','3','Choose a special ability','',!s.focus,s.focus)+potion+common+
      hot('flee','flee','Retreat','R','Leave the fight. Foes keep their wounds.');
    return hot('search','search','Search','1','Check for a hidden cache · DC 11','',g.floor.searched.includes(s.ix))+
      hot('camp','camp','Camp','2','Rest and tend the company')+
      hot('forge','holyAnvil','Craft','3','Use supplies to craft equipment or brews')+potion+common+
      hot('journal','book','Journal','J','Quests, lore and dice rolls');
  }
  function navigation(){
    const dir=g.s.dir,exit=side=>g.rooms[g.room.exits[(4+dir+side)%4]];
    const nav=(name,cmd,d,key,title,off)=>button(cmd,svg(name)+'<kbd>'+key+'</kbd>',title,'direction '+name,d,off,title);
    return nav('left','turn',-1,'A','Turn left · '+cardinal[(dir+3)%4])+
      nav('up','step',0,'W',exit(0)?'Walk to '+exit(0).name:'Wall ahead',!exit(0))+
      nav('right','turn',1,'D','Turn right · '+cardinal[(dir+1)%4])+
      nav('down','step',2,'S',exit(2)?'Back to '+exit(2).name:'Wall behind',!exit(2));
  }
  function stage(){
    const s=g.s,b=s.combat,info=V.view(g);
    if(b){
      const t=g.target;
      html('focus','<div class="enemy"><small>Round '+b.round+' &nbsp; · &nbsp; '+g.enemies.length+' '+(g.enemies.length===1?'foe':'foes')+(b.poison?' &nbsp; · &nbsp; Poisoned':'')+'</small><h2>'+t.name+'</h2>'+hpBar(t)+'<div class="numbers"><span>'+t.hp+' / '+t.max+' HP</span><span>AC '+t.ac+'</span></div></div>');
      const sel=g.enemies.length>1?g.enemies.slice(0,3).map((e,i)=>button('target',e.name+' · '+e.hp,'Target '+e.name,'target '+(i===b.target?'selected':''),i)).join(''):'';
      const warn=b.round%3===0&&(g.enemies.some(m=>m.boss)||b.guard&&s.n>=3);
      html('prompt',(warn?'<div class="warn">Area attack coming · Guard now</div>':'')+sel);
      return;
    }
    html('focus','');
    const current=g.active();
    let cmd='use',t=current?actions[current][1]:'',key='E';
    if(!current){
      const next=g.next;
      if(!next){t='Turn around';cmd='about';}
      else if(info.hostile)t='Engage '+g.monster(next.foes[0]).name;
      else if(kin.some(k=>k.key===info.key))t=actions[info.key][1];
      else {t=next.name;key='W';cmd='forward';}
    }
    if(current==='stair'&&!g.stair)t='Inspect sealed stairs';
    if(current==='return')t='Choose a floor';
    if(current==='smash')t+='  ·  '+(7-s.smashes)+' left';
    const prompt=button(cmd,'<kbd>'+key+'</kbd>'+t+(cmd==='forward'?svg('next'):''),t,'interact');
    const a=g.approach();
    html('prompt',prompt+(a?button('approach','<kbd>B</kbd>'+a.name,a.name,'interact alternate'):''));
  }
  function notify(t,fx={}){
    clearTimeout(noticeTimer);
    const el=$('notice');
    el.hidden=!t;
    if(!t)return;
    el.innerHTML=(fx.die?'<span class="d20">'+svg('die')+'<b>'+fx.die+'</b></span>':'')+'<span>'+t+(fx.hurt?' · Party −'+fx.hurt+' HP':'')+'</span>';
    noticeTimer=setTimeout(()=>{el.hidden=true;},g.s.combat?4100:3400);
  }
  function render(){
    const {s}=g;
    $('game').className=(s.combat?'battle ':'')+(opts.quiet?'quiet ':'')+(s.won?'won':'');
    html('place','<div class="crest">'+svg('rune')+'</div><div><small>Legend of Macar &nbsp; · &nbsp; '+roman(s.n)+'</small><h1>'+g.room.name+'</h1></div>');
    html('compass',compass());
    html('tools',tool('map','map','Map','M')+tool('sound',opts.sound?'sound':'mute',opts.sound?'Mute':'Turn on sound','V')+tool('menu','menu','Game menu','Esc'));
    html('party',party());html('actions',controls());html('move',s.combat?'':navigation());stage();
    V.render(g,opts.quiet);$('tip').hidden=true;
  }
  function mapView(){
    const cells=g.rooms,cols=1+Math.max(...cells.map(r=>r.x));
    const map=cells.map(r=>{
      const route=g.route(r.ix),seen=g.floor.visited.includes(r.ix),here=r===g.room;
      if(!route)return '';
      const enemy=g.hostile(r),act=g.active(r);
      const icon=here?'compass':enemy?g.monster(r.foes[0]).art:actions[act]?.[0];
      const symbol=icon?image(icon):act==='stair'?svg('down'):seen?'◆':'?';
      const text=r.name+(here?' · You are here':enemy?' · Hostile':'');
      return '<div class="cell" style="grid-column:'+(r.x+1)+';grid-row:'+(r.y+1)+';--angle:'+(90*g.s.dir)+'deg">'+
        button('route',symbol+'<span>'+r.name+'</span>',text,'tile '+(here?'here':seen?'known':'frontier'),r.ix,!!g.s.combat)+'</div>';
    }).join('');
    return '<p class="sub">'+cardinal[g.s.dir]+' facing &nbsp; · &nbsp; '+g.floor.visited.length+' / '+cells.length+' rooms explored</p>'+
      '<div class="floor-map" style="--columns:'+cols+'">'+map+'</div>'+
      '<p class="sub">'+(g.s.combat?'Retreat or win this encounter before moving.':'Choose a room to walk there. A dotted border marks unexplored ground. Your marker faces the current direction.')+'</p>';
  }
  function powers(){
    return '<p class="sub">Spend one rune per ability. Guard to recover a rune.</p>'+kin.map((k,i)=>{
      const p=g.s.party[i];
      if(!p.up)return '';
      return button('power',pic('face'+i)+'<span><b>'+k.name+' · '+k.power+'</b>'+k.info+'</span>',k.power,'row',i,!p.hp||!g.s.focus);
    }).join('');
  }
  function sheet(i){
    const k=kin[i],s=g.s,p=s.party[i];
    const stats=['Str','Dex','Con','Int','Wis','Cha'].map((v,n)=>'<span>'+v+'<b>'+(!i&&!n?'18/76':p.stats[n])+'</b></span>').join('');
    const status=!p.up?'Buried in the Deep Seam':p.hp? p.hp+' / '+p.max+' HP':'Rest at camp to call this spirit back.';
    return '<div class="sheet">'+pic(k.key)+'<div><h3>'+k.job+' · Level '+s.lv+'</h3><p>'+status+'</p>'+line('Armor class',g.ac(i))+line('Damage',i?'1d6 + 1':'1d8 + '+(4+g.bonus))+
      '<h3>'+k.power+'</h3><p>'+k.info+'</p></div></div><div class="stats">'+stats+'</div>'+
      (s.combat?simple('power',k.power,i,'primary',!p.up||!p.hp||!s.focus):simple('pack','View pack'));
  }
  function pack(){
    const s=g.s,b=s.bag;
    return '<div class="resources">'+badge('coins',b.gp+' gold')+badge('potion',b.potion+' potions')+badge('ale',b.ale+' ale')+badge('tooth',g.teeth+' teeth')+'</div>'+
      '<h3>Equipment</h3>'+s.gear.map(id=>{
        const [name,art,desc]=gear[id],wear=id===s.weapon||id===s.armor;
        return button('equip',pic(art)+'<span><b>'+name+'</b>'+desc+'</span><strong>'+(wear?'Equipped':'Equip')+'</strong>',name,'row',id,wear||!!s.combat);
      }).join('')+'<div class="choices">'+simple('ale','Drink ale · 1d10','','',!b.ale||s.party[0].hp===s.party[0].max)+
      simple('potion','Drink potion','','',!b.potion||s.party[0].hp===s.party[0].max)+'</div>'+
      line('Rations',b.rations)+line('Holy Anvil',s.found.includes('holy_anvil')?'Carried':'Unclaimed')+
      (s.flags.crownChoice?line('Bone Crown',s.flags.crownChoice==='wear'?'Worn':'Shattered'):'')+
      (s.flags.bronze?line('Bronze tooth','Trade with Noz'):'')+(s.flags.dust?line('Pixie dust','Active'):'');
  }
  function journal(){
    const s=g.s,[name,hint,progress]=g.objective();
    return '<div class="goal"><small>Current quest</small><h2>'+name+'</h2>'+hint+' '+(progress||'')+'</div>'+
      '<p>Four brothers died in the cave-in. Call their spirits back and lead them down to the throne of the Undying King.</p>'+
      '<p>Take an electrum tooth from each of the first seven floors. Any you miss will find their way to Grond’s altar. Recover the Holy Hammer on VIII and the Holy Anvil on IX to break the curse.</p>'+
      '<h3>'+g.data.name+'</h3>'+
      line('Fallen kin raised',g.allies+' of 4')+line('Teeth carried / at altar',g.teeth+' / '+s.altar.length)+line('Lift',g.floor.lever?'Ready':g.floor.guard?'Throw the lever':'Touch the ruby and defeat its guard')+
      line('Stair',g.stair?'Open':s.n===1?'Throw the lever':'Defeat the '+g.data.boss.name)+line('Level '+s.lv,s.xp.toLocaleString()+' XP')+
      '<h3>Chronicle</h3><div class="history">'+s.log.map(t=>'<p>'+attr(t)+'</p>').join('')+'</div>';
  }
  function forge(){
    const labels={healing_potion:'Healing Potion',marrow_draught:'Marrow Draught · 2 potions',cave_ale:'Cave Ale · 2 flasks',star_hammer:'Star-Peen Hammer +1',hide_cloak:'Hide Cloak · +1 AC'};
    return '<p class="sub">Choose a recipe. Each material shows how many you have and how many you need.</p>'+
      recipeIds.map(id=>{
        const r=CraftingEngine.get(id),owned=g.s.gear.includes(id),ok=CraftingEngine.canCraft(id,g.craftBridge()).ok;
        const costs=Object.entries(r.ingredients).map(([k,v])=>k+' '+(g.s.bag[k]||0)+'/'+v).join(' · ');
        return button('craft',pic(gear[id]?.[1]||(id==='cave_ale'?'ale':'potion'))+'<span><b>'+labels[id]+'</b>'+costs+'</span><strong>'+(owned?'Owned':ok?'Craft':'Missing')+'</strong>',labels[id],'row',id,owned||!ok);
      }).join('');
  }
  function show(kind,arg){
    if(kind==='close'){close();return;}
    const s=g.s;
    let title,t='',eyebrow='The Legend of Macar';
    panel=kind;detail=arg;
    switch(kind){
      case 'hero':title=kin[arg].name;t=sheet(arg);eyebrow=arg?'Fallen kin':'Leader of the expedition';break;
      case 'map':title=floors[s.n];t=mapView();eyebrow='Floor '+roman(s.n)+' · Survey';break;
      case 'journal':title='The Journal';t=journal();eyebrow='Day '+s.days+' · Floor '+roman(s.n);break;
      case 'powers':title='Rune abilities';t=powers();eyebrow=s.focus+' of 3 runes';break;
      case 'approach':{
        const a=g.approach();
        title=a.name;eyebrow='Ability check · '+a.ability;
        t='<p>'+a.text+'</p>'+line('Best chance',a.actor)+line('Roll','1d20 '+(a.bonus>=0?'+ ':'− ')+Math.abs(a.bonus))+line('Difficulty',a.dc)+
          '<p class="sub">Success earns the encounter’s XP without a fight. On a failure the enemy strikes first.</p>'+simple('check','Roll the die','','primary')+simple('close','Reconsider');
        break;}
      case 'pack':title='Macar’s pack';t=pack();break;
      case 'forge':title='Field crafting';t=forge();break;
      case 'camp':
        title='Make camp';eyebrow='Day '+s.days+' · '+s.bag.rations+' rations';
        t='<div class="talisman">'+pic('camp')+'</div><p>'+(s.bag.rations?'Share one ration to restore all health and runes.':'A cold camp restores 40% health and all runes.')+' Dispersed spirits will return at dawn.</p>'+simple('rest','Rest until dawn','','primary');break;
      case 'speech':
        title=arg.name;eyebrow='From the Deep Seam';
        t='<div class="sheet">'+pic(arg.art)+'<div><blockquote>'+arg.text+'</blockquote><p>'+arg.tail+'</p></div></div>'+simple('close','Continue','','primary');break;
      case 'crown':
        title='The Bone Crown';t='<div class="talisman">'+pic('crown')+'</div><p>The jaws of the altar are locked beneath a crown of bone. A voice promises you a servant if you wear it.</p>'+
          simple('chooseCrown','Wear it · 2 extra damage per round','wear')+simple('chooseCrown','Break it · Gain 1,200 XP','break');break;
      case 'shop':
        title='Noz the trader';eyebrow=s.bag.gp+' gold';
        t='<div class="sheet">'+pic('noz')+'<blockquote>“The king owns everything in these tunnels. I just help it change hands.”</blockquote></div>'+
          simple('trade','Potion · 10 gold','potion','',s.bag.gp<10)+simple('trade','Rations · 5 gold','rations','',s.bag.gp<5)+simple('trade','Starmetal · 25 gold','starmetal','',s.bag.gp<25)+(s.flags.bronze?simple('trade','Sell bronze tooth · 50 gold','bronze'):'');break;
      case 'travel':
        title='The lift';t='<p>Choose a floor you’ve reached.</p>'+Object.keys(s.floors).map(n=>simple('go',roman(Number(n))+' · '+floors[n],n,'',Number(n)===s.n)).join('');break;
      case 'descend':
        title=floors[arg];eyebrow='Descending to floor '+roman(arg);
        t='<p>'+(s.n<=7&&!s.altar.includes(g.data.quest.id)&&!s.found.includes(g.data.quest.id)?'The tooth left here will return to Grond’s altar. ':'')+'You can return to earlier floors from the arrival lift. Turn around to find it.</p>'+simple('go','Descend',arg,'primary');break;
      case 'menu':{
        title='The Legend of Macar';eyebrow='Book I · From the Deep Seam';
        const saved=read(checkpoint);
        t='<p class="sub">'+(storageOK?'Progress saves automatically in this browser.':'Storage is unavailable. Keep this game open to retain progress.')+'</p>'+simple('close','Resume','','primary')+
          '<div class="choices">'+simple('help','How to play')+simple('journal','Journal')+simple('save','Save checkpoint','','',!storageOK)+simple('load','Load checkpoint','','',!valid(saved))+
          simple('sound','Sound '+(opts.sound?'on':'off'))+simple('motion','Motion '+(opts.quiet?'reduced':'full'))+'</div>'+
          simple('reset','New expedition')+(window.MACAR_BOOK?'':'<a class="choice" href="index.html?classic=1">Play the original edition</a>');break;}
      case 'help':
        title='How to play';
        t='<p>You are Macar. Call Pordum from the rubble, then find Fendur to the west, Orbo to the east and Talpor on Lantern Bridge.</p>'+
          line('Walk forward / back','W / S or ↑ / ↓')+line('Turn left / right','A / D or ← / →')+line('Interact, move or attack','E or Space')+line('Map · Pack · Journal','M · I · J')+line('Actions','1 to 4')+line('Retreat · Game menu','R · Esc')+
          '<p>Turn to look down another passage. Use the map to walk to any explored room or its neighbors. Select your own marker to face the room’s landmark.</p><p>Choose a foe, then attack. A d20 plus your attack bonus must meet its armor class. A natural 20 is a critical hit. Your kin follow up automatically. Guard to replenish a rune and reduce incoming damage. A potion costs a turn in combat.</p>'+simple('close','Return to the halls');break;
      case 'reset':
        title='Start again?';t='<p>This replaces the current first-person expedition and leaves your manual checkpoint intact.</p>'+simple('fresh','Start a new expedition','','primary')+simple('close','Cancel');break;
      case 'load':
        title='Return to your checkpoint?';t='<p>Progress since your manual save will be replaced.</p>'+simple('restore','Load checkpoint','','primary')+simple('close','Cancel');break;
      case 'dead':
        title='The Stone calls you home';t='<p>Macar falls in '+g.room.name+'. A familiar voice calls through the rock. “Up, brother. Once more.”</p>'+simple('retry','Retry from before the fight','','primary')+simple('restore','Load checkpoint','','',!valid(read(checkpoint)))+simple('reset','New expedition');break;
      case 'won':
        title='The curse is broken';eyebrow='Book I · Journey’s end';
        t='<div class="company">'+kin.map(k=>pic(k.key)).join('')+'</div><p>The last fire goes out. For the first time in centuries the mountain is quiet. Four voices answer Macar’s call, and somewhere above the Deep Seam a hammer strikes the first note of a new song.</p>'+
          line('Days beneath the mountain',s.days)+line('Foes defeated',s.kills)+line('Teeth shattered',s.smashes)+line('Experience',s.xp.toLocaleString())+simple('reset','Begin another expedition');break;
      default:return;
    }
    $('tip').hidden=true;
    const canClose=kind!=='dead'&&kind!=='won';
    modal.className=kind;
    modal.innerHTML=(canClose?button('close',svg('close'),'Close','dismiss'):'')+'<div class="inner"><small>'+eyebrow+'</small><h1 id="dialog-title">'+title+'</h1><div class="ornament"></div>'+t+'</div>';
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    (modal.querySelector('.primary:not(:disabled)')||modal.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
  }
  function close(){
    if(g.s.dead||g.s.won){show(g.s.won?'won':'dead');return;}
    panel='';modal.close();
  }
  let lastSafe;
  function replace(state){
    panel='';modal.close();
    g=new Game(book,state);lastSafe=JSON.stringify(g.s);
    store(saveId,g.s);store(saveId+'.safe',g.s);notify('');render();
  }
  function dispatch(cmd,arg){
    if(locked||!g)return;
    audioStart();
    if(cmd==='sound'||cmd==='motion'){
      if(cmd==='sound'){
        opts.sound=!opts.sound;
        audioStart();
        if(master)master.gain.value=opts.sound?.18:0;
      }else opts.quiet=!opts.quiet;
      store(tools,opts);render();if(panel==='menu')show('menu');return;
    }
    if(cmd==='close'){close();return;}
    if(cmd==='fresh'){replace(null);return;}
    if(cmd==='retry'){replace(JSON.parse(lastSafe));return;}
    if(cmd==='save'){store(checkpoint,g.s);close();notify(storageOK?'Checkpoint saved.':'Storage is unavailable.');return;}
    if(cmd==='restore'){const c=read(checkpoint);if(valid(c))replace(c);return;}
    if(cmd==='approach'&&!g.approach())return;
    if(['map','pack','menu','help','journal','hero','reset','load','approach'].includes(cmd)||
       (!g.s.combat&&['camp','forge'].includes(cmd))||(g.s.combat&&cmd==='powers')){
      show(cmd,arg);return;
    }
    if(g.s.won||g.s.dead)return;
    const keep=cmd==='equip'||cmd==='trade'||cmd==='craft';
    if(!keep&&modal.open)close();
    if(cmd==='about'){cmd='turn';arg=2;}
    if(cmd==='forward'){cmd='step';arg=0;}
    if(cmd==='rest')cmd='camp';
    if(cmd==='go')cmd='travel';
    if(cmd==='chooseCrown')cmd='crown';
    if(cmd==='use'&&g.s.combat)cmd='attack';
    const before=g.s.combat?null:JSON.stringify(g.s);
    const smash=cmd==='use'&&g.active()==='smash';
    g.act(cmd,arg);
    if(before&&g.s.combat){lastSafe=before;store(saveId+'.safe',JSON.parse(before));}
    const fx=g.fx;
    if(smash||fx.swing||fx.magic||fx.step!=null||fx.turn){
      locked=true;setTimeout(()=>{locked=false;},smash?1000:opts.quiet?80:200);
    }
    store(saveId,g.s);
    render();chime(fx);V.animate(fx,opts.quiet);
    notify(g.message+(fx.level?' · Level '+fx.level:''),fx);
    if(g.s.dead||g.s.won){show(g.s.dead?'dead':'won');return;}
    if(fx.speech)show('speech',fx.speech);
    else if(fx.panel)show(fx.panel);
    else if(fx.travel)show('descend',fx.travel);
    else if(keep&&panel){
      const y=modal.scrollTop;show(panel,detail);modal.scrollTop=y;
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-cmd]');
    if(!g)return;
    if(b){
      let {cmd,arg}=b.dataset;
      if(/^-?\d+$/.test(arg))arg=+arg;
      dispatch(cmd,arg);return;
    }
    if(e.target===modal||modal.open||panel||g.s.dead||g.s.won)return;
    if(g.s.combat){
      const i=V.pick(e.clientX,e.clientY);
      if(i!==-1)dispatch('target',i);
    }else if(e.clientX>innerWidth*.32&&e.clientX<innerWidth*.68&&e.clientY>innerHeight*.22&&e.clientY<innerHeight*.76)dispatch('use');
  });
  modal.addEventListener('cancel',e=>{e.preventDefault();close();});
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  document.addEventListener('keydown',e=>{
    if(!g||e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.key.toLowerCase();
    if(modal.open){
      if(['m','i','j'].includes(k)&&panel===({m:'map',i:'pack',j:'journal'})[k])close();
      else if(!e.repeat&&k==='e'&&panel==='speech')close();
      else if(!e.repeat&&panel==='powers'&&/^[1-5]$/.test(k))dispatch('power',+k-1);
      return;
    }
    if(e.repeat&&!(k==='w'||k==='s'||k==='arrowup'||k==='arrowdown'))return;
    if((k==='enter'||k===' ')&&e.target.matches('button:focus-visible'))return;
    const dir={w:0,s:2,arrowup:0,arrowdown:2,a:-1,d:1,arrowleft:-1,arrowright:1};
    const keys={m:'map',i:'pack',p:'pack',j:'journal',escape:'menu',h:'help',v:'sound',e:'use',' ':'use',enter:'use',
      '1':g.s.combat?'attack':'search','2':g.s.combat?'guard':'camp','3':g.s.combat?'powers':'forge','4':'potion',
      r:'flee',f:'search',c:'camp',b:'approach'};
    if(k in dir){
      e.preventDefault();
      if(!g.s.combat)dispatch(Math.abs(dir[k])===1?'turn':'step',dir[k]);
      else if(Math.abs(dir[k])===1){const n=Math.min(3,g.enemies.length);dispatch('target',(g.s.combat.target+n+dir[k])%n);}
    }else if(keys[k]){
      e.preventDefault();dispatch(keys[k]);
    }
  });
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse')return;
    const b=e.target.closest('[data-hint]'),tip=$('tip');
    tip.hidden=!b||modal.open;
    if(tip.hidden)return;
    const r=b.getBoundingClientRect();
    tip.textContent=b.dataset.hint;
    tip.style.top=(r.top<95?r.bottom+10:r.top-tip.offsetHeight-12)+'px';
    tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,Math.max(8,r.left+(r.width-tip.offsetWidth)*.5))+'px';
  });
  document.addEventListener('pointerout',()=>{$('tip').hidden=true;});
  document.addEventListener('visibilitychange',()=>{
    if(!sound)return;
    if(document.hidden)sound.suspend().catch(()=>{});else if(opts.sound)sound.resume().catch(()=>{});
  });
  window.addEventListener('resize',()=>{if(g){V.resize();V.render(g,opts.quiet);}});
  async function boot(){
    const maps=window.MACAR_BOOK||fetch('src/campaign/maps/campaign-levels.json').then(r=>r.json());
    [book]=await Promise.all([maps,...Array.from($('art').querySelectorAll('img'),im=>im.decode())]);
    V.prepare();
    const saved=read(saveId),safe=read(saveId+'.safe');
    g=new Game(book,valid(saved)?saved:null);
    lastSafe=JSON.stringify(valid(safe)?safe:g.s.combat?new Game(book).s:g.s);
    render();$('loading').hidden=true;
    if(g.s.dead||g.s.won)show(g.s.won?'won':'dead');
    if(!storageOK)notify('Browser storage unavailable. This session is temporary.');
  }
  boot().catch(e=>{
    console.error(e);
    $('loading').innerHTML='<h1>The mine could not open</h1><p>Reload the page or open the standalone edition with all artwork included.</p>';
  });
})();
