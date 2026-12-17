'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {gap}=require('./Underworld');
const game=fresh(),{world}=game,room=world.areas[0];
// The entrance's western jamb lies between two adjacent sight samples.
for(const offset of [-.08,.08]){
  const x=room.x-(gap-.025+offset),y=room.y-room.size+.025;
  for(const d of [.6,.75,.9]){
    const a={x:x-d,y:y+d},b={x:x+d,y:y-d};
    assert.ok(world.free(a.x,a.y)&&world.free(b.x,b.y));
    assert.equal(world.clear(a,b),offset<0);
    assert.equal(world.clear(b,a),offset<0);
  }
}

// Check each compass direction using unobstructed rays across real exits.
const {axes}=require('./Underworld');
const directions=new Set();
for(const area of world.areas)for(const d of area.ports){
  const [u,v]=axes[d],k=area.size-.025;
  for(const side of [-1,1]){
    function ray(offset){
      const point=t=>({
        x:area.x+u*(k+t)-v*side*(gap-.025+offset-t),
        y:area.y+v*(k+t)+u*side*(gap-.025+offset-t)
      });
      return [point(-.75),point(.75)];
    }
    const open=ray(-.08),blocked=ray(.08);
    if(![...open,...blocked].every(p=>world.free(p.x,p.y))||!world.clear(...open))continue;
    assert.ok(!world.clear(...blocked));
    assert.ok(!world.clear(blocked[1],blocked[0]));
    directions.add(d);
  }
}
assert.equal(directions.size,4);

game.floor.open[0]=true;
for(const offset of [-.001,.001]){
  const x=room.x-room.size+.025,y=room.y+1.19-.025+offset;
  const a={x:x+.6,y:y+.6},b={x:x-.6,y:y-.6};
  assert.ok(world.free(a.x,a.y)&&world.free(b.x,b.y));
  assert.equal(world.clear(a,b),offset<0);
  assert.equal(world.clear(b,a),offset<0);
}
