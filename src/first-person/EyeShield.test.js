'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

function advance(g,frames){
  for(let i=0;i<frames;i++)g.tick(.02);
}

async function shieldDuringBlink(distance=5,yaw=0){
  const {game:g}=await boot();
  g.rng=()=>.9;
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  g.s.party[3].up=true;
  g.s.scout=0;
  const m=g.tyrant;
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x-distance*Math.sin(yaw),y:m.y+distance*Math.cos(yaw),yaw});
  g.alert(m.ix);
  advance(g,100);
  assert.equal(g.eyeGaze.open,false);
  g.command('power',3);
  assert.equal(g.timers.shield,4.5);
  return g;
}

async function restore(g,slot=id){
  const raw=JSON.stringify(g.s);
  const {game}=await boot({localStorage:{getItem:k=>k===slot?raw:null,setItem(){}}});
  game.rng=()=>.9;
  return game;
}

test('A blink save keeps the purchased shield and its original duration against an eye ray',async()=>{
  const g=await shieldDuringBlink();
  advance(g,40);
  const start=g.s.party[0].hp;
  for(const slot of [id,id+'.checkpoint']){
    const h=await restore(g,slot);
    assert.equal(h.timers.shield,g.timers.shield);
    assert.equal(h.s.focus,g.s.focus);
    advance(h,58);
    assert.equal(h.s.party[0].hp,start);
    assert(h.timers.shield<g.timers.shield);
  }
});

test('Suppression pauses the shield effect, never its expiry, across both transitions',async()=>{
  const g=await shieldDuringBlink();
  advance(g,101);
  const h=await restore(g);
  assert(h.suppressed);
  assert.equal(h.timers.shield,g.timers.shield);
  const focus=h.s.focus;
  h.command('power',3);
  assert.equal(h.s.focus,focus);
  assert.notEqual(h.receive(h.tyrant),'ward');
  advance(h,99);
  const blink=await restore(h);
  assert(!blink.suppressed);
  assert.equal(blink.receive(blink.tyrant),'ward');
  advance(blink,26);
  assert.equal((await restore(blink)).timers.shield,0);
});

test('Malformed gaze data and unavailable Orbo cannot grant a shield',async()=>{
  const g=await shieldDuringBlink();
  for(const shield of [undefined,null,'2',false,-1,4.51,{}]){
    g.eyeGaze.shield=shield;
    assert.equal((await restore(g)).timers.shield,0);
  }
  g.eyeGaze.shield=3;
  g.s.party[3].up=false;
  assert.equal((await restore(g)).timers.shield,0);
  g.s.party[3].up=true;
  g.eyeGaze.angle=20;
  assert.equal((await restore(g)).timers.shield,0);
});

test('Warn before an incoming blow crosses the end of a blink, even with a shield',async()=>{
  for(const distance of [2.1,7.5]){
    const g=await shieldDuringBlink(distance);
    advance(g,90);
    assert(!g.suppressed&&g.timers.shield>1);
    const threat=g.incoming();
    assert(threat&&threat.seconds>g.eyeGaze.remaining);
    const hp=g.s.party[0].hp;
    advance(g,Math.ceil(threat.seconds/.02));
    assert(g.suppressed&&g.s.party[0].hp<hp);
  }
});

test('An eye ray crossing the next blink deadline stays visible unless a dodge covers it',async()=>{
  const g=await shieldDuringBlink(7.5);
  advance(g,90);
  assert.equal(g.shots.length,1);
  // Isolate the projectile from the escort's earlier melee attack.
  for(const m of g.mobs)m.wind=0;
  const ray=g.incoming();
  assert(ray?.spell&&ray.seconds>g.eyeGaze.remaining);
  g.timers.evade=ray.seconds+.01;
  assert.equal(g.incoming(),null);
  g.timers.evade=0;
  g.eyeGaze.remaining=ray.seconds+.01;
  assert.equal(g.incoming(),null,'Shield covers a hit before the blink ends');
});

test('A shield absorbs the last ray of a blink only if it lasts past impact',async()=>{
  // At 6.79 m the ray arrives with the blink. Another .55 mm adds .1 ms.
  for(const [distance,expires,warn] of [[6.79,false,false],[6.79055,false,true],[6.79,true,true]]){
    const g=await shieldDuringBlink(distance,.19);
    assert(g.world.free(g.p.x,g.p.y,.29));
    advance(g,90);
    assert.equal(g.shots.length,1);
    if(expires)g.timers.shield=g.eyeGaze.remaining;
    const hp=g.s.party[0].hp;
    if(warn)assert(g.incoming()?.spell);
    else assert.equal(g.incoming(),null);
    advance(g,11);
    assert(g.suppressed);
    assert.equal(g.shots.length,0);
    assert.equal(g.s.party[0].hp<hp,warn);
  }
});

test('Dodge sideways to clear a frontal ray that will outlast the blink',async()=>{
  for(const swinging of [false,true])for(const side of [-1,0,1]){
    const g=await shieldDuringBlink(7.5,.19);
    assert(g.world.free(g.p.x,g.p.y,.29));
    advance(g,90);
    const ray=g.incoming(),hp=g.s.party[0].hp;
    assert(ray?.spell&&ray.guardable&&ray.seconds>g.eyeGaze.remaining);
    if(swinging){
      g.command('attack');
      assert(g.timers.swing>ray.seconds);
    }
    assert.equal(g.defenseHint(ray),swinging?'Dodge sideways':'Block or dodge sideways');
    g.command('dodge',{side,forward:0});
    assert(g.timers.evade>0);
    for(let i=0;i<110&&g.shots.length;i++)g.tick(.02);
    assert.equal(g.shots.length,0);
    if(side)assert.equal(g.s.party[0].hp,hp);
    else assert(g.s.party[0].hp<hp);
  }
});

test('Only direct Eye rays need the sideways cue while a swing delays guard',async()=>{
  const g=await shieldDuringBlink(7.5,.19);
  advance(g,90);
  const ray=g.incoming();
  g.p.stamina=22;
  g.timers.swing=ray.seconds;
  assert.equal(g.defenseHint(ray),'Block or dodge sideways');
  g.timers.swing+=.00001;
  assert.equal(g.defenseHint(ray),'Dodge sideways');
  for(const other of [{sector:1},{source:{}},{spell:false}]){
    assert.equal(g.defenseHint({...ray,...other}),'Dodge');
  }
  g.p.stamina=21.999;
  assert.equal(g.defenseHint(ray),'Step clear');
});
