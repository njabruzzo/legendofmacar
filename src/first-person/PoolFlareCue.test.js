'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const field=view.slice(view.indexOf('  function poolSurface('),view.indexOf('  function flareField('));
const draw=new Function('g','quad','card','camera',field+'poolSurface(g,quad,card,0,camera);');

function surface(g,camera){
  const quads=[],cards=[],save=JSON.stringify(g.s);
  draw(g,(...q)=>quads.push(q),(...c)=>cards.push(c),camera);
  assert.equal(JSON.stringify(g.s),save);
  assert.deepEqual(quads.map(q=>q[0]),['caustics','caustics']);
  assert.equal(cards.length,16);
  const steam=cards.filter(c=>c[0]==='steam');
  assert.equal(steam.length,8);
  return {quads,steam};
}

function brighter(frame,idle){
  for(const [i,q] of frame.quads.entries()){
    assert.deepEqual(q.slice(1,5),idle.quads[i].slice(1,5));
    assert.ok(q[5][2]>idle.quads[i][5][2],'Blue water cue during the warning');
  }
}

async function hall(){
  const h=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  h.frame(0);
  const g=h.game;
  g.rng=()=>.5;
  for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
  g.xp(g.data.pacing.cumulativeXp-g.s.xp);
  const lord=g.emberLord;
  g.s.ix=lord.ix;
  Object.assign(lord,{x:g.pool.x+2.85,y:g.pool.y,hp:17});
  Object.assign(g.p,{x:g.pool.x+1.8,y:g.pool.y,yaw:Math.PI/2,pitch:0});
  g.alert(lord.ix);
  return h;
}

test('Ember Hall · distant flare raises blue steam on the existing pool cards',async()=>{
  const {game:g}=await hall();
  Object.assign(g.p,{x:g.pool.x,y:g.pool.y+3.4,yaw:0});
  const idle=surface(g);
  g.kindle(g.emberLord);
  const warning=surface(g);
  assert.deepEqual(surface(g),warning,'Reduced motion keeps the same pose');
  g.behindMacar=true;
  assert.deepEqual(surface(g),warning,'Both cameras use the same pool cue');
  brighter(warning,idle);
  assert.ok(warning.steam.some((c,i)=>c[3]>idle.steam[i][3]&&c[5][2]>idle.steam[i][5][2]));
});

test('Ember Hall · looking away keeps steam clear of the rear camera',async()=>{
  const {game:g}=await hall();
  Object.assign(g.p,{x:16.304163,y:-4.504163,yaw:Math.PI/4,pitch:0});
  const camera=g.behindCamera({...g.p,z:g.eyeZ});
  assert.ok(g.inPool(camera)&&!g.quenched);
  const idle=surface(g,camera);
  g.kindle(g.emberLord);
  const warning=surface(g,camera);
  brighter(warning,idle);
  assert.deepEqual(warning.steam,idle.steam);
  assert.notDeepEqual(surface(g).steam,idle.steam);
});

for(const hz of [30,60,144])for(const delay of [250,600]){
  test('Ember Hall · restored flare with a backward drag after '+delay+' ms at '+hz+' Hz',async()=>{
    const {game:g,frame,listeners}=await hall();
    const idle=surface(g);
    g.kindle(g.emberLord);
    for(let i=0;i<60;i++)g.tick(.02,{});
    assert.ok(Math.abs(g.emberFlare.remaining-.1)<1e-8);
    const reload=()=>{g.s=JSON.parse(JSON.stringify(g.s));g.reload();};
    reload();
    assert.equal(g.emberFlare.remaining,.8);
    assert.ok(g.flareDanger);
    assert.ok(g.mobs.some(m=>m.ix===g.s.ix&&m.key==='salamander'&&m.mode==='chase'));
    brighter(surface(g),idle);
    const start=Math.ceil(delay*hz/1000);
    // Track flare damage separately from the salamander's ordinary strike.
    const hit=g.breathHit;
    let waded=false,flareHits=0;
    g.breathHit=function(slot,damage){
      if(slot===0)flareHits++;
      return hit.call(this,slot,damage);
    };
    for(let i=0;i<hz&&g.emberFlare;i++){
      if(i===start){
        const touch=(type,clientY)=>listeners[type]({type,clientY,clientX:120,pointerType:'touch',
          pointerId:1,isPrimary:true,button:0,timeStamp:100+i*1000/hz,target:{closest:()=>null}});
        touch('pointerdown',240);
        touch('pointermove',290);
      }
      frame(1000/hz);
      if(g.emberFlare&&g.quenched&&!waded){
        const wet=surface(g);
        brighter(wet,idle);
        assert.deepEqual(wet.steam.map(c=>c[3]),idle.steam.map(c=>c[3]));
        waded=true;
      }
    }
    assert.equal(waded,delay===250);
    assert.ok(g.flareImpact);
    assert.equal(g.quenched,waded);
    assert.equal(flareHits,waded?0:1);
    assert.deepEqual(surface(g),idle);
    reload();
    assert.equal(g.emberFlare,null);
    assert.deepEqual(surface(g),idle);
  });
}
