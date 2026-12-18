'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing}=require('./Underworld');
const {timing}=require('./Maul');

for(const cast of [false,true])for(const hz of [30,60,120]){
  test('A scoop accepted during '+(cast?'a rune':'an attack')+' keeps its full stroke at '+hz+' Hz',()=>{
    const g=fresh(),site=g.items.find(a=>a.act==='dig'),room=g.world.areas[site.ix];
    g.s.ix=site.ix;
    Object.assign(g.p,{x:room.x,y:room.y,yaw:bearing(room,site)});
    g.s.party[3].up=true;
    if(cast)g.strike(3);
    else g.strike();
    const duration=g.timers.swing;
    assert.ok(duration>timing.dig);
    g.command('use');
    assert.equal(g.floor.dig,1);
    const frames=Math.ceil(duration*hz);
    for(let n=0;n<frames;n++)g.tick(1/hz);
    assert.ok(Math.abs(g.timers.dig-(timing.dig+duration-frames/hz))<1e-8);
    for(let n=0;n<Math.ceil(timing.dig*hz);n++)g.tick(1/hz);
    assert.equal(g.timers.dig,0);
    assert.equal(g.floor.dig,1);
  });
}
