'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=state=>JSON.parse(JSON.stringify(state));
const g=new Expedition(book,null,()=>.5);
for(let n=1;n<=10;n++){
  if(n>1){
    if(g.s.n===1)g.floor.lever=true;
    else g.floor.boss=true;
    g.travel(n);
  }
  assert.equal(g.s.n,n,'Camera checks must reach the requested floor');
  for(const room of g.rooms){
    const saved=copy(g.s);saved.ix=room.ix;delete saved.eye;
    const restored=new Expedition(book,saved,()=>.5);
    assert.equal(restored.s.ix,room.ix,'legacy room retained');
    assert.equal(restored.world.cell(restored.p.x,restored.p.y).ix,room.ix,
      `legacy camera resumes in saved room ${n}:${room.ix}, not the entrance`);
    assert(restored.world.free(restored.p.x,restored.p.y,.28));
    assert.equal(restored.p.stamina,100);
    const damaged=copy(saved);
    damaged.eye={x:99999,y:99999};
    const repaired=new Expedition(book,damaged,()=>.5);
    assert.equal(repaired.s.ix,room.ix,`Off-map camera returns to room ${n}:${room.ix}`);
    assert(repaired.world.free(repaired.p.x,repaired.p.y,.28));
  }
}
{
  const original=new Expedition(book,null,()=>.5),room=original.world.areas[1];
  original.s.ix=1;Object.assign(original.p,{x:room.x,y:room.y,yaw:.4,pitch:.2,stamina:37});
  const saved=copy(original.s),restored=new Expedition(book,saved);
  assert.deepEqual(restored.p,original.p,'valid camera survives unchanged');
  const stale=copy(original.s);stale.ix=0;
  const reconciled=new Expedition(book,stale);
  assert.equal(reconciled.s.ix,1,'valid physical location determines active room');
  const invalid=copy(original.s);invalid.eye.x=99999;
  const repaired=new Expedition(book,invalid);
  assert.equal(repaired.world.cell(repaired.p.x,repaired.p.y).ix,1,'invalid camera falls back to saved room');
  assert.equal(repaired.s.ix,1);
}
// A structurally valid save may still have partial camera fields. Validate the
// first moving tick, where undefined/string values previously propagated NaN.
for(const field of ['yaw','pitch','stamina'])for(const value of [undefined,null,'7',NaN,Infinity]){
  const saved=copy(new Expedition(book,null,()=>.5).s);
  const {x,y}=saved.eye;
  saved.eye[field]=value;
  const restored=new Expedition(book,saved,()=>.5);
  assert.equal(restored.p[field],field==='stamina'?100:0,`${field} uses numeric fallback`);
  assert.equal(restored.p.x,x);assert.equal(restored.p.y,y,'valid position survives partial-camera repair');
  restored.tick(.025,{forward:1,run:true,turn:.1,tilt:.1});
  for(const key of ['x','y','yaw','pitch','stamina'])assert(Number.isFinite(restored.p[key]),`${field} repair keeps ${key} finite after tick`);
}
for(const eye of [null,undefined,true,4,'camera',[],[1,2,3]]){
  const saved=copy(new Expedition(book,null,()=>.5).s);saved.ix=1;saved.eye=eye;
  const restored=new Expedition(book,saved,()=>.5);
  assert.equal(restored.s.ix,1);assert(!Array.isArray(restored.p));
  assert.equal(restored.p.yaw,0);assert.equal(restored.p.pitch,0);assert.equal(restored.p.stamina,100);
  restored.tick(.025,{forward:1});
  for(const key of ['x','y','yaw','pitch','stamina'])assert(Number.isFinite(restored.p[key]));
}
for(const field of ['x','y'])for(const value of [undefined,null,'32',Infinity]){
  const saved=copy(new Expedition(book,null,()=>.5).s);saved.ix=1;saved.eye[field]=value;
  const restored=new Expedition(book,saved,()=>.5);
  assert.equal(restored.world.cell(restored.p.x,restored.p.y).ix,1,'invalid coordinates use saved room');
  restored.tick(.025,{forward:1});assert(Number.isFinite(restored.p.x)&&Number.isFinite(restored.p.y));
}
for(const [pitch,stamina,expectedPitch,expectedStamina] of [[-5,-20,-1.08,0],[5,500,1.05,100],[0,0,0,0]]){
  const saved=copy(new Expedition(book,null,()=>.5).s);Object.assign(saved.eye,{pitch,stamina});
  const restored=new Expedition(book,saved,()=>.5);
  assert.equal(restored.p.pitch,expectedPitch);assert.equal(restored.p.stamina,expectedStamina);
}
console.log('Saved spatial continuity: all ten floors, legacy eye migration, invalid position fallback and room reconciliation passed');

// Saves made before a boss hall's braziers moved may trap either foe.
for(const [floor,id] of [[2,'king-hall'],[6,'ember-hall'],[9,'dragon-lair'],[10,'throne-room']]){
  const old=new Expedition(book,null,()=>.5);
  for(let n=2;n<=floor;n++){old.floor.lever=true;old.travel(n);}
  old.s.ix=old.rooms.find(r=>r.id===id).ix;
  const hall=old.area;
  Object.assign(old.p,{x:hall.x,y:hall.y});
  for(const side of [-1,1]){
    const saved=copy(old.s);
    Object.assign(saved.eye,{x:hall.x+side*3.2,y:hall.y+2.74});
    const player=new Expedition(book,saved,()=>.5);
    assert.equal(player.s.ix,hall.ix);
    assert(player.world.free(player.p.x,player.p.y));
  }
  const foes=old.floor.foes[hall.ix];
  for(const m of foes){
    const side=Math.sign(m.sx-hall.x);
    Object.assign(m,{x:hall.x+side*3.2,y:hall.y+2.74,mode:'chase',hp:m.hp-1});
  }
  const restored=new Expedition(book,copy(old.s),()=>.5);
  const moved=restored.floor.foes[hall.ix];
  assert.deepEqual(moved,foes.map(m=>({...m,x:m.sx,y:m.sy})),'Only the trapped foes’ positions change');
  assert.deepEqual(restored.floor.cleared,old.floor.cleared);
  for(const m of moved){
    assert(restored.world.free(m.x,m.y,.35)&&restored.world.clear(m,restored.p));
  }
  for(const m of foes)m.y-=.8;
  assert.deepEqual(new Expedition(book,copy(old.s),()=>.5).floor.foes[hall.ix],foes,'Clear foes retain their position');
  const [stranded]=foes;
  stranded.y+=.8;
  delete stranded.sx;delete stranded.sy;
  const repaired=new Expedition(book,copy(old.s),()=>.5);
  const [resumed]=repaired.floor.foes[hall.ix];
  assert(repaired.world.free(resumed.x,resumed.y,.35));
  assert(Math.hypot(resumed.x-stranded.x,resumed.y-stranded.y)<.81,'Missing spawn returns to the nearest clear ground');
  assert.deepEqual(repaired.floor.foes[hall.ix][1],foes[1]);
}

// Extreme finite bearings can defeat k++ in the compass before the first tick.
// Check the step directly so a regression fails without hanging the test runner.
for(const yaw of [1e20,-1e20,Number.MAX_VALUE,-Number.MAX_VALUE,5*Math.PI,1.5*Math.PI,2*Math.PI,.4,-Math.PI]){
  const saved=copy(new Expedition(book,null,()=>.5).s);
  saved.eye.yaw=yaw;
  const restored=new Expedition(book,saved,()=>.5);
  const heading=restored.p.yaw;
  const tick=Math.floor(Math.round(heading*180/Math.PI)/15)-5;
  assert(tick+1>tick,'The initial compass must advance');
  assert(Math.abs(heading)<=2*Math.PI);
  assert(Math.abs(Math.sin(yaw)-Math.sin(heading))<1e-12);
  assert(Math.abs(Math.cos(yaw)-Math.cos(heading))<1e-12);
  if(Math.abs(yaw)<=2*Math.PI)assert.equal(heading,yaw);
}

// Legacy clearance can leave both axes blocked at a room corner.
for(const dx of [-1,1])for(const dy of [-1,1]){
  const original=new Expedition(book,null,()=>.5),room=original.area;
  const x=room.x+dx*(room.size-.285),y=room.y+dy*(room.size-.285);
  assert(original.world.free(x,y,.28)&&!original.world.free(x,y,.29));
  Object.assign(original.p,{x,y,yaw:0,stamina:37});
  const restored=new Expedition(book,copy(original.s),()=>.5);
  const start={...restored.p};
  restored.tick(1/60,{side:-dx,forward:dy});
  assert(Math.hypot(restored.p.x-start.x,restored.p.y-start.y)>.04,'walk out of a legacy corner');
  assert(Math.hypot(start.x-x,start.y-y)<.03,'retain the corner position');
  assert.equal(start.stamina,37);
  assert(restored.world.free(start.x,start.y,.29));
}
