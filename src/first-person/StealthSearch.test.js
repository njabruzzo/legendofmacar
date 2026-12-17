'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');

test('Undetected supplies share the room roll without taking over an ability check',async()=>{
  for(const first of ['e','f']){
    const data=new Map();
    const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
    const {game:g,listeners,frame,elements}=await bootPlay({localStorage});
    const key=key=>listeners.keydown({key,preventDefault(){}});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=g.rooms.find(room=>room.id==='east-leader').ix;
    const cask=g.area.props.find(prop=>prop.name==='Barrel');
    Object.assign(g.p,{x:cask.x+1.5,y:cask.y,yaw:-Math.PI/2-.5});
    assert(g.world.free(g.p.x,g.p.y));
    key('c');
    frame(100);frame(100);
    assert(g.sneak&&g.hostile(g.room)&&!g.s.combat);
    assert.match(elements.prompt.innerHTML,/Imitate the king/);
    key('e');
    assert.equal(g.floor.searched.length,0,'No hidden E action behind B');
    g.face(.5);
    frame(100);
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    g.rng=()=>.9;
    const potions=g.s.bag.potion;
    key(first);
    assert.equal(g.s.bag.potion,potions+1);
    assert(!g.s.combat&&g.hostile(g.room));
    assert.match(g.message,/draught comes from the east wall/);
    const loaded=await bootPlay({localStorage});
    loaded.listeners.keydown({key:first==='e'?'f':'e',preventDefault(){}});
    assert.equal(loaded.game.s.bag.potion,potions+1);
    assert(loaded.game.floor.searched.includes(g.s.ix));
  }
});
