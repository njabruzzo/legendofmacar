/* The grid measures chambers, not paces. A cell index refers to the corresponding
 * room in campaign-levels.json. Additions are named to keep the bindings explicit. */
(function (root) {
  'use strict';
  const cardinal = ['North','East','South','West'];
  const delta = [[0,-1],[1,0],[0,1],[-1,0]];
  const kin = [
    {key:'macar',name:'Macar',job:'Fighter',power:'Rune strike',info:'Hit up to three nearby foes with thunder for 2d8 plus your level.',stats:[18,11,18,10,12,10],hp:42,ac:16},
    {key:'pordoom',name:'Pordum',job:'Miner',power:'Split stone',info:'Shatter a foe’s armor for 3d8 damage. Lower its AC by 3.',hp:32,ac:14},
    {key:'fendur',name:'Fendur',job:'Thief',power:'Deadeye',info:'Hit up to three enemies for 2d6 and interrupt their attacks.',hp:26,ac:15},
    {key:'orbo',name:'Orbo',job:'Guardian',power:'Shield wall',info:'Shield the company from enemy attacks for 4.5 seconds.',hp:38,ac:17},
    {key:'talpor',name:'Talpor',job:'Cleric',power:'Stone prayer',info:'Restore 2d8 plus your level to every ally, including fallen spirits.',hp:29,ac:14}
  ];
  const first = [
    ['arrival','The Deep Seam','mine'], ['burial','The Cave-In','collapse','pordoom'],
    ['west-cut','West Cut','collapse','fendur'], ['east-cut','East Cut','crystal','orbo'],
    ['north-cut','Lantern Bridge','bridge','talpor'], ['supply','Supply Niche','camp','chest'],
    ['toy','Froren’s Workshop','forge','toy'], ['goblin-post','Goblin Watch','warren',null,'goblin goblin'],
    ['rat-run','The Rat Run','collapse',null,'rat centipede rat'], ['chimney','The Chimney','crystal',null,'beetle kobold'],
    ['web','The Widow’s Walk','web',null,'spiderHuge spider'], ['crown','Chapel of Teeth','chapel','crown','fangedSkeleton fangedSkeleton'],
    ['ruby-den','The Ruby Door','ruby','door'], ['stair-chamber','King’s Stair','stair','stair'],
    ['shaft','Old Hoist','lift'], ['lost-chest','Sealed Treasury','vault','chest', 'koboldChief kobold'],
    ['anvil','Froren’s Anvil','forge','forge'], ['crossing','The Old Crossing','bridge']
  ];
  // Original room ordering is retained. The added rooms link remote wings and
  // give small, late-game boss floors a place to tend the party before fighting.
  const grids = [
    null,
    [[15,10,11,null,14],[8,17,12,7,13],[5,2,4,3,9],[null,16,1,6],[null,null,0]],
    [[16,15,12,24,null],[11,6,22,23,18],[10,5,20,21,14],[4,1,2,13,9],[3,0,null,7,8],[null,null,19,17,25]],
    [[5,4,null,9,10],[1,3,6,7,8],[null,2,11,null,12],[null,0,13]],
    [[9,7,null,10,6],[11,3,12,14,13],[4,2,1,5,8],[null,15,16],[null,0]],
    [[null,5,6,3],[7,2,8,1],[4,9,null,10],[null,0]],
    [[4,3,7,8],[2,10,null,9],[null,1,5,6],[11,0,12]],
    [[null,3,6,7],[5,8,1,2],[4,9,null,10],[null,0]],
    [[null,3,2],[5,6,7],[1,4,8],[null,0]],
    [[1,5,3],[6,4,2],[7,0,8]],
    [[null,2,null,4],[5,3,6,1],[7,0,null,8]]
  ];
  const extra = [null,[],['chest'],['bridge','chest','forge'],['bridge','forge'],['bridge','forge','chest'],
    ['bridge','forge','chest'],['bridge','chest'],['bridge','duergar','umberhulk','forge','chest'],
    ['bridge','firegiant','hellHound','forge','chest'],['wraith','bridge','forge','chest']];
  const themes = ['','mine','warren','web','hold','palace','forge','crystal','palace','vault','throne'];
  const floors = ['','The Deep Seam','Goblin Warrens','The Webbed Deep','Orc Hold','The Drow Deep','The Burning Halls','The Deep Stone','The Eye Tyrant','The Red Hoard','Temple of Grond'];
  // Keep the campaign IDs for encounters and saves. Name the guard posts
  // for the adjacent halls or broken ground so vault clues give away no foes.
  const landmarks = {
    'moved-wargs-deep':'Scarred Worg Pens','moved-wargs-mid':'Worg Crossroads','moved-wargs-east':'Rusted Worg Pens',
    duergar:'Ruby Watch',umberhulk:'The Broken Watch',firegiant:'Hoard Watch',hellHound:'Forge Watch'
  };
  const specials = {
    'hourglass-vault':'bronze',camp:'noz','north-web':'pixie','ogre-cave':'eggs','vein-cut':'ore',
    'bronze-hall':'chest','stair-chamber':'stair','ruby-den':'door','ruby-court':'door',
    'throne-room':'ritual','beholder-lair':'hammer','dragon-lair':'anvil','south-east-cleared':'chest'
  };
  const art = {
    rat:'rat',centipede:'centipede',spider:'spider',spiderHuge:'spider',spiderGiant:'amethyst',phasespider:'amethyst',
    beetle:'beetle',kobold:'kobold',koboldChief:'chieftain',goblin:'goblin',goblinBoss:'sergeant',goblinLeader:'sergeant',
    goblinShaman:'shaman',goblinKing:'goblinKing',spiderQueen:'spiderQueen',ogress:'ogre',orc:'orc',
    orcLeader:'orc',orcGuard:'guard',orcShaman:'seer',orcChief:'warlord',wolf:'wolf',warg:'warg',drowMatron:'matron',
    drow:'elf',drowMage:'wizard',drowPriestess:'matron',fireElemental8:'ember',fireElemental12:'ember',
    emberLord:'ember',hellHound:'hound',salamander:'salamander',earthElemental8:'stone',earthElemental12:'stone',
    stoneLord:'stone',xorn:'hulk',umberhulk:'hulk',duergar:'duergar',duergarPriest:'duergar',beholder:'eye',
    firegiant:'giant',redDragon:'dragon',wraith:'wraith',wight:'revenant',king:'undying',skeleton:'skeleton',
    fangedSkeleton:'skeleton',thinOne:'thin',rubyGuardian:'guardian'
  };
  const pretty = id => id.replace(/-/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/\b\w/g, c=>c.toUpperCase());
  function layout(n, book) {
    const floor = book.levels[n-1], cells=[], grid=grids[n];
    const roomList = n===1 ? first : floor.layout.rooms;
    for(let y=0; y<grid.length; y++) grid[y].forEach((ix,x)=>{
      if(ix==null) return;
      const room=roomList[ix], added=extra[n][ix-roomList.length];
      if(!room && !added) throw new Error('Unmapped chamber '+n+' / '+ix);
      let id,name,scene,action,foes=[];
      if(n===1){
        [id,name,scene,action]=room;
        if(room[4]) foes=room[4].split(' ');
      } else {
        id=room?.id || added;
        name=pretty(id);
        scene=themes[n]; action=specials[id];
        if(added){
          name=({forge:'Field Forge',chest:'The Strongroom',bridge:'The Crossing'})[id]||'The Outer Guard';
          if(id==='forge'||id==='chest') action=id;
          else if(id!=='bridge') foes=[id];
        }
        for(const pack of floor.spawns.filter(s=>s.room===id)){
          // At most three enemies abreast. Keep the boss and distinct escorts.
          const fighters=pack.members.filter(m=>m.fights!==false);
          for(const m of fighters) if(!foes.includes(m.key)) foes.push(m.key);
          const count=fighters.reduce((a,m)=>a+(+m.count||1),0);
          if(id!==floor.boss.room && count>1 && foes.length<2) foes.push(foes[0]);
        }
        foes=foes.slice(0,3);
        if(id===floor.boss.room){
          foes=[floor.boss.key,...foes.filter(k=>k!==floor.boss.key)].slice(0,n===2||n===3||n>=6?2:3);
          if(floor.tooth) action='tooth';
        }
        if(id==='arrival'){name=floors[n];scene='lift';}
        if(id==='bridge'||id==='four-way'||id==='warren-stair'||id==='warren-mouth') scene='bridge';
        if(id==='forge') scene='forge';
        if(/rat|wolf|vein|hulk|ogre/.test(id)) scene='collapse';
        if(/shrine|chapel|priest|hourglass/.test(id)) scene='chapel';
        if(action==='stair') scene='stair';
        if(action==='door') scene='ruby';
        if(action==='chest') scene='vault';
        if(action==='noz') scene='camp';
        if(id==='king-hall') scene='throne';
        if(id==='orc-den-now-goblins') name='The Sacked Den';
        if(Object.hasOwn(landmarks,id))name=landmarks[id];
      }
      cells[ix]={ix,id,x,y,name,scene,action,foes};
    });
    for(const c of cells) c.exits=delta.map(([dx,dy])=>grid[c.y+dy]?.[c.x+dx]??-1);
    return cells;
  }
  const api={kin,cardinal,art,layout,floors,themes,pretty};
  if(typeof module==='object') module.exports=api;
  else root.Chambers=api;
})(globalThis);
