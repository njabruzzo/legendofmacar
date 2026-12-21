'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=state=>new Expedition(book,state,()=>.5);
const bones=a=>a.props.find(p=>p.name==='Bones');

{
  let g=fresh();
  g.s.ix=1;
  const pile=bones(g.area);
  Object.assign(g.p,{x:pile.x+1.5,y:pile.y,yaw:-Math.PI/2});
  g.command('pin',3);
  g.floor.searched.push(1);
  const read=expected=>{
    assert.equal(g.nearby()?.label,'Examine bones');
    const before=JSON.stringify(g.s);
    g.command('use');
    assert.deepEqual(g.fx.remains,expected);
    assert.equal(JSON.stringify(g.s),before,'Reading alone cannot change the pin, loot, XP or save');
  };
  const first={ix:0,wall:'west',open:false,reader:null};
  read(first);
  g.s.party[2].up=true;
  read({...first,reader:'Fendur'});
  g.s.party[1].up=true;
  read({...first,reader:'Pordum'});
  g.command('scout',0);
  read(first);
  g.command('scout',2);
  g.s.party[1].hp=0;
  g.floor.open[0]=true;
  g=fresh(JSON.parse(JSON.stringify(g.s)));
  read({...first,open:true,reader:'Fendur'});
  g.floor.vaults[0]=true;
  g.s.party[2].hp=0;
  read({ix:16,wall:'south',open:false,reader:null});
  for(const a of g.world.areas)if(a.secret)g.floor.vaults[a.ix]=true;
  read({ix:null});

  g.face(Math.PI);
  assert.equal(g.nearby()?.act,'dig');
  g.face(Math.PI);
  g.p.x+=1;
  assert.equal(g.nearby(),null);
  g.p.x-=1;
  g.area.posts.push({x:pile.x+.75,y:pile.y,r:.2});
  assert.equal(g.nearby(),null);
  g.area.posts.pop();
  g.s.combat={round:1};
  g.command('use');
  assert.equal(g.fx.remains,undefined);
  g.s.combat=null;
  const trap={...pile,ix:1,act:'trap'};
  g.items.push(trap);
  assert.equal(g.nearby(),trap);
}

// Verify every pile has a usable approach and leads to the closest
// remaining vault by passage count, including vaults in the current room.
const g=fresh();
for(let n=1;n<=10;n++){
  const areas=g.world.areas;
  g.floor.visited=areas.map(a=>a.ix); // Let Adventure.route see every passage.
  const vaults=areas.filter(a=>a.secret);
  const piles=areas.filter(bones);
  assert.ok(piles.length);
  for(const a of piles){
    const pile=bones(a);
    g.s.ix=a.ix;
    g.floor.vaults={};
    const guarded=g.hostile(g.room);
    if(guarded)g.floor.cleared.push(a.ix);
    for(let i=0;i<24;i++){
      const dir=i*Math.PI/12;
      g.p.x=pile.x+1.5*Math.cos(dir);g.p.y=pile.y+1.5*Math.sin(dir);
      g.p.yaw=bearing(g.p,pile);
      // Test the clue in isolation here. The live-plate approach is covered below.
      if(a.trap&&Math.hypot(g.p.x-a.trap.x,g.p.y-a.trap.y)<.96)continue;
      if(g.world.free(g.p.x,g.p.y)&&g.nearby()?.act==='remains')break;
    }
    assert.equal(g.nearby()?.act,'remains',n+' · '+g.room.name);
    if(guarded){
      g.floor.cleared.pop();
      assert.equal(g.nearby(),null);
      g.floor.cleared.push(a.ix);
    }
    for(let i=0;i<vaults.length;i++){
      g.command('use');
      const {ix,wall}=g.fx.remains;
      assert.ok(!g.floor.vaults[ix]);
      assert.equal(wall,Chambers.cardinal[areas[ix].secret.d].toLowerCase());
      const lengths=vaults.filter(v=>!g.floor.vaults[v.ix]).map(v=>g.route(v.ix).length);
      assert.equal(g.route(ix).length,Math.min(...lengths));
      g.floor.vaults[ix]=true;
    }
    g.command('use');
    assert.deepEqual(g.fx.remains,{ix:null});
  }
  g.floor.lever=true;
  if(n<10)g.command('travel',n+1);
}

// South Huge has a live plate just behind the approach to the bones.
{
  const g=fresh();
  for(let n=2;n<=3;n++){g.floor.lever=true;g.travel(n);}
  const ix=g.s.ix=g.rooms.findIndex(r=>r.id==='south-huge');
  const plate=g.area.trap,pile=bones(g.area);
  Object.assign(g.p,{x:plate.x-.84,y:plate.y});
  const aim=bearing(g.p,pile);
  g.p.yaw=aim;
  assert.ok(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(pile));
  assert.ok(Math.cos(aim-bearing(g.p,plate))<0);
  assert.ok(g.hostile(g.room));
  assert.equal(g.nearby()?.act,'trap');
  g.alert(ix);
  assert.equal(g.nearby()?.act,'trap');
  for(const m of g.floor.foes[ix])m.hp=0;
  g.cleanup();
  g.p.yaw=aim+.2;
  assert.equal(g.nearby()?.act,'trap');
  g.p.yaw=aim;
  assert.equal(g.nearby()?.act,'remains');
  const before=JSON.stringify(g.s);
  g.command('use');
  assert.ok(g.fx.remains);
  assert.equal(JSON.stringify(g.s),before);
  assert.ok(!g.floor.traps[ix]);
  g.p.yaw=bearing(g.p,plate);
  assert.equal(g.nearby()?.act,'trap');
  g.command('use');
  assert.equal(g.floor.traps[ix],true);
}
