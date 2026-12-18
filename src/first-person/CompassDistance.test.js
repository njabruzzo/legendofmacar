'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function metres({frame,elements}){
  frame(100);
  const match=elements.compass.innerHTML.match(/(\d+) m/);
  assert.ok(match,elements.compass.innerHTML);
  return Number(match[1]);
}

for(const [floor,route] of [
  [3,['Far Silk','Giant Den','East Web','Ruby Den','Queen Hall']],
  [10,['Stair Chamber','Ruby Court','The Crossing','South Court','Throne Room']]
]){
  test('Compass counts the turns to '+route.at(-1)+' through reload and movement',async()=>{
    const play=await bootPlay(),g=play.game;
    for(let n=2;n<=floor;n++){
      g.floor.lever=true;
      g.command('travel',n);
    }
    const areas=route.map(name=>g.world.areas[g.rooms.find(r=>r.name===name).ix]);
    function stand(a){
      g.s.ix=a.ix;
      Object.assign(g.p,{x:a.x,y:a.y});
      g.guidance();
    }
    stand(areas[0]);
    g.s=JSON.parse(JSON.stringify(g.s));
    g.reload();
    g.mobs=[]; // Combat hides the HUD distance inside the boss chamber.
    assert.equal(g.guide.name,route.at(-1));
    const [first,turn,mid,last,finish]=areas;
    const goal=g.guide.goal;
    const rest=distance(turn,mid)+distance(mid,last)+distance(last,goal);
    const start=metres(play);
    assert.equal(start,Math.ceil(distance(first,turn)+rest));
    g.face(Math.atan2(turn.x-g.p.x,g.p.y-turn.y)-g.p.yaw);
    for(let i=0;i<80;i++)g.walk(.025,{forward:1});
    assert.ok(distance(g.p,goal)>distance(first,goal),'first leg leads away from the objective');
    assert.ok(metres(play)<start);
    g.command('pin',mid.ix);
    assert.equal(metres(play),Math.ceil(distance(g.p,turn)+distance(turn,mid)));
    g.command('pin',g.s.ix);
    // Follow only the bearing, including the two right-angle turns.
    // A cell changes partway down the hall, well before the actual corner.
    const remaining=()=>distance(g.p,g.guide.waypoint)+g.guide.remaining;
    let previous=remaining();
    const visited=[g.room.name];
    for(let i=0;previous>1.2;i++){
      assert.ok(i<900,'The guide reaches the objective');
      const aim=g.guide.towards;
      g.face(Math.atan2(aim.x-g.p.x,g.p.y-aim.y)-g.p.yaw);
      g.walk(.025,{forward:1});
      if(g.room.name!==visited.at(-1)){
        visited.push(g.room.name);
        if(visited.length===2){
          g.s=JSON.parse(JSON.stringify(g.s));
          g.reload();
          g.mobs=[];
        }
      }
      const next=remaining();
      assert.ok(next<previous&&previous-next<.5,g.room.name+': '+previous+' → '+next);
      previous=next;
    }
    assert.deepEqual(visited,route);
    assert.equal(g.nearby(),g.guide.goal);
    // A player can also cut the corner and enter the next lane off-centre.
    stand({...turn,y:turn.y-1.6});
    assert.equal(g.guide.towards.ix,turn.ix);
    g.face(-Math.PI/2-g.p.yaw);
    for(let i=0;i<12;i++)g.walk(.025,{forward:1,side:-1});
    assert.equal(g.guide.towards.ix,mid.ix);
    stand(last);
    assert.equal(metres(play),Math.ceil(distance(last,goal)));
    stand(finish);
    assert.equal(metres(play),Math.ceil(distance(finish,goal)));
  });
}

test('Compass names the heading and relative turn without leaking combat guidance',async()=>{
  const play=await bootPlay(),g=play.game;
  g.tick=()=>{};
  const point={x:g.p.x+3,y:g.p.y};
  g.guide={name:'East Cut',towards:point,waypoint:point,remaining:4};
  for(const [yaw,heading,turn] of [[0,'north','right'],[Math.PI/2,'east','ahead'],
    [Math.PI,'south','left'],[-Math.PI/2,'west','behind']]){
    g.p.yaw=yaw;
    assert.equal(metres(play),7);
    assert.equal(play.elements.compass.ariaLabel,'Facing '+heading+'. East Cut, '+turn+', 7 metres.');
  }
  g.s.combat={round:1};
  play.frame(100);
  assert.equal(play.elements.compass.ariaLabel,'Facing west. Marker behind.');
});
