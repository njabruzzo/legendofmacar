'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=()=>new Expedition(book,null,()=>.5);

function faceSouth(g,depth=1.5){
  Object.assign(g.p,{x:g.area.x,y:g.area.y+g.area.size-depth,yaw:Math.PI,pitch:0});
}
function noKnock(g){
  assert.notEqual(g.nearby()?.act,'beam');
  g.command('use');
  assert(!g.fx.knock);
}

for(const behind of [false,true]){
  test((behind?'Behind Macar':'First person')+' can knock without opening the gate or advancing the campaign',()=>{
    const g=fresh();
    g.behindMacar=behind;
    assert.equal(g.nearby()?.act,'pordoom');
    g.face(Math.PI);
    noKnock(g);
    faceSouth(g);
    assert(g.world.free(g.p.x,g.p.y,.3));
    assert.equal(g.nearby()?.act,'beam');
    assert.equal(g.nearby().label,'Knock on the beam');
    const progress=()=>JSON.stringify(g.s);
    const before=progress();
    g.command('use');
    assert(g.fx.knock);
    assert.match(g.message,/Two quick/);
    assert.equal(progress(),before);
    assert.equal(g.allies,0);
    assert(!g.world.free(g.area.x,g.area.y+g.area.size+.1));
  });
}

test('The knock requires a close look at the south entrance',()=>{
  const g=fresh();
  faceSouth(g,2.7);
  noKnock(g);
  faceSouth(g);
  g.face(Math.PI/2);
  noKnock(g);
  faceSouth(g,.4);
  assert.equal(g.nearby()?.act,'beam');
});

test('An approach or active combat takes priority over the beam',()=>{
  const g=fresh();
  faceSouth(g);
  assert.equal(g.nearby()?.act,'beam');
  g.approach=()=>({ix:7});
  noKnock(g);
  delete g.approach;
  g.s.combat={round:1};
  noKnock(g);
});

test('The south wall on later floors never offers the entrance knock',()=>{
  const g=fresh();
  for(let floor=2;floor<=10;floor++){
    g.floor.lever=true;
    g.travel(floor);
    assert.equal(g.s.n,floor);
    faceSouth(g);
    assert.notEqual(g.nearby()?.act,'beam');
  }
});

test('Reload at the gate keeps an awakened brother and the knock available',()=>{
  const g=fresh();
  g.command('use');
  assert(g.s.party[1].up);
  faceSouth(g);
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  assert.equal(restored.nearby()?.act,'beam');
  restored.command('use');
  assert(restored.fx.knock);
  assert.match(restored.message,/awaken Fendur/);
  assert(restored.s.party[1].up);
  assert.equal(restored.allies,1);
});

test('The beam points to each sleeping brother and finally the open north passage',()=>{
  const g=fresh();
  function knock(){
    faceSouth(g);
    const before=JSON.stringify(g.s);
    g.command('use');
    assert(g.fx.knock);
    assert.equal(JSON.stringify(g.s),before,'Leave progress and the chronicle untouched');
    return g.message;
  }
  for(const [act,name] of [['pordoom','Pordum'],['fendur','Fendur'],['orbo','Orbo'],['talpor','Talpor']]){
    assert(knock().includes('awaken '+name));
    const body=g.items.find(o=>o.act===act&&o.dormant);
    Object.assign(g.p,{x:body.x,y:body.y+1.5,yaw:0});
    assert.equal(g.nearby()?.act,act);
    g.command('use');
  }
  assert.equal(g.allies,4);
  assert.equal(g.area.exits[2],-1);
  const north=g.world.areas[g.area.exits[0]];
  assert(north.y<g.area.y);
  assert.match(knock(),/south is lost.*north passage/);
});
