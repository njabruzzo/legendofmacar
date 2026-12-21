'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const bootPlay=require('./PlayHarness');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=()=>new Expedition(book,null,()=>.5);
const flames=a=>a.props.filter(p=>p.brazier);
const copy=s=>JSON.parse(JSON.stringify(s));

function face(g,a,b,distance=1.5){
  g.s.ix=a.ix;
  Object.assign(g.p,{x:b.x,y:b.y-distance,yaw:Math.PI});
  assert(g.world.free(g.p.x,g.p.y),'Walkable test location');
}

test('Either brazier offers the same single rune in every lit chamber',()=>{
  const g=fresh();
  let pairs=0;
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    const rooms=g.world.areas.filter(a=>flames(a).length);
    assert(rooms.length);
    for(const a of rooms){
      const pair=flames(a);
      assert.equal(pair.length,2);
      g.s.focus=pairs%3;
      const before=g.s.focus;
      for(const b of pair){
        face(g,a,b);
        assert.equal(g.nearby()?.act,'brazier',n+' '+g.room.name);
        assert.equal(g.brazierInReach(),b);
      }
      face(g,a,pair[pairs%2]);
      g.command('use');
      assert.equal(g.s.focus,before+1);
      assert.equal(g.fx.brazier,true);
      assert.equal(g.fx.magic,true);
      assert.equal(g.floor.spentBraziers[a.ix],true);
      for(const b of pair){
        face(g,a,b);
        assert.equal(g.brazierInReach(),null);
        g.command('use');
        assert.equal(g.s.focus,before+1);
        assert(!g.fx.brazier);
      }
      pairs++;
    }
  }
  assert.equal(pairs,33);
});

test('Only a deliberate clear approach with a missing rune spends the flame',()=>{
  const g=fresh(),a=g.world.areas[6],b=flames(a)[0];
  face(g,a,b);
  assert.equal(g.brazierInReach(),b);
  assert.equal(g.nearby(),null);
  g.command('use');
  assert.equal(g.s.focus,3);
  g.s.focus=0;
  g.tick(.01);
  assert.equal(g.s.focus,0);
  assert.equal(g.nearby()?.act,'brazier');
  g.face(Math.PI);
  assert.equal(g.brazierInReach(),null);
  g.command('use');
  face(g,a,b,2.5);
  assert.equal(g.brazierInReach(),null);
  g.command('use');
  face(g,a,b);
  a.posts.push({x:b.x,y:b.y-.8,r:.2});
  assert.equal(g.brazierInReach(),null);
  g.command('use');
  a.posts.pop();
  assert.equal(g.s.focus,0);
  assert.equal(g.brazierInReach(),b);
  for(const act of ['trap','chest']){
    const obj={act,x:b.x,y:b.y-.7,ix:a.ix};
    g.items.push(obj);
    assert.equal(g.nearby(),obj);
    g.items.pop();
  }
  g.approach=()=>({name:'Test check'});
  assert.equal(g.nearby(),null);
  g.command('use');
  delete g.approach;
  a.props.push({name:'Barrel',x:b.x+.49,y:b.y-.56,r:.15});
  assert.equal(g.nearby()?.act,'barrel');
  a.props.pop();
  assert.equal(g.s.focus,0);
  g.s.party[0].hp=1;
  g.wound(0,100);
  assert(g.s.dead);
  g.command('use');
  assert.equal(g.s.focus,0);
  assert(!g.floor.spentBraziers?.[a.ix]);
});

test('A legacy combat checkpoint can use a charge and persist it without altering combat',async()=>{
  const id='legendofmacar.underworld.book1.v2';
  const g=fresh();
  g.floor.lever=true;g.travel(2);
  const a=g.world.areas.find(area=>area.boss);
  face(g,a,flames(a)[0]);
  g.s.focus=0;
  g.alert(a.ix);
  const combat=copy(g.s.combat);
  delete g.floor.spentBraziers;
  const data=new Map([[id+'.checkpoint',JSON.stringify(g.s)]]);
  const localStorage={getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v)};
  const run=await bootPlay({localStorage});
  const use=host=>host.listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
  use(run);
  const saved=JSON.parse(data.get(id));
  assert.equal(saved.focus,1);
  assert.deepEqual(saved.combat,combat);
  assert.equal(saved.floors[2].spentBraziers[a.ix],true);
  assert.equal(data.get(id+'.checkpoint'),JSON.stringify(g.s));
  for(const slot of [id,id+'.checkpoint']){
    data.clear();
    data.set(slot,JSON.stringify(saved));
    const loaded=await bootPlay({localStorage});
    const fight=loaded.game;
    assert.deepEqual(copy(fight.s.combat),combat);
    const foe=fight.floor.foes[a.ix][0],hp=foe.hp;
    fight.face(bearing(fight.p,foe)-fight.p.yaw);
    fight.command('power',0);
    assert(foe.hp<hp,'Recovered rune can damage an enemy immediately');
    face(fight,a,flames(a)[1]);
    use(loaded);
    assert.equal(fight.s.focus,0);
  }
});

test('Drawing a rune preserves spent rooms restored from indexed arrays',()=>{
  const game=fresh();
  const rooms=game.world.areas.filter(a=>flames(a).length);
  assert(rooms.length>=2);
  const [first,second]=rooms;
  game.s.focus=0;
  game.floor.spentBraziers=[];
  game.floor.spentBraziers[first.ix]=true;
  const g=new Expedition(book,copy(game.s),()=>.5);
  face(g,second,flames(second)[0]);
  g.interact();
  assert.equal(g.s.focus,1);
  const restored=new Expedition(book,copy(g.s),()=>.5);
  for(const room of [first,second]){
    face(restored,room,flames(room)[1]);
    assert.equal(restored.brazierInReach(),null);
  }
});

test('Encoded room flags cannot relight a spent pair or hide an unused rune',()=>{
  for(const raw of [true,1,'1',' true ',false,0,'0','false']){
    const game=fresh();
    const room=game.world.areas.find(a=>flames(a).length);
    const spent=[true,1,'1',' true '].includes(raw);
    game.s.focus=0;
    game.floor.spentBraziers={[room.ix]:raw};
    const g=new Expedition(book,copy(game.s),()=>.5);
    const a=g.world.areas[room.ix];
    for(const bowl of flames(a)){
      face(g,a,bowl);
      g.interact();
    }
    assert.equal(g.s.focus,spent?0:1,String(raw));
    assert.equal(g.floor.spentBraziers[a.ix],true);
    assert.notEqual(g.candleClue().ix,a.ix);
  }
});

for(const coarse of [false,true]){
  test('Approach a workshop flame on '+(coarse?'touch':'keyboard')+' without extending Use',async()=>{
    const {game:g,elements,frame,listeners}=await bootPlay({coarse});
    const a=g.world.areas[6],b=flames(a)[0];
    const hint=()=>{frame(100);frame(100);return elements.hint.innerHTML;};
    const cue='Move closer to restore a rune';
    g.s.focus=1;
    face(g,a,b,4.1);
    assert.notEqual(hint(),cue);
    face(g,a,b,4);
    assert.equal(hint(),cue);
    assert.equal(g.nearby(),null);
    assert.doesNotMatch(elements.prompt.innerHTML,/Draw one rune/);
    g.command('use');
    assert.equal(g.s.focus,1);
    g.face(Math.PI);
    assert.notEqual(hint(),cue);

    // The workshop post hides the left flame even when centred in view.
    Object.assign(g.p,{x:43.159,y:52.99});
    g.p.yaw=bearing(g.p,b);
    assert.ok(g.world.free(g.p.x,g.p.y,.29));
    assert.notEqual(hint(),cue);

    face(g,a,b,3);
    g.s.focus=3;
    assert.notEqual(hint(),cue);
    g.s.focus=1;
    assert.equal(hint(),cue);
    g.begin(['rat'],a.ix);
    assert.notEqual(hint(),cue);
    assert.ok(g.s.combat);
    for(const foe of g.floor.foes[a.ix])foe.hp=0;
    g.cleanup();
    face(g,a,b);
    assert.notEqual(hint(),cue);
    assert.match(elements.prompt.innerHTML,/Draw one rune/);
    listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
    assert.equal(g.s.focus,2);
    face(g,a,flames(a)[1],3);
    assert.notEqual(hint(),cue);
  });
}
