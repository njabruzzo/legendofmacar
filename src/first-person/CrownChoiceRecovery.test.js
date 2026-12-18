'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const value of ['false',{},'wear','break']){
  test('Restore the chapel decision from '+JSON.stringify(value),()=>{
    const g=fresh();
    g.s.flags.crownChoice=value;
    let h=reload(g);
    const room=h.rooms.find(r=>r.action==='crown');
    const decided=value==='wear'||value==='break';
    assert.equal(h.active(room),decided?'tooth':'crown');
    h.s.ix=room.ix;
    h.s.look=null;
    const xp=h.s.xp;
    h.command('crown','unknown');
    assert.equal(h.s.flags.crownChoice,decided?value:undefined);
    h.command('crown','break');
    assert.equal(h.s.flags.crownChoice,decided?value:'break');
    h=reload(h);
    h.s.ix=room.ix;
    h.command('crown','break');
    assert.equal(h.s.xp,xp+(decided?0:1200));
    assert.equal(h.active(h.rooms[room.ix]),'tooth');
  });
}
