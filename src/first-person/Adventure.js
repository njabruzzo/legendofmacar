/* One rules engine for the browser, offline book and headless campaign tests. */
(function (root) {
  'use strict';
  const {Chambers:C,CampaignTable:Table,ExitRules, L10, CraftingEngine:Craft}=root;
  const roster=C.kin;
  const kinIndex=new Map(roster.map((k,i)=>[k.key,i]));
  const tradeGoods=[
    {id:'potion',name:'Potion',cost:10},
    {id:'rations',name:'Rations',cost:5},
    {id:'starmetal',name:'Starmetal',cost:25}
  ];
  const gear={
    iron:['Seam hammer','hammer','1d8 bludgeoning',0],
    star_hammer:['Star-Peen Hammer','hammer','+1 to hit and damage',1],
    rune:['Rune Hammer','hammer','+2 to hit and damage',2],
    holy_hammer:['Holy Hammer','hammer','+3 to hit and damage',3],
    mail:['Miner’s mail','shield','Armor class 16',0],
    hide_cloak:['Hide Cloak','shield','+1 armor class',1],
    plate:['Adamantine plate','shield','+2 armor class',2]
  };
  const knownGear=id=>typeof id==='string'&&Object.hasOwn(gear,id);
  const eggGold=90;
  const actions={
    pordoom:['pordoom','Call to Pordum'],fendur:['fendur','Raise Fendur'],orbo:['orbo','Raise Orbo'],talpor:['talpor','Raise Talpor'],
    door:['door','Touch the ruby'],lever:['lever','Throw the lever'],lift:['lift','Ride the lift'],stair:['','Take the stairs'],
    chest:['chest','Open chest'],toy:['toy','Wind Froren’s toy'],crown:['crown','Examine the crown'],tooth:['altar','Take the tooth'],
    bronze:['altar','Pry out the bronze tooth'],noz:['noz','Talk to Noz'],forge:['anvil','Visit the forge'],
    pixie:['pixie','Cut the web'],eggs:['chest','Gather the golden eggs · '+eggGold+' gold'],ore:['crystal','Mine the seam'],
    hammer:['hammer','Claim the Holy Hammer'],anvil:['holyAnvil','Claim the Holy Anvil'],ritual:['altar','Prepare the altar'],
    smash:['anvil','Strike with the Holy Hammer'],return:['lift','Choose a floor'],summon:['altar','Recall the fallen']
  };
  const opening='The south gate caved in. Only you survived. Two quick knocks. One slow.';
  const voices=[
    '', '“Took you long enough. I wore my pick down to the haft. Is that Mam’s ring? I thought you’d buried it with me.”',
    '“I pinched the foreman’s keys on the way out. Went to pick the lock and my hand went straight through. Don’t you dare laugh.”',
    '“Stand here. Behind my shield. When the roof came down I could only cover one of you. I chose you, Macar.”',
    '“I said the names of the dead till I came to my own. Would you say it for me, little brother?”'
  ];
  const ring={
    kin:{label:'Slip it onto Pordum’s hand',effect:'+2 armor class for all four spirits',
      reply:'Pordum · “It fits. Macar, I can feel the weight of it.”',
      camp:'Pordum holds his hand over a coal till the ring glows red. “Macar. I can feel the fire.”',
      end:'The ring drops from Pordum’s finger into your palm. It’s still warm.'},
    macar:{label:'Wear it home for Mam',effect:'+1 armor class for Macar',
      reply:'Pordum · “Good. She’ll want to see it on a living hand.”',
      camp:'Pordum tries to turn the ring on your finger. “See that nick? That was my first tooth.”',
      end:'You knock on Mam’s door with the ring. Two quick knocks. One slow. The bolt slides back.'}
  };
  const validRing=who=>typeof who==='string'&&Object.hasOwn(ring,who);
  const fireside=[
    [2,'Fendur · “Found the spare key. Under the mat. Five years I spent learning that lock.”'],
    [3,'Orbo props his shield against your back. “Sleep. I’ve got the roof.”'],
    [4,'You say Talpor’s name. He smiles. “I’d forgotten how it sounded in your mouth.”'],
    [1,'Pordum taps his cup twice, then once. Your spoon answers before you think to move.']
  ];
  const recipeIds=['healing_potion','cave_ale','marrow_draught','hide_cloak','star_hammer'];
  // A failed approach starts the encounter with a free attack for the sentry.
  // These options only apply on first contact, never to lords or guardians.
  const checks={
    goblin:['Bluff the sentry','The watchman is half asleep. Tell him the king wants the post moved two tunnels east.',5,11],
    goblinLeader:['Imitate the king','A stolen command in the king’s voice might send the patrol down the wrong shaft.',5,13],
    rat:['Divert the swarm','A rusted ore chute hangs above a side tunnel. Break the catch and let the rats chase the noise.',0,13],
    spider:['Read the silk','Every taut thread leads back to the nest. Find the slack ones before you put a boot down.',4,12],
    spiderHuge:['Slip through the web','Drop your pack below the lowest strand, step over a trip line and hold your breath.',1,12],
    wolf:['Calm the pack','The lead wolf is guarding a den. Keep your weapon lowered and give the pups a wide berth.',4,13],
    warg:['Draw off the pack','The scent of the pig pens rises through a vent. Force the grate open to draw the pack away.',0,15],
    orc:['Bypass the watch','The orcs are throwing bones against the wall. Cross the hall between throws.',1,13],
    drow:['Decode the signal','Six lanterns hang above the patrol. Flash the right pattern to order a change of watch.',3,14],
    hellHound:['Follow the slag','An orange seam cuts through the floor. Use its heat to hide your trail from the hounds.',4,15],
    duergar:['Recall the passphrase','The gate bears part of an old mining song. Finish the verse to pass the sentries.',3,14],
    wraith:['Speak a blessing','Give the nameless dead the burial prayer denied them in life.',4,15]
  };
  const mod=(n,m)=>((n%m)+m)%m;
  const attackHits=(die,bonus,ac)=>die===20||(die!==1&&die+bonus>=ac);
  const blankFloor=()=>({visited:[0],searched:[],cleared:[],looted:[],foes:{},guard:0,boss:false,lever:false});
  const startingXP=4001,brotherHPGain=5;
  const levelHP=i=>i?brotherHPGain:8;
  const validCrownChoice=value=>value==='wear'||value==='break';
  function recoverFlag(value){
    const flag=typeof value==='string'?value.trim().toLowerCase():value;
    if(flag==='false'||flag==='0'||flag===0)return false;
    if(flag==='true'||flag==='1'||flag===1)return true;
    return value;
  }
  function savedRank(value){
    if(typeof value!=='string')return value;
    const digit=value.trim();
    return /^[0-3]$/.test(digit)?Number(digit):0;
  }
  function recoverHealthLimits(state){
    // A damaged cap must never turn healing into damage. Preserve current HP.
    // Macar is always recruited. Never infer recruitment for his brothers.
    if(state.party[0].hp<=0&&!state.won){
      state.party[0].hp=0;
      state.dead=true;
    }
    if(state.party[0].hp>0&&!state.dead)state.party[0].up=true;
    const rank=state.talents?.vigor;
    const vigor=Number.isFinite(rank)?Math.min(3,Math.max(0,Math.floor(rank))):0;
    state.party.forEach((member,i)=>{
      if(member.max>0&&member.max>=member.hp)return;
      const earned=roster[i].hp+(state.lv-3)*levelHP(i)+(i?0:6*vigor);
      member.max=Math.max(member.hp,earned);
    });
  }
  // A legacy text level can support one missing cap only if every
  // remaining brother independently agrees. Macar may have trained Vigor.
  function confirmTextLevel(state){
    if(typeof state.lv!=='string'||!/^(?:[3-9]|10)$/.test(state.lv.trim()))return false;
    const gain=(Number(state.lv)-3)*brotherHPGain;
    if(state.party.filter(member=>member.max==null||member.max===0).length>1)return false;
    return state.party.every((member,i)=>!i||member.max==null||member.max===0||
      (member.max===roster[i].hp+gain&&member.hp<=member.max));
  }
  function levelFromBrothers(state,xp){
    // Vigor changes Macar's maximum HP. Brothers gain a fixed amount.
    let level=null,matches=0;
    for(let i=1;i<state.party.length;i++){
      const member=state.party[i];
      if(member.max<=0||member.max<member.hp)continue;
      const candidate=3+(member.max-roster[i].hp)/brotherHPGain;
      if(!Number.isInteger(candidate)||candidate<3||candidate>10)return 3;
      if(level!==null&&level!==candidate)return 3;
      level=candidate;
      matches++;
    }
    if(matches===4)return level;
    // A damaged cap requires independent evidence from the level or XP.
    if(matches===3&&(state.lv===String(level)||
      Number.isSafeInteger(xp)&&xp>=Table.FIGHTER_XP['F'+level]))return level;
    return 3;
  }
  function recoverExperience(state){
    // Preserve this expedition's roster and HP. Replaying level awards on
    // load would heal the party and grant the same hit points twice.
    // Apply the same earned minimum to numeric and legacy text counters.
    // A missing level can otherwise replay HP awards on the next XP gain.
    // Treat a corroborated text level like its numeric equivalent. Higher
    // XP can include a pending award that still needs to raise everyone's HP.
    if(confirmTextLevel(state))state.lv=Number(state.lv);
    const validLevel=Number.isInteger(state.lv)&&state.lv>=3&&state.lv<=10;
    const xp=typeof state.xp==='string'&&/^\d+$/.test(state.xp.trim())?Number(state.xp):state.xp;
    const rosterLevel=levelFromBrothers(state,xp);
    const level=validLevel?state.lv:rosterLevel;
    const threshold=Table.FIGHTER_XP['F'+level]??startingXP;
    // Legacy starting rosters can have numeric XP below the level III floor.
    const minimum=level===3&&typeof state.xp==='number'?0:threshold;
    state.xp=Number.isSafeInteger(xp)&&xp>=minimum?xp:threshold;
    state.lv=level;
    // Only correct an intact level when XP and the recovered roster agree.
    const limit=validLevel?rosterLevel:10;
    while(state.lv<limit&&state.xp>=Table.FIGHTER_XP['F'+(state.lv+1)])state.lv++;
  }
  const startingBag={gp:18,potion:3,ale:2,rations:4,barley:2,resin:1,hide:0,silk:0,bone:0,starmetal:0,ironstone:2,timber:1};
  function savedCount(value,minimum=0){
    const count=typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value):value;
    return Number.isSafeInteger(count)&&count>=minimum?count:minimum;
  }
  function recoverBag(bag){
    // Keep unknown items. Missing counts start empty so a reload never
    // replenishes the party or loses a later reward to undefined arithmetic.
    const restored={...bag};
    for(const key of Object.keys(startingBag)){
      restored[key]=savedCount(restored[key]);
    }
    return restored;
  }
  function fresh(rng){
    const rollStat=()=>Array.from({length:4},()=>Math.floor(rng()*6)+1).sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b);
    return {version:1,n:1,ix:0,dir:0,days:1,steps:0,kills:0,xp:startingXP,lv:3,focus:3,
      party:roster.map((r,i)=>({up:!i,hp:r.hp,max:r.hp,stats:r.stats||[rollStat(),rollStat(),Math.max(12,rollStat()+1),rollStat(),rollStat(),rollStat()]})),
      weapon:'iron',armor:'mail',gear:['iron','mail'],bag:{...startingBag},
      found:[],altar:[],flags:{},floors:{1:blankFloor()},combat:null,dead:false,won:false,smashes:0,
      log:[opening]};
  }
  // The prepared altar after the King's defeat already holds both relics.
  // The last escort's identity can establish victory after inventory recovery.
  function restoreAltarRelics(state){
    if(!state.flags.set||!state.floors[10]?.boss||!Array.isArray(state.found))return;
    for(const id of ['holy_hammer','holy_anvil'])if(!state.found.includes(id))state.found.push(id);
    if(!state.gear.includes('holy_hammer'))state.gear.push('holy_hammer');
  }
  function onlyEscorts(hall,group,boss){
    return group.length>0&&group.every(m=>m?.key!==boss&&hall.foes.includes(m?.key));
  }
  // Match only the campaign role assigned to this room. Preserve unknown
  // keys and let missing identities follow the existing evidence checks.
  function normalizeRoleKey(group,key){
    if(!Array.isArray(group))return;
    for(const foe of group){
      if(typeof foe?.key==='string'&&foe.key.trim()===key)foe.key=key;
    }
  }
  function recoverRoomHistory(state,maps){
    const {floors}=state;
    // Compare room ids consistently across search, loot, map and encounter checks.
    // Leave unknown entries intact so loading cannot erase future room records.
    for(let n=1;n<maps.length;n++){
      const floor=floors[n];
      if(!floor)continue;
      // Only whole scoops advance the cache. Keep unreadable records
      // closed to prevent duplicate rewards.
      if(floor.dig!=null){
        const blank=typeof floor.dig==='string'&&!floor.dig.trim();
        const stage=blank||typeof floor.dig==='object'?NaN:Number(floor.dig);
        floor.dig=Number.isFinite(stage)?Math.max(0,Math.min(3,Math.floor(stage))):3;
      }
      if(n===5&&typeof floor.gallerySpent==='string')floor.gallerySpent=recoverFlag(floor.gallerySpent);
      // Textual false values must not unlock stairs, vaults or the final ritual.
      for(const key of ['guard','lever','boss']){
        const value=floor[key];
        // Missing boss markers need the same encounter evidence as corrupt ones.
        if(value==null&&(key!=='boss'||n===1))continue;
        if(value===0||value===1||typeof value==='boolean')continue;
        const flag=recoverFlag(value);
        floor[key]=flag===true;
      }
      const door=maps[n].find(r=>r.action==='door');
      const guardians=door&&floor.foes?.[door.ix];
      if(guardians)normalizeRoleKey(guardians,Table.level(n).rubyGuardian.key);
      if(floor.guard||floor.lever){
        const group=guardians;
        // Ruby rooms have no regular spawns. An occupied room contradicts
        // both progress flags, even if a saved foe lost its guardian key.
        if(Array.isArray(group)){
          if(group.length){
            floor.guard=false;
            floor.lever=false;
          }else if(floor.lever){
            // An untouched door has no encounter record. A cleared group
            // and a pulled lever together outweigh a stale false marker.
            floor.guard=true;
          }
        }
      }
      for(const key of ['open','vaults','traps','awake','spentBraziers']){
        const flags=floor[key];
        if(flags==null)continue;
        // A partial or damaged save can replace an entire room flag map
        // with a primitive. Restore a writable map before gameplay reads it.
        if(typeof flags!=='object'){
          floor[key]={};
          continue;
        }
        for(let ix=0;ix<maps[n].length;ix++){
          // Fire prompts, light rendering and candle trails require a boolean.
          const value=flags[ix];
          if(typeof value==='string'||(key==='spentBraziers'&&(value===0||value===1))){
            flags[ix]=recoverFlag(value);
          }
        }
      }
      for(const field of ['visited','searched','cleared','looted']){
        const ids=floor[field];
        if(!Array.isArray(ids))continue;
        const seen=new Set();
        floor[field]=ids.flatMap(value=>{
          const id=typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value):value;
          if(!Number.isInteger(id)||id<0||id>=maps[n].length)return [value];
          if(seen.has(id))return [];
          seen.add(id);
          return [id];
        });
      }
      // Earlier saves put the prisoner in the Ogre Cave combat roster.
      // Preserve partial guard groups. A lone prisoner means the guards fell.
      if(n===4){
        const cave=maps[n].find(r=>r.id==='ogre-cave');
        const group=cave&&floor.foes?.[cave.ix];
        if(Array.isArray(group)&&group.length){
          const guards=group.filter(m=>{
            const key=typeof m?.key==='string'?m.key.trim():'';
            if(key)return key!=='ogress';
            return !(m?.name==='Ogress'&&typeof m.art==='string'&&m.art.trim()===C.art.ogress);
          });
          if(guards.length!==group.length){
            floor.foes[cave.ix]=guards;
            if(!guards.length){
              if(!Array.isArray(floor.cleared))floor.cleared=[];
              if(!floor.cleared.includes(cave.ix))floor.cleared.push(cave.ix);
            }
          }
        }
      }
      if(n===1)continue;
      // The saved roster still includes pending deaths until cleanup awards
      // the kill. Identify bosses and escorts by campaign key, never HP.
      const {key:boss,name}=Table.level(n).boss;
      const hall=maps[n].find(r=>r.foes.includes(boss));
      if(!hall)continue;
      const group=floor.foes?.[hall.ix];
      if(Array.isArray(group)&&group.length){
        normalizeRoleKey(group,boss);
        const bossName=boss==='beholder'?'The Eye Tyrant':name;
        const missingBossKey=m=>m&&m.key!==null&&typeof m.key!=='string'&&
          typeof m.art==='string'&&m.art.trim()===C.art[boss]&&
          typeof m.name==='string'&&m.name.trim()===bossName;
        for(const m of group){
          if(typeof m?.key==='string'&&!m.key.trim())delete m.key;
          // Victory and combat recovery need the same name. Preserve explicit null keys.
          if(missingBossKey(m))m.name=bossName;
        }
        // Resolve omitted identities before trusting a stale victory marker.
        // Only the campaign boss in its own hall can contradict that marker.
        const matchesBoss=m=>m?.key===boss||missingBossKey(m);
        // Camp reads the hoard before the party returns to IX. A pending
        // death can precede the living dragon, so keep each record's counts.
        if(boss==='redDragon')for(const dragon of group){
          if(dragon?.key===undefined&&matchesBoss(dragon))dragon.key=boss;
          if(dragon?.key!==boss)continue;
          if(typeof dragon.breathDay==='string')dragon.breathDay=savedCount(dragon.breathDay);
          if(typeof dragon.breathsUsed==='string')dragon.breathsUsed=savedCount(dragon.breathsUsed);
        }
        if(group.some(matchesBoss)){
          // A stale flag on an escort or a separate patrol cannot grant victory.
          for(const room of maps[n]){
            const roster=floor.foes[room.ix];
            if(!Array.isArray(roster))continue;
            for(const m of roster){
              if(room===hall&&matchesBoss(m))continue;
              // Let normal identity recovery use the patrol's own name and art.
              if(m?.key===boss)delete m.key;
              if(m?.boss)m.boss=false;
            }
          }
          // Preserve established travel and a ritual already underway.
          const unlocked=n<10?floors[n+1]:recoverFlag(state.won)===true||recoverFlag(state.flags.set)===true;
          if(!unlocked)floor.boss=false;
        }else if(onlyEscorts(hall,group,boss))floor.boss=true;
      }else if(group==null||Array.isArray(group)){
        // A partial save can lose both clear markers during the final rite.
        // Confirm both fallen guards before trusting the altar flag alone.
        const throneCleared=n===10&&recoverFlag(state.flags.set)===true&&
          Array.isArray(floor.remains)&&hall.foes.every(key=>
            floor.remains.some(m=>m?.key===key&&m.art===C.art[key]));
        if(floor.cleared?.includes(hall.ix)||throneCleared)floor.boss=true;
      }
    }
  }
  class Game {
    constructor(book,state=null,rng=Math.random){
      this.rng=rng;
      this.maps=[null,...Table.LEVELS.map(l=>C.layout(l.level,book))];
      this.s=state||fresh(rng);
      if(state){
        recoverRoomHistory(state,this.maps);
        // A partial pack can omit a worn item. Keep it available after swapping
        // equipment and prevent a second material charge at the forge.
        if(!Array.isArray(state.gear))state.gear=[];
        for(const [slot,kind,starter] of [['weapon','hammer','iron'],['armor','shield','mail']]){
          const id=state[slot];
          // Preserve a known item even if the save put it in the wrong slot.
          if(knownGear(id)&&!state.gear.includes(id))state.gear.push(id);
          if(!knownGear(id)||gear[id][1]!==kind){
            state[slot]=starter;
            if(!state.gear.includes(starter))state.gear.push(starter);
          }
        }
        // Decode before health recovery and ritual progress read these flags.
        if(!validCrownChoice(state.flags.crownChoice))delete state.flags.crownChoice;
        state.dead=recoverFlag(state.dead)===true;
        state.won=recoverFlag(state.won)===true;
        for(const key of ['set','bronze','dust','toy']){
          if(Object.hasOwn(state.flags,key))state.flags[key]=recoverFlag(state.flags[key])===true;
        }
        // Keep the chosen weapon. Gear alone cannot establish quest progress.
        if(Array.isArray(state.found)){
          const hammer='holy_hammer';
          restoreAltarRelics(state);
          if(state.found.includes(hammer)){
            if(!state.gear.includes(hammer))state.gear.push(hammer);
          }else if(state.gear.includes(hammer)){
            const ix=this.maps[8].find(r=>r.action==='hammer')?.ix;
            const loot=state.floors[8]?.looted;
            if(Number.isInteger(ix)&&Array.isArray(loot)&&loot.includes(ix))state.found.push(hammer);
          }
        }
        // Selling the bronze tooth clears ownership. Restore its pickup
        // record first so a missing room marker cannot fund another sale.
        if(state.flags.bronze){
          for(let level=1;level<this.maps.length;level++){
            const loot=state.floors[level]?.looted;
            if(!Array.isArray(loot))continue;
            const room=this.maps[level].find(r=>r.action==='bronze');
            if(room&&!loot.includes(room.ix))loot.push(room.ix);
          }
        }
        for(let i=1;i<state.party.length;i++){
          const member=state.party[i];
          member.up=recoverFlag(member.up)===true;
          // The portrait and revival actions use zero for a dispersed spirit.
          if(member.hp<0)member.hp=0;
        }
        if(state.combat&&Object.hasOwn(state.combat,'dust'))
          state.combat.dust=state.flags.dust===true&&recoverFlag(state.combat.dust)===true;
        // Camp reads the history with includes and appends the next story.
        if(state.flags.tales!=null&&!Array.isArray(state.flags.tales))state.flags.tales=[];
        recoverExperience(state);
        state.bag=recoverBag(state.bag);
        // An unreadable day must not become NaN and reset daily dragon attacks.
        state.days=savedCount(state.days,1);
        state.steps=savedCount(state.steps);
        state.kills=savedCount(state.kills);
        // HUD, spells and fire bowls share the same three integer slots.
        // Preserve legacy digit strings but never refill unreadable charges.
        const power=savedRank(state.focus);
        state.focus=Number.isFinite(power)?Math.min(3,Math.max(0,Math.floor(power))):0;
        // Decode saved ranks before both health recovery and point accounting.
        for(const key of ['might','vigor','lore']){
          const rank=state.talents?.[key];
          if(typeof rank==='string')state.talents[key]=savedRank(rank);
        }
        recoverHealthLimits(state);
        // Victory and its XP belong to the last strike. A damaged counter
        // must leave that strike playable without replaying a completed rite.
        const total=L10.RITUAL.teeth;
        // Strikes only count once the altar has been prepared.
        const count=typeof state.smashes==='string'?savedCount(state.smashes):state.smashes;
        const strikes=state.flags.set&&Number.isFinite(count)?Math.floor(count):0;
        state.smashes=state.won?total:Math.max(0,Math.min(total-1,strikes));
      }
      this.fx={}; this.message='';
    }
    restoreEscortVictory(room){
      const boss=this.data.boss?.key;
      if(boss&&room.foes.includes(boss)&&onlyEscorts(room,this.floor.foes[room.ix],boss)){
        this.floor.boss=true;
        if(this.s.n===10)restoreAltarRelics(this.s);
      }
    }
    get floor(){ return this.s.floors[this.s.n]; }
    get rooms(){ return this.maps[this.s.n]; }
    get room(){ return this.rooms[this.s.ix]; }
    get data(){ return Table.level(this.s.n); }
    get next(){return this.rooms[this.room.exits[this.s.dir]];}
    get allies(){return this.s.party.filter(a=>a.up).length-1;}
    get enemies(){return this.floor.foes[this.s.ix]||[];}
    get target(){return this.enemies[this.s.combat?.target||0];}
    get stair(){return ExitRules.forLevel(this.s.n).stairsOpenOn==='lever'?this.floor.lever:this.floor.boss;}
    get stairRequirement(){return ExitRules.forLevel(this.s.n).stairsOpenOn==='lever'?'Throw the ruby lever':'Defeat the '+this.data.boss.name;}
    get unclaimedTooth(){
      const s=this.s;
      return s.n<=7&&!s.found.includes(this.data.quest.id)&&!s.altar.includes(this.data.quest.id);
    }
    get teeth(){return L10.RITUAL.toothIds.filter(id=>this.s.found.includes(id)).length; }
    // Keep both acquisition lists intact for revisits and older saves.
    // Preparing the altar places all seven teeth there, including missed ones.
    get carriedTeeth(){return this.s.flags.set?0:this.teeth;}
    get altarTeeth(){
      const {flags,smashes,altar,found}=this.s;
      if(flags.set)return Math.max(0,L10.RITUAL.teeth-smashes);
      // An overlapping legacy entry already counts in the pack.
      return L10.RITUAL.toothIds.filter(id=>altar.includes(id)&&!found.includes(id)).length;
    }
    get bonus(){return gear[this.s.weapon][3];}
    get ring(){return validRing(this.s.flags.ring)?ring[this.s.flags.ring]:null;}
    get canChooseRing(){return this.s.party[1].up&&!this.ring&&!this.s.combat&&!this.s.dead&&!this.s.won;}
    chooseRing(who){
      if(!this.canChooseRing||!validRing(who))return false;
      this.s.flags.ring=who;
      this.fx={ring:who};
      this.note('Mam’s ring · '+this.ring.effect);
      this.say(this.ring.reply);
      return true;
    }
    ac(i){
      const who=this.s.flags.ring;
      return roster[i].ac+(i===0?gear[this.s.armor][3]+(who==='macar'?1:0):who==='kin'?2:0);
    }
    get campTale(){
      const s=this.s;
      if(this.ring&&!s.flags.tales?.includes('ring'))return ['ring',this.ring.camp];
      const heard=s.flags.tales;
      return fireside.find(([i])=>s.party[i].up&&!heard?.includes(i)&&!heard?.includes(String(i)));
    }
    get campStory(){return this.campTale?.[1];}
    roll(sides){return 1+Math.floor(this.rng()*sides);}
    dice(d){
      // Saved attacks can supply damage. Keep invalid expressions out of the
      // roll loop and avoid consuming the random stream on recovery.
      if(typeof d!=='string'&&typeof d!=='number')return 1;
      const match=String(d).trim().match(/^(\d+)d(\d+)([+-]\d+)?$/i);
      if(!match)return Number.isSafeInteger(+d)&&+d>0?+d:1;
      const count=Number(match[1]),sides=Number(match[2]);
      let sum=Number(match[3]||0);
      if(count<1||count>100||sides<1||sides>1000||!Number.isSafeInteger(sum)||
        !Number.isSafeInteger(sum+count*sides))return 1;
      for(let i=0;i<count;i++)sum+=this.roll(sides);
      return Math.max(1,sum);
    }
    note(t){this.s.log.unshift(t); this.s.log.length=Math.min(100,this.s.log.length); return t;}
    say(t){this.message=this.note(t);}
    gearFit(id){
      const slot=gear[id][1]==='hammer'?'weapon':'armor';
      const current=this.s[slot];
      const delta=gear[id][3]-gear[current][3];
      return {slot,current,delta,upgrade:delta>0};
    }
    addGear(id){
      if(!knownGear(id))return;
      const s=this.s;
      if(!s.gear.includes(id))s.gear.push(id);
      const {slot,upgrade}=this.gearFit(id);
      if(upgrade)s[slot]=id;
    }
    xp(amount){
      const s=this.s;
      s.xp+=amount;
      while(s.lv<10 && s.xp>=Table.FIGHTER_XP['F'+(s.lv+1)]){
        s.lv++;
        s.party.forEach((p,i)=>{const gain=levelHP(i);p.max+=gain;if(p.hp>0)p.hp+=gain;});
        this.note('Level '+s.lv+' · The company grows stronger.');this.fx.level=s.lv;
      }
    }
    active(c=this.room){
      if(c===this.room && this.s.look!=null && this.s.look!==this.s.dir)return null;
      if(!c)return null;
      const s=this.s,f=this.floor;
      if(c.ix===0 && s.n>1) return 'return';
      if(c.action==='door'){
        if(!f.guard)return 'door';
        if(!f.lever)return 'lever';
        return s.n===10?'return':'lift';
      }
      if(c.action==='stair')return s.n===10?'return':'stair';
      // Altar preparation, not room loot, controls the repeatable final rite.
      if(c.action==='ritual')return s.flags.set?'smash':'ritual';
      // A stale room marker must neither hide a required relic nor allow
      // a tooth already carried or sent to the altar to be taken twice.
      if(c.action==='crown'||c.action==='tooth'||c.action==='hammer'||c.action==='anvil'){
        const id=this.data.quest.id;
        if(s.found.includes(id)||(s.n<=7&&s.altar.includes(id)))return null;
        return c.action==='crown'&&s.flags.crownChoice?'tooth':c.action;
      }
      if(c.action==='forge'||c.action==='noz')return c.action;
      // The saved roster decides who still lies at the entrance, even if a
      // partial save has stale room loot markers.
      const brother=kinIndex.get(c.action);
      if(brother>0)return s.party[brother].up?null:c.action;
      // The blessing is permanent even after its current combat reroll is spent.
      if(c.action==='pixie')return s.flags.dust?null:c.action;
      if(c.action==='toy'&&s.flags.toy)return null;
      if(f.looted.includes(c.ix))return null;
      return c.action;
    }
    hostile(c){return c && c.foes.length>0 && !this.floor.cleared.includes(c.ix);}
    approach(){
      const s=this.s;
      if(s.dead||s.won||s.combat||this.active())return null;
      const c=this.next;
      if(!Array.isArray(c?.foes)||!Number.isInteger(c.ix)||c.ix<0||c.ix>=this.rooms.length||!this.hostile(c)||this.floor.foes[c.ix])return null;
      return this.checkFor(c);
    }
    checkFor(c){
      const s=this.s;
      const foes=c?.foes;
      if(!Array.isArray(foes)||typeof foes[0]!=='string'||!Object.hasOwn(checks,foes[0]))return null;
      const bossKey=this.data.boss?.key;
      for(const key of foes){
        if(typeof key!=='string'||!Object.hasOwn(C.art,key)||key===bossKey)return null;
      }
      const option=checks[foes[0]];
      const [name,text,stat,dc]=option;
      const actor=s.party.reduce((best,p,i)=>p.up&&p.hp>0&&p.stats[stat]>s.party[best].stats[stat]?i:best,0);
      const bonus=Math.floor((s.party[actor].stats[stat]-10)/2)+Math.ceil(s.lv/4);
      return {name,text,ability:['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'][stat],actor:roster[actor].name,bonus,dc};
    }
    tryApproach(){
      const a=this.approach();if(!a)return;
      const c=this.next,d=this.roll(20),success=d===20||(d!==1&&d+a.bonus>=a.dc);
      if(success){
        this.floor.cleared.push(c.ix);this.move();
        this.xp(c.foes.reduce((sum,k)=>sum+this.monster(k).xp,0));this.fx.loot=true;
      }else this.move(0,true);
      this.fx.die=d;
      this.say(a.actor+' · '+a.ability+' '+d+(a.bonus>=0?' + ':' − ')+Math.abs(a.bonus)+' vs '+a.dc+(success?' · Passed unseen.':' · Spotted! The enemy acts first.'));
    }
    // Once the King falls, use the arrival lift when the next relic or
    // the altar is off the normal descent route. It serves all visited floors.
    get altarGuarded(){
      if(this.s.n!==10||!this.floor.boss||this.s.won)return false;
      const hall=this.rooms.find(r=>r.action==='ritual');
      return !!this.floor.foes[hall?.ix]?.some(m=>m.hp>0);
    }
    get riteLift(){
      const s=this.s;
      if(s.n===1||!s.floors[10]?.boss)return null;
      const hammer=s.found.includes('holy_hammer'),anvil=s.found.includes('holy_anvil');
      // A side trip to the earlier halls should not restart the descent.
      const awayFromRelics=s.n!==8&&s.n!==9;
      if(awayFromRelics&&!hammer&&!anvil)return ['The sacred forge','Take the lift to floors 8 and 9 for both relics'];
      if(s.n!==8&&anvil&&!hammer)return ['The sacred forge','Take the lift to floor 8 for the Holy Hammer'];
      if(awayFromRelics&&hammer&&!anvil)return ['The sacred forge','Take the lift to floor 9 for the Holy Anvil'];
      if(s.n<=8&&hammer&&anvil)return ['The final rite','Take the lift to floor 10 for the final rite'];
      return null;
    }
    objective(){
      const s=this.s;
      if(s.n===1 && !this.floor.guard && this.allies<4)return ['The fallen kin','Call back your brothers',this.allies+' / 4'];
      const lift=this.riteLift;
      if(lift)return lift;
      if(s.n>=8 && s.n<10 && !s.found.includes(this.data.quest.id))return ['The sacred forge','Recover the '+(s.n===8?'Holy Hammer':'Holy Anvil')];
      if(s.n===10){
        if(!this.floor.boss)return ['The last king','Defeat the Undying King'];
        if(s.won)return ['The final rite','The curse of Grond is broken'];
        if(this.altarGuarded)return ['The final rite','Clear the throne room'];
        if(!s.flags.set)return ['The final rite','Prepare the altar with both holy relics'];
        return ['The final rite','Strike the teeth with the Holy Hammer',s.smashes+' / '+L10.RITUAL.teeth];
      }
      // On IV the optional tooth is in a separate hall from the exit. Keep
      // the exit guidance, but give players a named landmark before they leave.
      const toothHint=s.n===4&&this.unclaimedTooth?' · Tooth in Hall of Names':'';
      if(this.floor.guard&&!this.floor.lever&&this.stair)return ['A way down','Throw the lift lever or take the stairs to floor '+(s.n+1)+toothHint];
      if(this.floor.lever||this.stair)return ['A way down','Descend to floor '+(s.n+1)+toothHint];
      if(this.floor.guard)return ['The ruby door','Throw the lift lever'+toothHint];
      if(s.n===1&&this.allies===4){
        return !this.unclaimedTooth
          ?['The Ruby Door','Defeat the six Thin Ones at the Ruby Door']
          :['The curse of Grond','Find the tooth in the Chapel of Teeth beyond the Ruby Door',this.teeth+' / 7'];
      }
      if(this.unclaimedTooth)return ['The curse of Grond','Find the electrum tooth',this.teeth+' / 7'];
      return ['The descent',s.n===1?'Wake the six Thin Ones':'Find the ruby or defeat the floor boss'];
    }
    // Route to the nearest unexplored frontier, without bypassing encounters.
    route(to){
      const seen=this.floor.visited,queue=[[this.s.ix]],touched=new Set(queue[0]);
      while(queue.length){
        const path=queue.shift(),end=path[path.length-1];
        if(end===to)return path;
        if(!seen.includes(end))continue;
        for(const ix of this.rooms[end].exits) if(ix>=0&&!touched.has(ix)){
          touched.add(ix);queue.push([...path,ix]);
        }
      }
      return null;
    }
    turn(d){this.s.dir=mod(this.s.dir+d,4);this.fx.turn=d;}
    move(side=0,ambushed=false){
      const s=this.s, facing=mod(s.dir+side,4), next=this.room.exits[facing];
      if(next<0){this.message='Solid stone. Turn to face an open passage.';this.fx.bump=true;return;}
      const from=s.ix;
      s.ix=next; s.look=s.dir; s.steps++; this.fx.step=side;
      if(!this.floor.visited.includes(next))this.floor.visited.push(next);
      if(this.hostile(this.room))this.begin(this.room.foes,from,false,ambushed);
    }
    walkTo(to){
      const route=this.route(to);
      if(!route)return;
      if(to===this.s.ix){this.s.dir=this.s.look??this.s.dir;return;}
      for(const ix of route.slice(1)){
        this.s.dir=this.room.exits.indexOf(ix); this.move();
        if(this.s.combat)break;
      }
    }
    treasure(vault=false){
      const b=this.s.bag,gp=10+this.dice('3d8')+this.s.n;
      b.gp+=gp;b.rations++;b.potion++;b.resin++;b.barley+=2;b.ironstone++;b.timber++;
      const metal=(this.s.n>=2?1:0)+(vault?1:0);
      if(metal)b.starmetal+=metal;
      if(vault)this.fx.vaultLoot={gp,metal};
      const source=vault?'Vault looted':'Chest opened';
      this.say(source+' · '+gp+' gold, '+(metal?metal+'\u00a0starmetal, ':'')+
        'a potion, rations, resin, 2 barley, ironstone and timber.');
      this.fx.loot=true;
    }
    search(){
      const s=this.s,r=this.room,b=s.bag;
      if(this.floor.searched.includes(r.ix)){this.message='You’ve searched this room.';return;}
      this.floor.searched.push(r.ix);
      const fendur=s.party[2];
      const d=this.roll(20),bonus=fendur.up&&fendur.hp>0?5:2;
      this.fx.die=d;
      const gold=d+bonus>=11?5+s.n:0;
      this.fx.search={bonus,gold};
      if(gold){
        b.potion++;b.rations++;b.gp+=gold;b.resin++;b.barley++;
        this.say('Search · '+d+' + '+bonus+' vs 11. Cache · Potion, rations, barley, resin and '+gold+' gold.');
      } else {
        b.timber++;this.say('Search · '+d+' + '+bonus+' vs 11. Just a length of sound timber.');
      }
    }
    restoredHealth(p,all){
      return all?p.max:Math.min(p.max,p.hp+Math.ceil(p.max*.4));
    }
    restore(all=false){
      const s=this.s;
      s.party.forEach(p=>{if(p.up)p.hp=this.restoredHealth(p,all);});
      s.focus=3;
    }
    camp(){
      const s=this.s;
      const tale=this.campTale;
      if(tale){
        (s.flags.tales??=[]).push(tale[0]);
        this.note(tale[1]);
      }
      // Hunger cannot strand a party with no resources or viable foes left.
      s.days++;
      const fed=s.bag.rations>0;
      if(fed)s.bag.rations--;
      this.restore(fed);this.fx.heal=true;
      this.say(fed?'Day '+s.days+' · The company shares a meal. Health and runes restored.':'Day '+s.days+' · A cold camp restores 40% health and your runes.');
    }
    // The Star-Peen Hammer is the only field recipe that uses starmetal.
    tradeLimit(id){
      if(id!=='starmetal')return '';
      if(this.s.gear.includes('star_hammer'))return 'Star-Peen Hammer owned';
      return this.s.bag.starmetal>0?'Enough for the Star-Peen Hammer':'';
    }
    craftBridge(){
      const s=this.s;
      return {getResource:k=>s.bag[k]||0,
        spendResources:cost=>{for(const k in cost)s.bag[k]-=cost[k];return true;},
        applyOutput:r=>{
          if(r.id==='healing_potion')s.bag.potion++;
          else if(r.id==='marrow_draught')s.bag.potion+=2;
          else if(r.id==='cave_ale')s.bag.ale+=2;
          else this.addGear(r.id);
        }
      };
    }
    craft(id){
      if(!recipeIds.includes(id)||this.s.gear.includes(id))return;
      const check=Craft.craftItem(id,this.craftBridge());
      if(check.ok)this.say(check.message);else this.message=check.message;
    }
    use(body=null){
      const s=this.s,f=this.floor,action=body?.act??this.active(),item=this.data.quest;
      if(!action){
        if(!this.next){this.turn(2);return;}
        this.move();
        if(!s.combat && !this.fx.bump && ['pordoom','orbo','fendur','talpor'].includes(this.active()))this.use();
        return;
      }
      const i=kinIndex.get(action);
      if(i>0){
        if(s.party[i].up)return;
        // Only a first awakening can repair a dormant spirit with no HP.
        // Already recruited casualties still require healing or camp.
        if(s.party[i].hp<=0)s.party[i].hp=Math.max(1,s.party[i].max);
        s.party[i].up=true;
        const origin=body?.origin??s.ix;
        if(!f.looted.includes(origin))f.looted.push(origin);
        let tail=roster[i].power+' is now available in combat.';
        if(this.allies<4)tail+=' The others lie beside you in the entrance hall.';
        if(this.allies===4)tail+=' All four spirits stand with you. '+this.objective()[1]+'.';
        this.fx.speech={name:roster[i].name,art:action,text:voices[i],tail,brother:i};
        this.note(roster[i].name+' · '+voices[i]);
        this.say(roster[i].name+'’s spirit joins the company.');this.xp(250);return;
      }
      switch(action){
        case 'door':this.begin(Array(this.data.rubyGuardian.count).fill(this.data.rubyGuardian.key),s.ix,true);return;
        case 'lever':f.lever=true;this.say('The chains begin to turn. The lift is ready.');this.fx.loot=true;return;
        case 'stair':if(!this.stair){this.message=this.stairRequirement+' to open the stair.';return;}
          this.fx.travel=s.n+1;return;
        case 'lift':this.fx.travel=s.n+1;return;
        case 'return':this.fx.panel='travel';return;
        case 'chest':this.treasure();break;
        case 'toy':
          this.fx.speech={name:'Froren’s toy',art:'toy',text:'“Greed made you dig. Power made you crawl. Seven teeth in seven halls. Miss a tooth and it goes home. Seek the hammer. Seek the stone.”',tail:'The Holy Hammer and Anvil lie beyond the eighth and ninth lords.'};
          this.note('Froren’s toy spoke of seven teeth, a hammer and an anvil.');s.flags.toy=true;break;
        case 'crown':this.fx.panel='crown';return;
        case 'tooth':
          s.found.push(item.id);
          this.say('Electrum Tooth '+s.n+' · The stone jaw snaps, then hangs open. '+
            (s.bag.gp>0?'A coin in your purse turns to dust.':'Your purse is empty.'));
          s.bag.gp=Math.max(0,s.bag.gp-1);this.xp(500);break;
        case 'noz':this.fx.panel='shop';return;
        case 'bronze':s.flags.bronze=true;this.say('A bronze tooth. No curse. Noz might buy it.');break;
        case 'pixie':s.flags.dust=true;this.say('The pixie dusts your eyelids with silver. She rerolls your first failed attack roll each fight.');break;
        case 'eggs':s.bag.gp+=eggGold;this.say('Three golden eggs · '+eggGold+' gold.');break;
        case 'ore':s.bag.starmetal+=3;s.bag.ironstone+=3;this.say('You chip loose three pieces each of starmetal and ironstone.');break;
        case 'forge':this.fx.panel='forge';return;
        case 'hammer':case 'anvil':
          s.found.push(item.id);if(action==='hammer')this.addGear(item.id);
          this.say(item.name+' recovered. '+(action==='hammer'?'Its runes answer your hand.':'It hums at the sound of your hammer.'));break;
        case 'ritual':
          if(!s.found.includes('holy_hammer')||!s.found.includes('holy_anvil')){
            this.message=this.riteLift?.[1]||'You need both holy relics. Return to the earlier floors from the lift.';return;
          }
          s.flags.set=true;s.weapon='holy_hammer';
          this.say('Seven teeth lie on the anvil. Seven fires burn.');return;
        case 'smash':{
          // Macar may have changed weapons or left the hall between strikes.
          const draw=s.weapon!=='holy_hammer';
          s.weapon='holy_hammer';
          s.smashes++;this.fx.swing=true;
          if(s.smashes===L10.RITUAL.teeth){
            this.xp(L10.RITUAL.xpOnce);s.won=true;this.say('The seventh tooth shatters. The curse of Grond is broken.');
          }else this.say((draw?'You draw the Holy Hammer. ':'')+'A tooth splits. Its flame dies. '+
            (this.altarTeeth===1?'One tooth remains.':this.altarTeeth+' teeth remain.'));
          return;
        }
      }
      if(!f.looted.includes(s.ix))f.looted.push(s.ix);
      this.fx.loot=true;
    }
    travel(to){
      const s=this.s,from=s.n;
      if(!Number.isInteger(to)||to<1||to>10||to===from)return;
      if(to>from && !s.floors[to] && (to!==from+1||!(this.stair||this.floor.lever)))return;
      if(to<from && !s.floors[to])return;
      if(this.unclaimedTooth){
        s.altar.push(this.data.quest.id);
        this.note('Grond’s unclaimed tooth returns to the final altar.');
        const ix=this.rooms.find(r=>['tooth','crown'].includes(r.action)).ix;
        if(!this.floor.looted.includes(ix))this.floor.looted.push(ix);
      }
      if(!s.floors[to]){
        s.floors[to]=blankFloor();
        this.xp(Math.max(0,this.data.pacing.cumulativeXp-s.xp));
        s.bag.potion+=2; s.bag.rations+=2;
        if(to===5)this.addGear('rune');
        if(to===7)this.addGear('plate');
        this.restore(true);
      }
      s.n=to; s.ix=0;s.dir=0;s.look=2;
      this.say('Floor '+to+' · '+this.data.name);this.fx.step=0;
    }
    monster(key){
      const table=this.data;
      const guard=key===table.rubyGuardian.key;
      const boss=key===table.boss?.key;
      const row=guard?table.rubyGuardian:boss?table.boss:table.residents.find(m=>m.key===key);
      const block=root['L'+this.s.n]?.MONSTERS?.[key]||{};
      const base={rat:4,goblin:6,beetle:9,kobold:5,koboldChief:12,centipede:3,spider:7,spiderHuge:13,fangedSkeleton:12};
      const hp=Math.round(row?.hp||block.hp||block.xpFormula?.hp||base[key]||10);
      const damage=guard?String(row.attack).replace(/^2 x /,''):block.attacks?.[0]?.damage||'1d6';
      const name=key==='thinOne'?'Thin One':key==='beholder'?'The Eye Tyrant':row?.name||block.name||C.pretty(key);
      // Book I expresses the undead wards in words. Use the same minimum
      // bonus as a +1 ward so the melee comparison also works after reload.
      const ward=row?.hitOnlyBy||block.hitOnlyBy||0;
      // Convert descending campaign AC to an ascending d20 target.
      return {key,art:C.art[key],name,hp,max:hp,ac:20-(row?.ac??block.ac??7),damage,boss,
        xp:guard?row.formula.xp:row?.xp||block.xp||25,
        ward:ward==='magic'||ward==='silver or magic'?1:ward};
    }
    begin(keys,from,guard,ambushed=false){
      const s=this.s;
      if(!this.enemies.length)this.floor.foes[s.ix]=keys.map(k=>this.monster(k));
      const initiative=ambushed?0:this.roll(20);
      s.combat={from,guard,round:1,target:0,dust:!!s.flags.dust,poison:0,initiative};
      this.fx.battle=true;this.fx.die=initiative;
      if(!ambushed)this.say('Initiative · '+initiative+' + 1. '+(initiative>=9?'You act first.':'The enemy strikes first.'));
      if(initiative<9)this.retaliate(false,true);
    }
    retreat(){
      const s=this.s; s.ix=s.combat.from;s.look=s.dir;s.combat=null;this.say('You fall back. Wounded foes hold their ground.');this.fx.step=2;
    }
    heal(i,amount){
      const p=this.s.party[i];
      if(p.up)p.hp=Math.min(p.max,p.hp+amount);
    }
    drinkFormula(type){
      return type==='ale'?{count:1,sides:10,bonus:0}:{count:2,sides:8,bonus:this.s.lv+3};
    }
    drink(type){
      const s=this.s;
      if(s.bag[type]<=0||s.party[0].hp===s.party[0].max){this.message=s.bag[type]?'Already at full health.':'Your flask is empty.';return false;}
      const {count,sides,bonus}=this.drinkFormula(type);
      const amount=this.dice(count+'d'+sides)+bonus;
      const old=s.party[0].hp;this.heal(0,amount);s.bag[type]--;
      this.say('Macar recovers '+(s.party[0].hp-old)+' HP.');this.fx.heal=true;return true;
    }
    blow(i,foe,guarding){
      const s=this.s,b=s.combat;
      let die=this.roll(20);
      const bonus=2+Math.ceil(s.lv/2)+(i===0?this.bonus+2:i===2?2:0);
      if(i===0&&b?.dust&&!attackHits(die,bonus,foe.ac)){
        const miss=die;
        die=this.roll(20);
        b.dust=false;
        this.fx.reroll={miss,die};
        this.note('Pixie dust · '+miss+' → '+die);
      }
      const crit=die===20,hit=attackHits(die,bonus,foe.ac);
      const roll=crit?'Critical':hit?'Hit':'Miss';
      if(i===0){this.fx.die=die;this.fx.hit=hit;this.fx.swing=true;}
      const dice=i?'1d6':'1d8';
      let amount=hit?this.dice(dice)+(crit?this.dice(dice):0)+(i?1:4+this.bonus):0;
      if(guarding)amount=Math.ceil(amount/2);
      const resisted=hit&&foe.ward>this.bonus;
      if(resisted)amount=Math.ceil(amount/2);
      foe.hp-=amount;
      const t=roll+' · '+die+' + '+bonus+' vs '+foe.ac+(amount?' · '+amount+' damage':'')+
        (resisted?' · Half damage · Needs +'+foe.ward:'');
      this.note(roster[i].name+' → '+foe.name+' · '+t);
      if(!i)this.message=t;
      return amount;
    }
    runeDamage(foe,damage){return damage;}
    power(i,targets){
      const s=this.s;
      if(!s.party[i]?.up||s.party[i].hp<=0||!s.focus){this.message='No rune available. Attack or guard to recharge.';return false;}
      s.focus--;this.fx.magic=true;
      let total=0;
      const hurt=(foe,base)=>{
        const damage=this.runeDamage(foe,base);
        total+=Math.min(foe.hp,damage);
        foe.hp-=damage;
      };
      if(i===0)(targets??this.enemies).slice(0,3).forEach(m=>hurt(m,this.dice('2d8')+s.lv));
      if(i===1){const e=targets?.[0]??this.target;hurt(e,this.dice('3d8'));e.ac=Math.max(7,e.ac-3);}
      if(i===2)(targets??this.enemies).slice(0,3).forEach(m=>hurt(m,this.dice('2d6')));
      let result=i===3?'Enemy attacks blocked.':total+' damage';
      if(i===4){
        let restored=0,revived=0;
        s.party.forEach((p,j)=>{
          const before=p.hp;
          this.heal(j,this.dice('2d8')+s.lv);
          restored+=p.hp-before;
          if(before<=0&&p.hp>0)revived++;
        });
        this.fx.heal=true;
        result='+'+restored+' HP'+(revived?' · '+revived+' revived':'');
      }
      this.say(roster[i].power+' · '+result);
      return true;
    }
    retaliate(guarding,opening=false){
      const s=this.s,b=s.combat;
      const targets=()=>s.party.map((p,i)=>p.up&&p.hp>0?i:-1).filter(i=>i>=0);
      const enemies=this.enemies.slice(0,opening?1:3);
      let damage=0;
      for(const e of enemies){
        const living=targets();
        const victim=guarding||this.roll(6)<=2?0:living[this.roll(living.length)-1];
        const blast=!opening && (e.boss||b.guard&&s.n>=3) && b.round%3===0;
        const roll=this.roll(20),atk=2+Math.floor(s.n*.7)+(e.boss?2:0);
        if(blast){
          for(const i of living){
            const save=this.roll(20)+3>=11+Math.floor(s.n/2);
            let hit=this.dice('1d6')+Math.ceil(s.n/2);
            if(save||guarding)hit=Math.floor(hit/2);
            s.party[i].hp=Math.max(0,s.party[i].hp-hit);damage+=hit;
            this.note(e.name+' · '+roster[i].name+(save?' saves':' fails the save')+' · −'+hit+' HP');
          }
        }else if(roll===20||roll!==1&&roll+atk>=this.ac(victim)+(guarding?3:0)){
          let hit=this.dice(e.damage);
          if(guarding)hit=Math.ceil(hit/2);
          s.party[victim].hp=Math.max(0,s.party[victim].hp-hit);damage+=hit;
          this.note(e.name+' → '+roster[victim].name+' · '+roll+' + '+atk+' · −'+hit+' HP');
          if((/spider|drow|centipede/i.test(e.key))&&this.roll(20)+4<12)b.poison=2;
        }else this.note(e.name+' misses '+roster[victim].name+' · '+roll+' + '+atk);
        if(!s.party[0].hp)break;
      }
      if(!opening&&b.poison){b.poison--;s.party[0].hp=Math.max(0,s.party[0].hp-2);damage+=2;this.note('Poison · Macar loses 2 HP.');}
      this.fx.hurt=damage;
      if(!s.party[0].hp)s.dead=true;
    }
    round(cmd,i){
      const s=this.s,b=s.combat,guarding=cmd==='guard';
      if(cmd==='flee'){this.retreat();return;}
      if(cmd==='target'){if(this.enemies[i]&&i<3)b.target=i;return;}
      if(cmd==='power'){if(!this.power(i))return;}
      else if(cmd==='potion'||cmd==='ale'){if(!this.drink(cmd))return;}
      else if(cmd==='attack'||guarding){
        this.blow(0,this.target,guarding);
        if(guarding||b.round%2===0)s.focus=Math.min(3,s.focus+1);
      }else return;
      const current=this.target;
      const firstAlive=()=>this.enemies.slice(0,3).find(e=>e.hp>0);
      let assists=0;
      for(let j=1;j<s.party.length;j++){
        const p=s.party[j];
        if(!p.up||p.hp<=0||!firstAlive()||cmd==='power'&&i===j)continue;
        assists+=this.blow(j,current.hp>0?current:firstAlive(),false);
      }
      if(s.flags.crownChoice==='wear'&&firstAlive()){firstAlive().hp-=2;assists+=2;}
      if(assists)this.message+=' · Kin '+assists;
      const dead=this.enemies.filter(m=>m.hp<=0);
      this.reward(dead);
      this.floor.foes[s.ix]=this.enemies.filter(m=>m.hp>0);
      b.target=Math.max(0,this.enemies.indexOf(current));
      if(!this.enemies.length){
        if(b.guard)this.floor.guard=true;
        else this.floor.cleared.push(s.ix);
        if(s.n===10 && this.floor.boss && this.room.action==='ritual')this.xp(Math.max(0,this.data.pacing.cumulativeXp-s.xp));
        s.combat=null;s.bag.rations+=this.roll(3)===1?1:0;
        this.fx.victory=true;this.say(b.guard?'The ruby goes dark. The lever is free.':'Victory · '+this.room.name+' is clear.');
        return;
      }
      if(cmd!=='power'||i!==3)this.retaliate(guarding||cmd==='power'&&i===2);
      b.round++;
    }
    reward(dead){
      const s=this.s;
      for(const m of dead){
        s.kills++;
        const gold=this.roll(6);
        s.bag.gp+=gold;this.xp(m.xp);
        if(m.boss)this.floor.boss=true;
        const drops=['+'+gold+' gold'];
        const collect=key=>{s.bag[key]++;drops.push('+1 '+key);};
        if(/spider/i.test(m.key))collect('silk');
        if(/rat|wolf|warg|hound|kobold/i.test(m.key))collect('hide');
        if(/skeleton|wight|thinOne/i.test(m.key))collect('bone');
        this.note(m.name+' falls · +'+m.xp+' XP · '+drops.join(' · '));
      }
    }
    act(cmd,i){
      const s=this.s;
      this.fx={}; this.message='';
      if(s.won||s.dead)return;
      if(s.combat){this.round(cmd,i);return;}
      switch(cmd){
        case 'turn':this.turn(i);break;
        case 'step':this.move(i);break;
        case 'route':this.walkTo(i);break;
        case 'check':this.tryApproach();break;
        case 'use':this.use();break;
        case 'travel':this.travel(i);break;
        case 'search':this.search();break;
        case 'camp':this.camp();break;
        case 'potion':case 'ale':this.drink(cmd);break;
        case 'equip':
          if(knownGear(i)&&s.gear.includes(i)){
            s[this.gearFit(i).slot]=i;
            this.say(gear[i][0]+' equipped.');
          }
          break;
        case 'craft':this.craft(i);break;
        case 'crown':
          if(!validCrownChoice(i)||this.active()!=='crown')break;
          s.flags.crownChoice=i;
          if(i==='break') {this.xp(1200);this.say('The crown cracks. You gain 1,200 XP.');}
          else this.say('The crown whispers. A thrall now deals 2 extra damage each round.');
          break;
        case 'trade':
          if(this.active()!=='noz')break;
          if(i==='bronze'&&s.flags.bronze){s.flags.bronze=false;s.bag.gp+=50;this.say('Noz trades 50 gold for the bronze tooth.');}
          else{
            const item=tradeGoods.find(good=>good.id===i);
            if(!item||this.tradeLimit(i))break;
            const {cost}=item;
            if(s.bag.gp>=cost){s.bag.gp-=cost;s.bag[i]++;this.say('Noz pockets '+cost+' gold.');}
          }break;
      }
    }
  }
  const api={Game,confirmTextLevel,gear,actions,tradeGoods,recipeIds,opening,ring};
  if(typeof module==='object')module.exports=api;else root.MacarFirst=api;
})(globalThis);
