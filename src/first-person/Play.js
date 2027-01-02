/* Input, character sheets, audio and browser storage for Book I. */
(function () {
  'use strict';
  const startup=window.MacarStartup;
  if(startup?.failed)return;
  const {gear,recipeIds,opening,ring}=MacarFirst,{kin,cardinal,floors}=Chambers,V=MacarView;
  const $=id=>document.getElementById(id), html=(id,t)=>{$(id).innerHTML=t;};
  const saveId='legendofmacar.underworld.book1.v2', checkpoint=saveId+'.checkpoint', tools=saveId+'.options';
  const pic=V.picture;
  const attr=t=>String(t).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n];
  const modal=$('modal');
  let g,book,panel='',detail=null,storageOK=true,noticeTimer,sound,master;
  let preserveSave=false,retryKind='beforeFight',offerCheckpoint=false;
  // Solo practice never reads or writes a campaign save.
  const duel=globalThis.window?.MACAR_DUEL===true||/(?:^|[?&])duel=chapel(?:&|$)/.test(globalThis.window?.location?.search||'');
  const scratch=new Map();
  const practiceStorage={getItem:key=>scratch.get(key)??null,setItem:(key,value)=>scratch.set(key,String(value))};
  function gameStorage(){return duel?practiceStorage:localStorage;}
  const unread=new Set(),failedWrites=new Set();
  let startedEmpty=false,pausedRead=false,expectedSave,saveConflict=false;
  const conflictReason='Autosave paused because another tab changed this save.';
  const conflictWarning=conflictReason+' Reload to use that progress or save a checkpoint to keep this session.';
  function saveStatus(){
    if(pausedRead)return readWarning;
    const reason=saveConflict?conflictReason:!storageOK||failedWrites.size?'Automatic saving failed.':
      preserveSave?'Autosave is paused to protect the original save.':'';
    if(unread.has(checkpoint))return (reason?reason+' ':'')+'Checkpoint unavailable. Reopen the menu to retry.';
    if(saveConflict)return conflictWarning;
    if(!reason)return 'Progress saves automatically in this browser.';
    return reason+(preserveSave?' Save a checkpoint to keep this session.':' Try Save checkpoint before leaving.');
  }
  const readWarning='A save could not be read. Autosave is paused. Reload to retry. Progress is temporary.';
  const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  function rawRead(key){
    try{
      const raw=gameStorage().getItem(key);
      unread.delete(key);
      return raw;
    }catch(e){unread.add(key);return null;}
  }
  function decode(text){
    try{return JSON.parse(text);}catch(e){return null;}
  }
  function read(key){return decode(rawRead(key));}
  // Poison can still kill Macar after pursuit ends. Keep the existing
  // retry until the last tick resolves or camp clears the effect.
  function needsRetry(state){return state.combat||state.dead||state.poisonSeconds>0;}
  function resetSnapshot(){
    // Read without changing the recovery locks if the player cancels.
    return [saveId,saveId+'.safe'].map(key=>{
      try{return gameStorage().getItem(key);}catch{return undefined;}
    });
  }
  function finishCheckpointOffer(){
    if(!offerCheckpoint)return;
    offerCheckpoint=false;
    checkEmptySlots();
  }
  // A peer may recover a fallback before our first primary write, even
  // after the opening prompt closes. Do not hide it with a fresh game.
  function checkEmptySlots(){
    const slots=resetSnapshot();
    if(slots.includes(undefined)){
      pausedRead=true;storageOK=false;
      notify(readWarning);
    }else if(slots.some(value=>value!==null)){
      saveConflict=true;
      notify(conflictWarning);
    }
    return !pausedRead&&!saveConflict;
  }
  function store(key,obj){
    // A second fight can start before poison clears, with no valid retry.
    if(key===saveId+'.safe'&&(!record(obj)||obj.won||needsRetry(obj)))return false;
    const automatic=key===saveId||key===saveId+'.safe';
    // When recovery is paused, the safe slot may be the only readable save.
    // Until the opening choice is made, the live expedition is only a preview.
    // A blur or pagehide must not make it the next launch's primary save.
    if(unread.has(key)||automatic&&(preserveSave||pausedRead||offerCheckpoint))return false;
    try{
      // Compare before either write, including pagehide before a storage event arrives.
      if(automatic&&startedEmpty&&expectedSave===null){
        if(saveConflict||!checkEmptySlots())return false;
      }else if(automatic&&expectedSave!==undefined&&
        (saveConflict||gameStorage().getItem(saveId)!==expectedSave)){
        if(!saveConflict){
          saveConflict=true;
          notify(conflictWarning);
        }
        return false;
      }
      if(obj===g?.s)obj=g.saveSnapshot();
      // Keep a fight and its retry history in the same atomic storage write.
      const saved=(key===saveId||key===checkpoint)&&needsRetry(obj)?
        {...cleanState(obj),_retry:{kind:retryKind,state:JSON.parse(lastSafe)}}:obj;
      const encoded=JSON.stringify(saved);
      // A renderer can still see its old snapshot after a peer saves.
      // Never replay an unchanged primary on a timer, blur or pagehide.
      if(key===saveId&&encoded===expectedSave){
        failedWrites.delete(key);
        return true;
      }
      gameStorage().setItem(key,encoded);
      if(key===saveId)expectedSave=encoded;
      if(automatic)failedWrites.delete(key);
      return true;
    }catch(e){
      // Manual saves and preferences report their failures independently.
      // Refusing one of those writes does not imply autosaves are unavailable.
      if(automatic)failedWrites.add(key);
      return false;
    }
  }
  function equipped(id,kind){
    return typeof id==='string'&&Object.hasOwn(gear,id)&&gear[id][1]===kind;
  }
  // Combat matches keys and formats names on the first live frame.
  // Keep legacy omissions and custom names, but never coerce saved objects.
  function validFoe(m){
    return record(m)&&(m.key==null||typeof m.key==='string')&&
      (m.name==null||typeof m.name==='string');
  }
  const roomMaps=['open','vaults','traps','awake','spentBraziers'];
  function valid(s){
    if(!record(s)||s.version!==1||!Number.isInteger(s.n)||s.n<1||s.n>10||
      !Number.isInteger(s.ix)||s.ix<0||s.ix>=Chambers.layout(s.n,book).length||
      !Array.isArray(s.party)||s.party.length!==kin.length||
      !s.party.every(p=>record(p)&&Number.isFinite(p.hp)&&(p.max==null||Number.isFinite(p.max))&&
        Array.isArray(p.stats)&&p.stats.length===6&&p.stats.every(Number.isFinite))||
      (s.combat&&!record(s.combat))||
      !record(s.floors)||!record(s.bag)||!record(s.flags)||
      !['log','found','altar','gear'].every(k=>Array.isArray(s[k]))||
      !s.gear.every(id=>typeof id==='string'&&Object.hasOwn(gear,id))||
      !equipped(s.weapon,'hammer')||!equipped(s.armor,'shield'))return false;
    if(s.party.some(p=>p.max==null)){
      if(s.party.filter(p=>p.max==null).length!==1)return false;
      const numeric=Number.isInteger(s.lv)&&s.lv>=3&&s.lv<=10;
      if(!numeric&&!MacarFirst.confirmTextLevel?.(s))return false;
    }
    return Object.values(s.floors).every(f=>record(f)&&
      ['visited','searched','cleared','looted'].every(k=>Array.isArray(f[k]))&&
      // Legacy slots can omit these maps. Primitives throw on the first room update.
      roomMaps.every(k=>f[k]==null||typeof f[k]==='object')&&
      (f.remains==null||Array.isArray(f.remains))&&
      record(f.foes)&&Object.values(f.foes).every(group=>Array.isArray(group)&&group.every(validFoe)))&&
      record(s.floors[s.n]);
  }
  // Restore display history independently of campaign data. Leave the slot
  // untouched and require confirmation before loading a repaired copy.
  function manualCheckpoint(raw){
    const state=decode(raw);
    const lostHistory=record(state)&&!Array.isArray(state.log);
    if(lostHistory)state.log=[];
    return {state,lostHistory};
  }
  function cleanState(state){
    const copy={...state};
    // Camera repair must not turn a partial save into an exact spawn match.
    if(record(state.eye))copy.eye={...state.eye};
    delete copy._retry;
    return copy;
  }
  function loadState(state){
    try{
      if(!valid(state))return null;
      const saved=cleanState(state);
      // Use the existing zero-limit repair without altering the source slot.
      if(saved.party.some(p=>p.max==null))
        saved.party=saved.party.map(p=>p.max==null?{...p,max:0}:p);
      return new Expedition(book,saved);
    }catch(e){return null;}
  }
  function rememberSafe(run,kind='beforeFight'){
    // Retry needs the same validated poses and action clocks as a direct load.
    lastSafe=JSON.stringify(cleanState(run.saveSnapshot()));retryKind=kind;
  }
  function selectRetry(state,fromCheckpoint=false,safe=null){
    if(!needsRetry(g.s)){rememberSafe(g);return;}
    // Camp only advances time. A later day cannot be this fight's past.
    // A missing or damaged day provides no evidence about chronology.
    const day=typeof state.days==='string'&&/^\d+$/.test(state.days.trim())?Number(state.days):state.days;
    const knownDay=Number.isSafeInteger(day)&&day>0;
    const fromFuture=candidate=>knownDay&&candidate.s.days>day;
    function acceptRetry(candidate,kind){
      // Preserve the last known day so a second reload cannot mistake the
      // default day one for evidence against this same retry.
      if(!knownDay)g.s.days=candidate.s.days;
      rememberSafe(candidate,kind);
    }
    const retry=state?._retry,kind=retry?.kind;
    const target=record(retry)&&['beforeFight','checkpoint'].includes(kind)?loadState(retry.state):null;
    if(target&&!fromFuture(target)&&!target.s.dead&&!target.s.won&&target.s.party[0].hp>0&&
      (kind==='checkpoint'||!needsRetry(target.s))){
      // Loading consumes saved windups while rebuilding the live formation.
      acceptRetry(target,kind);return;
    }
    const legacyPrimary=!fromCheckpoint&&!Object.hasOwn(state,'_retry');
    if(legacyPrimary&&unread.has(saveId+'.safe')){
      // Legacy fights depend on the separate safe slot. A fabricated fresh
      // retry would otherwise be written into a perfectly valid primary.
      pausedRead=true;retryKind='unread';lastSafe=null;return;
    }
    // Only legacy primary saves without embedded retry history use the separate safe slot.
    const backup=legacyPrimary?loadState(safe):null;
    if(backup&&!fromFuture(backup)&&!needsRetry(backup.s)&&!backup.s.won)acceptRetry(backup,'beforeFight');
    // A living fight or lingering poison can be retried from this exact
    // save, including its remaining danger, without inventing a safe past.
    else if(!g.s.dead&&!g.s.won&&g.s.party[0].hp>0)rememberSafe(g,'checkpoint');
    else{retryKind='missing';lastSafe=null;}
    if(target&&fromFuture(target))return 'primary';
    if(backup&&fromFuture(backup))return 'safe';
  }
  // Only try this after every intact save has failed. Decode a fresh copy
  // so recovery can archive the original and preserve embedded retry history.
  function repairAutosave(raw){
    const state=decode(raw);
    if(!record(state?.floors))return null;
    // The chronicle is display history. Objectives and inventory live elsewhere.
    const lostHistory=!Array.isArray(state.log);
    if(lostHistory)state.log=[];
    let repaired=false;
    for(const floor of Object.values(state.floors)){
      if(!record(floor))continue;
      for(const key of roomMaps){
        if(floor[key]!=null&&typeof floor[key]!=='object'){
          floor[key]={};
          repaired=true;
        }
      }
      if(floor.remains!=null&&!Array.isArray(floor.remains)){
        floor.remains=[];
        repaired=true;
      }
    }
    if(!repaired&&!lostHistory)return null;
    const reset=lostHistory?(repaired?'Chronicle and room records':'Chronicle'):'Room records';
    return {state,reset};
  }
  function startExpedition(){
    const game=new Expedition(book);
    if(duel){
      const foe=game.mobs.find(m=>m.key==='fangedSkeleton');
      game.s.ix=foe.ix;
      Object.assign(game.p,{x:foe.x,y:foe.y+1.8,yaw:0});
      game.mobs=[foe];
      game.startChapelDuel(foe);
      game.locked=foe;
      return game;
    }
    // Frame the four bodies above the action bar. Never tilt a restored view.
    game.openingView=true;
    return game;
  }
  function applyCamera(saved){
    g.behindMacar=opts.behindMacar;
    // Keep Macar's helmet below the fallen kin on a saved opening shot.
    // Never tilt restored first person or reframe a player-directed view.
    if(saved?.eye&&saved.n===1&&saved.ix===0&&saved.steps===0&&saved.days===1&&saved.kills===0&&
        saved.log?.length===1&&saved.log[0]===opening&&
        !g.s.combat&&!g.s.dead&&!g.s.won&&!g.allies){
      const {x,y,yaw,pitch}=saved.eye;
      if(x===g.area.x&&y===g.area.y+2.45&&yaw===0&&pitch===0)g.rearEntrance=true;
    }
    if(g.rearEntrance)g.openingView=g.behindMacar;
  }
  function preserveRetrySource(key,bytes){
    try{
      const archive=key+'.recovery';
      const previous=localStorage.getItem(archive);
      if(previous===bytes)return true;
      if(previous!==null)return false;
      localStorage.setItem(archive,bytes);
      return true;
    }catch(e){storageOK=false;return false;}
  }
  function resume(onLoad){
    const raw=rawRead(saveId),saved=decode(raw),safeRaw=rawRead(saveId+'.safe'),safe=decode(safeRaw);
    expectedSave=raw;
    startedEmpty=raw===null&&safeRaw===null;
    let selected=saved,restored=loadState(saved),fromCheckpoint=false,message='';
    if(!restored){
      selected=safe;restored=loadState(safe);
      // If the primary is absent, the rejected safe slot may be the only
      // recoverable autosave. Preserve its original bytes before replacing it.
      const bothRejected=!restored&&raw!==null&&safeRaw!==null;
      const rejected=raw??(restored?null:safeRaw);
      if(!restored){
        selected=read(checkpoint);
        restored=loadState(selected);
        fromCheckpoint=true;
        // If the only expedition needs a fresh log, offer it before play begins.
        offerCheckpoint=startedEmpty&&record(selected)&&
          !Array.isArray(selected.log)&&valid({...selected,log:[]});
      }
      let reset='';
      if(!restored){
        for(const source of [raw,safeRaw]){
          const candidate=repairAutosave(source);
          if(!candidate)continue;
          restored=loadState(candidate.state);
          if(restored){
            selected=candidate.state;fromCheckpoint=false;reset=candidate.reset;
            break;
          }
        }
      }
      // A failed read is not an empty slot. Saving even to a missing primary
      // would hide an unread fallback on the next launch.
      pausedRead=unread.has(saveId)||unread.has(saveId+'.safe')||unread.has(checkpoint);
      if(!pausedRead&&rejected!==null){
        // Retain the exact rejected payload before autosave can replace it.
        // If a previous backup exists or storage is full, leave primary intact.
        preserveSave=true;
        try{
          const safeArchive=saveId+'.safe.recovery';
          if(gameStorage().getItem(saveId+'.recovery')===null&&
             (!bothRejected||gameStorage().getItem(safeArchive)===null)){
            if(bothRejected)gameStorage().setItem(safeArchive,safeRaw);
            gameStorage().setItem(saveId+'.recovery',rejected);preserveSave=false;
          }
        }catch(e){storageOK=false;}
        if(reset)message='Recovered your expedition. '+reset+' reset. '+(preserveSave?
          'Autosave is paused to protect the original. Save a checkpoint.':'The original save was retained.');
        else if(preserveSave)message=restored?
          'Recovered a backup. Autosave is paused to protect the original. Save a checkpoint.':
          'New expedition. Damaged save kept. Autosave is paused. Save a checkpoint.';
        else message=restored?'Recovered your saved expedition from a backup.':
          'Save unreadable. Its original data has been retained. A new expedition is open.';
      }else if(restored)message='Recovered your saved expedition from a backup.';
    }
    g=restored||startExpedition();
    onLoad?.(restored?selected:null);
    const rejectedRetry=selectRetry(selected,fromCheckpoint,safe);
    if(rejectedRetry&&selected===saved){
      const archived=rejectedRetry==='safe'?preserveRetrySource(saveId+'.safe',safeRaw):
        preserveRetrySource(saveId,raw);
      if(!archived)preserveSave=true;
      message=archived?'A later day cannot be used for Retry. Original save retained.':
        'Later retry data kept. Autosave paused. Save a checkpoint.';
    }
    if(pausedRead){offerCheckpoint=false;storageOK=false;return readWarning;}
    return message;
  }
  const savedOptions=read(tools),defaults={sound:true,behindMacar:false,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches};
  const opts=record(savedOptions)?{...defaults,...savedOptions}:defaults;
  for(const key of ['sound','quiet','behindMacar'])if(typeof opts[key]!=='boolean')opts[key]=defaults[key];
  // Options are persisted independently of saves; only known display values
  // may enter the menu markup or the renderer/input mode selectors.
  if(!['Hybrid','Painted','Prototype'].includes(opts.creatures))opts.creatures='Hybrid';
  if(!['Normal','Fast','Slow'].includes(opts.speed))opts.speed='Normal';
  const graphicsLabel=()=>'Graphics after reload · '+(opts.software===true?'Software':'Auto');
  const cameraLabel=()=>opts.behindMacar?'Camera · Behind Macar':'Camera · First person';
  const channels={music:'Music',ambience:'Ambience',effects:'Effects'};
  const buses={};
  const levels=record(opts.levels)?opts.levels:{};
  opts.levels={music:72,ambience:65,effects:85};
  for(const key of Object.keys(channels))if(Number.isFinite(levels[key]))opts.levels[key]=Math.round(Math.max(0,Math.min(100,levels[key])));
  let air,pan,grain,drip=4,score,nextCall=0,musicScheduled=false;
  function mix(){
    if(!master||sound?.state==='closed')return;
    function applyGain(param,value,delay){
      try{param.setTargetAtTime(value,sound.currentTime,delay);}
      catch(error){
        // Let startup discard an incomplete graph. During play, keep the
        // remaining channels and saved settings usable if automation fails.
        if(!score)throw error;
        droppedCue(error);
        try{param.cancelScheduledValues?.(sound.currentTime);}catch{}
        try{param.value=value;}catch{}
      }
    }
    applyGain(master.gain,opts.sound ? .22 : 0,.022);
    for(const key of Object.keys(channels)){
      applyGain(buses[key].gain,opts.levels[key]/100,.035);
    }
  }
  function music(){
    if(!score||!opts.sound||document.hidden||!g||sound?.state==='closed')return;
    score.update(MacarScore.theme(g));
  }
  let settingsWarning='',showingSettingsWarning=false;
  function saveOptions(warning='Settings not saved. Changes last until reload.'){
    settingsWarning=store(tools,opts)?'':warning;
    const status=panel==='menu'&&modal.querySelector('[data-settings-status]');
    if(status&&status.textContent!==settingsWarning)status.textContent=settingsWarning;
    if(!panel&&settingsWarning)notify(settingsWarning,{settings:true});
    else if(!settingsWarning&&showingSettingsWarning)notify('');
  }
  function mixer(){
    return '<fieldset class="mixer"><legend>Sound levels</legend>'+
      '<span role="status" data-settings-status>'+settingsWarning+'</span>'+Object.entries(channels).map(([key,title])=>
      '<label>'+title+'<input type="range" data-level="'+key+'" min="0" max="100" value="'+opts.levels[key]+'" aria-label="'+title+' volume"><output>'+opts.levels[key]+'%</output></label>'
    ).join('')+'</fieldset>';
  }
  function currentMenuControl(control){
    return !modal.contains||(panel==='menu'&&modal.contains(control));
  }
  modal.addEventListener('input',e=>{
    if(!currentMenuControl(e.target))return;
    const key=e.target.dataset.level;
    if(!Object.hasOwn(channels,key))return;
    const value=e.target.value;
    if(typeof value!=='string'||!value.trim())return;
    const level=Number(value);
    if(!Number.isFinite(level)||level<0||level>100)return;
    opts.levels[key]=level;
    e.target.nextElementSibling.textContent=level+'%';
    // Native range controls handle their own arrow keys and pointer gestures.
    audioStart();mix();saveOptions();
  });
  function ambience(){
    // Keep the wind, footsteps and combat cues on devices without stereo panning.
    const n=sound.sampleRate*2;
    grain=sound.createBuffer(1,n,sound.sampleRate);
    const data=grain.getChannelData(0);
    for(let i=0;i<n;i++)data[i]=Math.random()*2-1;
    const noise=sound.createBufferSource(),filter=sound.createBiquadFilter();
    air=sound.createGain();
    noise.buffer=grain;noise.loop=true;
    filter.type='lowpass';filter.frequency.value=390;air.gain.value=.07;
    noise.connect(filter).connect(air);
    try{
      pan=sound.createStereoPanner?.();
      pan?.connect(buses.ambience);
      if(pan)air.connect(pan);
    }catch{
      releaseCue(air,pan);
      pan=null;
    }
    if(!pan)air.connect(buses.ambience);
    noise.start();
  }
  // A device can stop accepting voices after the audio graph starts.
  // Drop the failed cue and let the next one try again.
  let audioWarning=false;
  function droppedCue(error){
    if(!audioWarning)console.warn('Dungeon audio cue unavailable',error);
    audioWarning=true;
  }
  function releaseCue(...nodes){
    // A failed disconnect must not strand the remaining nodes of this cue.
    for(const node of nodes){
      try{node?.disconnect();}catch{}
    }
  }
  function noise(duration,hz,volume,x=0,bus=buses.effects){
    if(document.hidden||!grain||!opts.sound||!sound||sound.state==='closed')return;
    let src,gain,eq,place;
    try{
      src=sound.createBufferSource();
      gain=sound.createGain();
      eq=sound.createBiquadFilter();
      src.buffer=grain;eq.type='lowpass';eq.frequency.value=hz;
      try{
        place=sound.createStereoPanner?.();
        if(place){place.pan.value=clamp(x,-1,1);place.connect(bus);}
      }catch{
        releaseCue(place);
        place=null;
      }
      const now=sound.currentTime;
      gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(volume,now+.012);
      gain.gain.exponentialRampToValueAtTime(.001,now+duration);
      src.connect(eq).connect(gain).connect(place||bus);
      src.onended=()=>releaseCue(src,eq,gain,place);
      src.start(now,Math.random());src.stop(now+duration+.02);
    }catch(error){
      if(src){
        src.onended=null;
        try{src.stop();}catch{}
      }
      releaseCue(src,eq,gain,place);
      droppedCue(error);
    }
  }
  function soundscape(){
    // The device clock is frozen during interruptions. Do not queue stale ambient cues.
    if(document.hidden||!air||!g||!opts.sound||sound?.state!=='running')return;
    try{
      const a=g.area,secret=a.secret&&!g.floor.open[a.ix]?a.secret:null;
      const distance=secret?dist(g.p,secret):10;
      const side=secret?Math.sin(bearing(g.p,secret)-g.p.yaw):0;
      air.gain.setTargetAtTime(.05+.39/(1+.3*distance*distance),sound.currentTime,.21);
      try{pan?.pan.setTargetAtTime(side,sound.currentTime,.12);}
      catch{
        // Retire failed wind panning once, without losing the next brother call.
        releaseCue(air,pan);
        pan=null;
        try{air.connect(buses.ambience);}catch(error){droppedCue(error);}
      }
      if(g.s.n===1&&!g.s.combat&&g.time>=nextCall){
        // Four fallen brothers share the entrance room. Follow the exact
        // compass goal, not the first spirit in that room.
        const spirit=g.guide?.goal;
        if(spirit?.dormant&&dist(g.p,spirit)<20){
          const x=Math.sin(bearing(g.p,spirit)-g.p.yaw);
          nextCall=g.time+12;
          MacarScore.signal(sound,buses.ambience,0,x,1.05-dist(g.p,spirit)*.025);
        }
      }
      if(g.time>drip&&!g.s.combat){
        noise(.23,1380,.095,Math.random()*2-1,buses.ambience);
        drip=g.time+3+Math.random()*6;
      }
    }catch(error){droppedCue(error);}
  }
  async function setAudioActive(active){
    if(sound?.state==='closed')return;
    try{
      if(active)await sound.resume();
      else await sound.suspend();
    }catch(error){droppedCue(error);}
  }
  function resumeAudio(){
    // Some devices report an interruption after an audio route change.
    // A queued input must never undo the hidden tab's suspension.
    if(!document.hidden&&(sound.state==='suspended'||sound.state==='interrupted')){
      setAudioActive(true);
    }
  }
  function audioStart(){
    if(!opts.sound||document.hidden||!window.AudioContext)return;
    if(sound&&sound.state!=='closed'){resumeAudio();return;}
    // A closed context cannot resume. Rebuild on the next deliberate input,
    // and let startup failures discard the replacement graph as usual.
    if(sound)score=null;
    try{
      sound=new AudioContext();
      master=sound.createGain();master.gain.value=0;master.connect(sound.destination);
      for(const key of Object.keys(channels)){
        const node=buses[key]=sound.createGain();
        node.gain.value=opts.levels[key]/100;node.connect(master);
      }
      mix();
      // Finish the synchronous audio graph before starting the score.
      // A failed device must not leave an unusable context to be resumed.
      ambience();
      score=MacarScore.create(sound,buses.music);
      music();
      resumeAudio();
      // The timer reads the current score, so it survives context replacement.
      if(!musicScheduled){window.setInterval(music,100);musicScheduled=true;}
    }catch(e){
      const failed=sound;
      sound=master=air=pan=grain=score=null;
      for(const key of Object.keys(channels))delete buses[key];
      try{failed?.close?.().catch(()=>{});}catch{}
      console.warn('Could not start dungeon audio',e);
    }
  }
  function play(notes,duration=.18,wave='sine'){
    if(document.hidden||!opts.sound||!sound||!master||sound.state==='closed')return;
    try{
      if(sound.state!=='running')resumeAudio();
      for(const [i,f] of notes.entries()){
        let osc,gain;
        try{
          const t=sound.currentTime+i*.08;
          osc=sound.createOscillator();gain=sound.createGain();
          osc.type=wave;osc.frequency.value=f;
          gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.38,t+.01);
          gain.gain.exponentialRampToValueAtTime(.001,t+duration);
          osc.connect(gain).connect(buses.effects);
          osc.onended=()=>releaseCue(osc,gain);
          osc.start(t);osc.stop(t+duration+.05);
        }catch(error){
          if(osc){
            osc.onended=null;
            try{osc.stop();}catch{}
          }
          releaseCue(osc,gain);
          throw error;
        }
      }
    }catch(error){droppedCue(error);}
  }
  function chime(fx){
    if(document.hidden)return;
    if(fx.brazier)play([220,440,659.25],.58);
    else if(fx.awaken)play([146.83,220,293.66,440],1.1);
    else if(fx.knock){
      // Both signals reserve 12 seconds before the next ambient call.
      // Manual knocks can resume as soon as the third tap fades.
      if(sound&&sound.state!=='closed'&&opts.sound&&g.time>=nextCall-12+1.32){
        nextCall=g.time+12;
        try{MacarScore.signal(sound,buses.effects,0,0,1);}
        catch(error){droppedCue(error);}
      }
    }else if(fx.speech?.brother){
      if(sound&&sound.state!=='closed'&&opts.sound){
        try{MacarScore.signal(sound,buses.effects,fx.speech.brother,0,1,g.allies===4);}
        catch(error){droppedCue(error);}
      }
    }else if(fx.victory||fx.speech||fx.loot)play([293.66,440,587.33,880],.65);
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
  function button(cmd,inner,label,cl='',arg='',disabled=false,hint='',description=cmd==='dodge'?hint:''){
    return '<button type="button" class="'+cl+'" data-cmd="'+cmd+'" data-arg="'+arg+'" aria-label="'+attr(label)+'"'+(hint?' data-hint="'+attr(hint)+'"':'')+(description?' aria-description="'+attr(description)+'"':'')+(disabled?' disabled':'')+'>'+inner+'</button>';
  }
  const simple=(cmd,t,arg='',cl='',disabled=false)=>button(cmd,t,t,'choice '+cl,arg,disabled);
  const line=(a,b)=>'<div class="line"><span>'+a+'</span><strong>'+b+'</strong></div>';
  const badge=(art,t)=>'<div class="badge">'+pic(art)+'<span>'+t+'</span></div>';
  const runeCount=()=>g.s.focus+' of 3 runes';
  const runes=()=>'<span class="pips" aria-label="'+runeCount()+'">'+[0,1,2].map(i=>'<i class="'+(i<g.s.focus?'lit':'')+'"></i>').join('')+'</span>';
  function hpBar(p,cl='',loss=0){
    const risk=loss&&p.hp>0?'<span class="venom-risk" style="width:'+Math.min(100,loss/p.hp*100)+'%" aria-hidden="true"></span>':'';
    return '<div class="hp '+cl+'"><i style="width:'+Math.max(0,p.hp/p.max*100)+'%">'+risk+'</i></div>';
  }
  function revivalHint(){
    if(g.s.combat)return dispersedHelp();
    const cleric=g.s.party[4];
    if(!cleric.up||cleric.hp<=0)return 'Rest to revive';
    if(!g.s.focus)return 'Rest or recover a rune for Stone prayer';
    if(g.suppressed)return 'Rest or leave the gaze before Stone prayer';
    if(g.strikeDelay)return 'Rest or '+runeRecoveryAction()+' before Stone prayer';
    return 'Stone prayer or rest to revive';
  }
  function updateParty(poisonHint){
    const members=$('party').querySelectorAll('[data-cmd="hero"]');
    const mounted=members.length===kin.length;
    const markup=kin.map((k,i)=>{
      const p=g.s.party[i],fallen=!p.up,down=p.up&&!p.hp;
      const title=k.name+' · '+(fallen?'Fallen':down?'Dispersed · '+revivalHint():k.job);
      const label=down?'Dispersed':p.hp+' / '+p.max;
      const leads=!fallen&&!down&&g.s.scout===i&&(i>0||g.allies>0);
      const role=leads?(i?' · Current guide':' · Walking alone'):'';
      const loss=i===0&&p.hp>0?2*shownDoses:0;
      const warning=loss?' · '+poisonHint+(fatalPoison(g.timers.poison,p.hp)?' · Lethal':''):'';
      const name=title+role+(fallen||down?'':' · '+p.hp+' of '+p.max+' HP')+(i?'':' · '+runeCount())+warning;
      const style='member '+(i===0?'captain ':'')+(fallen?'fallen':down?'down':leads?'route-leader':'');
      const hint=title+role+warning+' · View character';
      const member=mounted&&members[i];
      if(member&&member.getAttribute('aria-label')===name)return '';
      const bio='<strong>'+k.name+'</strong>'+
        (fallen?'<small>Fallen</small>':hpBar(p,i?'spirit':'',loss)+'<small>'+label+'</small>')+(i?'':runes());
      if(member){
        member.className=style;
        member.setAttribute('aria-label',name);
        member.dataset.hint=hint;
        if(member===hoveredHint&&!$('tip').hidden&&$('tip').textContent!==hint)showHint(member);
        member.querySelector('.bio').innerHTML=bio;
        return '';
      }
      return button('hero','<span class="portrait">'+pic('face'+i)+'</span><span class="bio">'+bio+'</span>',
        name,style,i,false,hint);
    }).join('');
    if(!mounted)html('party',markup+'<div class="breath" style="--strike:'+MacarWorld.strikeCost+'%;--dodge:'+MacarWorld.dodgeCost+'%"><i id="energy" role="meter" aria-label="Stamina" aria-valuemin="0" aria-valuemax="100"></i></div>');
  }
  function tool(cmd,art,label,k){
    return button(cmd,image(art),label,'tool','',false,label+'  ['+k+']');
  }
  function hot(cmd,art,name,k,hint,arg='',disabled=false,count=''){
    return button(cmd,'<span class="frame">'+image(art)+'<kbd>'+k+'</kbd>'+(count!==''?'<b>'+count+'</b>':'')+'</span><span>'+name+'</span>',
      name,'hot',arg,disabled,hint);
  }
  const {Expedition,clamp,angle,bearing,dist,stride}=MacarWorld;
  const pad={forward:0,side:0},held=new Map(),mouse={};
  // A fast Block press and release can both land between two frames.
  // Track its source so cancelling a touch cannot drop a keyboard tap.
  const pendingGuard=new Set();
  const game=$('game'),stick=$('stick'),coarse=matchMedia('(pointer:coarse)').matches;
  const visible={};
  let resumeHold=0;
  let lastSafe,tickAt=0,autosave=0,lastHUD=0,turn=null,thumb=null,lastStep=0,attackPointer,blockPointer;
  let manualLook=false,ignoreUnlock=false,relock=false,blockButton=2;
  const beamHint='Move closer to knock on the beam';
  const spentHint='Supplies already searched';
  const movementTips=['Left thumb to move   ·   Drag to look',
    'Tap a prompt to interact',
    'Sneak · Tap the stick, then drag it'];
  function set(id,value){
    // Turning can change the space available without changing the text.
    if(id==='hint'){
      const name=value===spentHint?'spent-supply':value===beamHint?'beam-approach':
        !visible.prompt&&movementTips.includes(value)?'movement-tip':'';
      if(visible.hintClass!==name){visible.hintClass=name;$('hint').className=name;}
    }
    if(visible[id]!==value){
      visible[id]=value;
      html(id,value);
    }
  }
  const sneakHeld=()=>held.has('c')||!!thumb?.sneak;
  function inputs(consumeTaps=false){
    const guardTap=consumeTaps&&pendingGuard.size>0;
    if(consumeTaps)pendingGuard.clear();
    const k=key=>held.has(key)?1:0;
    return {side:k('d')-k('a')+pad.side,forward:Math.max(k('w'),k('arrowup'))-Math.max(k('s'),k('arrowdown'))+pad.forward,
      run:k('shift')||stickSprints(pad.forward),sneak:sneakHeld(),
      turn:k('arrowright')-k('arrowleft'),tilt:k('pageup')-k('pagedown'),
      attack:mouse.attack||k('1'),block:guardTap||mouse.block||k('2')};
  }
  let rearKey=null;
  function clearInput(){
    rearKey=null;
    pendingGuard.clear();held.clear();mouse.attack=mouse.block=false;
    // Keyboard pauses and focus loss can interrupt a secondary touch
    // before pointerup. Its native click may arrive after play resumes.
    if(mouse.promptTap)rememberTouch(mouse.promptTap.id);
    mouse.stride=null;mouse.promptTap=null;mouse.padTap=null;stick.className='';
    mouse.track=null;mouse.shopTap=null;mouse.restTap=null;mouse.rearTap=null;mouse.rearClick=null;
    mouse.cancelPortraitDrag?.();
    turn=thumb=attackPointer=blockPointer=null;pad.forward=pad.side=0;
    stick.style.removeProperty('left');stick.style.removeProperty('top');stick.style.transform='';stick.querySelector('span')?.style.removeProperty('transform');
  }
  function release(){
    clearInput();
    if(document.pointerLockElement===game&&document.exitPointerLock){
      ignoreUnlock=true;
      // Keep the pause dialog keyboard-accessible if the browser retains capture.
      try{document.exitPointerLock();}catch{ignoreUnlock=false;}
    }
    $('tip').hidden=true;
  }
  const headings=['north','northeast','east','southeast','south','southwest','west','northwest'];
  const turns=['ahead','ahead right','right','behind right','behind','behind left','left','ahead left'];
  const sectorOf=radians=>(Math.round(radians*4/Math.PI)%8+8)%8;
  function compass(){
    const p=g.p,guide=g.guide;
    let label='Facing '+headings[sectorOf(p.yaw)]+'.';
    const y=Math.round(p.yaw*180/Math.PI);
    let str='<div class="scale">';
    for(let k=Math.floor(y/15)-5;k<=Math.ceil(y/15)+5;k++){
      const x=50+(k*15-y)*.335;
      if(x>1&&x<99)str+='<span class="'+(k%6===0?'wind':k%3===0?'half':'tick')+'" style="left:'+x.toFixed(2)+'%">'+(k%6===0?cardinal[((k/6%4)+4)%4][0]:'')+'</span>';
    }
    str+='</div><i></i>';
    if(guide){
      const delta=angle(bearing(p,guide.towards)-p.yaw);
      str+='<b style="left:'+clamp(50+delta*19.2,1.5,98.5).toFixed(2)+'%"></b>';
      const turn=turns[sectorOf(delta)];
      if(g.s.combat)label+=' Marker '+turn+'.';
      else{
        const metres=Math.ceil(dist(p,guide.waypoint)+guide.remaining);
        label+=' '+guide.name+', '+turn+', '+metres+(metres===1?' metre.':' metres.');
        str+='<span class="bearing">'+(delta<-1.4?'‹ ':'')+guide.name+' &nbsp; '+metres+' m'+(delta>1.4?' ›':'')+'</span>';
      }
    }
    const compassElement=$('compass');
    if(compassElement.ariaLabel!==label)compassElement.ariaLabel=label;
    return str;
  }
  function toolbar(){
    return hot('attack','hammer','Strike','1',coarse?'Hold Strike to keep swinging':'Hold left click to strike')+
      hot('guard','shield','Block','2',coarse?'Hold Block. Time it for a parry.':'Hold right click to block. Time the block for a parry.')+
      hot('power','crystal','Rune','Q','Cast Rune strike',0,false,g.s.focus)+
      hot('powers','rune','Spells','R','Choose a kin ability')+
      hot('potion','potion','Drink','4','Drink a healing potion','hud',!g.s.bag.potion,g.s.bag.potion)+
      hot('dodge','bolts','Dodge','␣','Spend '+MacarWorld.dodgeCost+' stamina to dodge in your movement direction. When still, sidestep right in the Chapel duel; otherwise step backward.');
  }
  // Match only standalone Use feedback, never rewards or combat messages.
  const useReasons=new Map([
    ['Move closer and face the object.','reach'],
    ['The approach is guarded. Clear the hall first.','guarded'],
    ['Rune already drawn.','spent'],
    ['Runes full.','full'],
    ['Supplies already searched.','searched']
  ]);
  let parryNotice=null,guardNotice=null,chapelNotice=null,useNotice=null,shieldNotice=false;
  function settleChapelNotice(){
    if(!chapelNotice)return;
    const {game:owner,target,credit,settled,recovered}=chapelNotice;
    const active=owner===g&&target.hp>0&&target.mode==='chase'&&g.mobs.includes(target);
    // Retire the prompt at the last possible fresh strike, not when the pose closes.
    // The maul must make contact strictly before the counter window expires.
    const available=credit==='counterWindow'?
      target.counterWindow-MacarMaul.timing.contact>1e-9:target[credit]===true;
    if(active&&available)return;
    $('notice').innerHTML=active&&credit==='counterWindow'?recovered:settled;
    chapelNotice=null;
  }
  function settleParryNotice(){
    $('notice').innerHTML=parryNotice.settled;
    parryNotice=null;
  }
  function notify(t,fx={}){
    // A second Use with no target should leave the escape reward readable.
    const el=$('notice');
    if(!el.hidden&&el.className==='rescue'&&useReasons.get(t)==='reach')return;
    parryNotice=null;guardNotice=null;chapelNotice=null;
    showingSettingsWarning=!!fx.settings;
    const plain=!fx.settings&&!fx.story&&!fx.ring&&!fx.die&&!fx.riposteOffer;
    useNotice=plain?useReasons.get(t):null;
    // A combined notice can also report damage or a level gain.
    shieldNotice=plain&&!!fx.magic&&t===kin[3].power+' · Enemy attacks blocked.';
    clearTimeout(noticeTimer);
    el.hidden=!t;
    el.className=t===opening||fx.arrival?'arrival':fx.rescue?'rescue':fx.knock?'knock':'';
    if(!t)return;
    const die=(fx.die?'<span class="d20">'+svg('die')+'<b>'+fx.die+'</b></span>' :'');
    const markup=text=>die+'<span>'+attr(text)+'</span>';
    const chased=useNotice==='guarded'&&fleeingPatrol()&&['return','dig'].includes(g.nearby()?.act);
    el.innerHTML=markup(chased?'Lose your pursuers first.':t);
    // The ogress rescue also emits dig effects while a boulder is being cleared.
    if(coarse&&fx.dig&&g.clearingRock==null&&t===g.message)el.className='dig-report';
    if(coarse&&(fx.sealOpened||fx.vaultLoot)&&t===g.message){
      el.className='vault-report';
      if(fx.vaultLoot){
        const {gp,metal}=fx.vaultLoot;
        el.innerHTML+='<span class="vault-items" aria-hidden="true">Vault · '+gp+' gold · '+metal+
          ' starmetal<br>Potion · Rations · Resin<br>2 barley · Ironstone · Timber</span>';
      }
    }
    if(fx.search&&coarse&&t===g.message){
      const {bonus,gold}=fx.search,wall=draughtWall(g.area);
      // Keep the full report available to assistive technology at every size.
      el.className='supplies';
      el.innerHTML+='<span class="finds" aria-hidden="true">'+(wall?'<strong>'+wall+'</strong>':'')+
        (gold?'Cache · '+gold+' gold<span>Potion · Ration<br>Barley · Resin</span>':'Timber')+
        '<span>'+fx.die+' + '+bonus+' vs 11</span></span>';
    }
    if(fx.riposteOffer){
      // Retain simultaneous damage and level feedback when the opening closes.
      const {target,message}=fx.riposteOffer;
      parryNotice={target,settled:markup(t.replace(message,'Parried'))};
    }
    if(fx.guardDeflection&&t.includes(fx.guardDeflection.message)){
      const {target,message}=fx.guardDeflection;
      guardNotice={target,settled:markup(t.replace(message,'Skeleton deflected the blow'))};
    }
    if(fx.chapelAdvice&&t.includes(fx.chapelAdvice.message)){
      const {target,message}=fx.chapelAdvice;
      const credit=message==='Sweep defended · Read the blade'?'caughtSweep':
        message==='Heavy dodged · Read the blade'?'evadedSlam':'counterWindow';
      chapelNotice={game:g,target,credit,
        settled:markup(t.replace(message,'Defense sequence reset · Read the blade')),
        recovered:markup(t.replace(message,'Skeleton recovers'))};
    }
    noticeTimer=setTimeout(()=>{el.hidden=true;parryNotice=null;guardNotice=null;chapelNotice=null;useNotice=null;shieldNotice=false;},fx.story||fx.ring?6300:g.s.combat?1350:3400);
  }
  function countdown(cmd,label,wait){
    const control=$('actions').querySelector('[data-cmd="'+cmd+'"]');
    if(!control)return 0;
    const seconds=(wait/10).toFixed(1);
    if(wait)control.setAttribute('data-wait',seconds);
    else control.removeAttribute('data-wait');
    control.setAttribute('aria-label',wait?label+' in '+seconds+' seconds':label);
    return wait;
  }
  let runeWait=0,drinkWait=0,partyState='',gearState='',guideBrother=1,guideUntil=0,riposteTarget=null,openingTarget=null;
  const candleHint='Move closer to read the flames';
  const shortLandscape=()=>coarse&&globalThis.innerHeight<350&&globalThis.innerWidth<640&&globalThis.innerWidth>globalThis.innerHeight;
  function guidePrompt(distantKin,nearKin,distantCandle,approachHint){
    const brother=kin[guideBrother];
    const casting=coarse?'Spells':'R · Spells',gather=coarse?'Menu → Gather company':'X · Gather kin';
    const pin=g.floor.pin!=null?'Compass follows your map pin.':'';
    const next=pin||'Follow the compass diamond next.';
    const route=distantKin?'Move closer to '+kin.find(k=>k.key===distantKin.act).name+'.':
      distantCandle?candleHint+'. '+next:
      nearKin?kin.find(k=>k.key===nearKin.act).name+' is within reach. '+next:
      approachHint?approachHint+'.'+(shortLandscape()?'':' '+next):
      pin||(g.guide?.goal?.dormant?'Follow the compass diamond to '+g.guide.name+'.':'Follow the compass diamond.');
    const unlocked=brother.power+' unlocked';
    return button('dismissGuide','<b>'+unlocked+'</b> &nbsp; '+casting+'<br>'+route+' &nbsp; '+gather+
      '<span aria-hidden="true">'+svg('close')+'</span>','Dismiss '+brother.name+'’s directions','directions','',false,'',
      unlocked+'. '+casting+'. '+route+' '+gather);
  }
  const nearbyLabels={chest:'Chest',noz:'Noz',tooth:'Tooth',door:'Ruby',tools:'Search',barrel:'Search',brazier:'Draw',stone:'Sound'};
  const directionArrows=['↑','↗','→','↘','↓','↙','←','↖'];
  function guardBreakHint(){
    const action=g.timers.evade>0?'Dodging':g.canDodge?'Dodge':'Step clear';
    return 'Guard broken · '+action+(g.timers.poison>0?' · Poisoned':'');
  }
  function gazeHint(gaze,suppressed,maulTarget){
    const state=suppressed?'Magic blocked':gaze.open?'Gaze clear':'Eye shut';
    if(g.timers.stun>0)return state+' · '+guardBreakHint();
    if(shownThreat&&(!shownThreat.spell||shownThreat.withinDodge))return state+' · '+shownDefense;
    if(suppressed){
      // A null target is a completed scan. Only between HUD updates do we need a fresh one.
      const target=maulTarget===undefined?g.maulTarget:maulTarget;
      if(target&&g.canCounter(target,true))return 'Magic blocked · Strike or flank';
      return g.s.focus?'Magic blocked · Flank or wait for a blink':'Magic blocked · Flank the Eye';
    }
    const opening=gaze.open?'Outside the gaze':'Eye shut';
    if(!g.s.focus)return 'Land a hit or block to restore a rune';
    if(g.strikeDelay)return opening+' · Recovering';
    if(aimedRune())return opening+' · Cast now';
    // A lock can follow an escort while the Eye blinks.
    if(g.locked?.hp>0)return opening+(dist(g.p,g.locked)>g.runeReach?
      ' · Move within '+g.runeReach+' m':' · Tracking · Wait to cast');
    const sector=Math.round(angle(bearing(g.p,g.tyrant)-g.p.yaw)*4/Math.PI);
    const distance=dist(g.p,g.tyrant);
    if(sector===0&&distance<=g.runeReach){
      if(!g.world.clear(g.p,g.tyrant))return opening+' · Find a clear shot';
      const offset=g.pitchOffset?.(g.tyrant,distance);
      if(Math.abs(offset)>=.36)
        return opening+(offset>0?' · Aim down':' · Aim up');
    }
    const action=distance>g.runeReach?'Move closer':'Aim at the Eye';
    return opening+' · '+directionArrows[(sector+8)%8]+' '+action;
  }
  // Field effects and rituals stay visible if Macar turns away. Keep
  // these separate from attack cues so escorts still give fair warning.
  function areaCue(effect,name,inside,escape){
    const cover=inside&&g.areaProtection?.(effect);
    const action=!inside?'Stay clear':cover==='shield'?'Shield holds':cover==='evade'?'Dodging':
      g.canDodgeThrough?.(effect)?'Dodge now':escape;
    return {effect,label:name+' · '+action,style:inside&&!cover?'':'arcane'};
  }
  function fireCue(effect,name,inside,escape,contains){
    // Water, cover and a dodge can save Macar while leaving kin exposed.
    // Only a shield lasting through impact protects the entire party.
    const cover=g.areaProtection?.(effect);
    if(cover==='shield')return {effect,label:name+' · Shield holds',style:'arcane'};
    if(!inside||cover==='evade'){
      const exposed=g.company.filter(a=>a.ally&&g.s.party[a.ally]?.hp>0&&contains(a));
      if(exposed.length){
        const who=exposed.length===1?kin[exposed[0].ally].name:'Kin';
        const action=inside?'Dodging · Kin exposed':who+' exposed';
        return {effect,label:name+' · '+action,style:''};
      }
    }
    if(effect===g.emberFlare&&g.quenched)return {effect,label:'Water stops the flare',style:'arcane'};
    return areaCue(effect,name,inside,escape);
  }
  function escapeArrow(mark){
    if(!(dist(mark,g.p)>.1))return '';
    // Check the displayed eight-way heading all the way to safety.
    const sector=Math.round(angle(bearing(mark,g.p)-g.p.yaw)*4/Math.PI);
    const yaw=g.p.yaw+sector*Math.PI/4;
    const dx=Math.sin(yaw)*.1,dy=-Math.cos(yaw)*.1;
    const probe={x:g.p.x,y:g.p.y};
    while(dist(mark,probe)<mark.radius+.05){
      probe.x+=dx;
      probe.y+=dy;
      if(!g.world.free(probe.x,probe.y,.29))return '';
    }
    if(g.itemBlocksEscape?.(probe)||g.mobBlocksEscape?.(probe))return '';
    return directionArrows[(sector+8)%8];
  }
  // Each cast owns a fixed cone. A new item list or a pose change invalidates both
  // clearance rays during its countdown.
  const lane={};
  function breathExit(cone,sideways){
    const {x,y,yaw}=g.p;
    if(lane.cone!==cone||lane.items!==g.items||lane.x!==x||lane.y!==y||lane.yaw!==yaw){
      lane.cone=cone;lane.items=g.items;lane.x=x;lane.y=y;lane.yaw=yaw;
      lane.exit=clearBreathExit(cone,sideways);
    }
    // Terrain stays fixed between frames, enemies can enter either route.
    const positive=lane.exit.right&&!g.mobBlocksEscape?.(lane.exit.right);
    const negative=lane.exit.left&&!g.mobBlocksEscape?.(lane.exit.left);
    if(positive===negative)return '';
    if(sideways)return positive?'Move forward ↑':'Move back ↓';
    return positive?'Sidestep →':'Sidestep ←';
  }
  function clearBreathExit(cone,sideways){
    if(!cone.length)return {};
    const p=g.p,dx=p.x-cone.x,dy=p.y-cone.y;
    const sn=Math.sin(cone.yaw),cs=Math.cos(cone.yaw);
    const slope=(cone.width-cone.mouth)/(2*cone.length);
    const half=cone.mouth/2+slope*(dx*sn-dy*cs),offset=dx*cs+dy*sn;
    // Intersect each movement ray with the widening lane. Test the
    // entire segment at Macar's collision radius, including pillar corners.
    const clear=yaw=>{
      const lateral=Math.sin(yaw-cone.yaw);
      const rate=Math.abs(lateral)-slope*Math.cos(yaw-cone.yaw);
      if(!(rate>0))return false;
      const step=(half-Math.sign(lateral)*offset)/rate+.05;
      const end={x:p.x+Math.sin(yaw)*step,y:p.y-Math.cos(yaw)*step};
      return g.world.free(end.x,end.y,.29)&&g.world.clear(p,end,.29)&&!g.itemBlocksEscape?.(end)&&end;
    };
    const yaw=p.yaw+(sideways?0:Math.PI/2);
    return {right:clear(yaw)||false,left:clear(yaw+Math.PI)||false};
  }
  function lightningCue(){
    const mark=g.galleryStrike;
    const cue=areaCue(mark,'Lightning',g.galleryDanger,'Step out of the circle');
    const arrow=!cue.style&&!g.canDodgeThrough?.(mark)&&escapeArrow(mark);
    if(arrow)cue.label+=' '+arrow;
    return cue;
  }
  let cutoffGoal,cutoffSector;
  const aisle={};
  function cutoffArrow(goal){
    const offset=angle(bearing(g.p,goal)-g.p.yaw);
    // Keep the current arrow across small reversals at a sector boundary.
    if(goal!==cutoffGoal||Math.abs(angle(offset-cutoffSector*Math.PI/4))>Math.PI/6){
      cutoffGoal=goal;
      cutoffSector=Math.round(offset*4/Math.PI);
    }
    return directionArrows[(cutoffSector+8)%8];
  }
  function escortAdvice(arrow){
    const p=g.p,heading=p.yaw+cutoffSector*Math.PI/4;
    const dx=Math.sin(heading),dy=-Math.cos(heading);
    const guard=g.floor.foes[g.goblinKing.ix]?.find(m=>m.key==='goblinBoss'&&m.hp>0&&
      dist(p,m)<.75&&(m.x-p.x)*dx+(m.y-p.y)*dy>.48);
    if(!guard)return '';
    const landing={x:p.x+2.7*dx,y:p.y+2.7*dy};
    if(g.canDodge&&g.world.free(landing.x,landing.y,.29)&&g.world.clear(p,landing,.29)){
      return arrow+' Dodge past the guard';
    }
    // Keep advancing around an off-centre escort without stepping into him.
    const cross=dx*(guard.y-p.y)-dy*(guard.x-p.x);
    const sector=cutoffSector-Math.sign(cross);
    const turn=p.yaw+sector*Math.PI/4;
    const step={x:p.x+.6*Math.sin(turn),y:p.y-.6*Math.cos(turn)};
    if(Math.abs(Math.cos(turn)*(guard.x-p.x)+Math.sin(turn)*(guard.y-p.y))>=.61&&
       g.world.free(step.x,step.y,.29)&&g.world.clear(p,step,.29)){
      return directionArrows[(sector+8)%8]+' Sidestep the guard';
    }
    return 'Guard in the way · Sidestep';
  }
  function fieldCue(maulTarget){
    const bar=(effect,label,danger=true)=>({effect,label,style:danger?'':'arcane'});
    const exit=g.goblinKing?.hp>0&&g.goblinKing.flee;
    if(exit){
      // A diagonal from either side corridor points into the jamb.
      const hall=g.world.areas[g.goblinKing.ix];
      // Stay in the aisle past the west-side obstacle before turning north.
      const sideLane=Math.abs(g.p.y-hall.y)<1.5&&Math.abs(g.p.x-hall.x)>3.8;
      const viaHall=g.area===hall&&sideLane&&g.world.clear(g.p,hall,.29);
      // Aim between the posts before the passage so a rounded heading
      // cannot send Macar straight into the barrels beside the east post.
      aisle.x=hall.x;aisle.y=hall.y-4;
      const approach=g.area===hall&&g.p.y>aisle.y+1&&g.p.x-hall.x>2;
      const arrow=cutoffArrow(viaHall?hall:approach?aisle:exit);
      const advice=viaHall&&escortAdvice(arrow);
      const action=dist(g.p,exit)<1?'Hold the north passage':
        advice||arrow+' Cut him off at the north passage';
      return {label:action,style:'opening'};
    }
    const rally=g.chiefRally;
    if(rally){
      const sector=Math.round(angle(bearing(g.p,g.shaman)-g.p.yaw)*4/Math.PI);
      const arrow=directionArrows[(sector+8)%8];
      if(g.locked?.hp>0&&g.locked!==g.shaman)
        return bar(rally,(coarse?'Tap Release':'Z · Release')+' · '+arrow+' Stop shaman’s Bless');
      return bar(rally,arrow+' Target the shaman to stop Bless');
    }
    const gaze=g.eyeGaze;
    if(gaze){
      const suppressed=g.suppressed;
      return bar(gaze,gazeHint(gaze,suppressed,maulTarget),suppressed);
    }
    if(g.emberFlare){
      const mark=g.emberFlare;
      const inside=g.flareDanger;
      const arrow=inside&&!g.areaProtection?.(mark)&&!g.canDodgeThrough?.(mark)&&escapeArrow(mark);
      const escape=arrow==='↓'?'Back away or reach water':(arrow?arrow+' ':'')+'Leave ring or reach water';
      return fireCue(mark,'Flare',inside,escape,a=>g.flareContains(a,mark));
    }
    if(g.quenched&&g.emberLord?.hp>0)
      return {label:'Water blocks the Ember Lord',style:'arcane'};
    if(g.dragonBreath){
      const cone=g.dragonBreath;
      // Use the movement axis that crosses the most of the committed lane.
      const sideways=Math.abs(Math.sin(g.p.yaw-cone.yaw))>Math.SQRT1_2;
      const inside=g.breathDanger;
      const exit=inside&&!g.areaProtection?.(cone)&&!g.canDodgeThrough?.(cone)&&breathExit(cone,sideways);
      const escape=exit||(sideways?'Move forward or back':g.canDodge?'Sidestep or dodge late':'Sidestep');
      return fireCue(cone,'Dragon fire',inside,escape,a=>g.inBreath(a,cone));
    }
    if(g.galleryStrike)return lightningCue();
    return null;
  }
  function fieldMarkup({effect,label,style}){
    const elapsed=effect?Math.round(100*(1-effect.remaining/effect.duration)):0;
    const meter=effect?'<i style="width:'+elapsed+'%"></i>':'';
    return '<div class="warn '+style+'">'+label+meter+'</div>';
  }
  let pitchCue;
  function horizontalCue(p,foe,d){
    const delta=angle(bearing(p,foe)-p.yaw);
    if(Math.abs(delta)<.35+Math.atan2(.36,d))return '';
    return Math.abs(delta)>7*Math.PI/8?'Turn around':delta<0?'Turn left':'Turn right';
  }
  // Follow just the indicated foe between full HUD updates. Either actor
  // can step through an aim boundary while the camera angles stay fixed.
  function movedInSight(cue){
    const {p}=g,m=cue.foe;
    if(cue.mx===m.x&&cue.my===m.y&&cue.px===p.x&&cue.py===p.y)return false;
    cue.mx=m.x;cue.my=m.y;cue.px=p.x;cue.py=p.y;
    return true;
  }
  const verticalBand=offset=>Math.abs(offset)<.36?0:Math.sign(offset);
  // Beyond Rune range only the narrower encounter cone can show a foe.
  function distantAim(foe){
    const side=Math.abs(angle(bearing(g.p,foe)-g.p.yaw));
    return Number.isFinite(g.aimOffset(foe,side,dist(g.p,foe),.28));
  }
  function pitchCueChanged(){
    if(!pitchCue)return false;
    const moved=movedInSight(pitchCue);
    if(!moved&&pitchCue.pitch===g.p.pitch&&pitchCue.yaw===g.p.yaw)return false;
    if(pitchCue.freeLook){
      const {foe,freeLook}=pitchCue;
      if(g.freeLookBand(foe,dist(g.p,foe))!==freeLook)return true;
      if(freeLook==='left'||freeLook==='right'){
        pitchCue.pitch=g.p.pitch;
        pitchCue.yaw=g.p.yaw;
        return false;
      }
    }
    if(pitchCue.close){
      const d=dist(g.p,pitchCue.foe);
      if(pitchCue.turn!==undefined&&(moved||pitchCue.yaw!==g.p.yaw)){
        pitchCue.yaw=g.p.yaw;
        // The encounter panel stays visible just beyond Rune alignment.
        if(Math.abs(angle(bearing(g.p,pitchCue.foe)-g.p.yaw))>=.36+Math.atan2(.36,d))return true;
        if(horizontalCue(g.p,pitchCue.foe,d)!==pitchCue.turn)return true;
      }
      if(!moved&&pitchCue.pitch===g.p.pitch)return false;
      pitchCue.pitch=g.p.pitch;
      const offset=g.pitchOffset(pitchCue.foe,d);
      return verticalBand(offset)!==pitchCue.band;
    }
    // Remember the checked angles so a settled swipe does no extra aim work.
    const turned=pitchCue.yaw!==g.p.yaw;
    pitchCue.pitch=g.p.pitch;
    pitchCue.yaw=g.p.yaw;
    if(pitchCue.distant!==undefined)return distantAim(pitchCue.foe)!==pitchCue.distant;
    if(pitchCue.aligned)return !g.runeAligned(pitchCue.foe,dist(g.p,pitchCue.foe));
    const {foe,down,turn}=pitchCue;
    if((moved||turned)&&horizontalCue(g.p,foe,dist(g.p,foe))!==turn)return true;
    if(turn)return false;
    const offset=g.pitchOffset(foe,dist(g.p,foe));
    return Math.abs(offset)<.36||(offset>0)!==down;
  }
  function pursuerHint(){
    const p=g.p;
    let nearest=g.runeReach,foe;
    // Reuse this scan to notice an approaching pursuer between HUD ticks.
    // Range changes request a fresh visibility check, never reveal a hidden foe.
    let approachDistance=Infinity;
    for(const m of g.mobs){
      if(m.mode!=='chase'||m.hp<=0||g.suspended(m))continue;
      const d=dist(p,m);
      if(d>g.runeReach&&d<approachDistance){
        approachDistance=d;
        unlockedFoe=m;
        shownReach=reachBand(d);
      }
      if(d>nearest||(foe&&d===nearest)||!g.world.clear(p,m))continue;
      nearest=d;foe=m;
    }
    if(!foe)return '';
    let turn=horizontalCue(p,foe,nearest);
    pitchCue={foe,turn,pitch:p.pitch,yaw:p.yaw};
    if(reachBand(nearest)==='maul'&&g.freeLookBand)pitchCue.freeLook=g.freeLookBand(foe,nearest);
    // Test yaw alone so a pitch correction never asks for a redundant turn.
    if(!turn){
      const center=g.world.floorAt(foe.x,foe.y)+foe.size/2;
      const down=p.pitch>Math.atan2(center-g.eyeZ,nearest);
      pitchCue.down=down;
      turn=down?'Aim down':'Aim up';
    }
    return turn+' · '+attr(foe.name)+' · '+nearest.toFixed(1)+' m';
  }
  let menuWarning='';
  function updateSaveWarning(warning){
    if(warning===menuWarning)return;
    const menu=$('tools').querySelector('[data-cmd="menu"]');
    if(!menu)return;
    menuWarning=warning;
    if(warning)menu.dataset.saveWarning=warning;
    else delete menu.dataset.saveWarning;
    const label=warning?'Game menu · '+warning:'Game menu';
    menu.setAttribute('aria-label',label);
    menu.dataset.hint=label+'  [Esc]';
  }
  let displayedEnemy=null;
  function updateEncounter(enemy,markup){
    // Equal names, health and rounded range can hide a target change.
    if(enemy!==displayedEnemy)visible.focus=undefined;
    if(visible.focus!==markup){
      // A moving health bar or windup replaces the Track button. Keep
      // keyboard control only while it still belongs to the same foe.
      const tracking=enemy&&enemy===displayedEnemy&&document.activeElement?.dataset?.cmd==='lock';
      set('focus',markup);
      if(tracking)$('focus').querySelector('[data-cmd="lock"]')?.focus({preventScroll:true});
    }
    displayedEnemy=enemy;
  }
  let approachingTarget=false;
  let promptFloor,promptRoom,lastUseTarget=null,shownThreat=null,shownDefense=null,shownField,shownDoses=0,shownShield=false;
  let shownChapelThreat=null,shownChapelDefense=null;
  let shownSneak,shownSight,shownTracking=null,waitingForMaul=false;
  let unlockedFoe,shownReach,crowdFoe;
  const contenders=[];
  function pursuerOvertookTarget(){
    if(contenders.length<2||!contenders.includes(crowdFoe))return false;
    let score,earlier=true;
    for(const foe of contenders){
      if(foe===crowdFoe){earlier=false;continue;}
      if(!crowdFoe.walking&&!foe.walking)continue;
      score??=g.aimScore(crowdFoe,16,.28,false);
      // A distant pursuer cannot displace a reachable rune target.
      const next=g.aimScore(foe,shownReach==='far'?16:g.runeReach,.28,false);
      if(Number.isFinite(next)&&(next<score||earlier&&next===score)&&g.world.clear(g.p,foe))return true;
    }
    return false;
  }
  let checkedX,checkedY,checkedYaw,checkedPitch;
  function rememberAim(p){
    checkedX=p.x;checkedY=p.y;checkedYaw=p.yaw;checkedPitch=p.pitch;
  }
  function crowdTargetChanged(){
    if(!crowdFoe||g.locked||!g.s.combat||g.mobs.length<2)return false;
    const p=g.p;
    if(p.x===checkedX&&p.y===checkedY&&p.yaw===checkedYaw&&p.pitch===checkedPitch&&
        !pursuerOvertookTarget())return false;
    rememberAim(p);
    const next=g.encounterTarget(contenders);
    if(next===crowdFoe)return false;
    crowdFoe=next??null;
    return true;
  }
  // Match encounterTarget's sight limit and both attack ranges.
  const reachBand=d=>d>16?'lost':d>g.runeReach?'far':d>2.78?'rune':'maul';
  // Keep the earliest threat primary, but expose the marked opponent's
  // committed cue even while another enemy owns the warning.
  function chapelWarning(primary){
    if(!primary||primary.source?.chapelDuel)return null;
    const marked=g.mobs.find(m=>m.chapelDuel&&m.hp>0);
    return marked?g.incoming(marked):null;
  }
  function warningChanged(next,previous,defense){
    return next?.source!==previous?.source||next?.attack!==previous?.attack||next?.sector!==previous?.sector||
      next?.withinDodge!==previous?.withinDodge||next?.guardable!==previous?.guardable||
      next?.venom!==previous?.venom||!!next&&g.defenseHint(next)!==defense||
      // A repeat of the same marked attack can have the same label but a new windup.
      // Melee seconds only count down within a commitment; refresh a reset immediately.
      next?.source?.chapelDuel===true&&next.seconds>previous?.seconds+1e-9;
  }
  function warningMarkup(threat,defense,secondary=false){
    const {sector,progress,spell}=threat;
    const where=['Ahead','Front right','Right','Rear right','Behind','Rear left','Left','Front left'][sector];
    const move=spell?'Spell':threat.attack;
    const cue=(threat.venom?'Venom '+move.toLowerCase():move)+' · '+defense;
    return '<div class="warn'+(spell?' arcane':'')+(secondary?' chapel-secondary':threat.source?.chapelDuel?' chapel-primary':'')+'"><span aria-hidden="true">'+
      '<svg focusable="false" width="1em" height="1em" viewBox="0 0 16 16" style="vertical-align:-.12em">'+
      '<path transform="rotate('+sector*45+' 8 8)" fill="currentColor" d="M8 1 15 8H10V15H6V8H1Z"/></svg></span> '+
      (secondary?'Chapel · '+where+' · <span class="chapel-action">'+cue+'</span>':where+' · '+cue)+'<i style="width:'+Math.round(progress*100)+'%"></i></div>';
  }
  // An earned Chapel counter can become reachable between regular HUD ticks.
  // Avoid an aim query until a living marked opponent has an active opening.
  function chapelOpeningAcquired(threat){
    const marked=g.mobs.find(m=>m.chapelDuel&&m.hp>0&&m.counterWindow>0);
    return !!marked&&marked!==riposteTarget&&threat?.source!==marked&&g.canRiposte(marked);
  }
  // Context-only warnings can outlast a short opening on another foe.
  function contextualOpeningKind(threat,target,reachable){
    if(!threat?.outsideSwing||!threat.source?.chapelDuel||!reachable||
        target===threat.source||target.chapelDuel)return '';
    if(g.canRiposte(target,true))return 'riposte';
    return target.recovery>0&&g.canCounter(target,true)?'opening':'';
  }
  function contextualOpeningChanged(threat){
    // Only scan for a new opening while a marked contextual warning is active.
    if(!threat?.outsideSwing||!threat.source?.chapelDuel)return false;
    const target=g.maulTarget;
    const kind=contextualOpeningKind(threat,target,target&&!g.suspended(target));
    return (kind==='riposte'?target:null)!==riposteTarget||
      (kind==='opening'?target:null)!==openingTarget;
  }
  function hud(threat=g.incoming(),selected,secondary=chapelWarning(threat)){
    pitchCue=null;
    shownSneak=g.sneak;
    shownSight=g.sightRevision;
    shownTracking=g.locked?g.trackingBand?.():null;
    const {s,p}=g,b=s.combat,t=g.timers;
    mouse.lookChanged=mouse.dragChanged=false;
    shownDoses=Math.ceil(t.poison/2);
    shownShield=t.shield>0&&!g.suppressed;
    if(shieldNotice&&!shownShield)notify('');
    const e=selected!==undefined?selected:g.encounterTarget?g.encounterTarget(contenders):g.locked||g.aim(16,.28)||g.aim(3,.36,true);
    const distance=e?dist(p,e):0;
    unlockedFoe=b&&!g.locked?e:null;
    crowdFoe=g.encounterTarget?unlockedFoe:null;
    rememberAim(p);
    shownReach=reachBand(distance);
    const atRange=shownReach!=='maul';
    const framing=e?.key==='firegiant'?'giant fire-giant ':e?.key==='king'?'giant ':e?.key==='drowMatron'?'matron ':'';
    const gameClasses=(b?'battle ':'')+(g.suppressed?'suppressed ':'')+(b?framing:'')+(g.behindMacar?'behind ':'')+
      (g.openingView&&g.pace<3&&s.n===1?'entrance ':'')+(opts.quiet?'quiet ':'')+(coarse?'touch ':'')+(document.pointerLockElement===game?'captured':'');
    if(game.className!==gameClasses)game.className=gameClasses;
    const saveWarning=saveConflict||preserveSave||pausedRead?'Autosave paused':
      failedWrites.has(saveId)?'Autosave failed':failedWrites.size?'Backup failed':'';
    const saveLabel=saveWarning||'Legend of Macar';
    set('place','<div class="crest">'+svg('rune')+'</div><div><small>'+saveLabel+' &nbsp; · &nbsp; '+roman(s.n)+'</small><h1>'+g.room.name+'</h1></div>');
    set('compass',compass());
    const [,hint,pro]=g.objective();
    const points=g.points;
    const available=points+' talent '+(points===1?'point':'points');
    const training=points?'<br>'+button('hero','+ '+available+(coarse?' · Tap to train':' · L'),
      'Train Macar · '+available,'talent',0):'';
    set('quest',b?'':'<em>◆</em> '+(s.n===1&&!g.floor.guard&&g.allies===0?'Blue lights: awaken Pordum or any brother in reach.':hint)+(pro?' &nbsp; '+pro:'')+training);
    const poisonHint=shownDoses?'Poisoned · '+2*shownDoses+' HP at risk':'';
    const status=s.party.map(a=>a.up?a.hp+'/'+a.max:'-').join(' ')+'.'+s.focus+'.'+s.lv+'.'+s.scout+'.'+shownDoses+
      (s.party.some(a=>a.up&&!a.hp)?'.'+revivalHint():'');
    if(status!==partyState){
      partyState=status;
      updateParty(poisonHint);
    }
    const energy=$('energy');
    const stamina=String(Math.floor(p.stamina));
    if(energy&&energy.ariaValueNow!==stamina){
      energy.ariaValueNow=stamina;
      energy.style.width=stamina+'%';
    }
    const bar=[s.focus,s.bag.potion].join(' ');
    if(bar!==gearState){
      // Keep focused and pressed navigation buttons mounted across resource changes.
      if(!gearState)html('tools',tool('map','map','Map','M')+tool('pack','pack','Pack','I')+
        tool('journal','book','Journal','J')+tool('menu','menu','Game menu','Esc'));
      const actions=$('actions');
      const rune=actions.querySelector('[data-cmd="power"] b');
      const potion=actions.querySelector('[data-cmd="potion"]');
      if(!rune||!potion)html('actions',toolbar());
      else{
        rune.textContent=s.focus;
        potion.querySelector('b').textContent=s.bag.potion;
        potion.disabled=!s.bag.potion;
      }
      // Explicit action labels hide the badge text from accessible names.
      // Keep counts separate so cooldown labels can change independently.
      const cast=actions.querySelector('[data-cmd="power"]');
      const drink=actions.querySelector('[data-cmd="potion"]');
      if(cast)cast.ariaDescription=runeCount();
      if(drink)drink.ariaDescription=s.bag.potion+(s.bag.potion===1?' healing potion':' healing potions');
      gearState=bar;
    }
    updateSaveWarning(saveWarning);
    // Only touch the mounted button when the displayed tenth changes.
    const wait=s.bag.potion?Math.ceil(t.brew*10):0;
    if(wait!==drinkWait)drinkWait=countdown('potion','Drink',wait);
    const castingWait=s.focus&&!g.suppressed?Math.ceil(g.strikeDelay*10):0;
    if(castingWait!==runeWait)runeWait=countdown('power','Rune',castingWait);
    let distantKin;
    const interact=g.revivals.length?null:g.nearby(body=>{distantKin=body;}),check=g.approach();
    const target=g.maulTarget;
    const reachable=target&&!g.suspended(target),inAim=reachable&&target===e;
    // Out-of-range focus can coexist with a flanker inside the maul sweep.
    const flankStrike=b&&reachable&&!g.locked&&(!e||shownReach==='far');
    waitingForMaul=!!(flankStrike&&g.heldStrikeDelay);
    riposteTarget=openingTarget=null;
    const defense=threat&&g.defenseHint(threat);
    shownThreat=threat;shownDefense=defense;
    shownChapelThreat=secondary;shownChapelDefense=secondary&&g.defenseHint(secondary);
    let danger='',nearbyOpening=false;
    if(threat){
      // Keep the notice consistent with the incoming attack warning.
      if(parryNotice)settleParryNotice();
      danger=warningMarkup(threat,defense);
      if(secondary)danger+=warningMarkup(secondary,shownChapelDefense,true);
      // Keep an incoming warning first, without hiding a marked foe's earned opening.
      if(reachable&&target.chapelDuel&&threat.source!==target&&g.canRiposte(target,true)){
        riposteTarget=target;
        danger+='<div class="warn opening">Chapel opponent · Guard open · Counter</div>';
      }
    }else if(reachable){
      if(g.canRiposte(target,true))riposteTarget=target;
      if(riposteTarget||(!target.chapelDuel&&target.recovery>0&&g.canCounter(target,true))){
        if(!riposteTarget)openingTarget=target;
        nearbyOpening=!inAim;
        const sector=Math.round(angle(bearing(p,target)-p.yaw)*4/Math.PI);
        const where=inAim?'':directionArrows[(sector+8)%8]+' Nearby · ';
        const cue=target.chapelDuel?'Guard open · Counter':riposteTarget?'Riposte · Double damage':'Opening · Strike';
        danger='<div class="warn opening">'+where+cue+'</div>';
      }
    }
    // A contextual near miss is not an incoming hit. Keep its warning in the
    // upper HUD, but retain an earned opening on a different reachable foe.
    let contextualOpening='';
    const contextKind=contextualOpeningKind(threat,target,reachable);
    if(contextKind==='riposte'){
      riposteTarget=target;
      contextualOpening='Other foe · Riposte';
    }else if(contextKind==='opening'){
      openingTarget=target;
      contextualOpening='Other foe · Opening';
    }
    const lock=(coarse?'Tap':'Z')+(g.locked?' · Release':' · Track');
    const ward=e?.runeGuard>0
      ?'<span class="ward">½ rune dmg · '+(Math.ceil(e.runeGuard*10)/10).toFixed(1)+'s</span>':'';
    const enemy=e?'<div class="enemy"><h2>'+attr(e.name)+'</h2>'+hpBar(e)+'<div class="numbers"><span>'+e.hp+' / '+e.max+' HP</span>'+ward+'<span> AC '+e.ac+' · '+'<span class="enemy-distance">'+distance.toFixed(1)+' m</span></span></div>'+
      (distance<=g.runeReach||g.locked?'<button data-cmd="lock" aria-pressed="'+!!g.locked+'">'+lock+'</button>':'')+'</div>':'';
    updateEncounter(e,enemy+danger);
    const prompt=(cmd,key,label,text=label,cl='interact')=>button(cmd,'<kbd>'+key+'</kbd>'+text,label,cl);
    // Older cached world scripts know only the combat restriction.
    const guarded=interact&&(g.interactionGuarded?.(interact.act)??
      (b&&interact.act!=='trap'&&interact.act!=='brazier'));
    // Guarded earth has no button, but a turn can put an armed plate
    // under the reticle before the next HUD update.
    promptFloor=g.s.n;
    promptRoom=g.s.ix;
    approachingTarget=!!distantKin;
    lastUseTarget=interact;
    const usable=interact&&!guarded;
    const sealPrompt=usable&&interact.act==='panel';
    const lootPrompt=usable&&(interact.act==='barrel'||interact.act==='chest'||interact.act==='vault');
    const crystal=usable&&interact.act==='stone'&&interact.name!=='Column_Broken';
    const openingStone=crystal&&s.n===1&&(s.ix===0||s.ix===1);
    const directPrompt=openingStone||usable&&(interact.act==='candle'||interact.act==='beam'||
      (s.n===1&&s.ix===1&&interact.act==='remains'));
    const digStep=usable&&interact.act==='dig'&&!check?interact.stage+1:0;
    // A sentry in sight must not hide a usable stair or trap on touch.
    // Keep the full accessible names on the compact pair of buttons.
    const compact=interact?.act==='trap'?'Disarm':interact?.act==='stair'?'Stair':
      check&&usable&&!g.hostile(g.room)?nearbyLabels[interact.act]:null;
    // Keep a refusal while still blocked or when Approach takes the only button.
    if(useNotice&&usable&&(!check||compact))notify('');
    set('prompt',check&&usable&&compact?prompt('use','E',interact.label,compact,
      interact.act==='brazier'?'interact draw-rune':interact.act==='stone'?'interact sound-stone':'interact')+prompt('approach','B',check.name,'Approach'):
      check?prompt('approach','B',check.name):
      usable&&interact.act==='eggs'&&coarse?prompt('use','E',interact.label,interact.label.replace('the golden ','')):
      usable&&interact.act==='rescue'&&g.clearingRock!=null?
        '<span class="interact">Stone '+(g.floor.rescue+1)+'/3 · '+Math.ceil(g.clearingRock)+'s</span>':
      crystal?prompt('use','E',interact.label,interact.label,'interact opening-stone'):
      digStep?prompt('use','E',interact.label+', dig '+digStep+' of 3',interact.label+' · '+digStep+'/3','interact dig'):
      usable&&(interact.act==='hammer'||interact.act==='anvil')?prompt('use','E',interact.label,interact.label,'interact holy-claim'):
      usable&&(interact.act==='tooth'||interact.act==='bronze')?prompt('use','E',interact.label,interact.label,'interact relic'):
      usable&&interact.act==='smash'?prompt('use','E',coarse?'Smash tooth with the Holy Hammer':interact.label,
        coarse?'Smash tooth':interact.label,'interact rite-smash'):
      usable&&b&&coarse&&interact.act==='trap'?prompt('use','E',interact.label,'Disarm','interact disarm'):
      usable&&interact.act==='beam'?prompt('use','E',interact.label,interact.label,'interact beam-knock'):
      usable&&interact.act==='tools'?prompt('use','E',interact.label,interact.label,'interact tool-search'):
      usable&&interact.dormant?prompt('use','E',interact.label,interact.label,'interact awaken'):
      sealPrompt?prompt('use','E',interact.label,interact.label,'interact seal'):
      lootPrompt?prompt('use','E',interact.label,interact.label,'interact loot-search'):
      usable?prompt('use','E',interact.label):'');
    const reticle=$('reticle'),reticleClasses=(e?(inAim?'inrange':'hostile'):usable?'ready':'')+(g.guarding?' guard':'');
    if(reticle.className!==reticleClasses)reticle.className=reticleClasses;
    const cue=fieldCue(target);
    shownField=cue?.label;
    if(cue){
      guideUntil=0;
      set('hint',fieldMarkup(cue));
      return;
    }
    if(b&&t.stun>0){
      set('hint',guardBreakHint());
      return;
    }
    // Poison keeps ticking after pursuit ends, even without a visible enemy.
    if(!b&&poisonHint){
      set('hint',poisonHint+' · '+(coarse?'Menu → Make camp':'T  Make camp'));
      return;
    }
    if(!b&&g.revivals.length){
      guideUntil=0;
      set('hint',kin[g.revivals[0].origin].name+'’s spirit rises');
      return;
    }
    const inspect=!b&&!interact&&!check;
    const spent=inspect&&g.floor.spentBraziers?.[s.ix]===true;
    const searched=inspect&&g.floor.searched.includes(s.ix);
    const glass=inspect&&!distantKin&&g.distantHourglass?.();
    const usedProp=!glass&&(spent||searched)&&g.area.props.find(prop=>
      (spent&&prop.brazier||searched&&prop.name==='Barrel')&&g.canReachProp(prop)&&
      (prop.name!=='Barrel'||!g.lookingOverSupplies?.(prop)));
    const fullRunes=inspect&&!spent&&s.focus===3&&g.brazierInReach?.();
    const supply=inspect&&!distantKin&&!usedProp&&!fullRunes&&g.distantSupply?.();
    const landmark=glass?'hourglass':inspect&&!distantKin&&!usedProp&&!fullRunes&&!supply&&(g.distantBones?.()?'remains':g.distantLandmark?.());
    const distantFire=inspect&&!spent&&!distantKin&&!usedProp&&!supply&&!landmark&&
      Number.isInteger(s.focus)&&s.focus>=0&&s.focus<3&&g.distantBrazier?.();
    const distantCandle=inspect&&!distantKin&&!usedProp&&!fullRunes&&!supply&&!landmark&&!distantFire&&g.distantCandle?.();
    const blocked=landmark&&g.interactionGuarded(landmark)?landmark:guarded&&!check&&interact.act;
    // Turning to another blocked object can change the reason Use is unavailable.
    if(useNotice&&!b){
      const reason=distantKin?'reach':fullRunes?'full':blocked?'guarded':usedProp?.brazier?'spent':
        usedProp||searched&&supply?'searched':
        supply||landmark||distantFire||distantCandle?'reach':null;
      if(reason&&reason!==useNotice)notify('');
    }
    const guardedAltar=blocked==='crown'||blocked==='tooth'||blocked==='ritual'||blocked==='smash';
    const guardedLoot=blocked==='chest'||blocked==='hammer'||blocked==='anvil';
    if(supply||usedProp||landmark||distantFire||distantCandle||guardedLoot||guardedAltar||blocked==='pixie'||blocked==='eggs')approachingTarget=true;
    // A swipe can enter the rune cone and reverse before the next HUD tick.
    // Beyond close acquisition range the displayed unlocked foe is aligned.
    if(b&&!g.locked&&e&&distance>3&&distance<=g.runeReach&&g.runeAligned){
      pitchCue={foe:e,aligned:true,pitch:p.pitch,yaw:p.yaw};
    }
    const lowGuard=p.stamina<g.guardCost('Strike');
    let guardHint=lowGuard?'Release Block to recover stamina':'Guarding';
    let urgentGuard=false;
    if(g.guarding&&threat&&!threat.outsideSwing&&!threat.guardable){
      guardHint='Outside guard · '+defense;
    }else if(g.guarding&&threat?.guardable&&!threat.outsideSwing){
      const cost=g.guardCost(threat.attack);
      urgentGuard=defense==='Parry'||p.stamina<cost;
      if(defense==='Parry')guardHint='Parry ready · Hold Block';
      else if(p.stamina<cost)guardHint='Need '+cost+' stamina to block';
    }
    const shieldHint=shownShield?
      'Shield wall · '+(t.shield<.1?'&lt;0.1':(Math.floor(t.shield*10+1e-8)/10).toFixed(1))+' s'+(t.poison?' · Poisoned':''):'';
    // Defensive hints take priority below, but aim still tracks a pursuer.
    const offTarget=b&&!e&&!target&&!threat?pursuerHint():'';
    if(!pitchCue&&unlockedFoe&&shownReach==='far'&&g.aimOffset){
      pitchCue={foe:unlockedFoe,distant:distantAim(unlockedFoe),pitch:p.pitch,yaw:p.yaw};
    }
    // Close tracking accepts a wider vertical angle than either attack.
    const offset=b&&e&&!target&&!threat&&distance<3&&!g.suspended(e)?g.pitchOffset?.(e,distance):0;
    // Close acquisition can show a hostile reticle above a short foe.
    if(b&&e&&!g.locked&&distance<=3&&!threat&&!g.suspended(e)){
      pitchCue={foe:e,close:true,band:verticalBand(offset),pitch:p.pitch,yaw:p.yaw};
      // A sideways swipe can also leave a melee target between HUD ticks.
      pitchCue.turn=horizontalCue(p,e,distance);
    }
    if(flankStrike&&!threat&&g.freeLookBand){
      pitchCue={foe:target,freeLook:g.freeLookBand(target,dist(p,target)),pitch:p.pitch,yaw:p.yaw};
    }
    if(pitchCue)movedInSight(pitchCue);
    const combatHint=g.guarding?guardHint:shieldHint?shieldHint:
      contextualOpening?contextualOpening:
      nearbyOpening?(coarse?'Tap Strike':'1  Strike'):
      e&&g.pendingStrike?.target===e&&!atRange?'Stay in reach until impact':
      Math.abs(offset)>=.36?(offset>0?'Aim down':'Aim up'):
      e&&g.locked===e&&!atRange&&!target&&(threat||!lowGuard)&&!g.suspended(e)?
        defense||'Tracking · Wait to strike':
      ward&&p.stamina<MacarWorld.strikeCost?'Step back to recover stamina':
      ward&&atRange?'Move closer for a maul hit':
      ward?'Break the ward with a maul hit':
      e?.blessed>0?'Bless · Enemy +1 to hit · '+Math.ceil(e.blessed)+'s':
      lowGuard?'Step back to recover stamina':
      flankStrike&&!threat&&!g.heldStrikeDelay?
        (angle(bearing(p,target)-p.yaw)<0?'↖':'↗')+(coarse?' Tap Strike':' 1  Strike'):
      offTarget?offTarget:
      defense&&(!atRange||!threat.spell||threat.withinDodge)?defense:
      !s.focus?'Land a hit or block to restore a rune':
      distance>g.runeReach?'Move within '+g.runeReach+' m to cast Rune strike':
      atRange&&castingWait?'Rune recovery · '+(castingWait/10).toFixed(1)+' s':
      atRange&&g.locked===e&&g.runeAligned?.(e,distance)===false?'Tracking · Wait to cast':
      atRange&&distance<=3&&e&&!g.locked&&g.runeAligned?.(e,distance)===false?
        (angle(bearing(p,e)-p.yaw)<0?'Turn left':'Turn right'):
      !atRange&&!g.canDodge?'Step clear':
      coarse?(atRange?'Tap Rune to strike at range':'Hold Block · Move and tap Dodge'):
      atRange?'Q  Rune strike   ·   Shift  Sprint':'1  Strike   ·   2  Block   ·   Space  Dodge';
    // Poison owns the text, but the reticle still needs the aim cues above.
    if(b&&poisonHint){
      guideUntil=0;
      set('hint',g.guarding?guardHint+' · Poisoned':shieldHint||poisonHint);
      return;
    }
    const supplyHint=supply&&!searched?'Move closer to search '+supply+(coarse?'\nor use Menu → Search room':' or press F'):'';
    const hintLine=fullRunes?'Runes full · Return here to restore one rune':b?combatHint:
      g.sneak&&g.ambushTarget?(coarse?'Ambush · Tap Strike':'Ambush · Strike now'):
      distantKin?'<span class="kin-approach">Move closer to '+kin.find(k=>k.key===distantKin.act).name+
        (coarse?' · Left thumb to move':' · W to move')+'</span>':
      guardedLoot?'Guarded · Clear the hall first':
      guardedAltar?'Altar guarded · Clear the hall':
      blocked==='rescue'?'Ogress trapped · Clear the hall':
      blocked==='eggs'?'Nest guarded · Clear the hall':
      blocked==='pixie'?'Pixie trapped · Clear the hall':
      blocked==='ore'&&landmark?'Seam guarded · Clear the hall':
      landmark==='beam'?beamHint:
      landmark==='hourglass'?'Move closer to read the hourglass':
      landmark==='ritual'?g.altarPrompt('Move closer to prepare the altar'):
      landmark==='smash'?'Move closer to the prepared altar':
      landmark==='hammer'?'Move closer to claim the Holy Hammer':
      landmark==='remains'?'Move closer to examine the bones':
      landmark==='anvil'?'Move closer to claim the Holy Anvil':
      landmark==='crown'?'Move closer to examine the crown':
      landmark==='tooth'?'Move closer to take the tooth':
      landmark==='chest'?'Move closer to open the chest':
      landmark==='eggs'?'Move closer to take the eggs':
      landmark==='pixie'?'Move closer to free the pixie':
      landmark==='ore'?'Move closer to mine the seam':
      guarded&&!check?'Guarded · Clear the hall first':
      usable&&interact.act==='rescue'&&g.clearingRock!=null?'Keep facing the stones':
      digStep?'':
      usedProp?.brazier?'Both fires share one rune · Already drawn':
      usedProp||searched&&supply?spentHint:
      supply?supplyHint:
      distantFire?'Move closer to restore a rune':
      distantCandle?candleHint:
      // On short phones passive tips can overlap interaction buttons.
      // The stick still signals sneak, and warnings above take precedence.
      (check||lootPrompt||sealPrompt||directPrompt)&&coarse&&globalThis.innerHeight<=380&&globalThis.innerWidth>globalThis.innerHeight?'':
      g.sneak?'Moving quietly':
      // Leave the contact pose clear of passive controls on short landscape screens.
      t.swing>0&&g.swingKind==='maul'&&globalThis.innerHeight<=580&&globalThis.innerWidth>globalThis.innerHeight?'':
      s.steps<9?(coarse?movementTips[0]:'WASD  Move   ·   Click to look   ·   Shift  Sprint   ·   H  Controls'):
      coarse?(s.steps<21?movementTips[1]:s.steps<32?movementTips[2]:''):
      manualLook?'Drag to look   ·   E  Interact   ·   M  Map':s.steps<21?'E  Interact   ·   F  Search   ·   M  Map   ·   H  Controls':'';
    if(b)guideUntil=0;
    // Expiring directions can move Awaken out from under a held finger.
    // Keep an existing guide until release, without reviving a dismissed one.
    if(guideUntil && guideUntil<=g.time && usable && interact.dormant &&
       mouse.promptTap?.button.dataset.cmd==='use' && $('hint').querySelector('.directions'))return;
    // Keep the timer running while a prop prompt or spent barrel needs the space.
    const spentSupply=!distantKin&&(usedProp?.name==='Barrel'||searched&&supply);
    if(guideUntil>g.time&&!spentSupply){
      const propPrompt=crystal||digStep||directPrompt||sealPrompt||lootPrompt||(usable&&interact.act==='tools');
      set('hint',propPrompt?'':guidePrompt(distantKin,usable&&interact.dormant?interact:null,
        distantCandle,landmark==='beam'?beamHint:supplyHint));
      return;
    }
    set('hint',!urgentGuard&&g.kinCue&&g.kinCue.until>g.time?g.kinCue.caption:hintLine);
  }
  const traces=[
    '',
    'Under three pick marks on a miner’s brass tally, you find a name.',
    'A greasy thumbprint hides the price on a goblin receipt. The delivery address is clear.',
    'You tease a charcoal map out of the silk. Only one room is labelled.',
    'An orc sentry scratched the name of his post inside a broken helm.',
    'Silver thread spells out a chamber name on the cuff of a drow glove.',
    'One line survives on the fire-blackened slate of a forge clerk.',
    'A surveyor carved a chamber name deep into a chip of granite.',
    'On a folded map, a single eye watches over a chamber name.',
    'A goldsmith’s ledger names the room where the last chest went.',
    'A pilgrim drew a tiny door beside one name in the temple register.'
  ];
  // The pens and guard posts share names but occupy different columns.
  function mapName(ix){
    const room=g.rooms[ix],matches=g.rooms.filter(r=>r.name===room.name);
    if(matches.length===1)return room.name;
    const west=matches.every(r=>r.x>=room.x),east=matches.every(r=>r.x<=room.x);
    return room.name+' · '+(west?'West':east?'East':'Central');
  }
  function routeHint(ix,path){
    if(ix==null||ix===g.s.ix)return '';
    path??=MacarWorld.roomRoute(g.rooms,g.s.ix,ix);
    if(!path)return '';
    const direction=cardinal[g.rooms[g.s.ix].exits.indexOf(path[1])].toLowerCase();
    const count=path.length-1;
    return count+(count===1?' passage':' passages')+' away · Take the '+direction+' exit';
  }
  function trailClue({ix,wall,open,reader,kind,pillar},candle=false){
    const leave=simple('close',coarse?'Leave':'Leave · E');
    if(kind==='traded')return '<p>The sand lies still. Noz has the bronze tooth. The stone jaws in the Hourglass Vault are empty.</p>'+leave;
    if(ix===null&&pillar)return '<p>Only the echo returns. You’ve searched every supply cache on this floor.</p>'+leave;
    if(ix===null&&kind)return '<p>The last note fades. No ore, buried caches or unsearched supplies remain on this floor.</p>'+leave;
    if(ix===null&&candle)return '<p>The flames burn steady. Every brazier on this floor has given up its rune.</p>'+leave;
    if(ix===null)return '<p>Dust falls through your fingers. You’ve emptied every vault on this floor.</p>'+leave;
    const here=ix===g.s.ix,pinned=g.floor.pin===ix;
    // A compass pin can reveal a destination before the party has seen its patrol.
    const known=here||g.floor.visited.includes(ix);
    const act=candle||kind==='supplies'?null:kind||(open?'vault':'panel');
    const guarded=known&&act&&g.interactionGuarded?.(act,ix);
    const warning=here?'Clear the hall first.':'When you arrive, clear the hall first.';
    // In the named room, match the next Use prompt instead of sending players back to the map.
    const mound=here&&kind==='dig'&&!guarded&&g.items.find(item=>item.ix===ix&&item.act==='dig');
    const name=attr(mapName(ix));
    const hint=kind==='bronze'?'Pry the bronze tooth from the stone jaws. Noz pays 50 gold for it.':
      kind==='noz'?'Find Noz at camp and sell him the bronze tooth for 50 gold.':
      kind==='ore'?'Look for starmetal in the south wall. Choose “Mine the seam” to free it.':
      mound?'<span class="dig-hint">The mound of loose earth'+localBearing(mound)+'<br>Step '+(mound.stage+1)+'/3 · '+attr(mound.label)+'</span>':
      kind==='dig'?'Find the mound of loose earth and dig until the cache breaks open.':
      kind==='supplies'?(g.world.areas[ix].tools?'Search the tools by the east wall.':'Search the barrels for supplies.'):
      candle?'Draw one rune from either brazier when you have room. The two flames share a charge.':
      open?'The passage in the '+wall+' wall is open. The chest is still inside.':
      reader==='Pordum'?'Pordum traces a mason’s mark. “Hollow stone. Try the '+wall+' wall.”':
      reader==='Fendur'?'Fendur grins. “See that little notch? Push the blue seal on the '+wall+' wall.”':
      g.floor.searched.includes(ix)?'You felt a draught at the '+wall+' wall. Press the blue seal there.':
      'Look for a blue seal. Search the room for a draught to find the right wall.';
    const mark=here&&kind==='supplies'?simple('stoneSearch','Search this room',ix,'primary'):
      here||pinned?'':simple('pin',g.floor.pin!=null?'Replace compass marker':'Mark on compass',ix,'primary');
    const directions=routeHint(ix);
    const route=directions?'<p class="sub">'+directions+'</p>':'';
    const clue=kind==='bronze'?'A line etched in the glass reads, “North through the arch, a tooth no curse can claim.”':
      kind==='noz'?'Beneath the outline of a tooth, a merchant has scratched his name and price.':
      pillar?'You tap the broken pillar. A faint rattle answers through the stone.':
      kind==='ore'?'A high, clear note rings back from a vein of starmetal.':
      kind==='dig'?'The stone answers with a hollow knock from beneath the floor.':
      kind==='supplies'?'Something rattles in answer. A store of supplies, perhaps.':
      candle?(here?'The wicks bend toward the braziers in this hall.':'The flames lean as one. A rune still burns nearby.'):traces[g.s.n];
    return '<p>'+clue+'</p><h2>'+name+'</h2>'+route+'<p>'+(guarded?'<strong>'+warning+'</strong> ':'')+hint+'</p>'+
      (here?'<small>You’re here</small>':pinned?'<small>Already marked</small>':'')+
      '<div class="choices">'+mark+leave+'</div>';
  }
  function mapVisible(area,visited){
    return area.ix===g.s.ix||area.ix===g.floor.pin||visited(area.ix)||area.exits.some(visited);
  }
  // At a passage midpoint the arrow can reach both columns. Each label
  // spans 46% of a cell on either side, plus 15% clearance for the turn.
  const nearPlayerColumn=x=>Math.abs(x-g.p.x)<=.61*stride;
  function offersPin(ix){
    if(!Number.isInteger(ix)||!g.world.areas[ix])return false;
    if(panel==='map')return mapVisible(g.world.areas[ix],id=>id>=0&&g.floor.visited.includes(id));
    if(panel==='journal')return ix===g.s.ix&&g.floor.pin!=null;
    if(panel==='pack')return !g.s.combat&&ix!==g.s.ix&&ix!==g.floor.pin&&ix===knownBuyer()?.ix;
    return (panel==='candle'||panel==='remains'||panel==='stone')&&ix===detail?.ix&&ix!==g.s.ix&&ix!==g.floor.pin;
  }
  function draughtWall(area){
    const {floor}=g;
    return area.secret&&floor.searched.includes(area.ix)&&!floor.open[area.ix]
      ?cardinal[area.secret.d]+' wall':'';
  }
  // A surveyed room offers one shared search, even with several barrels.
  // The compass may know an unvisited room. Its contents are still hidden.
  function supplySite(area){
    if(!area||!g.floor.visited.includes(area.ix)||g.floor.searched.includes(area.ix))return '';
    if(area.tools)return 'Tools';
    const count=area.props.filter(prop=>prop.name==='Barrel').length;
    return count>1?'Barrels':count?'Barrel':'';
  }
  // The room pin clears on entry. Show the remaining distance from the party.
  function localBearing(item){
    if(item.ix!==g.s.ix)return '';
    // Decimal room coordinates can put an exact metre just above the boundary.
    const direction=bearing(g.p,item),metres=Math.ceil(dist(g.p,item)-1e-9);
    if(!metres)return ' · Here';
    return ' · '+metres+' m '+headings[sectorOf(direction)]+' · '+turns[sectorOf(direction-g.p.yaw)];
  }
  function remoteVault(area){
    const {floor}=g;
    return area?.secret&&area.ix!==g.s.ix&&floor.visited.includes(area.ix)&&
      floor.open[area.ix]&&!floor.vaults[area.ix];
  }
  // Use the landmarks currently in the world, including the two substitute
  // return lifts on the final floor. A compass clue alone is not discovery.
  function surveyedRoute(area){
    if(!area||!g.floor.visited.includes(area.ix))return '';
    for(const item of g.items){
      if(item.ix!==area.ix)continue;
      switch(item.act){
        case 'return':{
          const lift=area.ix===0?'Arrival lift':'Return lift';
          const blocked=item.ix===g.s.ix&&g.interactionGuarded('return');
          return lift+localBearing(item)+(blocked?
            fleeingPatrol()?' · Lose your pursuers first':' · Clear the hall first':'');
        }
        case 'door':{
          const prefix=mapName(area.ix)==='The Ruby Door'?'':'Ruby Door · ';
          return prefix+(g.floor.foes[area.ix]?.some(m=>m.guard&&m.hp>0)?
            'Defeat the guard':'Touch the ruby'+localBearing(item));
        }
        case 'lever':return 'Throw lever'+localBearing(item);
        case 'lift':return 'Ruby lift · Descend'+localBearing(item);
        case 'stair':return (g.stair?'Stair · Descend':'Stair sealed · '+g.stairRequirement)+localBearing(item);
      }
    }
    return '';
  }
  // The optional trade tooth only gets a bearing after reading the king’s clue this session.
  const bronzeClues=new WeakSet(),candleTrails=new WeakMap(),digClues=new WeakMap();
  const rewardNames=new Map([['chest','Chest'],['ore','Seam'],['tooth','Altar'],['bronze','Bronze tooth'],['hammer','Relic'],['anvil','Relic']]);
  function defenders(ix){
    return g.floor.foes[ix]?.some(m=>m.hp>0)??g.hostile(g.rooms[ix]);
  }
  function fleeingPatrol(){
    const {s}=g;
    return s.combat&&!defenders(s.ix)&&!g.hostile(g.room)&&
      g.mobs.some(m=>m.hp>0&&m.mode==='chase'&&m.ix!==s.ix);
  }
  function draughtLine(wall){
    const seal=g.items.find(item=>item.ix===g.s.ix&&item.act==='panel');
    const guarded=g.interactionGuarded('panel');
    const hint=guarded?(fleeingPatrol()?'Lose your pursuers first':'Clear the hall first'):
      seal?'Blue seal'+localBearing(seal):'Look for a blue seal';
    return line('Draught · '+wall,hint);
  }
  // The mound is independent of the room's supply search. Only a started
  // dig leaves a trail when the party moves to another room.
  function mappedDig(){
    const {s,floor}=g;
    return g.items.find(item=>item.act==='dig'&&floor.visited.includes(item.ix)&&
      (item.stage>0||item.ix===s.ix&&digClues.get(floor)===item.ix));
  }
  function digEntry(warning){
    const dig=mappedDig();
    if(!dig)return '';
    const {ix,stage}=dig;
    const name=mapName(ix),progress=stage+'/3';
    const local=ix===g.s.ix;
    const hint=local&&g.interactionGuarded('dig')?'Dig '+progress+' · '+warning:dig.label+' · '+progress;
    const note='<p class="sub">'+attr(name+' · '+hint)+localBearing(dig)+'</p>';
    if(local)return note;
    const marked=g.floor.pin===ix;
    const route=marked?'':routeHint(ix);
    const label=(marked?'Remove compass marker · ':'Mark ')+name+
      (route?' · '+route:'')+(defenders(ix)?' · Enemies present':'');
    return note+button('mapDigPin',attr(label),label,'choice',searchRoomId(ix));
  }
  function mapView(){
    const {s,p,world,floor}=g;
    const locate=v=>100*(v/stride+.5),visited=new Set(floor.visited),here=v=>v>=0&&visited.has(v);
    function exitLabel(room){
      // Use the reverse passage from a known room without naming the destination.
      const current=room.exits.indexOf(s.ix);
      const side=current>=0?current:room.exits.findIndex(ix=>ix>=0&&here(ix));
      if(side<0)return 'unexplored room';
      return 'unexplored room · '+cardinal[(side+2)%4]+' of '+mapName(room.exits[side]);
    }
    const visible=world.areas.filter(a=>mapVisible(a,here));
    // Keep the same coordinate frame for the map, player and clickable labels.
    const xs=visible.map(a=>locate(a.x)),ys=visible.map(a=>locate(a.y));
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const rows=Math.max(2.5,1+(bottom-top)/100);
    const cols=Math.max(2.5,rows*.8,1+(right-left)/100);
    // Allow dense surveys to scroll vertically before room labels crowd each other.
    const atlasWidth='min(100%,max('+6.5*cols+'em,'+Math.round(47*cols/rows)+'vh))';
    const x0=(left+right-cols*100)/2,y0=(top+bottom-rows*100)/2;
    // Shift the whole column together so the player and neighbouring labels stay clear.
    // Percentage margins scale with atlas width, just like the cells.
    const above=p.y>g.area.y;
    const columnStyle='margin-top:'+(above?-15:15)/cols+'%;transform:translate(-50%,'+(above?'-100%':'0')+');';
    let halls='',rooms='',labels='',choices='',wallHere='',hasDraught=false;
    let explored=0;
    const supplies=[],routes=[],vaults=[];
    // The live altar exposes a tooth only after any crown choice.
    const reward=here(s.ix)&&g.items.find(item=>item.ix===s.ix&&rewardNames.has(item.act)&&
      (item.act!=='bronze'||bronzeClues.has(floor)));
    const fleeing=fleeingPatrol();
    const warning=fleeing?'Lose your pursuers first':'Clear the hall first';
    let rewardNote='';
    if(reward){
      const guarded=g.interactionGuarded(reward.act,reward.ix);
      rewardNote=fleeing?rewardNames.get(reward.act)+' · '+warning:
        guarded?rewardNames.get(reward.act)+' guarded · Clear the hall':
        attr(reward.label)+localBearing(reward);
    }
    for(const a of visible){
      const r=g.rooms[a.ix],x=locate(a.x),y=locate(a.y),known=here(a.ix);
      if(known)explored++;
      if(known)for(const j of a.exits){
        const b=world.areas[j];if(!b)continue;
        halls+='<path d="M'+x+' '+y+' L'+locate(b.x)+' '+locate(b.y)+'" stroke="'+(here(j)?'#79603c':'#41372b')+'" stroke-width="17"/>';
      }
      const d=a.size*100/stride;
      rooms+='<rect x="'+(x-d)+'" y="'+(y-d)+'" width="'+2*d+'" height="'+2*d+'" rx="2" stroke="'+(known?'#c09159':'#635749')+'" fill="'+(known?'#49372b':'#211f20')+'"/>';
      if(known){
        for(const post of a.posts)rooms+='<rect x="'+(locate(post.x)-3)+'" y="'+(locate(post.y)-3)+'" width="6" height="6" fill="#130f0c"/>';
        if(a.secret&&floor.open[a.ix])rooms+='<circle cx="'+locate(a.secret.x)+'" cy="'+locate(a.secret.y)+'" r="5" fill="#62e7ce"/>';
      }
      const guided=a.ix===g.guide?.ix;
      const danger=known&&defenders(a.ix);
      const marker=(guided?'◆ ':'')+(danger?'⚠ ':'');
      const name=known||guided?mapName(a.ix):'?';
      // A room search reveals the wall, never the vault contents.
      const wall=known&&draughtWall(a);
      if(wall){
        hasDraught=true;
        if(a.ix===s.ix)wallHere=wall;
      }
      const arrow=wall?'\u00a0'+['↑','→','↓','←'][a.secret.d]:'';
      const offset=nearPlayerColumn(a.x)?columnStyle:'';
      const action=a.ix===s.ix?'Track quest · ':a.ix===floor.pin?'Remove compass marker · ':'Mark ';
      const description=action+(name==='?'?exitLabel(r):name)+
        (wall?' · '+wall:'')+(danger?' · Enemies present':'');
      if(remoteVault(a)){
        const path=routeHint(a.ix);
        const label=action+name+' · Open vault'+(path?' · '+path:'')+(danger?' · Enemies present':'');
        vaults.push(button('mapVaultPin',attr(label),label,'choice',searchRoomId(a.ix)));
      }
      const route=known&&surveyedRoute(a);
      if(route){
        if(a.ix===s.ix)routes.unshift(line('Here · '+attr(name),attr(route)));
        else{
          const escape=routeHint(a.ix);
          const label=action+name+' · '+route+(escape?' · '+escape:'')+(danger?' · Enemies present':'');
          routes.push(button('mapRoutePin',attr(label),label,'choice',searchRoomId(a.ix)));
        }
      }
      const site=known&&supplySite(a);
      if(site){
        const id=searchRoomId(a.ix);
        const offer=(cmd,label)=>button(cmd,attr(label),label,'choice',id);
        if(a.ix!==s.ix){
          const path=MacarWorld.roomRoute(g.rooms,s.ix,a.ix);
          const hops=path?path.length-1:Infinity;
          const distance=path?' · '+(s.combat?routeHint(a.ix,path):hops+(hops===1?' passage':' passages')):'';
          supplies.push({hops,html:offer('mapSupplyPin',description+' · '+site+distance)});
        }else{
          // The compass pin clears on entry. Point to the nearest barrel or tool pile
          // while keeping one search for the entire room.
          const target=a.tools||a.props.filter(o=>o.name==='Barrel').reduce((near,o)=>
            dist(p,o)<dist(p,near)?o:near);
          const label=site+' · '+name+localBearing({...target,ix:a.ix});
          const html=s.combat?line('Here · '+attr(label),'Lose your pursuers first.'):
            offer('mapSearch','Search here · '+label+(danger?' · Enemies present':''));
          supplies.push({hops:0,html});
        }
      }
      if(coarse)choices+=button('pin',attr(description),description,'choice',a.ix);
      labels+=button('pin',marker+name+arrow,description,'maplabel'+(a.ix===s.ix?' current':''),a.ix)
        .replace('<button ','<button style="top:'+(y-y0)/rows+'%;left:'+(x-x0)/cols+'%;width:'+92/cols+'%;'+offset+'" ');
    }
    const vault=here(s.ix)&&g.items.find(item=>item.ix===s.ix&&item.act==='vault');
    // The room pin clears on entry. Keep the candle's last clue local to this floor.
    let fire;
    if(candleTrails.get(floor)===s.ix&&s.focus<3&&floor.spentBraziers?.[s.ix]!==true){
      for(const prop of g.area.props){
        if(prop.brazier&&(!fire||dist(p,prop)<dist(p,fire)))fire=prop;
      }
    }
    const directions=routeHint(floor.pin);
    const player='<path class="player" transform="translate('+locate(p.x)+' '+locate(p.y)+') rotate('+p.yaw*180/Math.PI+')" d="M0 -12 L8 8 L0 4 L-8 8Z" stroke="#002224" stroke-width="2" fill="#7cfff3"/>';
    return '<p class="sub">'+cardinal[s.dir]+' &nbsp; · &nbsp; '+explored+' / '+g.rooms.length+' explored &nbsp; · &nbsp; '+s.steps+' paces</p>'+
      (fire?'<p class="sub">Brazier'+localBearing({...fire,ix:s.ix})+' · One shared rune</p>':'')+
      (rewardNote?'<p class="sub">'+rewardNote+'</p>':'')+
      (directions?line('◆ '+attr(mapName(floor.pin)),directions):'')+
      digEntry(warning)+
      (vault?'<p class="sub">'+attr(g.interactionGuarded('vault')?'Vault · '+warning:vault.label)+localBearing(vault)+'</p>':'')+
      (wallHere?draughtLine(wallHere):
        hasDraught?'<p class="sub">Arrows beside room names point to walls where you felt a draught.</p>':'')+
      '<div class="atlas" style="aspect-ratio:'+cols+'/'+rows+';width:'+atlasWidth+'"><svg viewBox="'+x0+' '+y0+' '+100*cols+' '+100*rows+'">'+halls+rooms+player+'</svg>'+labels+'</div>'+
      (vaults.length?'<details class="vaults"><summary class="choice">Unclaimed vaults · '+vaults.length+'</summary>'+
        vaults.join('')+'</details>':'')+
      (routes.length?'<details class="routes"><summary class="choice">Lifts and stairs · '+routes.length+'</summary>'+
        routes.join('')+'</details>':'')+
      (supplies.length?'<details class="supplies"><summary class="choice">Unsearched supplies · '+supplies.length+'</summary>'+
        '<p class="sub">One search per room.'+(s.combat?'':' Mark a room to follow the compass.')+'</p>'+
        supplies.sort((a,b)=>a.hops-b.hops).map(row=>row.html).join('')+'</details>':'')+
      (coarse?'<details class="destinations"><summary class="choice">Choose from room list</summary>'+choices+'</details>':'')+
      (s.combat?'<p class="sub">Compass hidden in combat. Mark a room and reopen the map for directions.</p>':
        floor.pin!=null?'<p class="sub">Select the marked room or your room to track the quest again.</p>':
        '<p class="sub">Choose a room to mark it on the compass. Select your room to track the quest again.</p>');
  }

  let mapStartScroll=0,mapFocusScroll=null;
  modal.addEventListener('focusin',()=>{
    mapFocusScroll=panel==='map'?modal.scrollTop:null;
  });
  // Closing a long list can clamp scrollTop without any reader input.
  modal.addEventListener('toggle',e=>{
    if(panel==='map'&&e.target.matches('details:not([open])')&&
       document.activeElement?.parentElement===e.target&&mapFocusScroll!==null)
      mapFocusScroll=Math.min(mapFocusScroll,modal.scrollHeight-modal.clientHeight);
  },true);
  function locatePlayer(opening){
    const room=modal.querySelector('.maplabel.current');
    if(!room)return;
    const reading=!opening&&(Math.abs(modal.scrollTop-mapStartScroll)>1||
      modal.querySelector('details[open]')||(modal.contains(document.activeElement)&&
      document.activeElement!==modal&&!document.activeElement.matches('.dismiss')));
    const player=modal.querySelector('.atlas .player');
    // Text enlargement can wrap a room name beyond its grid cell. Measure
    // the actual buttons because mobile text scaling need not resize em units.
    const labels=Array.from(modal.querySelectorAll('.maplabel'));
    const atlas=room.parentElement,rows=player.ownerSVGElement.viewBox.baseVal.height/100;
    const pitch=Math.max(...labels.map(label=>label.offsetHeight))+3;
    player.ownerSVGElement.setAttribute('preserveAspectRatio','none');
    atlas.style.minHeight=rows*pitch+'px';
    atlas.style.marginBlock='max(38px,3em,'+Math.ceil(pitch*.65)+'px)';
    // A wrapped label can reach back into this room. Move the entire run
    // beyond the arrow together so the next two labels cannot collide.
    const south=g.p.y>g.area.y,marker=player.getBoundingClientRect();
    const beyond=labels.filter(button=>{
      const area=g.world.areas[button.dataset.arg];
      return nearPlayerColumn(area.x)&&(south?area.y>g.area.y:area.y<g.area.y);
    });
    if(beyond.some(button=>{
      const box=button.getBoundingClientRect();
      return box.top<marker.bottom&&box.bottom>marker.top;
    }))for(const button of beyond){
      button.style.marginTop='0';
      button.style.transform='translate(-50%,'+(south?'0':'-100%')+')';
    }
    // Tab scrolls the control into view before focusin. If the reader has
    // scrolled since then, leave their chosen position alone on rotation.
    if(reading){
      if(mapFocusScroll===null||Math.abs(modal.scrollTop-mapFocusScroll)>1)return;
      const focus=modal.querySelector('button:focus-visible:not(.dismiss),summary:focus-visible');
      if(!focus)return;
      const box=focus.getBoundingClientRect(),start=modal.getBoundingClientRect().top+modal.clientTop;
      const edge=modal.classList.contains('locate')?Math.max(start,modal.querySelector('h1').getBoundingClientRect().bottom):start;
      const end=start+modal.clientHeight,pad=box.height+12<=end-edge?6:0;
      if(box.top<edge+pad)modal.scrollTop+=box.top-edge-pad;
      else if(box.bottom>end-pad&&box.height<=end-edge)modal.scrollTop+=box.bottom-end+pad;
      mapFocusScroll=modal.scrollTop;
      return;
    }
    if(!opening){
      modal.classList.remove('locate');
      modal.scrollTop=0;
    }
    mapStartScroll=modal.scrollTop;
    // Keep the full survey heading when the player and the room name already fit.
    const top=modal.getBoundingClientRect().top+modal.clientTop,bottom=top+modal.clientHeight;
    if(room.getBoundingClientRect().bottom<=bottom&&player.getBoundingClientRect().bottom<=bottom)return;
    modal.classList.add('locate');
    // Near an exit the arrow can be almost a cell away from its label.
    // Centre both below the sticky heading, leaving keyboard focus on Close.
    const label=room.getBoundingClientRect(),arrow=player.getBoundingClientRect();
    const middle=(Math.min(label.top,arrow.top)+Math.max(label.bottom,arrow.bottom))/2;
    modal.scrollTop=middle-(top+bottom+modal.querySelector('h1').offsetHeight)/2;
    mapStartScroll=modal.scrollTop;
  }

  function aimedRune(){
    return g.runeTarget?g.runeTarget():g.aim(g.runeReach,.35);
  }
  function airborneRuneTarget(){
    const target=g.galleryStrike&&aimedRune();
    return target&&g.suspended(target);
  }
  function trackingRestriction(){
    const foe=g.locked;
    if(!foe||foe.hp<=0)return '';
    const distance=dist(g.p,foe);
    if(distance>g.runeReach)return 'Move within '+g.runeReach+' m of the tracked enemy to cast an offensive rune.';
    if(g.runeAligned?.(foe,distance)===false)return 'Resume play to finish tracking before casting an offensive rune.';
    return '';
  }
  function runeAvailable(i){
    const p=g.s.party[i];
    return p?.up&&p.hp>0&&g.s.focus>0&&!g.suppressed&&!g.strikeDelay&&!(i<3&&(trackingRestriction()||airborneRuneTarget()));
  }
  function gazeNote(){
    return g.suppressed?'<p class="sub">The Eye blocks runes and magic gear bonuses. Resume play, then leave its gaze or wait for a blink.</p>':'';
  }
  const recoveryTime=seconds=>(Math.ceil(seconds*10)/10).toFixed(1)+' s of play remaining';
  function runeRecoveryAction(){
    const delay=g.strikeDelay;
    if(g.timers.stun===delay)return 'recover from the stun';
    return g.timers.evade===delay?'finish dodging':'finish your attack';
  }
  function runeNote(explainFocus=true){
    const recharge=explainFocus&&!g.s.focus?'<p class="sub">Hit or block to recover a rune.</p>':'';
    return recharge+runeRestriction();
  }
  function runeRestriction(){
    const tracking=!g.strikeDelay&&!g.suppressed&&trackingRestriction();
    if(tracking)return '<p class="sub">'+tracking+'</p>';
    if(!g.strikeDelay&&airborneRuneTarget())
      return '<p class="sub">Wait for the Matron to land or aim at another foe before casting an offensive rune.</p>';
    if(!g.strikeDelay)return gazeNote();
    const action=runeRecoveryAction();
    return '<p class="sub">Resume play to '+action+' before casting a rune. '+recoveryTime(g.strikeDelay)+'.</p>'+gazeNote();
  }
  function powerInfo(i){
    return i===4&&!g.needsHealing?'Company at full health. '+kin[i].info:kin[i].info;
  }
  function dispersedHelp(){
    if(runeAvailable(4))return 'Cast Stone prayer to revive.';
    const cleric=g.s.party[4];
    if(cleric.up&&cleric.hp>0)return g.s.focus?
      'Revive with Stone prayer when runes are available.':'Recover a rune for Stone prayer.';
    return g.s.combat?'Leave combat and make camp to revive.':'Make camp to revive.';
  }
  function powers(){
    return (runeNote()||'<p class="sub">Spend one rune per ability. Hit or block to recover a rune.</p>')+kin.map((k,i)=>{
      const p=g.s.party[i];
      if(!p.up)return '';
      const shortcut=coarse?'':'<kbd>'+(i+1)+'</kbd>';
      const help=i&&p.hp===0?'Dispersed · '+dispersedHelp():'';
      return button('power',shortcut+pic('face'+i)+'<span><b>'+k.name+' · '+k.power+'</b>'+(help||powerInfo(i))+'</span>',help?k.power+' · '+help:k.power,'row',i,!runeAvailable(i));
    }).join('');
  }
  function talents(){
    const t=g.s.talents;
    const rows=[['might','Hammer lore','+1 to attack rolls and melee damage','hammer'],
      ['vigor','Iron lungs','+6 max HP and faster stamina recovery','shield'],
      ['lore','Rune carving','+2 damage to each target of an offensive rune','crystal']];
    const points=g.points,locked=!!g.s.combat;
    const note=locked&&points?'<p class="sub">Train after combat.</p>':'';
    return '<h3>Talents · '+points+' available</h3>'+note+rows.map(([id,name,desc,art])=>{
      const rank=name+' · '+t[id]+'/3';
      const action=t[id]===3?'Mastered':points&&!locked?'Train':'';
      return button('train',pic(art)+'<span><b>'+rank+'</b>'+desc+'</span><strong>'+action+'</strong>',
        rank+' · '+desc,'row',id,!points||t[id]===3||locked);
    }).join('');
  }
  function guideChoice(i){
    const {party,combat,scout}=g.s;
    if(!i||!party[i]?.up||party[i].hp<=0)return null;
    if(combat&&scout!==0)return null;
    return scout===i?0:i;
  }
  function sheet(i){
    const k=kin[i],s=g.s,p=s.party[i];
    const stats=['Str','Dex','Con','Int','Wis','Cha'].map((v,n)=>'<span>'+v+'<b>'+(!i&&!n?'18/76':p.stats[n])+'</b></span>').join('');
    const guide=guideChoice(i);
    const dispersed=i>0&&p.up&&p.hp===0;
    const prayerKnown=dispersed&&s.party[4].up&&s.party[4].hp>0;
    const revive=dispersed&&runeAvailable(4);
    const prayerHint=prayerKnown&&!revive?
      (!s.focus?'Hit or block to recover a rune for Stone prayer. ':'Stone prayer is temporarily blocked. '):'';
    const status=!p.up?'Buried in the Deep Seam':p.hp? p.hp+' / '+p.max+' HP':
      revive?'Talpor can call this spirit back and heal the company.':
      s.combat?'Leave combat and rest at camp to call this spirit back.':'Rest at camp to call this spirit back.';
    const model='<figure class="turntable" hidden><canvas width="544" height="544" aria-label="'+k.name+' miniature"></canvas>'+
      '<label>Rotate <input type="range" min="-180" max="180" step="3" value="0" aria-label="Rotate '+k.name+'"></label></figure>';
    return (s.combat||prayerKnown?runeNote(!prayerKnown):gazeNote())+'<div class="sheet">'+model+pic(k.key)+'<div><h3>'+k.job+' · Level '+s.lv+'</h3><p>'+prayerHint+status+'</p>'+line('Armor class',g.ac(i))+line('Damage',i?'1d6 + 1':'1d8 + '+(4+g.bonus))+
      '<h3>'+k.power+'</h3><p>'+powerInfo(i)+'</p></div></div><div class="stats">'+stats+'</div>'+(!i?talents():'')+
      (guide!==null&&!s.combat?simple('guide',guide===0?'Walk alone':'Let '+k.name+' lead',guide):'')+
      (revive?simple('power','Cast Stone prayer · 1 rune',4,'primary'):
        s.combat?simple('power',k.power,i,'primary',!runeAvailable(i)):'')+
      (s.combat&&guide!==null?simple('guide','Call the company back · '+k.name+' leads after combat',guide):'')+
      (dispersed&&!s.combat?simple('camp','Make camp'):'')+
      (s.combat?'':simple('pack','View pack'));
  }
  function pack(){
    const s=g.s,b=s.bag,waiting=g.timers.brew>0;
    const missing=s.party[0].max-s.party[0].hp;
    const drinkButton=type=>{
      const {count,sides,bonus}=g.drinkFormula(type);
      const low=Math.min(missing,count+bonus),high=Math.min(missing,count*sides+bonus);
      const amount=low===high?low:low+'–'+high;
      const shortcut=type==='potion'&&!coarse?' [4]':'';
      const label='Drink '+type+shortcut+(missing&&b[type]?' · +'+amount+' HP':'')+' · '+b[type]+' in pack';
      return simple(type,label,'pack','',!canDrinkFromPack(type));
    };
    const urgent=s.combat&&fatalPoison(g.timers.poison,s.party[0].hp);
    let aleWarning='';
    if(urgent&&canDrinkFromPack('ale')){
      const {count,bonus}=g.drinkFormula('ale');
      if(fatalPoison(g.timers.poison,s.party[0].hp+Math.min(missing,count+bonus)))aleWarning='. Ale may heal too little.';
    }
    const cooldown=waiting?'Resume play before drinking again. '+recoveryTime(g.timers.brew)+'.':'';
    const drinks='<div class="choices">'+drinkButton('ale')+drinkButton('potion')+'</div>';
    return (urgent?'<p class="warn" id="pack-poison">Poison can be fatal when combat resumes. '+s.party[0].hp+' HP left · '+2*Math.ceil(g.timers.poison/2)+' HP at risk'+aleWarning+(waiting?'. '+cooldown:'')+'</p>'+drinks:'')+
      '<div class="resources">'+badge('coins',b.gp+' gold')+badge('potion',b.potion+(b.potion===1?' potion':' potions'))+badge('ale',b.ale+' ale')+badge('tooth',g.carriedTeeth===1?'1 electrum tooth':g.carriedTeeth+' electrum teeth')+'</div>'+
      '<h3>Equipment</h3>'+gazeNote()+s.gear.map(id=>{
        const [name,art,desc]=gear[id],wear=id===s.weapon||id===s.armor;
        const action=wear?'Equipped':'Equip';
        let detail=desc;
        if(!wear&&!s.combat&&!g.suppressed){
          const {slot,current,delta}=g.gearFit(id);
          const change=(delta>0?'+':'−')+Math.abs(delta)+(slot==='weapon'?' to hit and damage':' AC');
          if(delta)detail=(!gear[current][3]?'':desc+' · ')+change+' vs worn';
        }
        return button('equip',pic(art)+'<span><b>'+name+'</b>'+detail+'</span><strong>'+action+'</strong>',
          name+' · '+detail+' · '+action,'row',id,wear||!!s.combat);
      }).join('')+(waiting&&!urgent?'<p class="sub">'+cooldown+'</p>':'')+
      (urgent?'':drinks)+
      line('Rations',b.rations)+(s.combat?'':'<div class="choices">'+
        simple('camp','Make camp','pack')+simple('forge','Field crafting')+'</div>')+
      line('Holy Anvil',s.flags.set?'On the altar':s.found.includes('holy_anvil')?'Carried':'Unclaimed')+
      (s.flags.crownChoice?line('Bone Crown',s.flags.crownChoice==='wear'?'Worn':'Shattered'):'')+
      bronzeTrade()+(s.flags.dust?line('Pixie dust',!s.combat?'First failed attack roll each fight':s.combat.dust?'Reroll ready':'Spent this fight'):'');
  }
  function knownBuyer(){
    if(g.s.flags.bronze)return g.items.find(o=>o.act==='noz'&&g.floor.visited.includes(o.ix));
  }
  function bronzeTrade(){
    const {s,floor}=g;
    if(!s.flags.bronze)return '';
    const title=line('Bronze tooth','Trade with Noz · 50 gold');
    const note=text=>title+'<p class="sub">'+attr(text)+'</p>';
    if(s.n!==2)return note(s.n===1?'Descend to Floor II.':
      Object.hasOwn(s.floors,2)?'Take the arrival lift to Floor II.':'Find Noz on Floor II.');
    const buyer=knownBuyer();
    // A clue or compass pin alone does not reveal an unexplored merchant.
    if(!buyer)return note('Read the king’s hourglass for directions.');
    if(buyer.ix===s.ix)return note(g.interactionGuarded('noz')?
      (fleeingPatrol()?'Lose your pursuers first.':'Clear the hall first.'):buyer.label+localBearing(buyer));
    const pinned=floor.pin===buyer.ix;
    const route=note((pinned?'Camp marked':'Camp')+' · '+routeHint(buyer.ix));
    if(pinned||s.combat)return route;
    return route+simple('pin',floor.pin==null?'Mark Camp':'Replace compass marker · Camp',buyer.ix);
  }
  function ringChoiceOpen(){
    return (panel==='journal'||panel==='speech'&&detail?.brother===1)&&g.canChooseRing;
  }
  function canDrinkFromPack(type){
    const hero=g.s.party[0];
    return g.timers.brew<=0&&hero.hp<hero.max&&g.s.bag[type]>0;
  }
  function keepsake(){
    if(g.ring)return line('Mam’s ring',(g.s.flags.ring==='kin'?'Pordum':'Macar')+' wears it · '+g.ring.effect+(g.eyeGaze?.open?' · Inactive inside the gaze':''));
    if(!g.canChooseRing)return '';
    return '<h3>Mam’s ring</h3><p class="sub">This choice lasts for the rest of the expedition.</p>'+Object.entries(ring).map(([id,r],i)=>
      button('ring','<kbd>'+(i+1)+'</kbd><span><b>'+r.label+'</b>'+r.effect+'</span>',r.label+' · '+r.effect,'row vow',id)
    ).join('');
  }
  function journalRoutes(){
    const s=g.s,f=g.floor;
    const lifts=(s.n>1?line('Arrival lift','Choose any visited floor'):'')+
      line('Ruby lift',f.lever?'Ready':f.guard?'Throw the lever':'Touch the ruby and defeat its guard');
    if(s.n<10)return lifts+line('Stair',g.stair?'Open':g.stairRequirement);
    const altar=!f.boss?'Defeat the Undying King':g.riteLift?'Relics incomplete':g.altarGuarded?'Guarded · Clear the throne room':
      s.flags.set?s.smashes+' of 7 teeth shattered':'Prepare the altar';
    return lifts+line('Grond’s altar',altar);
  }
  function toothWarning(){
    return g.unclaimedTooth?'The tooth left here will return to Grond’s altar. ':'';
  }
  function descentWarning(n){
    if(g.s.floors[n])return '';
    if(n===5)return '<blockquote>The Matron’s orders to the Mage Gallery · “Hold your lightning until I rise. Shield me and strike at the intruder’s feet.”</blockquote>';
    if(n!==10)return '';
    const {party,scout}=g.s;
    if(scout!==0&&party[3].up&&party[3].hp>0)
      return '<blockquote>Orbo · “A rune hit raises the King’s ward. I’d let it fade. Knowing you, brother, you’ll break it with your maul.”</blockquote>';
    return '<blockquote>A miner’s warning · “Strike the King with a rune and he raises a ward. Let it fade or break it with your maul.”</blockquote>';
  }
  function poolAdvice(){
    const lord=g.emberLord;
    if(!lord)return '';
    const escort=g.mobs.some(m=>m.ix===lord.ix&&m.key==='salamander'&&m.hp>0);
    return '<p>In Ember Hall, stand in the northwest quenching pool to escape the Ember Lord’s attacks, even his flare.'+
      (escort?' The salamander can still strike you in the water.':'')+'</p>';
  }
  function journal(){
    const wall=draughtWall(g.area);
    const s=g.s,[name,hint,progress]=g.objective();
    return '<div class="goal"><small>Current quest</small><h2>'+name+'</h2>'+hint+' '+(progress||'')+'</div>'+
      (wall?draughtLine(wall):'')+
      (g.floor.pin==null?'':'<p class="sub">Compass marker · '+attr(mapName(g.floor.pin))+'</p>'+
        simple('pin','Track quest',s.ix))+
      (g.galleryStrike?'<p><strong>'+lightningCue().label+'</strong>. Strike the Matron when she lands.</p>':
        g.galleryReady?'<p>The Mage Gallery lies west of the Field Forge. Defeat its mage first, or step off the marked ground and strike the Matron after the lightning falls.</p>':'')+
      poolAdvice()+
      (s.n===8&&!g.floor.boss?'<p>A duergar scratched this into the shaft wall. “Under the Eye, I swung my hammer. When it blinked, my runes woke.”</p>':'')+
      (s.n===10&&!g.floor.boss?'<p>Each rune hit raises or renews the King’s ward. It halves rune damage until it fades or you break it with a maul hit.</p>':'')+
      keepsake()+'<p>The south entrance caved in. Only Macar survived. His four brothers died under the stone. '+(g.allies===4?'All four answered your call.':
        'Call their spirits back and lead them down to the throne of the Undying King.')+'</p>'+
      '<p>Take an electrum tooth from each of the first seven floors. Any you miss will find their way to Grond’s altar. Recover the Holy Hammer on VIII and the Holy Anvil on IX to break the curse.</p>'+
      '<h3>'+g.data.name+'</h3>'+
      line('Fallen kin raised',g.allies+' of 4')+line('Electrum teeth carried / at altar',g.carriedTeeth+' / '+g.altarTeeth)+
      journalRoutes()+line('Level '+s.lv,s.xp.toLocaleString()+' XP')+
      '<h3>Chronicle</h3><div class="history">'+s.log.map(t=>typeof t==='string'?'<p>'+attr(t)+'</p>':'').join('')+'</div>';
  }
  function oreAdvice(){
    const id='star_hammer';
    if(g.s.gear.includes(id))return 'Star-Peen Hammer owned';
    const {current,upgrade}=g.gearFit(id);
    const {ok,missing}=CraftingEngine.canCraft(id,g.craftBridge());
    const needs=Object.entries(missing||{}).filter(([item])=>item!=='starmetal')
      .map(([item,count])=>count+' '+item);
    const fit=upgrade?'':'Weaker than '+gear[current][0];
    const status=ok?'Ready to craft':needs.length?'Need '+needs.join(', '):'';
    return [fit,status].filter(Boolean).join(' · ');
  }
  function forgeSupplies(){
    const {n,ix,combat}=g.s;
    // Like Search room, this uses the room's single roll, even facing the anvil.
    if(combat||g.room.action!=='forge'||g.floor.searched.includes(ix))return null;
    const arg=n+':'+ix;
    if(g.area.tools)return {cmd:'forgeSearch',label:'Search tools',arg};
    const barrels=g.area.props.filter(o=>o.name==='Barrel').length;
    return barrels?{cmd:'forgeBarrel',label:barrels===1?'Search barrel':'Search barrels',arg}:null;
  }
  function canReturnToNoz(){
    return detail?.nozRoom===searchRoomId()&&!g.s.combat&&
      !g.interactionGuarded('noz')&&g.nearby()?.act==='noz';
  }
  function forge(){
    const offer=forgeSupplies();
    // Both flames share a charge independent of the room's supply search.
    const {focus,ix}=g.s;
    const rune=g.room.action==='forge'&&Number.isInteger(focus)&&focus>=0&&focus<3&&
      g.floor.spentBraziers?.[ix]!==true&&g.area.props.filter(p=>p.brazier).length===2;
    const hint=rune?'<p class="sub">Both fires share one rune. Face either brazier to draw it.</p>':'';
    const search=offer?simple(offer.cmd,offer.label,offer.arg):
      detail?.forgeResult?'<p role="status">'+attr(detail.forgeResult)+'</p>':'';
    const feedback=detail?.craftResult?'<span role="status">'+attr(detail.craftResult)+'</span>':
      'Materials show how many you have / need.';
    const labels={healing_potion:'Healing Potion',marrow_draught:'Marrow Draught · 2 potions',cave_ale:'Cave Ale · 2 flasks',star_hammer:'Star-Peen Hammer +1',hide_cloak:'Hide Cloak · +1 AC'};
    const {potion,ale}=g.s.bag;
    const back=canReturnToNoz()?simple('backNoz','Back to Noz',detail.nozRoom):'';
    return back+search+hint+'<p class="sub">In pack · Potions '+potion+' · Ale '+ale+'<br>'+feedback+'</p>'+
      recipeIds.map(id=>{
        const r=CraftingEngine.get(id),owned=g.s.gear.includes(id);
        const ok=CraftingEngine.canCraft(id,g.craftBridge()).ok;
        const costs=Object.entries(r.ingredients).map(([k,v])=>k+' '+(g.s.bag[k]||0)+'/'+v).join(' · ');
        let fit='',status=owned?'Owned':ok?'Craft':'Missing';
        if(gear[id]){
          const {current,upgrade}=g.gearFit(id);
          if(id===current)status='Equipped';
          else if(!owned)fit=(upgrade?'Replaces ':'Weaker than ')+gear[current][0];
        }
        const icon=gear[id]?.[1]||(id==='cave_ale'?'ale':'potion');
        const label=[labels[id],fit,costs,status].filter(Boolean).join(' · ');
        return button('craft',pic(icon)+'<span><b>'+labels[id]+'</b>'+
          (fit?'<strong>'+fit+'</strong><br>':'')+costs+'</span><strong>'+status+'</strong>',
          label,'row',id,owned||!ok);
      }).join('')+simple('pack','View pack');
  }
  function searchRoomId(ix=g.s.ix){return 'room-'+g.s.n+'-'+ix;}
  function show(kind,arg){
    if(kind==='close'){close();return;}
    const s=g.s;
    let title,t='',eyebrow='The Legend of Macar';
    if(!panel)relock=document.pointerLockElement===game;
    release();panel=kind;detail=arg;
    switch(kind){
      case 'hero':title=kin[arg].name;t=sheet(arg);eyebrow=arg?'Fallen kin':'Leader of the expedition';break;
      case 'map':title=floors[s.n];t=mapView();eyebrow='Floor '+roman(s.n)+' · Survey';break;
      case 'journal':title='The Journal';t=journal();eyebrow='Day '+s.days+' · Floor '+roman(s.n);break;
      case 'powers':title='Rune abilities';t=powers();eyebrow=s.focus+' of 3 runes';break;
      case 'approach':{
        const a=g.approach();
        detail=a.ix;
        title=a.name;eyebrow=(a.bait?g.rooms[a.ix].name:'Ability check')+' · '+a.ability;
        t='<p>'+a.text+'</p>'+line('Best chance',a.actor)+line('Roll','1d20 '+(a.bonus>=0?'+ ':'− ')+Math.abs(a.bonus))+line('Difficulty',a.dc)+
          '<p class="sub">Success earns the encounter’s XP without a fight. A failure alerts the group.</p>'+simple('check','Roll the die',a.ix,'primary');
        if(a.bait){
          const advice=s.bag.rations?'Spend 1 ration to slip past without a roll. You earn the same XP but no hides.':
            'No rations left. Roll the die or reconsider.';
          const warning=s.bag.rations===1?'<p class="warn">Last ration. Without more food, a cold camp restores only 40% health.</p>':'';
          t+='<p>'+advice+'</p>'+warning+
            simple('bait','Toss 1 ration · '+s.bag.rations+' in pack',a.ix,'',!s.bag.rations);
        }
        t+=simple('close','Reconsider');
        break;}
      case 'pack':title='Macar’s pack';t=pack();break;
      case 'forge':title='Field crafting';t=forge();break;
      case 'camp':{
        const fire=g.spentDragonBreaths,hero=s.party[0],food=s.bag.rations;
        const meal=food>1?'Spend 1 of '+food+' rations':food===1?'Spend last ration':'Cold camp';
        const returning=s.party.flatMap((p,i)=>i&&p.up&&p.hp===0?
          [kin[i].name+' · '+g.restoredHealth(p,s.bag.rations>0)+' HP']:[]);
        title='Make camp';eyebrow='Day '+s.days+' · '+s.bag.rations+(s.bag.rations===1?' ration':' rations');
        t='<div class="talisman">'+pic('camp')+'</div>'+(g.campStory?'<blockquote>'+g.campStory+'</blockquote>':'')+'<p>'+(s.bag.rations?'Share one ration to restore all health and runes.':'A cold camp restores 40% health and all runes.')+(g.timers.poison?' Rest clears poison.':'')+'</p>'+
          (fatalPoison(g.timers.poison,hero.hp)?'<p class="warn">Leaving camp without resting can be fatal. Poison resumes immediately.</p>':'')+
          (returning.length?'<p>Returning at dawn<br>'+returning.join('<br>')+'</p>':'')+
          (hero.hp<hero.max?'<p>Macar · '+hero.hp+' → '+g.restoredHealth(hero,s.bag.rations>0)+' HP at dawn</p>':'')+
          (fire?'<p class="warn">The red dragon has '+fire.remaining+' of '+fire.total+' breaths left today. Rest restores them at dawn.</p>':'')+
          simple('rest','Rest until dawn · '+meal,'','primary')+
          (arg==='pack'?simple('pack','Back to pack','camp'):'');break;
      }
      case 'stone':
        if(['bronze','noz','traded'].includes(arg.kind)){
          title='The King’s hourglass';eyebrow='King Hall · Floor '+roman(s.n);
        }else{
          title='The answering stone';eyebrow=(arg.pillar?'Broken pillar':'Crystal trail')+' · Floor '+roman(s.n);
        }
        t=trailClue(arg);break;
      case 'candle':title='Candlelight';eyebrow='Rune trail · Floor '+roman(s.n);t=trailClue(arg,true);break;
      case 'remains':title='Among the bones';eyebrow='Vault trail · Floor '+roman(s.n);t=trailClue(arg);break;
      case 'speech':
        title=arg.name;eyebrow='From the Deep Seam';
        if(arg.brother){
          const k=kin[arg.brother],choice=arg.brother===1&&g.canChooseRing;
          if(g.allies===4)title+=' · 4/4 spirits';
          const reply=choice?'Decide later in the journal':arg.brother===4?'“Talpor.”':'Continue';
          eyebrow=k.job+' · '+k.power;
          t='<div class="sheet">'+pic(arg.art)+'<div><blockquote>'+arg.text+'</blockquote></div></div>'+
            (choice?keepsake():'')+
            simple('close',coarse?reply:reply+' · E','','primary')+
            (g.allies===4?'<p class="sub">All four spirits stand with you. '+attr(g.objective()[1])+'.</p>':
              choice?'':'<p class="sub">'+k.info+'</p>');
        }else t='<div class="sheet">'+pic(arg.art)+'<div><blockquote>'+arg.text+'</blockquote><p>'+arg.tail+'</p></div></div>'+simple('close','Continue','','primary');break;
      case 'crown':
        title='The Bone Crown';t='<div class="talisman">'+pic('crown')+'</div><p>The jaws of the altar are locked beneath a crown of bone. A voice promises you a servant if you wear it.</p>'+
          '<p class="sub">This choice lasts for the rest of the expedition.</p>'+
          simple('chooseCrown','Wear it · 2 extra damage per attack','wear')+simple('chooseCrown','Break it · Gain 1,200 XP','break');break;
      case 'shop':
        title='Noz the trader';eyebrow=s.bag.gp+' gold';
        t='<div class="sheet">'+pic('noz')+'<div><blockquote>'+
          (s.gear.includes('star_hammer')?'“The king owns everything in these tunnels. I just help it change hands.”':
            '“A bit of starmetal for a Star-Peen Hammer?”')+'</blockquote>'+
          button('forge','Field crafting','Field crafting','row','shop')+'</div></div>'+
          MacarFirst.tradeGoods.map(({id,name,cost})=>{
            const limit=g.tradeLimit(id);
            const hint=id==='starmetal'?oreAdvice():limit;
            const label=name+' · '+cost+' gold · In pack '+s.bag[id]+(hint?' · '+hint:'');
            return simple('trade',label,id,'',!!limit||s.bag.gp<cost);
          }).join('')+
          // Keep the sale's space so a second tap cannot buy the item above it.
          (s.flags.bronze?simple('trade','Sell bronze tooth · 50 gold','bronze'):
            detail?.toothSale?'<div class="choice" role="status">Bronze tooth sold · +'+detail.toothSale+' gold</div>':'');
        break;
      case 'travel':
        title='The lift';t='<p>'+toothWarning()+'Choose a floor you’ve reached.</p>'+floors.map((name,n)=>n&&Object.hasOwn(s.floors,n)?simple('go',roman(n)+' · '+name,n,'',n===s.n):'').join('');break;
      case 'descend':
        title=floors[arg];eyebrow='Descending to floor '+roman(arg);
        t=descentWarning(arg)+
          '<p>'+toothWarning()+'Look behind you for the arrival lift. It serves every floor you’ve visited.</p>'+simple('go','Descend',arg,'primary');break;
      case 'menu':{
        title='The Legend of Macar';eyebrow='Book I · From the Deep Seam';
        detail=rawRead(checkpoint);
        const readable=valid(manualCheckpoint(detail).state),blocked=pausedRead||unread.has(checkpoint);
        const searched=g.floor.searched.includes(s.ix);
        const next=g.nextScout();
        const guideAction=next==null?(g.allies?'Rest to restore your kin':'Call a guide'):
          next===0?'Walk alone':'Let '+kin[next].name+' lead';
        const poisoned=!s.combat&&g.timers.poison>0;
        if(poisoned){
          title='Poisoned';
          eyebrow=2*Math.ceil(g.timers.poison/2)+' HP at risk';
        }
        const search=simple('search',searched?'Room searched':'Search room',searchRoomId(),'',searched||!!s.combat);
        const quickSearch=coarse&&!poisoned;
        const resume=simple('close','Resume','','primary');
        const relief=poisoned?'<div class="choices relief">'+simple('camp','Make camp','','primary')+
          simple('close','Resume')+'</div><p>Rest clears poison.</p>':'';
        t=relief+'<p class="sub">'+saveStatus()+'</p>'+
          (!blocked&&detail!==null&&!readable?'<p class="warn" role="status">Saving will replace the unreadable checkpoint.</p>':'')+
          (poisoned?'':quickSearch?'<div class="choices">'+resume+search+'</div>':resume)+
          '<div class="choices">'+simple('help','How to play')+simple('hero','Talents · '+g.points,0)+simple('map','Map')+simple('journal','Journal')+
          (poisoned?'':simple('camp','Make camp','','',!!s.combat))+simple('forge','Craft','','',!!s.combat)+simple('rally',coarse?'Gather company':'Gather company · X','','',!g.allies||!!s.combat)+simple('scout',guideAction,null,'',next==null)+(quickSearch?'':search)+simple('full','Fullscreen')+simple('camera',cameraLabel())+simple('style','Creatures · '+(opts.creatures||'Hybrid'))+simple('speed','Look speed · '+(opts.speed||'Normal'))+simple('sound','Sound '+(opts.sound?'on':'off'))+simple('save','Save checkpoint','','',blocked)+simple('load','Load checkpoint','','',!readable)+
          simple('motion','Motion '+(opts.quiet?'reduced':'full'))+simple('graphics',graphicsLabel())+'</div>'+
          mixer()+simple('reset','New expedition')+'<p class="sub">3D creatures and props by Quaternius · CC0</p>'+(window.MACAR_BOOK?'':'<a class="choice" href="index.html?classic=1">Play the original edition</a>');break;}
      case 'help':
        title='How to play';
        t='<p>Approach each body in the entrance hall. Face a fallen brother and interact to raise his spirit. The diamond on the compass points to the next passage.</p>'+
          (coarse?
            '<p>Drag with your left thumb to move and your right to look. Push the stick all the way forward to sprint.</p>'+
            '<p><b>Sneak</b> · Tap the stick, then immediately touch it again and drag. Keep your thumb down and tap Strike with the other hand to ambush. Lift your thumb to stop sneaking.</p>'+
            '<p>Tap a prompt to interact or Track to follow a foe. Hold Strike to keep attacking. Hold Block to guard or move and tap Dodge. Tap Rune for a ranged attack or Spells for other powers.</p>'+
            '<p>Make camp from your pack or the menu. Open the menu to search a room or gather the company. Tap a companion’s portrait to choose a guide. Tap your guide’s portrait and choose Walk alone to travel solo. During a solo fight, tap a living companion’s portrait to call the company back.</p>':
          line('Move · Look','WASD · Mouse or arrow keys')+line('Sprint · Sneak · Dodge','Shift · C · Space')+
          line('Gather company','X')+line('Cycle guides · Walk alone','G')+line('Inspect a miniature','L or a party portrait')+line('Track enemy · Release','Z or tap Track')+line('Strike · Block','Left / right mouse or 1 / 2')+line('Interact · Search · Ability check','E · F · B')+
          line('Cast · Choose spell · Potion','Q · R · 4')+line('Map · Pack · Journal','M · I · J')+'<p>From the pack, press T to preview camp. Press I or P to return without resting.</p>'+
          line('Talents · Rest · Craft · Sound','L · T · K · V')+line('Switch camera','O')+line('Menu · Free cursor','Esc')+
          '<p>Hold 1 to keep striking. Hold 2 to block.</p>'+
          '<p>Press Shift+Tab to reach the on-screen buttons. Move between them with Tab or Shift+Tab. Press Enter or Space to activate a button.</p>'+
          '<p>Click the dungeon to look around. If mouse capture is unavailable, drag to look. Page Up and Page Down tilt the view.</p>')+
          '<p>The reticle turns red in reach. A d20 plus your attack bonus must meet the enemy’s armor class. A natural 20 is critical. Sneak up for double damage or try an ability check before the enemy sees you.</p>'+
          '<p>An arrow points to the next threat. The bar fills as it nears. Dodge while standing still to step backward (sidestep right in the Chapel duel). Block a strike from the front, dodge a spell or sidestep during a windup. Strike back during the opening. The two marks on the green stamina bar show '+MacarWorld.strikeCost+' for Strike and '+MacarWorld.dodgeCost+' for Dodge. If you keep sprint held after running out of stamina, Macar walks until the bar reaches the first mark. Blocking costs 10 stamina, or 24 for a slam. If your guard breaks, you lose protection and gain no rune. A well-timed parry restores stamina. Kin follow up automatically. The diamond marks your guide or Macar when walking alone. Rest away from enemies to restore the party.</p>'+
          '<p>'+(coarse?'':'Press G to cycle through your living companions and solo travel. ')+
          'Your guide follows the compass or a map pin. The others follow behind you. In combat Pordum cleaves, Fendur shoots, Orbo interrupts attacks and Talpor heals or casts. Strike just after a melee parry for double damage. '+
          (coarse?'':'Press X or choose Gather company to see everyone together. ')+'Move to set out again.</p><p>Hybrid mode uses animated dwarves, goblins, orcs, duergar, rats, spiders and wolves alongside painted characters. Painted mode preserves the illustrated bestiary. Prototype mode also shows unfinished humanoid rigs.</p><p>Look for loose earth in caves. Face the mound and interact three times to uncover a cache. Sound a broken pillar to find the nearest unsearched supplies. Glowing crystals also reveal ore and buried caches. Read a tall candle stand to locate an unspent brazier. Draw one missing rune from a glowing brazier, even during a fight. Both flames share one charge. One search covers all barrels and discarded tools in a room. Even if you find only timber, check the journal for a draught. It points to the wall with the blue seal. Step around hot plates. Mark a destination on the map to guide your next turn.</p>'+simple('close','Return to the halls');break;
      case 'resetChanged':
        title='Expedition unchanged';
        t='<p>The saved expedition changed or became unavailable during confirmation. Reload to check your progress before starting again.</p>'+simple('close','Return to game','','primary');break;
      case 'reset':
        detail=resetSnapshot();
        title='Start again?';
        t=detail.includes(undefined)?'<p><strong>Saved progress could not be read.</strong> Starting again may erase it. Cancel and reload to try reading it again.</p>':'';
        if(detail[0]!=null&&detail[0]!==expectedSave){
          t+='<p><strong>The saved expedition differs from this session.</strong> Starting again will replace that save. Cancel and reload to review it first.</p>';
        }
        t+='<p>This replaces the current first-person expedition and leaves your manual checkpoint intact.</p>'+simple('fresh','Start a new expedition')+simple('close','Cancel','','primary');break;
      case 'checkpointChanged':
        title='Checkpoint not loaded';
        t='<p>'+arg+' Your current expedition is unchanged.</p>'+
          (s.won?simple('close','Return to ending','','primary'):
            s.dead?simple('close','Return to retry options','','primary'):
            offerCheckpoint?simple('load','Check again')+simple('close','Start fresh','','primary'):
            simple('menu','Check again')+simple('close','Return to game','','primary'));break;
      case 'load':{
        detail=rawRead(checkpoint);
        const {state,lostHistory}=manualCheckpoint(detail);
        const preview=loadState(state),saved=preview?.s;
        if(s.won&&(!saved||saved.dead||saved.won))return show('checkpointChanged','The playable checkpoint is no longer available.');
        if(!saved){
          const reason=unread.has(checkpoint)?'Storage is unavailable.':
            detail===null?'The checkpoint is missing.':'This checkpoint cannot be read.';
          return show('checkpointChanged',reason);
        }
        const summary=checkpointSummary(preview)+(lostHistory?
          '<p>The chronicle is unreadable. Load with an empty chronicle? The original checkpoint will stay intact.</p>':'');
        title=offerCheckpoint?'Recover your checkpoint?':'Return to your checkpoint?';
        const cancel=offerCheckpoint?'Start fresh':'Cancel';
        if(saved.dead){
          const warning=s.dead&&lastSafe?'Loading will replace your current retry.':'Loading will replace your current expedition.';
          t=summary+'<p>Macar has fallen in this checkpoint. '+warning+' You may have to start over.</p>'+
            simple('close',cancel,'','primary')+simple('restore','Load fallen checkpoint');
          break;
        }
        t=summary+checkpointPoison(saved)+(offerCheckpoint?'<p>Start fresh to begin a new expedition and keep this checkpoint for later.</p>':s.won?'<p>Loading replaces this completed expedition with your manual save.</p>':'<p>Progress since your manual save will be replaced.</p>')+
          simple('restore','Load checkpoint')+simple('close',cancel,'','primary');break;
      }
      case 'dead':{
        detail=rawRead(checkpoint);
        const preview=loadState(manualCheckpoint(detail).state),saved=preview?.s;
        title='The Stone calls you home';t='<p>Macar falls in '+g.room.name+'. A familiar voice calls through the rock. “Up, brother. Once more.”</p>'+(retryKind==='missing'?'<p>No pre-fight save is available.</p>':retryKind==='unread'?'<p>Could not read the pre-fight save. Reload to retry.</p>':simple('retry',retryKind==='checkpoint'?'Retry checkpoint':'Retry from before the fight','','primary'))+
          (unread.has(checkpoint)?'<p role="status">Checkpoint unavailable.</p>'+simple('checkCheckpoint','Check again'):
            checkpointSummary(preview)+checkpointPoison(saved)+simple('restore','Load checkpoint','','',!saved))+
          simple('reset','New expedition');break;
      }
      case 'won':{
        const saved=loadState(manualCheckpoint(rawRead(checkpoint)).state)?.s;
        // The terminal dialog covers the HUD and pauses periodic autosaves.
        const status=saveConflict?'<p role="alert">Victory not saved. Another tab changed your progress.</p>':
          pausedRead||preserveSave||unread.has(saveId)?'<p role="alert">Victory not saved. Autosave paused to protect your previous save.</p>':
          failedWrites.has(saveId)?'<p role="alert">Victory not saved. Allow browser storage or free space, then retry before leaving.</p>'+
            simple('retryVictory','Retry saving victory'):
          arg==='saved'?'<p role="status">Victory saved.</p>':'';
        title='The curse is broken';eyebrow='Book I · Journey’s end';
        t=status+'<div class="company">'+kin.map((k,i)=>s.party[i].up?pic(k.key):'').join('')+'</div><p>The last fire goes out. For the first time in centuries the mountain is quiet. '+(g.ring?.end||'You tap the anvil twice, then once. Far above the Deep Seam, a hammer answers.')+'</p>'+
          line('Days beneath the mountain',s.days)+line('Foes defeated',s.kills)+line('Teeth shattered',s.smashes)+line('Experience',s.xp.toLocaleString())+
          (unread.has(checkpoint)?'<p role="status">Checkpoint unavailable.</p>'+simple('checkCheckpoint','Check again'):
            saved&&!saved.dead&&!saved.won?simple('load','Load checkpoint'):'')+
          simple('reset','Begin another expedition');break;
      }
      default:return;
    }
    $('tip').hidden=true;
    const canClose=kind!=='dead'&&kind!=='won';
    modal.className=kind;
    modal.innerHTML=(canClose?button('close',svg('close'),'Close','dismiss'):'')+'<div class="inner"><small>'+eyebrow+'</small><h1 id="dialog-title">'+title+'</h1><div class="ornament"></div>'+t+'</div>';
    if(!modal.open)modal.showModal();
    if(kind==='hero'){
      const figure=modal.querySelector('.turntable');
      if(figure){
        const range=figure.querySelector('input'),canvas=figure.querySelector('canvas');
        const paint=()=>{
          let ready=false;
          try{ready=V.gallery(canvas,kin[arg].key,+range.value,g,opts.quiet,opts.creatures);}
          catch(error){console.warn('Miniature unavailable',error);}
          figure.hidden=!ready;
          figure.nextElementSibling.hidden=!!ready;
          return ready;
        };
        if(paint()){
          range.addEventListener('input',paint);
          let start,owner=null;
          // The hero panel stays open when the window loses focus.
          const cancelDrag=()=>{
            owner=null;
            if(mouse.cancelPortraitDrag===cancelDrag)mouse.cancelPortraitDrag=null;
          };
          canvas.addEventListener('pointerdown',e=>{
            if(owner!==null||!canvas.clientWidth)return;
            try{canvas.setPointerCapture(e.pointerId);}catch{return;}
            owner=e.pointerId;
            mouse.cancelPortraitDrag=cancelDrag;
            start=e.clientX-range.value*canvas.clientWidth/360;
          });
          const rotate=e=>{
            if(e.pointerId!==owner||!canvas.clientWidth||!canvas.hasPointerCapture(owner))return;
            const d=(e.clientX-start)*360/canvas.clientWidth;
            const previous=+range.value;
            const next=d-360*Math.round(d/360);
            // The slider's endpoints show the same pose. Avoid wrapping a
            // stationary tap or a sub-step drag to the opposite end.
            if(Math.abs(previous)===180&&180-Math.abs(next)<(Number(range.step)||1)/2)return;
            range.value=next;
            if(+range.value!==previous)paint();
          };
          const releaseDrag=e=>{if(e.pointerId===owner)cancelDrag();};
          canvas.addEventListener('pointermove',rotate);
          canvas.addEventListener('pointerup',e=>{rotate(e);releaseDrag(e);});
          canvas.addEventListener('pointercancel',releaseDrag);
          canvas.addEventListener('lostpointercapture',releaseDrag);
        }
      }
    }
    modal.scrollTop=0;
    if(kind==='map')locatePlayer(true);
    // Focus the warning before Enter can dismiss a rescue or spend supplies.
    const poisonWarning=kind==='pack'&&modal.querySelector('#pack-poison');
    if(poisonWarning||!canClose||(kind==='camp'&&(arg==='pack'||g.timers.poison>0))){
      const heading=modal.querySelector('#dialog-title');
      if(heading){
        if(poisonWarning)heading.setAttribute('aria-describedby','pack-poison');
        heading.tabIndex=-1;
        heading.focus({preventScroll:true});
        return;
      }
    }
    if(kind==='pack'&&arg==='camp'){
      const camp=modal.querySelector('[data-cmd="camp"]');
      camp?.focus();
      camp?.scrollIntoView?.({block:'nearest'});
      return;
    }
    (modal.querySelector('.primary:not(:disabled)')||modal.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
  }
  let sceneLost=false,graphicsRetry=false;
  function fatalPoison(seconds,hp){
    return seconds>0&&2*Math.ceil(seconds/2)>=hp;
  }
  function checkpointSummary(preview){
    if(!preview)return '';
    const saved=preview.s;
    const status=saved.dead?' · Fallen':saved.won?' · Complete':saved.combat?' · In combat':'';
    return line('Checkpoint · Floor '+roman(saved.n),attr(preview.room.name))+
      line('Macar',saved.party[0].hp+' HP'+status);
  }
  function checkpointPoison(saved){
    const seconds=saved?.poisonSeconds;
    if(!Number.isFinite(seconds)||seconds<=0||seconds>4||saved.dead||saved.won)return '';
    const loss=2*Math.ceil(seconds/2);
    return '<p class="sub">Checkpoint poison · '+loss+' HP at risk'+
      (loss>=saved.party[0].hp?' · Can be fatal':'')+'</p>';
  }
  function close(){
    if(sceneLost)return;
    if(g.s.dead||g.s.won){show(g.s.won?'won':'dead');return;}
    const brother=panel==='speech'&&detail?.brother;
    finishCheckpointOffer();
    panel='';modal.close();tickAt=0;clearInput();
    if(brother&&(brother===1||g.allies===1)){
      guideBrother=brother;guideUntil=g.time+12;hud();
    }
    if(relock){relock=false;capture();}
  }
  // Poison can land before the first input. Combat permits a ready drink,
  // while only an explicit load or retry offers camp outside combat.
  function poisonRescue(allowCamp){
    if(g.s.dead||g.s.won||!fatalPoison(g.timers.poison,g.s.party[0].hp))return '';
    if(!g.s.combat)return allowCamp?'camp':'';
    return canDrinkFromPack('potion')||canDrinkFromPack('ale')?'pack':'';
  }
  function replace(state,checkpointGame=null){
    panel='';modal.close();clearInput();
    finishCheckpointOffer();
    g=checkpointGame??(state?new Expedition(book,cleanState(state)):startExpedition());tickAt=0;nextCall=0;drip=4;lastStep=0;guideUntil=0;
    // Practice saves retain the floor roster. Restore only the living duel opponent.
    if(duel&&state){
      g.mobs=g.mobs.filter(m=>m.chapelDuel===true&&m.hp>0);
      g.locked=g.mobs[0]??null;
    }
    applyCamera(state);
    if(checkpointGame)selectRetry(state,true);
    const rescue=state&&poisonRescue(true);
    const resumeLook=relock;
    if(!rescue&&relock&&!g.s.dead&&!g.s.won){relock=false;capture();}
    // Advance the fallback only after the primary write succeeds.
    const saved=store(saveId,g.s);
    if(!needsRetry(g.s)){
      rememberSafe(g);
      if(saved)store(saveId+'.safe',g.s);
    }
    let notice=state?'':opening;
    if(saveConflict)notice=conflictWarning;
    else if(pausedRead)notice=readWarning;
    else if(checkpointGame&&preserveSave)notice='Checkpoint loaded. Autosave is still paused.';
    else if(!saved)notice='Expedition not saved. Try Save checkpoint before leaving.';
    else if(checkpointGame)notice=ringReminder();
    notify(notice,{story:true});hud(resumeThreat());
    // Keep the pending choice open if drawing the restored scene fails.
    if(g.s.dead||g.s.won)show(g.s.won?'won':'dead');
    else if(rescue){show(rescue);relock=resumeLook;}
    drawScene();
  }
  // Pause once on entry without extending the saved attack timer.
  function resumeThreat(){
    const threat=g.incoming();
    // Countdown subtraction can leave a nominal .2 just below the cutoff.
    resumeHold=threat&&!threat.spell&&!threat.outsideSwing&&threat.seconds<.2-1e-9 ? .45 : 0;
    return threat;
  }
  function ringReminder(){
    // A save can capture recruitment before Pordum finishes rising.
    if(g.s.n!==1||g.s.ix!==0||!g.canChooseRing||g.timers.poison)return '';
    return (coarse?'Tap Journal':'Press J to open the journal')+' to choose who wears Mam’s ring.';
  }
  function event(immediate=false){
    const fx=g.fx,s=g.s;
    if(fx.morale&&g.goblinKing?.hp>0){
      const {roll,held}=fx.morale,lines=L2.DIALOGUE.king;
      const cry='Goblin King · “'+(held?lines.hurt:lines.flee)+'”';
      g.note(cry+' · Morale d100 '+roll+' · '+(held?'Holds':'Flees'));
      g.message=g.message?cry+' · '+g.message:cry;
    }
    // An opening hit can interrupt Bless in the same instant as the roar.
    if((fx.roar||fx.blessBroken)&&g.chief?.hp>0){
      const cry=fx.blessBroken?'Chief · “Where’s my blessing?”':'Chief · “Keep him off the shaman!”';
      g.note(cry);
      g.message=g.message?cry+' · '+g.message:cry;
    }
    if(immediate||fx.battle||fx.morale||fx.victory||fx.hurt||fx.discover||s.dead||s.won){
      if(store(saveId,s)&&fx.battle)store(saveId+'.safe',JSON.parse(lastSafe));
    }
    if(!needsRetry(s)&&!s.won&&(immediate||fx.victory||fx.discover))rememberSafe(g);
    if(fx.foot&&g.time-lastStep>.17&&!g.sneak){
      lastStep=g.time;noise(.16,g.running?710:540,g.running ? .84:.52,s.steps%2 ? .26:-.26);
      play([s.steps%2?73:63,43],.096,'triangle');
    }
    if(fx.dig){
      noise(.23,310+fx.dig.stage*80,.62);
      play([87,58],.13,'triangle');
    }
    if(fx.swing)noise(.27,fx.hit?1540:825,fx.hit ? .88:.47,fx.maulPan??.31);
    if(fx.kin){
      const {actor:a,amount,restore}=fx.kin;
      const side=Math.sin(bearing(g.p,a)-g.p.yaw);
      if(restore)play([293.66,440,587.33],.42);
      else noise(.21,a.casting?3100:amount?790:1570,amount ? .66:.29,side);
    }
    if(fx.wind){
      const foe=fx.wind;
      noise(foe.casting ? .54:.43,foe.casting?1570:660,.63,Math.sin(bearing(g.p,foe)-g.p.yaw));
    }
    if(fx.impact){
      const m=fx.impact,side=Math.sin(bearing(g.p,m)-g.p.yaw);
      noise(m.attack==='Slam' ? .39:.19,m.attack==='Slam'?295:1220,.88,side);
      if(m.attack==='Slam')play([79,51],.31,'triangle');
    }
    if(fx.roar){
      noise(.58,215,.64);
      play([98,73.42,65.41],.46,'triangle');
    }
    if(fx.blessBroken)play([392,185,98],.28,'triangle');
    else if(fx.bless)play([146.83,220,293.66],.54);
    if(fx.gazeOpen)play([233.08,164.81,116.54],.35,'triangle');
    if(fx.gazeBlink)play([329.63,493.88],.22);
    if(fx.suppressed)noise(.16,280,.35);
    // Use the marked origin even after the caster moves or the warning ends.
    function areaPan(mark){
      if(!mark||(mark.x===g.p.x&&mark.y===g.p.y))return 0;
      return Math.sin(bearing(g.p,mark)-g.p.yaw);
    }
    if(fx.flareCast){
      noise(.54,370,.5,areaPan(g.emberFlare));
      play([110,146.83,220],.33,'triangle');
    }
    if(fx.flareImpact)noise(.4,130,.62,areaPan(g.flareImpact));
    if(fx.quench){
      noise(.48,3200,.37);
      play([659.25,523.25,392],.22);
    }
    if(fx.breathCast){
      noise(.86,420,.46,areaPan(g.dragonBreath));
      play([73.42,87.31,110],.62,'triangle');
    }
    if(fx.breathImpact){
      const pan=areaPan(g.dragonImpact);
      noise(.74,165,.84,pan);
      noise(.36,930,.58,pan);
    }
    if(fx.galleryCast)play([220,311.13,440,622.25],.44,'triangle');
    if(fx.galleryImpact){
      const pan=areaPan(g.galleryImpact);
      noise(.17,3600,.58,pan);
      noise(.56,180,.66,pan);
    }
    if(fx.boltImpact)noise(.18,2400,.48,Math.sin(bearing(g.p,fx.boltImpact)-g.p.yaw));
    if(fx.miss)noise(.17,940,.31,fx.missPan??0);
    if(fx.block)play([550,820,215],.18,'triangle');
    else if(fx.hurt)play([89,71],.18,'sawtooth');
    else if(fx.wind)play([123,139],.13,'triangle');
    else if(fx.dodge)play([155,110,66],.1,'triangle');
    else if(fx.knock||fx.awaken||fx.swing||fx.battle||fx.loot||fx.magic||fx.speech||fx.heal||fx.victory)chime(fx);
    if(fx.speech?.brother)notify('');
    else if(g.message||fx.hurt||fx.level||fx.reroll){
      const recipient=fx.partyBreath||fx.partyFlare||fx.sharedDamage?'Party total ':
        fx.hurtTarget?kin[fx.hurtTarget].name+' ':'';
      const damage=fx.hurt?recipient+'−'+fx.hurt+' HP':'';
      const cause=fx.poisonDamage?(fx.hurt===fx.poisonDamage?'Poison':'Includes poison'):'';
      const level=fx.level?'Level '+fx.level:'';
      const dust=fx.reroll?'Pixie dust '+fx.reroll.miss+' → '+fx.reroll.die:'';
      notify([dust,g.message,cause,damage,level].filter(Boolean).join(' · '),fx);
    }
    if(s.dead||s.won){show(s.dead?'dead':'won');return;}
    if(fx.speech&&!fx.awaken){guideUntil=0;show('speech',fx.speech);}
    else if(fx.stone){
      if(fx.stone.kind==='bronze')bronzeClues.add(g.floor);
      if(fx.stone.kind==='dig')digClues.set(g.floor,fx.stone.ix);
      guideUntil=0;show('stone',fx.stone);
    }
    else if(fx.candle){
      candleTrails.set(g.floor,fx.candle.ix);
      guideUntil=0;show('candle',fx.candle);
    }
    else if(fx.remains){guideUntil=0;show('remains',fx.remains);}
    else if(fx.panel)show(fx.panel);
    else if(fx.travel)show('descend',fx.travel);
  }
  const actionPanel={trade:'shop',craft:'forge',forgeSearch:'forge',forgeBarrel:'forge',equip:'pack',train:'hero'};
  function useTargetChanged(previous){
    // A quick turn can change the action before the next HUD update.
    // Only compare prompts inside the same room. Both flames share one rune.
    if(!previous||promptFloor!==g.s.n||promptRoom!==g.s.ix)return false;
    const current=g.nearby();
    return current&&(current.act!==previous.act||
      current.act==='stone'&&current.name!==previous.name);
  }
  function dispatch(cmd,arg){
    if(cmd==='retryGraphics'){
      if(sceneLost&&graphicsRetry)restoreScene();
      return;
    }
    if(!g||sceneLost)return;
    // Late HUD activations must leave the current decision paused.
    if(panel&&(cmd==='attack'||cmd==='guard'||cmd==='lock'||cmd==='dodge'||cmd==='use'))return;
    if(cmd==='forge'&&arg==='shop'){
      if(panel!=='shop')return;
      arg={nozRoom:searchRoomId(),toothSale:detail?.toothSale};
    }
    if(cmd==='backNoz'){
      if(panel!=='forge'||arg!==detail?.nozRoom||!canReturnToNoz())return;
      show('shop',{toothSale:detail.toothSale});return;
    }
    if(cmd==='camp'&&arg==='pack'&&panel!=='pack')return;
    if(cmd==='pack'&&arg==='camp'&&(panel!=='camp'||detail!=='pack'))return;
    // A delayed activation must still belong to the open encounter.
    if(cmd==='check'||cmd==='bait'){
      if(panel!=='approach'||arg!==detail)return;
      const offer=g.approach();
      if(!offer||offer.ix!==arg||(cmd==='bait'&&!offer.bait))return;
    }
    if(cmd==='go'){
      const descend=panel==='descend'&&arg===detail;
      const revisit=panel==='travel'&&arg!==g.s.n&&Object.hasOwn(g.s.floors,arg);
      if(!descend&&!revisit)return;
    }
    if(cmd==='mapDigPin'){
      if(panel!=='map')return;
      const dig=mappedDig();
      if(!dig||dig.ix===g.s.ix||searchRoomId(dig.ix)!==arg)return;
      cmd='pin';arg=dig.ix;
    }
    if(cmd==='mapVaultPin'){
      if(panel!=='map')return;
      const area=g.world.areas.find(a=>searchRoomId(a.ix)===arg);
      if(!remoteVault(area))return;
      cmd='pin';arg=area.ix;
    }
    if(cmd==='mapRoutePin'||cmd==='mapSupplyPin'||cmd==='mapSearch'){
      if(panel!=='map')return;
      const area=g.world.areas.find(a=>searchRoomId(a.ix)===arg);
      if(!(cmd==='mapRoutePin'?surveyedRoute(area):supplySite(area)))return;
      if(cmd==='mapSearch'){
        if(g.s.combat||area.ix!==g.s.ix)return;
        cmd='search';arg=undefined;
      }else{
        if(area.ix===g.s.ix)return;
        cmd='pin';arg=area.ix;
      }
    }
    // The F shortcut remains available during play. A delayed menu click
    // must never consume the only search roll after the menu closes.
    if(cmd==='search'&&typeof arg==='string'&&arg.startsWith('room-')&&
      (panel!=='menu'||arg!==searchRoomId()||g.s.combat||g.floor.searched.includes(g.s.ix)))return;
    if(cmd==='stoneSearch'){
      // A delayed clue must never search a different room or grant a second roll.
      if(panel!=='stone'||detail?.kind!=='supplies'||detail.ix!==arg||arg!==g.s.ix||
        g.s.combat||g.floor.searched.includes(arg))return;
      cmd='search';
    }
    if(cmd==='power'){
      // Only Rune strike has a direct HUD shortcut. Other powers belong
      // to the picker or the character sheet currently offering them.
      if(!panel){
        if(arg!==0)return;
      }else{
        if(panel==='hero'){
          const member=g.s.party[detail];
          const revival=arg===4&&detail>0&&member?.up&&member.hp===0;
          if(!revival&&(!g.s.combat||arg!==detail))return;
        }else if(panel!=='powers')return;
        if(!runeAvailable(arg))return;
      }
    }
    if(cmd==='pin'&&!offersPin(arg))return;
    if(cmd==='use'&&g.revivals.length)return;
    // Refresh the displayed name before committing a changed awakening,
    // disarm, gathering or clue interaction between HUD frames.
    if(cmd==='use'&&useTargetChanged(lastUseTarget)){hud();return;}
    if(cmd==='graphics'&&panel==='menu'){
      const previous=opts.software;
      opts.software=opts.software!==true;
      saveOptions('Graphics setting could not be saved. Your previous choice still applies.');
      if(settingsWarning)opts.software=previous;
      const control=modal.querySelector('[data-cmd="graphics"]');
      if(control){
        control.textContent=graphicsLabel();
        control.setAttribute('aria-label',control.textContent);
      }else show('menu');
      return;
    }
    if(cmd==='sound'){
      // Apply a first mute before unlocking audio. Keep the focused button
      // or slider in place so the next Enter cannot activate Resume.
      opts.sound=!opts.sound;
      audioStart();mix();music();saveOptions();
      const control=panel==='menu'&&modal.querySelector('[data-cmd="sound"]');
      if(control){
        control.textContent='Sound '+(opts.sound?'on':'off');
        control.setAttribute('aria-label',control.textContent);
      }
      return;
    }
    audioStart();
    if(cmd==='dismissGuide'){guideUntil=0;hud();return;}
    if(cmd==='ring'){
      if(!ringChoiceOpen())return;
      if(g.chooseRing(arg)){close();play(arg==='kin'?[196,294,392]:[294,220,147],.8);event(true);hud();}
      return;
    }
    if(cmd==='guide'){
      if(panel!=='hero'||arg==null||guideChoice(detail)!==arg)return;
      g.command('scout',arg);close();event(true);hud();return;
    }
    if(cmd==='scout'){g.command('scout');if(panel)close();event(true);hud();return;}
    if(cmd==='style'||cmd==='motion'||cmd==='speed'||cmd==='camera'){
      let label;
      if(cmd==='camera'){
        opts.behindMacar=!opts.behindMacar;
        applyCamera();
        label=cameraLabel();
      }else if(cmd==='style'){
        opts.creatures=({Hybrid:'Painted',Painted:'Prototype',Prototype:'Hybrid'})[opts.creatures||'Hybrid'];
        label='Creatures · '+opts.creatures;
      }else if(cmd==='motion'){
        opts.quiet=!opts.quiet;
        label='Motion '+(opts.quiet?'reduced':'full');
      }else{
        opts.speed=({Normal:'Fast',Fast:'Slow',Slow:'Normal'})[opts.speed||'Normal'];
        label='Look speed · '+opts.speed;
      }
      saveOptions();
      if(cmd!=='style')hud();
      // The setting button is already mounted. Updating its label avoids
      // rebuilding the dialog and moving keyboard focus to Resume.
      const control=panel==='menu'&&modal.querySelector('[data-cmd="'+cmd+'"]');
      if(control){
        control.textContent=label;
        control.setAttribute('aria-label',label);
      }else if(panel==='menu'||cmd==='style')show('menu');
      // The menu pauses frame updates. Reproject the same instant in the new view.
      if(cmd==='camera'&&panel==='menu')drawScene();
      return;
    }
    if(cmd==='full'){
      const fallback=()=>notify('Use your browser’s fullscreen control.');
      const exiting=!!document.fullscreenElement;
      const target=exiting?document:game;
      const toggle=exiting?document.exitFullscreen:game.requestFullscreen;
      try{
        if(toggle)Promise.resolve(toggle.call(target)).catch(fallback);
        else fallback();
      }catch{fallback();}
      close();return;
    }
    if(cmd==='close'){close();return;}
    if(cmd==='fresh'){
      if(panel!=='reset')return;
      if(resetSnapshot().some((value,i)=>value!==detail[i])){
        saveConflict=true;
        show('resetChanged');
        return;
      }
      // Only this confirmed action authorizes replacing unread autosaves.
      unread.delete(saveId);unread.delete(saveId+'.safe');
      const previous=expectedSave;
      expectedSave=undefined;saveConflict=false;
      preserveSave=pausedRead=false;storageOK=true;
      try{replace(null);}
      finally{if(expectedSave===undefined)expectedSave=previous;}
      return;
    }
    if(cmd==='retryVictory'){
      if(panel==='won'&&g.s.won&&failedWrites.has(saveId)&&!saveConflict&&!pausedRead&&!preserveSave&&!unread.has(saveId)){
        const saved=store(saveId,g.s);
        show('won',saved?'saved':undefined);
        hud();
      }
      return;
    }
    if(cmd==='checkCheckpoint'){
      if(panel==='dead'&&g.s.dead)show('dead');
      else if(panel==='won'&&g.s.won)show('won');
      return;
    }
    if(cmd==='retry'){if(panel==='dead'&&g.s.dead&&lastSafe)replace(JSON.parse(lastSafe));return;}
    if(cmd==='save'){
      if(panel!=='menu')return;
      // A second tab may have saved progress while this menu was open.
      if(!pausedRead&&!unread.has(checkpoint)){
        const current=rawRead(checkpoint);
        if(!unread.has(checkpoint)&&current!==detail){
          close();notify('Checkpoint not saved. It changed while the menu was open. Reopen the menu to retry.');
          return;
        }
      }
      const saved=!pausedRead&&store(checkpoint,g.s);
      close();notify(saved?'Checkpoint saved.':'Checkpoint not saved. Storage is unavailable.');return;
    }
    if(cmd==='restore'){
      if(panel!=='load'&&panel!=='dead')return;
      const raw=rawRead(checkpoint);
      if(unread.has(checkpoint))return show('checkpointChanged','Storage is unavailable.');
      if(raw===null)return show('checkpointChanged','The checkpoint is missing.');
      if(raw!==detail)return show('checkpointChanged','The checkpoint changed while this dialog was open.');
      const {state:c,lostHistory}=manualCheckpoint(raw);
      // Validation rebuilds pending actions. Keep that expedition for play.
      const restored=loadState(c);
      if(!restored)return show('checkpointChanged','This checkpoint cannot be read.');
      if(panel==='dead'&&(restored.s.dead||lostHistory))return show('load');
      replace(c,restored);
      return;
    }
    if(cmd==='leader'){show('hero',0);return;}
    if(cmd==='approach'&&!g.approach())return;
    if(['camp','forge'].includes(cmd)&&g.s.combat){notify('Lose your pursuers first.');return;}
    if(['map','pack','menu','help','journal','hero','reset','load','approach','camp','forge','powers'].includes(cmd)){
      show(cmd,arg);return;
    }
    if(g.s.won||g.s.dead)return;
    // A zero-detail native click can come from a keyboard or assistive
    // technology. Pointer presses already have their own guard owner.
    if(cmd==='guard'){
      pendingGuard.add('assistive');
      return;
    }
    // Strike commits its target immediately, before the next movement tick.
    if(cmd==='attack')g.sneak=sneakHeld();
    if(cmd==='dodge'&&!arg)arg=inputs();
    // Ignore confirmations after the originating dialog was dismissed.
    if(cmd==='ale'||cmd==='potion'){
      // A potion also has a HUD shortcut. Keep a delayed pack click
      // distinct so it cannot consume that shortcut after dismissal.
      if(panel==='pack'){
        if(arg==='hud'||!canDrinkFromPack(cmd))return;
      }else if(panel||arg==='pack'||cmd==='ale')return;
    }
    if(cmd==='rest'){
      if(panel!=='camp')return;
      cmd='camp';
    }
    if(cmd==='go')cmd='travel';
    if(cmd==='chooseCrown'){
      if(panel!=='crown')return;
      cmd='crown';
    }
    const keep=Object.hasOwn(actionPanel,cmd);
    if(keep&&(panel!==actionPanel[cmd]||cmd==='train'&&detail!==0))return;
    const searchForge=cmd==='forgeSearch'||cmd==='forgeBarrel';
    if(searchForge){
      const offer=forgeSupplies();
      if(!offer||cmd!==offer.cmd||arg!==offer.arg)return;
    }
    if(panel&&!keep)close();
    if(cmd==='lock'){
      mouse.track=null;
      if(turn)turn.track=null;
    }
    const firstHoardVisit=cmd==='travel'&&arg===9&&!g.s.floors[9];
    const startingDodge=cmd==='dodge'&&g.canDodge;
    const saleStart=cmd==='trade'&&arg==='bronze'&&g.s.flags.bronze?g.s.bag.gp:null;
    resumeHold=0;
    g.command(searchForge?'search':cmd,arg);
    if(saleStart!=null&&!g.s.flags.bronze)detail={toothSale:g.s.bag.gp-saleStart};
    // The HUD notice sits behind the dialog. Keep the search clue above
    // the pack counts and show the latest recipe result in the hint line.
    if(searchForge)detail={forgeResult:g.message};
    if(cmd==='craft')detail={...detail,craftResult:g.message};
    if(startingDodge&&g.timers.evade){
      mouse.stride=null;
      if(thumb)thumb.sampled=true;
    }
    if(firstHoardVisit&&g.s.n===9){
      g.say('You remember Pordum’s advice. “When a dragon draws breath, run sideways. Fire wins a straight race.”');
      g.fx.story=true;
    }
    event(true);hud();
    if(keep&&panel){
      const y=modal.scrollTop,active=document.activeElement?.dataset;
      const same=active?.cmd===cmd&&active.arg===String(arg);
      // Equipping a recipe removes its comparison line. Keep the next recipe
      // out of the old tap area, even when the dialog is scrolled to the end.
      const rows='[data-cmd="craft"]';
      const heights=cmd==='craft'&&Array.from(modal.querySelectorAll(rows),b=>b.getBoundingClientRect().height);
      show(panel,detail);
      if(heights)modal.querySelectorAll(rows).forEach((b,i)=>{b.style.minHeight=heights[i]+'px';});
      modal.scrollTop=y;
      if(same){
        const previous=Array.from(modal.querySelectorAll('button[data-cmd]')).find(b=>
          !b.disabled&&b.dataset.cmd===cmd&&b.dataset.arg===active.arg);
        previous?.focus({preventScroll:true});
      }
    }
  }
  function staminaTier(){
    const amount=g.p.stamina;
    if(amount>=g.guardCost('Slam'))return 4;
    if(amount>=MacarWorld.dodgeCost)return 3;
    if(amount>=g.guardCost('Strike'))return 2;
    return amount>=MacarWorld.strikeCost?1:0;
  }
  function dragPromptChanged(){
    if(approachingTarget)return true;
    if(!visible.prompt)return false;
    const current=g.nearby();
    // A held swipe can cross two fallen brothers before the next HUD tick.
    // A second finger still has to confirm the displayed target on release.
    return !current||(lastUseTarget?.dormant&&current.dormant&&current.act!==lastUseTarget.act);
  }
  let duelBox=null;
  function duelPanel(title,action,next){
    const box=document.createElement('dialog');
    box.style.cssText='max-width:min(28rem,85vw);padding:1.6rem;background:#151720;color:#efe4ce;border:1px solid #b29760;text-align:center;line-height:1.5';
    box.innerHTML='<small>CHAPEL · SOLO PRACTICE</small><h2>'+title+'</h2>'+
      '<p>Block the side cut. Dodge the overhead blow. Watch for a lowered sword, step into reach and strike.</p>'+
      '<p>2 Block · Space Sidestep right · WASD + Space directional dodge · 1 Strike</p><p>Reload to reset. No campaign saves.</p>'+
      '<button type="button" style="position:static;width:auto;height:auto;padding:.7rem 1rem;background:#cba868;color:#191510">'+action+'</button>';
    document.body.appendChild(box);
    duelBox=box;
    release();
    // The practice dialog owns its controls, including native keyboard activation.
    box.onpointerdown=e=>e.stopPropagation();
    box.onkeydown=e=>{
      e.stopPropagation();
      if(e.repeat&&['Enter',' ','Escape'].includes(e.key))e.preventDefault();
    };
    const begin=()=>{
      if(duelBox!==box)return;
      duelBox=null;
      box.close();box.remove();next();
    };
    box.oncancel=e=>{e.preventDefault();begin();};
    box.querySelector('button').onclick=begin;
    box.showModal();
  }
  // Only an earned counter on the marked opponent completes practice.
  // Global campaign kills also count unrelated actors.
  let duelAnnouncement=null;
  function canAnnounceDuel(game){
    return duel&&game?.s.chapelDuelCleared===true&&!game.s.dead&&!game.s.won&&
      !game.mobs.some(m=>m.chapelDuel===true&&m.hp>0)&&
      !panel&&!duelBox&&!document.hidden&&!sceneLost;
  }
  function frame(now){
    if(duelAnnouncement!==g&&canAnnounceDuel(g)){
      const winner=g;
      duelAnnouncement=winner;
      setTimeout(()=>{
        if(g===winner&&canAnnounceDuel(winner))duelPanel('Chapel cleared','Fight again',()=>window.location.reload());
        else if(duelAnnouncement===winner)duelAnnouncement=null;
      },1100);
    }
    requestAnimationFrame(frame);
    if(document.hidden||!g||panel||duelBox||sceneLost){tickAt=0;return;}
    // A bad frame timestamp must never become the HUD or autosave baseline.
    if(!Number.isFinite(now)||now<tickAt)return;
    let elapsed=tickAt?Math.max(0,Math.min(.15,(now-tickAt)/1000)):0;
    try{V.adapt(elapsed*1000);}catch(error){graphicsFailure(error);return;}
    tickAt=now;
    // Ignore zero-time frames and other input reads, such as dodge direction.
    const tier=staminaTier(),guarding=g.guarding,stunned=g.timers.stun>0;
    const dodgeReady=g.canDodge,dodging=g.timers.evade>0;
    const input=inputs(elapsed>0);
    if(resumeHold>0){
      if(g.s.dead||g.s.won||input.block||input.attack||input.forward||input.side||input.turn||input.tilt||mouse.stride){
        resumeHold=0;
      }else{
        const heldTime=Math.min(resumeHold,elapsed);
        resumeHold-=heldTime;
        elapsed-=heldTime;
      }
    }
    // A held stick may first move late in this frame. Ignore timestamps
    // outside the performance clock, but keep events newer than the RAF
    // timestamp pending until their first positive interval.
    const start=thumb&&!thumb.sampled?thumb.deflectedAt:null;
    const age=Number.isFinite(start)&&start<=performance.now()?(now-start)/1000:Infinity;
    const stride=mouse.stride;
    const changes=stride?.changes??thumb?.paceChanges;
    // Released drags use contact duration even when event and frame clocks differ.
    const timedStride=stride&&stride.start>=now-elapsed*1000&&changes[changes.length-1].at<=now;
    const timelineEnd=stride&&!timedStride?stride.start+elapsed*1000:now;
    if(elapsed>0){
      mouse.stride=null;
      if(age>0&&thumb&&(pad.side||pad.forward)){
        thumb.sampled=true;
      }
    }
    let remaining=0,initial;
    if(timedStride){
      // Recovery and combat timers advance before a late drag begins.
      remaining=Math.max(0,elapsed-(now-stride.start)/1000);
      initial=input;
    }else if(age<elapsed-1e-9){
      // Keep keyboard movement and other actions before the stick moved.
      remaining=elapsed-Math.max(0,age);
      initial={...input,side:input.side-pad.side,
        forward:input.forward-pad.forward,
        run:held.has('shift')};
    }
    if(remaining&&elapsed-remaining<1e-9)remaining=elapsed;
    let index=0;
    while(elapsed>0&&!panel){
      // Each sample ends the preceding pace. Split ticks at that instant,
      // leaving events newer than the animation timestamp for the next frame.
      while(!remaining&&changes&&index<changes.length){
        const previous=changes[index++];
        if(!Number.isFinite(previous.at)||(!stride&&previous.at>performance.now()))continue;
        const age=(timelineEnd-previous.at)/1000;
        if(age>=elapsed-1e-9)continue;
        if(!stride&&age<0)index--;
        remaining=age<=1e-9?elapsed:elapsed-age;
        initial={...input,side:input.side-pad.side+previous.side,
          forward:input.forward-pad.forward+previous.forward,
          sneak:input.sneak||!!stride?.sneak,
          run:!stride?.sneak&&(held.has('shift')||stickSprints(previous.forward))};
      }
      // A sub-millisecond tail can erase the walking pose just before render.
      // Share that time across the last two ticks without exceeding 20 ms.
      const span=remaining||elapsed;
      const dt=span>.02&&span<.021?span/2:Math.min(span,.02);
      g.tick(dt,remaining?initial:input);
      if(remaining)remaining-=dt;
      if(g.message||Object.keys(g.fx).length||g.s.dead)event();
      elapsed-=dt;
    }
    if(changes&&index&&thumb?.paceChanges===changes){
      if(index===changes.length)thumb.paceChanges=null;
      else changes.splice(0,index);
    }
    if(now-autosave>2250){
      autosave=now;
      const saved=store(saveId,g.s);
      if(!needsRetry(g.s)&&!g.s.won){
        rememberSafe(g);
        if(saved)store(saveId+'.safe',g.s);
      }
    }
    if(parryNotice&&!g.canRiposte(parryNotice.target))settleParryNotice();
    settleChapelNotice();
    // Retire only this skeleton's instruction when its guard ends. Keep
    // the historical deflection and any simultaneous damage feedback.
    if(guardNotice){
      const {target,settled}=guardNotice;
      if(!target.skeletonGuard||target.hp<=0||target.mode!=='chase'||!g.mobs.includes(target)){
        $('notice').innerHTML=settled;guardNotice=null;
      }
    }
    // During a drag, clear a lost action or update an approach cue. Keep
    // action-to-action swaps subject to the second-finger Use check.
    const dragged=mouse.dragChanged,looked=mouse.lookChanged;
    mouse.dragChanged=mouse.lookChanged=false;
    if(now-lastHUD>56){hud();soundscape();lastHUD=now;}
    // A short step or turn can change the target before the next prompt refresh.
    else if((visible.prompt||approachingTarget)&&(initial||input.side||input.forward||input.turn||input.tilt||looked))hud();
    else if(dragged&&dragPromptChanged())hud();
    // A turn can bring the first usable object into view between HUD ticks.
    else if(!visible.prompt&&!approachingTarget&&!g.s.combat&&
        (input.turn||input.tilt||looked||dragged)&&g.nearby())hud();
    // Clear stale cooldown labels immediately when the action becomes usable.
    else if((runeWait&&!g.strikeDelay)||(drinkWait&&!g.timers.brew))hud();
    // The Rune countdown is absent when focus is empty or suppressed.
    else if(waitingForMaul&&!g.heldStrikeDelay)hud();
    else if(riposteTarget&&!g.canRiposte(riposteTarget))hud();
    else if(openingTarget&&(!openingTarget.recovery||!g.canCounter(openingTarget)))hud();
    // Crouching changes eye height even when the stick and camera stay still.
    else if(shownSneak!==g.sneak)hud();
    // Check one pursuer during a vertical correction, including overshoots.
    else if(g.s.combat&&shownSight!==g.sightRevision)hud();
    // Two foes can trade priority while both stay inside the aim cone.
    else if(crowdTargetChanged())hud(undefined,crowdFoe);
    else if(pitchCueChanged())hud();
    // Check the displayed foe without scanning the encounter between HUD ticks.
    else if(unlockedFoe&&reachBand(dist(g.p,unlockedFoe))!==shownReach)hud();
    // Check only the locked opponent between regular HUD refreshes.
    else if((g.locked?g.trackingBand?.():null)!==shownTracking)hud();
    else if(guarding!==g.guarding||stunned!==(g.timers.stun>0)||tier!==staminaTier()||dodgeReady!==g.canDodge)hud();
    else if(stunned&&dodging!==(g.timers.evade>0))hud();
    else if(shownDoses!==Math.ceil(g.timers.poison/2)||
      shownShield!==(g.timers.shield>0&&!g.suppressed))hud();
    // Crossing a hazard boundary changes the safe action immediately.
    // Keep progress-only redraws on the ordinary HUD timer.
    else if((shownField||g.s.combat)&&fieldCue()?.label!==shownField)hud();
    else if(g.s.combat||shownThreat){
      // A short pounce must not lose its first or last frame to the HUD timer.
      // Keep the normal cadence for progress alone.
      const next=g.incoming();
      // Two attackers can share every label while their warning bars differ.
      const secondary=chapelWarning(next);
      if(warningChanged(next,shownThreat,shownDefense)||
        warningChanged(secondary,shownChapelThreat,shownChapelDefense)||
        contextualOpeningChanged(next)||chapelOpeningAcquired(next))hud(next,undefined,secondary);
    }
    drawScene();
  }
  function offerGraphicsRetry(){
    graphicsRetry=true;
    modal.querySelector('#dialog-title')?.insertAdjacentHTML('beforeend',
      '<small data-recovery>Graphics unavailable. <button type="button" data-cmd="retryGraphics">Retry graphics</button></small>');
    modal.querySelector('[data-cmd="retryGraphics"]')?.focus();
  }
  function graphicsFailure(error){
    console.error(error);
    sceneLost=true;
    clearInput();
    if(!panel)show('menu');
    offerGraphicsRetry();
  }
  // Keep boot and explicit retries on their own error paths.
  function drawScene(resize=false){
    try{
      if(resize)V.resize();
      V.render(g,opts.quiet,opts.creatures);
      return true;
    }catch(error){
      graphicsFailure(error);
      return false;
    }
  }
  const menuButtons=new Set(['scout','rally','camera','style','sound','speed','motion','graphics']);
  function activateButton(button){
    if(button.disabled)return;
    let {cmd,arg}=button.dataset;
    // A queued purchase or craft must belong to the current dialog.
    if(button.isConnected===false&&(
      Object.hasOwn(actionPanel,cmd)||arg==='pack'||['pin','retryVictory','search','backNoz','forge'].includes(cmd)))return;
    // A tap from the previous map could undo the new marker.
    if((cmd==='mapVaultPin'||cmd==='mapDigPin')&&button.isConnected===false)return;
    // A queued close belongs only to the dialog that offered it.
    if(cmd==='close'&&(!panel||button.isConnected===false))return;
    // Closed dialogs retain their buttons until the next redraw. G, X, O and V dispatch directly.
    if(menuButtons.has(cmd)&&!currentMenuControl(button))return;
    // Rune strike shares its command and index between the HUD and Spells.
    if(cmd==='power'&&modal.contains&&modal.contains(button)!==!!panel)return;
    if(/^-?\d+$/.test(arg))arg=+arg;
    dispatch(cmd,arg);
  }
  // A swipe can suppress the next native click. Touch Use and secondary taps commit on
  // pointerup, so ignore the compatibility click for that same contact.
  // Opening a dialog on release can redirect that click to a recipe or
  // the backdrop. A fresh press or keyboard activation remains independent.
  // A later tap can commit before the previous native click arrives.
  // Bound history for browsers that omit clicks and allocate fresh IDs.
  function rememberTouch(id){
    if(id==null)return;
    const ids=mouse.committedTouches??=new Set();
    ids.add(id);
    if(ids.size>16)ids.delete(ids.values().next().value);
  }
  function followsCommittedTouch(e){
    if(e.detail&&mouse.committedTouches?.has(e.pointerId))return true;
    return e.detail&&mouse.usedTouch!=null&&
      (e.pointerId==null?mouse.anonymousUseClick:e.pointerId===mouse.usedTouch);
  }
  document.addEventListener('click',e=>{
    if(followsCommittedTouch(e))return;
    const b=e.target.closest('button[data-cmd]');
    if(!b||!g)return;
    const {cmd}=b.dataset;
    // A reopened dialog must receive its own confirmation before replacing progress.
    if(b.isConnected===false&&['fresh','save','restore','retry'].includes(cmd))return;
    if(cmd==='use'&&e.detail&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||
      !e.pointerType&&mouse.touchUsePending))return;
    if((cmd==='attack'||cmd==='guard'||cmd==='lock')&&e.detail)return;
    const touchClick=e.detail&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents);
    // On portrait screens the new Use button can occupy Search room's spot.
    if(touchClick&&b.dataset.arg===searchRoomId()&&
      (panel==='menu'&&cmd==='search'||panel==='map'&&cmd==='mapSearch')){
      mouse.rearTap=commitUse(e,()=>activateButton(b),'search');
      return;
    }
    if(mouse.shopTap&&(b.disabled||b.isConnected===false))return;
    if(repeatShopClick(e))return;
    const shopping=e.detail&&(cmd==='forge'&&b.dataset.arg==='shop'||cmd==='backNoz');
    const touchRest=panel==='camp'&&cmd==='rest'&&touchClick;
    // Replacing the prompt can restart the native click count at one.
    const prior=mouse.rearClick;
    mouse.rearClick=null;
    if(cmd==='approach'&&e.detail&&e.pointerType==='mouse'&&repeatApproach(prior,e))return;
    if(cmd==='use'&&e.detail&&e.pointerType==='mouse'&&e.button===0){
      if(prior&&Math.hypot(e.clientX-prior.x,e.clientY-prior.y)<=12&&rapidRearUse(prior,e))return;
      mouse.rearClick=commitUse(e,()=>activateButton(b));
      return;
    }
    // Enter or Space activates a focused button through a native click.
    // The replacement prompt can lose focus before the second keydown.
    if(cmd==='use'&&e.detail===0&&b.matches?.('button[data-cmd]:focus-visible')){
      keyboardUse(e,()=>activateButton(b));
      return;
    }
    activateButton(b);
    if(shopping&&panel===(cmd==='forge'?'forge':'shop'))
      mouse.shopTap={panel,x:e.clientX,y:e.clientY,at:e.timeStamp};
    if(touchRest&&!panel)mouse.restTap={x:e.clientX,y:e.clientY,at:e.timeStamp};
  });
  modal.addEventListener('cancel',e=>{e.preventDefault();close();});
  // A second native dismissal can ignore preventDefault and hide the ending
  // after cancel has restored it. Intentional closes clear panel first.
  modal.addEventListener('close',()=>{
    if(panel&&!modal.open)modal.showModal();
  });
  // The new dialog can put a recipe or the backdrop under the same finger.
  function repeatShopClick(e){
    const prior=mouse.shopTap;
    mouse.shopTap=null;
    const windowMs=e.detail>1?500:250;
    return prior&&e.detail&&panel===prior.panel&&e.timeStamp>=prior.at&&
      e.timeStamp-prior.at<=windowMs&&Math.hypot(e.clientX-prior.x,e.clientY-prior.y)<=12;
  }
  modal.addEventListener('click',e=>{
    if(e.target!==modal||followsCommittedTouch(e)||repeatShopClick(e))return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  // Spending a room resource can immediately expose an unrelated action
  // beside or behind Macar. Ignore one quick repeat unless he turns to it.
  function commitUse(e,activate,act=lastUseTarget?.act){
    const {n,ix}=g.s;
    const search=(act==='search'||act==='barrel'||act==='tools')&&!g.floor.searched.includes(ix);
    const draw=act==='brazier'&&g.floor.spentBraziers?.[ix]!==true;
    const patrol=(search||draw)&&g.approach()?.ix;
    activate();
    const spent=search&&g.floor.searched.includes(ix)||draw&&g.floor.spentBraziers?.[ix]===true;
    // After Search or Draw disappears, Approach can slide under a second tap.
    if(spent&&Number.isInteger(patrol)&&g.approach()?.ix===patrol)
      return {floor:n,ix,patrol,x:e.clientX,y:e.clientY,at:e.timeStamp};
    const next=lastUseTarget?.act;
    const exposed=next==='trap'||next==='panel'||next==='forge';
    if(exposed&&spent)
      return {floor:n,ix,act:next,x:e.clientX,y:e.clientY,at:e.timeStamp};
    return null;
  }
  function repeatApproach(prior,e){
    return prior?.patrol!=null&&prior.floor===g.s.n&&prior.ix===g.s.ix&&
      e.timeStamp>=prior.at&&e.timeStamp-prior.at<=250&&
      Math.hypot(e.clientX-prior.x,e.clientY-prior.y)<=12&&g.approach()?.ix===prior.patrol;
  }
  function keyboardUse(e,activate){
    mouse.rearClick=null;
    const prior=rearKey;
    rearKey=null;
    if(!rapidRearUse(prior,e))rearKey=commitUse(e,activate);
  }
  function rapidRearUse(prior,e){
    if(!prior||prior.patrol!=null||prior.floor!==g.s.n||prior.ix!==g.s.ix||
       !(e.timeStamp>=prior.at&&e.timeStamp-prior.at<=250))return false;
    const item=g.nearby();
    if(item?.act!==prior.act)return false;
    const diff=Math.abs(angle(bearing(g.p,item)-g.p.yaw));
    return diff>Math.PI/2||(prior.act==='panel'||prior.act==='trap')&&diff>=MacarWorld.useAngle;
  }
  document.addEventListener('keydown',e=>{
    // Input methods use number keys to select candidates. Keep keyup active
    // so movement pressed before composition can still stop.
    if(e.isComposing||e.keyCode===229)return;
    if(!g||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.target?.type==='range'&&/^(Arrow|Home|End|Page)/.test(e.key)&&
      (panel||!modal.contains?.(e.target)))return;
    // Shift changes the printed digits during a sprint. Keep the number
    // row active for combat and the rune picker, never for story choices.
    const digit=panel==='powers'?/^Digit[1-5]$/.test(e.code):
      panel==='pack'?e.code==='Digit4':!panel&&/^Digit[1-4]$/.test(e.code);
    const k=digit?e.code.slice(-1):e.key.toLowerCase();
    // Shift+Tab enters HUD navigation. Keep plain Tab as the pack shortcut
    // until focus reaches a control, then allow movement in both directions.
    // A closed dialog can retain focus until the browser delivers its close event.
    if(!panel&&k==='tab'&&(e.shiftKey||
      (e.target?.matches?.('button[data-cmd]:focus-visible')&&!modal.contains?.(e.target))))return;
    // Let keyboard-focused HUD buttons receive native Enter/Space clicks.
    // Mouse-focused controls keep the usual game-wide use/dodge shortcuts.
    if(!panel&&(k==='enter'||k===' ')&&e.target?.matches?.('button[data-cmd]:focus-visible')&&!modal.contains?.(e.target)){
      if(e.repeat)e.preventDefault();
      return;
    }
    if(k==='v'){
      e.preventDefault();
      if(!e.repeat)dispatch('sound');
      return;
    }
    audioStart();
    const keys={m:'map',i:'pack',p:'pack',j:'journal',escape:'menu',h:'help',e:'use',' ':'dodge',enter:'use',
      o:'camera',x:'rally',g:'scout',z:'lock',q:'power',r:'powers','3':'powers','4':'potion',f:'search',t:'camp',k:'forge',l:'leader',b:'approach',tab:'pack'};
    if(panel){
      // A held Escape must not cancel the dialog it just opened.
      // A held Enter can otherwise activate a newly focused confirmation
      // or repeat a purchase through the browser's default button click.
      // Space held for Dodge must not arm a newly focused button on repeat.
      if(e.repeat&&(k==='escape'||k==='enter'||k===' '&&e.target?.matches?.('button[data-cmd]')))e.preventDefault();
      // Tab belongs to native dialog focus navigation, including Shift+Tab.
      if(e.repeat||k==='tab')return;
      if(ringChoiceOpen()&&/^[12]$/.test(k))dispatch('ring',k==='1'?'kin':'macar');
      // In the rune picker, 3 selects Deadeye before the general panel toggle.
      else if(panel==='powers'&&/^[1-5]$/.test(k)){
        if(runeAvailable(+k-1))dispatch('power',+k-1);
      }else if(panel===keys[k]&&k!=='escape')close();
      else if(panel==='shop'&&keys[k]==='forge')dispatch('forge','shop');
      else if(panel==='pack'&&k==='4'&&canDrinkFromPack('potion'))dispatch('potion','pack');
      else if(panel==='pack'&&keys[k]==='camp')dispatch('camp','pack');
      else if(panel==='camp'&&detail==='pack'&&keys[k]==='pack')dispatch('pack','camp');
      else if((panel==='pack'&&keys[k]==='forge')||(panel==='forge'&&keys[k]==='pack'))dispatch(keys[k]);
      else if(k==='e'&&(panel==='speech'||panel==='remains'||panel==='candle'||panel==='stone'))close();
      return;
    }
    if(!e.repeat&&guideUntil>g.time&&k==='e'&&!g.nearby()){dispatch('dismissGuide');return;}
    if(['w','s','a','d','arrowleft','arrowright','arrowup','pagedown','pageup','arrowdown','shift','c','1','2'].includes(k)){
      e.preventDefault();
      // A key held across pause or focus loss must be released before rearming.
      if(e.repeat)return;
      if(!held.has(k))held.set(k,new Set());
      held.get(k).add(e.code||k);
      if(k==='2')pendingGuard.add('key');
      if(k==='1')dispatch('attack');
    }else if(keys[k]){
      e.preventDefault();
      if(e.repeat)return;
      if(keys[k]==='use')keyboardUse(e,()=>dispatch('use'));
      else dispatch(keys[k],k==='q'?0:undefined);
    }
  });
  document.addEventListener('keyup',e=>{
    // Shift can turn a held 1 into ! before release. Match the physical key.
    const code=e.code||e.key.toLowerCase();
    for(const [key,codes] of held){
      if(codes.delete(code)&&!codes.size)held.delete(key);
    }
  });
  game.addEventListener('contextmenu',e=>e.preventDefault());
  function look(dx,dy,touch=false,owner=turn||mouse){
    // Reject faulty deltas before they can release a tracked foe.
    if(!Number.isFinite(dx))dx=0;
    if(!Number.isFinite(dy))dy=0;
    if(!dx&&!dy)return;
    const scale=(touch ? .0058:.00235)*({Slow:.63,Fast:1.53}[opts.speed]||1);
    if(g.locked){
      // Use net motion within this drag or pointer-lock sweep. A mouse
      // reporting many small deltas must work just like one large delta.
      // Only captured mouse sweeps lack an explicit gesture boundary.
      if(!owner.track||(owner===mouse&&g.time-owner.track.at>.2))owner.track={x:0,y:0};
      const drift=owner.track;
      drift.x+=dx;drift.y+=dy;drift.at=g.time;
      if(Math.hypot(drift.x,drift.y)*scale<.055)return;
      dx=drift.x;dy=drift.y;
      owner.track=null;g.locked=null;
    }
    g.face(dx*scale,-dy*scale);
  }
  function freeLook(){manualLook=true;}
  function capture(){
    if(!game.requestPointerLock){freeLook();return;}
    try{game.requestPointerLock()?.catch(freeLook);}catch{freeLook();}
  }
  document.addEventListener('pointerlockerror',freeLook);
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===game){
      manualLook=false;
      // A pending mouse capture may resolve during an independent finger or pen drag.
      if(!turn?.touch&&!turn?.pen)turn=null;
      ignoreUnlock=false;$('tip').hidden=true;
      if(panel||duelBox)release();
    }else{
      clearInput();
      if(!panel&&!duelBox&&!ignoreUnlock&&g)show('menu');
      ignoreUnlock=false;
    }
  });
  document.addEventListener('mousemove',e=>{
    if(!panel&&g&&document.pointerLockElement===game){
      look(e.movementX,e.movementY,false,mouse);
      if(e.movementX||e.movementY)mouse.lookChanged=true;
    }
  });
  document.addEventListener('pointerdown',e=>{
    rearKey=null;
    const dismissed=mouse.restTap,prior=mouse.rearTap;
    mouse.restTap=null;mouse.rearTap=null;
    mouse.anonymousUseClick=false;
    if(e.pointerId===mouse.usedTouch)mouse.usedTouch=null;
    // A different finger can press before the previous contact's click arrives.
    mouse.committedTouches?.delete(e.pointerId);
    if(panel||!g)return;
    // A new down starts a new contact. Chorded mouse buttons arrive as moves.
    // Discard a missed release only for the reused ID, without firing a tap.
    const id=e.pointerId;
    if(id!=null&&(id===turn?.id||id===thumb?.id||id===mouse.promptTap?.id||
      id===attackPointer||id===blockPointer))up({type:'pointercancel',pointerId:id});
    // Only the pen tip and the guard barrel button own game input.
    if(e.pointerType==='pen'&&e.button!==0&&e.button!==2)return;
    audioStart();
    // Only the very next contact can complete a tap-and-hold. A second
    // finger may look or attack without stealing an active sneak.
    // A new primary touch starts a fresh contact sequence. An old secondary
    // tap may have lost both release and cancellation outside the document.
    if(e.pointerType==='touch'&&e.isPrimary){
      mouse.promptTap=null;
      // Only a touch can own the stick. A new primary starts a fresh gesture.
      if(thumb)up({type:'pointercancel',pointerId:thumb.id});
      if(turn?.touch)turn=null;
      if(mouse.touchAttack&&attackPointer!=null)up({type:'pointercancel',pointerId:attackPointer});
      if(mouse.touchGuard&&blockPointer!=null)up({type:'pointercancel',pointerId:blockPointer});
    }
    const tap=mouse.padTap;
    mouse.padTap=null;
    if(thumb)thumb.canTap=false;
    const button=e.target.closest('[data-cmd]'),cmd=button?.dataset.cmd;
    if(e.pointerType!=='mouse'||e.button!==0||(cmd!=='use'&&cmd!=='approach'))mouse.rearClick=null;
    if(e.pointerType!=='touch')mouse.touchUsePending=false;
    else if(cmd==='approach'&&repeatApproach(prior,e)){
      rememberTouch(e.pointerId);
      mouse.usedTouch=e.pointerId;
      mouse.anonymousUseClick=true;
      return;
    }else if(cmd==='use'){
      mouse.touchUsePending=true;
      // A rapid repeat can land on an off-axis action at the same screen position.
      if(prior&&Math.hypot(e.clientX-prior.x,e.clientY-prior.y)<=12&&rapidRearUse(prior,e)){
        rememberTouch(e.pointerId);
        mouse.usedTouch=e.pointerId;
        mouse.anonymousUseClick=true;
        return;
      }
      // A double tap on Rest can land on Use as the dialog disappears.
      // Ignore only the next press at the same spot, never a chain of Uses.
      if(dismissed&&e.isPrimary&&e.timeStamp>=dismissed.at&&e.timeStamp-dismissed.at<=250&&
        Math.hypot(e.clientX-dismissed.x,e.clientY-dismissed.y)<=12)return;
    }
    // A second finger can tap actions while the first steers or holds sneak.
    if(e.pointerType==='touch'&&(cmd==='use'||e.isPrimary===false&&
      (cmd==='approach'||cmd==='dismissGuide'||persistentTouchAction(cmd)))){
      if(button.disabled)return;
      // A pause control takes priority over a pending spend. Ignore the
      // cancelled contact's compatibility click even after the panel closes.
      if(mouse.promptTap&&spendsOnRelease(mouse.promptTap.button.dataset.cmd)&&touchPanel(cmd)){
        rememberTouch(mouse.promptTap.id);
        mouse.promptTap=null;
      }
      // A rejected second tap must not run later as a native click.
      if(mouse.promptTap)rememberTouch(e.pointerId);
      else mouse.promptTap={id:e.pointerId,button};
      return;
    }
    if(cmd==='lock'){
      // Only primary pointer activation toggles tracking; secondary buttons
      // on the HUD must not unexpectedly change the camera target.
      if(e.pointerType==='touch'||e.button===0)dispatch('lock');
      return;
    }
    if(cmd&&cmd!=='attack'&&cmd!=='guard')return;
    if(cmd==='guard'&&e.pointerType==='mouse'&&e.button!==0&&e.button!==2)return;
    if(cmd==='guard'||e.button===2){
      if(blockPointer!=null&&blockPointer!==e.pointerId)return;
      mouse.touchGuard=e.pointerType==='touch';
      pendingGuard.add(e.pointerId);mouse.block=true;blockPointer=e.pointerId;blockButton=e.button===2?2:1;return;
    }
    if(e.pointerType==='mouse'&&e.button!==0)return;
    // Mouse capture must not turn a touch or stylus gesture into a strike.
    if(cmd==='attack'||(e.pointerType==='mouse'&&document.pointerLockElement===game)){
      beginStrike(e);return;
    }
    const x=e.clientX,y=e.clientY;
    if(e.pointerType==='touch'&&x<innerWidth*.41&&y>innerHeight*.32){
      if(!thumb){
        // A new stick owns the direction even if Dodge is still held.
        if(mouse.promptTap)delete mouse.promptTap.direction;
        const sneak=!!tap&&e.timeStamp>=tap.at&&e.timeStamp-tap.at<=300&&Math.hypot(x-tap.x,y-tap.y)<=36;
        mouse.stride=null;
        thumb={id:e.pointerId,x,y,at:e.timeStamp,sneak,canTap:!sneak};
        stick.className=sneak?'sneak':'active';
        // Clamp the display only. Gesture distances still use the contact point.
        stick.style.left='max(var(--stick-min-x, 0px), '+x+'px)';
        stick.style.top='min(var(--stick-max-y, '+y+'px), '+y+'px)';
      }
      return;
    }
    if(turn)return; // An extra contact must not steal the active look gesture.
    // A late mouse lock error cannot turn an existing look gesture into a strike.
    turn={id:e.pointerId,x,y,amount:0,touch:e.pointerType==='touch',pen:e.pointerType==='pen',
      tapAttack:manualLook||e.pointerType==='mouse'};
    if(e.pointerType==='mouse'&&!manualLook){
      capture();
    }
  });
  const stickDeadZone=6;
  function beginStrike(e){
    if(attackPointer!=null&&attackPointer!==e.pointerId)return;
    mouse.touchAttack=e.pointerType==='touch';
    attackPointer=e.pointerId;mouse.attack=true;dispatch('attack');
  }
  function stickSprints(forward){return forward>.9;}
  function sampleStick(e){
    const u=e.clientX-thumb.x,v=thumb.y-e.clientY,distance=Math.hypot(u,v),k=Math.max(38,distance);
    // A faulty pointer sample must not end a held stride or enter its replay history.
    const untimed=e.timeStamp===undefined;
    if(!Number.isFinite(distance)||(!untimed&&!Number.isFinite(e.timeStamp)))return false;
    if(distance>stickDeadZone){
      thumb.canTap=false;
      // Keep both legs of a turn before the first frame. A direction
      // reported only at release must never replay a hold backwards.
      const continuing=e.type==='pointermove'&&!thumb.sampled&&thumb.deflectedAt!=null;
      // Untimed events still steer, but cannot establish a replay interval.
      if(untimed||(!continuing&&u*pad.side+v*pad.forward<=0)){
        thumb.paceChanges=null;
        thumb.deflectedAt=e.timeStamp;
        // A complete stride between frames may outlive either sneak input.
        thumb.strideSneak=sneakHeld();
        thumb.sampled=false;
      }else if(pad.side!==u/k||pad.forward!==v/k){
        // Keep the old vector until this sample, even when both speeds are walking.
        (thumb.paceChanges??=[]).push({at:e.timeStamp,side:pad.side,forward:pad.forward});
      }
      pad.side=u/k;pad.forward=v/k;
    }else{
      thumb.paceChanges=null;
      thumb.deflectedAt=null;
      pad.side=pad.forward=0;
    }
    return true;
  }

  function dragDistance(e){
    return turn.amount+Math.abs(e.clientX-(turn.lastX??turn.x))+Math.abs(e.clientY-(turn.lastY??turn.y));
  }
  // With another button held, the final drag sample arrives as pointermove.
  function finishChordLook(e){
    if(e.button!==0||!e.buttons||(e.pointerType==='mouse'&&document.pointerLockElement===game))return;
    const dx=e.clientX-turn.x,dy=e.clientY-turn.y;
    if(dragDistance(e)<6)return;
    if(dx||dy)look(dx,dy,false);
    hud();
  }
  function finishGuard(id,cancelled){
    // A completed tap belongs to the next frame, even if the browser
    // reuses its pointer ID for a new contact that gets cancelled.
    if(pendingGuard.delete(id)&&!cancelled)pendingGuard.add('released');
    mouse.block=false;blockPointer=null;
  }
  document.addEventListener('pointermove',e=>{
    if(!g||panel)return;
    // A stylus can lift its tip while the barrel button stays down, or vice versa.
    if(e.pointerType==='pen'&&e.buttons!=null){
      // The tip owns look and the barrel owns Block. Either can lift first.
      if(e.pointerId===turn?.id){
        if(e.button===2&&(e.buttons&3)===3){
          turn.guarded=true;
          if(blockPointer==null){
            mouse.touchGuard=false;
            pendingGuard.add(e.pointerId);blockPointer=e.pointerId;blockButton=2;mouse.block=true;
          }
        }
        if(!(e.buttons&1)){
          finishChordLook(e);
          turn=null;
        }
        if(e.pointerId===blockPointer&&!(e.buttons&2)){
          finishGuard(e.pointerId,!e.buttons||e.button!==2);
        }
      }
      const ownerButton=e.pointerId===blockPointer?blockButton:1;
      if(!(e.buttons&ownerButton)){
        if(e.pointerId===blockPointer)finishGuard(e.pointerId,e.buttons===0||e.button!==(ownerButton===2?2:0));
        up(e);
        return;
      }
    }
    // Chorded mouse buttons send pointermove until the last button is up.
    if(e.pointerType==='mouse'){
      // A release outside the document can omit pointerup during drag-look.
      if(e.pointerId===turn?.id&&!(e.buttons&1)){
        finishChordLook(e);
        turn=null;
      }
      if(e.pointerId===attackPointer&&!(e.buttons&1)){mouse.attack=false;attackPointer=null;}
      if(e.pointerId===blockPointer&&!(e.buttons&blockButton)){
        // An explicit chord release completes a tap. A missing release seen
        // on a later movement should only clear the stale button state.
        finishGuard(e.pointerId,e.button!==(blockButton===2?2:0));
      }
      // When Block is already held, the left press arrives as a move.
      if(blockPointer===e.pointerId&&blockButton===2&&e.button===0&&
          (e.buttons&3)===3&&document.pointerLockElement!==game){
        // A finger can keep turning the camera during a mouse Strike.
        if(e.target?.closest?.('[data-cmd]')?.dataset?.cmd==='attack'){
          beginStrike(e);return;
        }
        if(!turn)turn={id:e.pointerId,x:e.clientX,y:e.clientY,amount:0,touch:false,guarded:true};
        return;
      }
      const dragging=turn?.id===e.pointerId;
      const pressedGuard=e.button===2&&(e.buttons&2);
      // A guard chord consumes the look tap even when another contact owns Block.
      if(dragging&&pressedGuard)turn.guarded=true;
      if(pressedGuard&&blockPointer==null&&(dragging||attackPointer===e.pointerId||document.pointerLockElement===game)){
        mouse.touchGuard=false;
        pendingGuard.add(e.pointerId);blockPointer=e.pointerId;blockButton=2;mouse.block=true;
      }
      if(document.pointerLockElement===game){
        if(e.button===0&&(e.buttons&1)&&!mouse.attack){
          beginStrike(e);
        }
      }
    }
    if(e.pointerType==='mouse'&&document.pointerLockElement===game)return;
    if(e.pointerId===thumb?.id){
      sampleStick(e);
      const dot=stick.querySelector('span');
      if(dot)dot.style.transform='translate('+pad.side*31+'px,'+(-pad.forward*31)+'px)';
    }else if(e.pointerId===turn?.id){
      // A manual-look tap also swings the maul. Keep the camera still
      // until the drag crosses the tap threshold, then apply the full delta.
      const x=e.clientX-turn.x,y=e.clientY-turn.y;
      turn.amount=dragDistance(e);
      turn.lastX=e.clientX;turn.lastY=e.clientY;
      if(manualLook&&turn.tapAttack&&!turn.guarded&&turn.amount<6)return;
      turn.x=e.clientX;turn.y=e.clientY;
      look(x,y,e.pointerType==='touch');
      if(x||y)mouse.dragChanged=true;
    }
  });
  function spendsOnRelease(cmd){
    return cmd==='dodge'||cmd==='power'||cmd==='potion';
  }
  function touchPanel(cmd){
    return ['powers','menu','map','pack','journal','hero'].includes(cmd);
  }
  function persistentTouchAction(cmd){
    return spendsOnRelease(cmd)||touchPanel(cmd);
  }
  function up(e){
    const tap=mouse.promptTap;
    if(tap&&tap.id===e.pointerId){
      mouse.promptTap=null;
      if(e.type!=='pointerup'||panel)return;
      // Release decides the tap, including a slide off the original button.
      // A compatibility click cannot restore or redirect a cancelled action.
      rememberTouch(tap.id);
      const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cmd]');
      const {cmd,arg}=tap.button.dataset;
      // Focus and potion counts can rebuild the toolbar during a tap.
      // Context prompts still require the original target.
      if(hit===tap.button||(persistentTouchAction(cmd)&&
         hit?.dataset.cmd===cmd&&hit.dataset.arg===arg)){
        if(cmd==='use'){
          mouse.usedTouch=tap.id;
          mouse.anonymousUseClick=true;
          mouse.rearTap=commitUse(e,()=>activateButton(hit));
        }else if(cmd==='dodge'&&tap.direction){
          // Only the stick has lifted. Keep keyboard movement live until Dodge commits.
          const {side,forward}=inputs();
          dispatch(cmd,{side:side+tap.direction.side,forward:forward+tap.direction.forward});
        }
        else activateButton(hit);
      }
      return;
    }
    if(e.pointerId===thumb?.id){
      // The movement finger can lift just before the Dodge finger.
      // Commit only on a valid button release and never reuse the vector.
      const start=thumb.deflectedAt;
      const validRelease=e.type==='pointerup'&&sampleStick(e);
      if(validRelease){
        if(tap?.button.dataset.cmd==='dodge')tap.direction={side:pad.side,forward:pad.forward};
        if(!thumb.sampled&&start!=null&&thumb.deflectedAt===start&&e.timeStamp>start&&(thumb.strideSneak||!held.has('c'))){
          const changes=thumb.paceChanges??[];
          changes.push({at:e.timeStamp,side:pad.side,forward:pad.forward});
          mouse.stride={start,changes,sneak:thumb.strideSneak};
        }
      }
      // Track the complete drag, including a return to the starting point.
      if(validRelease&&thumb.canTap&&e.timeStamp-thumb.at<=200&&
         Math.hypot(e.clientX-thumb.x,e.clientY-thumb.y)<=stickDeadZone){
        mouse.padTap={x:thumb.x,y:thumb.y,at:e.timeStamp};
      }
      thumb=null;pad.forward=pad.side=0;stick.className='';
      stick.querySelector('span')?.style.removeProperty('transform');
      stick.style.removeProperty('left');stick.style.removeProperty('top');
    }
    if(e.pointerId===attackPointer){mouse.attack=false;attackPointer=null;}
    if(e.pointerId===blockPointer)finishGuard(e.pointerId,e.type==='pointercancel');
    if(e.pointerId===turn?.id){
      let refreshAim=turn.touch&&turn.amount>=6;
      if(e.type==='pointerup'&&!panel&&(manualLook||e.pointerType==='touch'||e.pointerType==='pen')){
        // A short drag can end before the browser delivers its next move.
        const dx=e.clientX-turn.x,dy=e.clientY-turn.y;
        if(dragDistance(e)<6){
          if(manualLook&&turn.tapAttack&&!turn.guarded)dispatch('attack');
        }
        else{
          if(dx||dy)look(dx,dy,e.pointerType==='touch');
          refreshAim=true;
        }
      }
      turn=null;
      // The next tap may land before the periodic HUD update.
      if(refreshAim&&!panel&&g)hud();
    }
  }
  document.addEventListener('pointerup',up);
  document.addEventListener('pointercancel',up);
  // Cancel only the lifted contact, leaving other held controls active.
  // Losing capture alone does not mean the finger has lifted.
  function releaseLostPointer(e){
    if(e.pointerId==null)return;
    // A missed chord release can leave the other mouse or pen button held.
    // Cancel only the missing button, without turning a lost drag into a tap.
    if((e.pointerType==='mouse'||e.pointerType==='pen')&&e.buttons>0){
      if(!(e.buttons&1)){
        if(attackPointer===e.pointerId){mouse.attack=false;attackPointer=null;}
        if(turn?.id===e.pointerId)turn=null;
      }
      if(blockPointer===e.pointerId&&!(e.buttons&blockButton)){
        finishGuard(e.pointerId,true);
      }
    }
    if(e.buttons!==0)return;
    // A delayed click can still arrive after the document missed pointerup.
    if(mouse.promptTap?.id===e.pointerId)rememberTouch(e.pointerId);
    up({type:'pointercancel',pointerId:e.pointerId});
  }
  document.addEventListener('lostpointercapture',releaseLostPointer);
  let hoveredHint=null;
  function showHint(b){
    const tip=$('tip');
    tip.hidden=!b||modal.open;
    if(tip.hidden)return;
    const r=b.getBoundingClientRect();
    tip.textContent=b.dataset.hint;
    tip.style.top=(r.top<95?r.bottom+10:r.top-tip.offsetHeight-12)+'px';
    tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,Math.max(8,r.left+(r.width-tip.offsetWidth)*.5))+'px';
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||document.pointerLockElement)return;
    hoveredHint=e.target.closest('[data-hint]');
    showHint(hoveredHint);
  });
  document.addEventListener('pointerout',e=>{releaseLostPointer(e);hoveredHint=null;$('tip').hidden=true;});
  function saveOnLeave(){
    const confirming=panel==='reset'&&detail[0]===expectedSave;
    const checkVictory=panel==='won'&&!saveConflict;
    const failed=failedWrites.has(saveId);
    const saved=store(saveId,g.s);
    if(saved&&confirming)detail[0]=expectedSave;
    if(checkVictory&&(saveConflict||failed!==failedWrites.has(saveId))){
      show('won',saved?'saved':undefined);
      if(sceneLost&&graphicsRetry)offerGraphicsRetry();
    }
  }
  function pause(){
    if(!g)return;
    clearInput();saveOnLeave();if(!panel&&!duelBox)show('menu');
  }
  window.addEventListener('blur',pause);
  window.addEventListener('pagehide',e=>{
    // A back/forward-cache entry keeps the same game and input state alive.
    // Require deliberate resume even if blur or visibilitychange did not run.
    if(e?.persisted)pause();else if(g)saveOnLeave();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)pause();
    if(!sound)return;
    if(document.hidden)setAudioActive(false);else if(opts.sound)setAudioActive(true);
  });
  window.addEventListener('resize',()=>{
    if(g&&!sceneLost)drawScene(true);
    if(panel==='map')locatePlayer(false);
  });
  $('scene').addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    sceneLost=true;graphicsRetry=false;
    pause();
    modal.querySelector('[data-recovery]')?.remove();
    modal.querySelector('#dialog-title')?.insertAdjacentHTML('beforeend',
      '<small data-recovery>Graphics paused. Waiting for the scene to return.</small>');
  });
  function restoreScene(){
    if(!sceneLost)return;
    modal.querySelector('[data-recovery]')?.remove();
    try{
      V.prepare(software);
      if(g)V.render(g,opts.quiet,opts.creatures);
    }catch(error){
      offerGraphicsRetry();
      return;
    }
    sceneLost=false;
    if(graphicsRetry){
      const warning=panel==='pack'&&modal.querySelector('#pack-poison')||panel==='camp'&&g.timers.poison>0;
      const relief=panel==='menu'&&modal.querySelector('.relief [data-cmd="camp"]');
      (relief||modal.querySelector(warning?'#dialog-title':'[data-cmd="close"]'))?.focus({preventScroll:true});
    }
    graphicsRetry=false;
  }
  $('scene').addEventListener('webglcontextrestored',restoreScene);
  // A canvas cannot change context type until the document is reloaded.
  function startupGraphics(){
    const preferred=opts.software===true;
    if(!window.location?.search)return preferred;
    const url=new URL(window.location.href);
    const mode=url.searchParams.get('graphicsOnce');
    if(mode!=='software'&&mode!=='auto')return preferred;
    url.searchParams.delete('graphicsOnce');
    try{history.replaceState(history.state,'',url);}catch{} // Some file viewers restrict history.
    return mode==='software';
  }
  const software=startupGraphics();
  let loadingAssets=true,startingGraphics=false;
  async function boot(){
    const maps=window.MACAR_BOOK||fetch('src/campaign/maps/campaign-levels.json').then(r=>r.json());
    [book]=await Promise.all([maps,...Array.from($('art').querySelectorAll('img'),im=>im.decode())]);
    loadingAssets=false;startingGraphics=true;
    V.prepare(software);
    startingGraphics=false;
    const recovery=resume(applyCamera);
    hud(resumeThreat());
    startingGraphics=true;
    V.render(g,opts.quiet,opts.creatures);
    startingGraphics=false;
    $('loading').hidden=true;
    if(g.s.dead||g.s.won)show(g.s.won?'won':'dead');
    else if(poisonRescue(false))show('pack');
    else if(offerCheckpoint&&!pausedRead)show('load');
    // Legacy saves can have zero recorded steps even during a fight.
    const arrival=!g.s.combat&&!g.s.steps&&g.s.n===1&&!g.allies;
    if(duel)notify('Chapel duel · Read the blade');
    else if(recovery)notify(recovery,{arrival,story:arrival});
    else if(!storageOK)notify('Browser storage unavailable. This session is temporary.');
    else if(arrival)notify(opening,{story:true});
    else{
      const reminder=ringReminder();
      if(reminder)notify(reminder,{story:true});
    }
    startup?.finish();
    if(duel)duelPanel('The First Great Fight','Begin duel',()=>requestAnimationFrame(frame));
    else requestAnimationFrame(frame);
  }
  boot().catch(e=>{
    console.error(e);
    // A failed first draw must never autosave on blur, reload or pagehide.
    g=null;
    const message=loadingAssets?'The map or artwork could not load.':'The dungeon view could not start.';
    if(startup)startup.fail(message);
    else $('loading').textContent=message+' Reload the page to try again.';
    // A fresh document can switch canvas context even without storage access.
    const retry=$('retry-software');
    if(startingGraphics&&retry){
      retry.textContent=software?'Try automatic graphics':'Try software graphics';
      retry.hidden=false;
      retry.addEventListener('click',()=>{
        if(retry.hidden)return;
        const url=new URL(location.href);
        url.searchParams.set('graphicsOnce',software?'auto':'software');
        location.replace(url);
      });
    }
  });
})();
