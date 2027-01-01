'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const hz of [30,60,144])for(const side of [-1,1]){
  test('Track follows the faster pursuer at '+hz+' Hz, side='+side,async()=>{
    const {game:g,elements,frame,listeners}=await boot();
    g.mobs=[];
    g.spawn(0,['orc','wolf'],false);
    const [orc,wolf]=g.mobs;
    g.s.combat={round:1};
    for(const [m,a] of [[orc,.1*side],[wolf,-.12*side]]){
      Object.assign(m,{x:g.p.x+5*Math.sin(a),y:g.p.y-5*Math.cos(a),mode:'chase',cd:8});
    }
    g.p.yaw=0;
    frame(80);
    assert.match(elements.focus.innerHTML,/<h2>Orc<\/h2>/);
    for(let i=0;i<hz*1.4;i++){
      frame(1000/hz);
      if(g.encounterTarget()!==wolf)continue;
      assert.match(elements.focus.innerHTML,/<h2>Wolf<\/h2>/);
      listeners.keydown({key:'z',preventDefault(){}});
      assert.equal(g.locked,wolf);
      return;
    }
    assert.fail('Wolf never overtook the orc');
  });
}

test('Only moving contenders require a comparison between HUD updates',async()=>{
  const {game:g,frame}=await boot();
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc','wolf','goblin'],false);
  g.s.combat={round:1};
  const [orc,wolf,behind]=g.mobs;
  Object.assign(orc,{x:g.p.x,y:g.p.y-4,mode:'chase'});
  Object.assign(wolf,{x:g.p.x+.8,y:g.p.y-5,mode:'chase'});
  Object.assign(behind,{x:g.p.x,y:g.p.y+4,mode:'chase',walking:true});
  frame(80);
  const score=g.aimScore.bind(g),select=g.encounterTarget.bind(g);
  let scans=0;
  const compared=[];
  g.aimScore=(m,...args)=>{compared.push(m.key);return score(m,...args);};
  g.encounterTarget=(...args)=>{scans++;return select(...args);};
  frame(8);
  assert.deepEqual(compared,[]);
  wolf.walking=true;
  wolf.y+=.02;
  frame(8);
  assert.deepEqual(compared,['orc','wolf']);
  assert.equal(scans,0);
});
