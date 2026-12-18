'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

const cases=[
  [6,5,0,31.35,34.97],[6,5,1,32.85,35.51],
  [6,9,0,47.47,19.37],[6,9,1,48.83,19.87],
  [9,6,0,-.60,19.16],[9,6,1,.85,19.69],
  [10,5,0,-.32,19.96],[10,5,1,.81,20.51],
];
for(const [floor,ix,side,x,y] of cases){
  test('Drawing rune '+side+' leaves the rear plate armed on floor '+floor+' in room '+ix,()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    g.passUnseen(ix);
    const bowl=g.area.props.filter(o=>o.brazier)[side],plate=g.area.trap;
    Object.assign(g.p,{x,y,yaw:bearing({x,y},bowl)});
    assert(g.world.free(x,y,.29)&&g.canReachProp(bowl));
    assert(dist(g.p,plate)>.68&&dist(g.p,plate)<.96);
    g.s.focus=3;
    assert.equal(g.nearby().act,'trap');
    g.s.focus=1;
    g.p.yaw+=.2;
    assert.equal(g.nearby().act,'trap');
    g.p.yaw=bearing(g.p,bowl);
    assert.equal(g.nearby().act,'brazier');
    const hp=g.s.party[0].hp;
    g.command('use');
    assert.equal(g.s.focus,2);
    assert.equal(g.s.party[0].hp,hp);
    assert(!g.floor.traps[ix]);
    assert.equal(g.nearby().act,'trap');
    g.p.yaw=bearing(g.p,plate);
    g.command('use');
    assert(g.floor.traps[ix]);
  });
}

for(const [index,x,y] of [[0,.60,28.31],[1,.75,28.11]]){
  test('Search Xorn West barrel '+index+' without attempting to disarm the plate',()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=4;
    g.passUnseen(4);
    const barrel=g.area.props.filter(o=>o.name==='Barrel')[index],plate=g.area.trap;
    Object.assign(g.p,{x,y,yaw:bearing({x,y},plate)});
    assert(g.world.free(x,y,.29)&&dist(g.p,plate)>.68);
    assert.equal(g.nearby().act,'trap');
    g.p.yaw=bearing(g.p,barrel);
    assert(g.canReachProp(barrel));
    assert.equal(g.nearby().act,'barrel');
    g.command('use');
    assert(g.floor.searched.includes(4));
    assert(!g.floor.traps[4]);
    assert.equal(g.nearby().act,'trap');
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    assert.equal(restored.nearby().act,'trap');
    restored.command('use');
    assert(restored.floor.traps[4]);
  });
}
