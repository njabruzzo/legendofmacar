'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition,bearing,dist}=require('./Underworld');

for(const [floor,ix,x,y] of [[6,5,32.55,36.14],[9,6,.85,19.69],[10,5,.81,20.51]]){
  function drawRune(){
    const g=fresh(482);
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    g.passUnseen(ix);
    g.s.focus=1;
    Object.assign(g.p,{x,y});
    assert(g.world.free(x,y,.29));
    const bowl=g.area.props.find(a=>a.brazier&&a.x>x);
    g.p.yaw=bearing(g.p,bowl);
    g.p.pitch=Math.atan2(g.area.z+1.2-g.eyeZ,dist(g.p,bowl));
    assert.equal(g.nearby()?.act,'brazier');
    g.command('use');
    assert.equal(g.s.focus,2);
    assert.equal(g.floor.spentBraziers[ix],true);
    assert(!g.floor.traps[ix]);
    return g;
  }

  test('Floor '+floor+' · repeating Use on the spent right bowl leaves the rear plate armed',()=>{
    const g=drawRune(),hp=g.s.party[0].hp;
    g.roll=()=>1;
    g.command('use');
    assert(!g.floor.traps[ix]);
    assert.equal(g.s.party[0].hp,hp);
    assert.equal(g.s.focus,2);
    assert.equal(g.nearby(),null);
    assert.match(g.message,/Rune already drawn/);
  });

  test('Floor '+floor+' · reloading a spent bowl keeps Use off the plate',()=>{
    const saved=JSON.parse(JSON.stringify(drawRune().s));
    const g=new Expedition(book,saved,()=>.5);
    g.command('use');
    assert.match(g.message,/Rune already drawn/);
    assert(!g.floor.traps[ix]);
    assert.equal(g.s.focus,2);
  });

  for(const level of [true,false])test('Floor '+floor+' · Disarm after drawing a rune by '+
    (level?'levelling the view':'turning to the plate'),()=>{
    const g=drawRune();
    if(level)g.p.pitch=0;
    else g.p.yaw=bearing(g.p,g.area.trap);
    assert.equal(g.nearby()?.act,'trap');
    g.roll=()=>20;
    g.command('use');
    assert(g.floor.traps[ix]);
    assert.equal(g.s.focus,2);
  });
}
