/* Continuous world in metres. +X east, +Y south, +Z up. The renderer,
 * pathfinding, automap and collision tests all use these same footprints. */
(function(root){
  'use strict';
  const {Game,actions}=root.MacarFirst||require('./Adventure');
  const caveRules=()=>(root.OgreCave||require('../campaign/OgreCave')).OGRE_CAVE;
  const {kin}=root.Chambers;
  const {timing:maulTiming}=root.MacarMaul||require('./Maul');
  const stride=16, gap=1.72, tau=2*Math.PI, axes=[[0,-1],[1,0],[0,1],[-1,0]];
  const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
  // Allow rounding error when a timed stick sample is combined with keys.
  const validControlAxis=value=>Number.isFinite(value)&&Math.abs(value)<=2+1e-9;
  function combatCounter(value,limit=Number.MAX_SAFE_INTEGER){
    const count=typeof value==='string'&&/^[0-9]+$/.test(value)?Number(value):value;
    return Number.isSafeInteger(count)&&count>=0&&count<=limit?count:0;
  }
  const cardinalIndex=yaw=>(4+Math.round(yaw*2/Math.PI))%4;
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const bearing=(a,b)=>Math.atan2(b.x-a.x,a.y-b.y);
  function forkAnchor(item){
    const d=.64*item.h;
    return {x:item.x-d*Math.sin(item.angle),y:item.y+d*Math.cos(item.angle)};
  }
  const pounces=m=>/spider|wolf|hound|rat|warg|beetle|centipede/i.test(m.key);
  // Telegraph the same poison risk used by an unblocked hit.
  const venomous=m=>/spider|drow|centipede/i.test(m?.key);
  const guardedRewards=new Set(['crown','tooth','chest','pixie','eggs','rescue','dig','noz','hammer','anvil','ritual','smash','hourglass']);
  const guidedLandmarks=new Set(['chest','pixie','ore','eggs','crown','tooth','hammer','anvil','ritual']);
  // Local endpoints, wall offset and half-width of the exposed oak face.
  const southBrace=Object.freeze({left:-1.29,high:2.75,right:.66,low:.37,depth:-.14,halfWidth:.105});
  const useAngle=.67,useReach=2.7;
  const pillarConflicts=new Set(['bronze','door','ritual','smash','hammer']);
  const candleConflicts=new Set(['door','panel','hammer','anvil','ritual','smash']);
  const altarPickups=new Set(['crown','tooth','hammer','anvil']);
  const caskConflicts=new Set(['eggs',...altarPickups,'chest','vault','ritual','smash']);
  const supplyFallbacks=new Set(['tooth','hammer','anvil','ritual','smash','forge']);
  const pursuitLimit=19;
  const beyondPursuit=(m,point)=>Math.hypot(m.sx-point.x,m.sy-point.y)>pursuitLimit;
  function savedCombatNumber(value){
    return typeof value==='string'&&/^-?\d+$/.test(value.trim())?Number(value):value;
  }
  function recoverEnemyKey(game,room,m){
    // Only damaged records need a catalogue scan. Coercing a saved object
    // to text can throw before the first attack or during loot resolution.
    const art=root.Chambers.art;
    const matches=Object.keys(art).filter(key=>{
      if(art[key]!==m.art)return false;
      if(key===game.data.rubyGuardian.key&&(room.action!=='door'||m.guard!==true))return false;
      if(key===game.data.boss?.key&&!room.foes.includes(key))return false;
      return game.monster(key).name===m.name;
    });
    if(matches.length===1)return matches[0];
    const residents=matches.filter(key=>room.foes.includes(key));
    return residents.length===1?residents[0]:'foe';
  }
  function restoreFoeHealth(game,m){
    const hp=savedCombatNumber(m.hp),max=savedCombatNumber(m.max);
    // Missing health is not a kill. Keep legitimate wounds, variant caps
    // and pending defeats until cleanup can resolve the encounter.
    const current=Number.isFinite(hp)&&Math.abs(hp)<=Number.MAX_SAFE_INTEGER?hp:null;
    const limit=Number.isFinite(max)&&max>0&&max<=Number.MAX_SAFE_INTEGER?max:
      typeof m.key==='string'&&Object.hasOwn(root.Chambers.art,m.key)?game.monster(m.key).max:1;
    m.max=Math.max(limit,current??0);
    m.hp=current??m.max;
  }
  // Campaign heights span 0.59–3.4 m. Allow legacy variation without
  // collapsing a model to a point or overflowing its Float32 vertices.
  const validFoeSize=size=>Number.isFinite(size)&&size>=.1&&size<=10;
  function foeSize(k,boss,guard){
    if(typeof k!=='string'||!Object.hasOwn(root.Chambers.art,k))return 1.95;
    return boss?3.4:guard&&k!=='thinOne'?2.7:
      ({rat:.7,beetle:.77,centipede:.59,wolf:1.2,spider:1.1,spiderHuge:1.85,spiderGiant:2.26,phasespider:1.61,warg:1.49,hellHound:1.58,kobold:1.4,goblin:1.48,firegiant:3.1,ogress:2.7}[k]||1.95);
  }
  const meleeReach=m=>m.boss?2.52:m.size<1.3?1.65:2.22;
  // Keep the camera clear of the Fire Giant's forward lean during a Slam.
  // Both weapons still reach and a deliberate dodge can pass through.
  const giantClearance=1.7;
  // Allow shallow approaches up to 15 degrees from either pillar face.
  const pillarApproach=Math.sin(Math.PI/12);
  const playerClearance=m=>m.key==='firegiant'?giantClearance:.61;
  const itemClearance=.51;
  const solidItem=(item,ix)=>item.ix===ix&&item.art&&!item.spirit;
  // A clear corridor can still have a chest or quest item across its
  // approach. Check the same footprints as slide before signalling a turn.
  function itemInPath(g,towards,p=g.p,includeEnd=false){
    const dx=towards.x-p.x,dy=towards.y-p.y;
    const length2=dx*dx+dy*dy;
    if(!length2)return false;
    // slide resolves X before Y. The intermediate step can stray from
    // the bearing by step length × |sin θ cos θ|. Reserve up to a
    // 30 Hz sprint step, but keep straight routes past chests open.
    const clearance=itemClearance+(6.55/30)*Math.abs(dx*dy)/length2;
    for(const item of g.items){
      if(!solidItem(item,g.s.ix))continue;
      const x=item.x-p.x,y=item.y-p.y;
      const t=(x*dx+y*dy)/length2;
      if(includeEnd&&t>=1&&Math.hypot(x-dx,y-dy)<itemClearance)return item;
      if(t>0&&t<1&&Math.hypot(x-t*dx,y-t*dy)<clearance)return item;
    }
    return false;
  }
  // Only a forward stride along the marker should interrupt a detour.
  function followingMarker(p,guide,side,forward){
    if(forward<=Math.abs(side))return false;
    const heading=p.yaw+Math.atan2(side,forward);
    return Math.abs(angle(bearing(p,guide.towards)-heading))<.35;
  }
  function clearAisle(g,a,b){
    return g.world.clear(a,b,.29)&&!itemInPath(g,b,a);
  }
  // The side of a quest item may be clear while a pier blocks the
  // approach. Follow the outside aisle to a clear line back to centre.
  function aisleRoute(g,area,approach,axis='x',posts=area.posts){
    const cross=axis==='x'?'y':'x';
    // Leave the inner route alone when the player can sidestep towards the centre.
    if(clearAisle(g,g.p,{[axis]:area[axis],[cross]:g.p[cross]}))return;
    for(const post of posts){
      const side=Math.sign(post[axis]-area[axis]),radius=post.r+.29;
      const pierOffset=side*(g.p[axis]-post[axis]);
      // On the fallback route the player may have rounded the centre of
      // the pier already, but still be behind its inner edge.
      const outside=Math.sign(post[cross]-area[cross])*(g.p[cross]-post[cross]);
      const insideLimit=axis==='x'?radius:radius+.4;
      if(pierOffset < -insideLimit||outside < (axis==='x'?0:-insideLimit))continue;
      // Leave enough space to round the corner on a sprint step.
      const edge=post[axis]+side*Math.max(pierOffset,radius+.4);
      const turn={[axis]:edge,[cross]:g.p[cross]},end={[axis]:edge,[cross]:area[cross]};
      if(!g.world.free(turn.x,turn.y)||!g.world.free(end.x,end.y)||
        !clearAisle(g,g.p,turn)||!clearAisle(g,turn,end)||!clearAisle(g,end,area))continue;
      const leg=(point,next)=>({...approach,towards:point,waypoint:point,
        remaining:dist(point,next.waypoint)+next.remaining,aisle:next,cross});
      const aisle=leg(end,approach);
      return pierOffset>=radius+.15?aisle:leg(turn,aisle);
    }
  }
  const swingReach=m=>meleeReach(m)+(m.attack==='Slam' ? .22:.5);
  // The warning and the impact use the same committed swing geometry.
  function inSwing(m,p,d,clearance=0,previewReach=0){
    const reach=swingReach(m)+previewReach;
    if(!(d<reach+clearance))return false;
    const arc=m.attack==='Slam'?.41:m.attack==='Pounce'?.57:1.05;
    const offset=Math.abs(angle(bearing(m,p)-m.aim));
    if(!clearance)return offset<arc;
    if(offset<arc)return true;
    // Context measures distance to the committed sector, not the enemy.
    // The closest point outside the arc is on its radial edge (or endpoint).
    const extra=offset-arc,along=d*Math.cos(extra);
    return Math.hypot(d*Math.sin(extra),along-Math.max(0,Math.min(reach,along)))<clearance;
  }
  const boltRadius=.52,boltSpeed=5.5,boltLife=3;
  const boltVelocity=aim=>({vx:Math.sin(aim)*boltSpeed,vy:-Math.cos(aim)*boltSpeed});
  // Time to first contact at Macar's current position, before or after launch.
  function boltContact(from,p,{vx,vy}){
    const dx=p.x-from.x,dy=p.y-from.y,sq=vx*vx+vy*vy;
    if(dx*dx+dy*dy<boltRadius**2)return 0;
    if(!sq)return Infinity;
    const t=(dx*vx+dy*vy)/sq;
    const miss2=(dx-vx*t)**2+(dy-vy*t)**2;
    if(t<0||miss2>=boltRadius**2)return Infinity;
    return Math.max(0,t-Math.sqrt((boltRadius**2-miss2)/sq));
  }
  // Round projection error at a step boundary without advancing past it.
  const boltWindow=(contact,limit)=>beforeExpiry(limit,contact)?Infinity:Math.min(contact,limit);
  // Solve contact in the player's moving frame. Cover still uses the
  // world-space bolt segment, including a release partway through a step.
  function strideContact(b,p,dt,flight,path){
    if(path?.x==null||!dt||!flight)return boltWindow(boltContact(b,p,b),flight);
    const release=dt-flight;
    function segment(start,end,from,to){
      if(release>=to)return Infinity;
      const vx=(end.x-start.x)/(to-from),vy=(end.y-start.y)/(to-from);
      const flightStart=Math.max(0,from-release);
      const elapsed=Math.max(0,release-from);
      const origin=flightStart?boltEndpoint(b,b,flightStart):b;
      const player=elapsed?{x:start.x+vx*elapsed,y:start.y+vy*elapsed}:start;
      const t=boltContact(origin,player,{vx:b.vx-vx,vy:b.vy-vy});
      return boltWindow(t+flightStart,to-release);
    }
    if(!path.corner)return segment(path,p,0,dt);
    const first=segment(path,path.corner,0,path.split);
    return first!==Infinity?first:segment(path.corner,p,path.split,dt);
  }
  // Interpolate the same two stride segments used by strideContact.
  // A ray may land before Macar crosses the edge of the Eye's gaze.
  function stridePoint(path,p,dt,at){
    if(path.x==null||!dt||at>=dt)return p;
    let start=path,end=p;
    if(path.corner){
      if(at<path.split){end=path.corner;dt=path.split;}
      else{start=path.corner;at-=path.split;dt-=path.split;}
    }
    const fraction=at/dt;
    return {x:start.x+(end.x-start.x)*fraction,y:start.y+(end.y-start.y)*fraction};
  }
  // A flying spell keeps its approach direction even when its caster moves.
  const boltSource=(p,{vx,vy})=>({x:p.x-vx,y:p.y-vy,attack:'Cast'});
  const boltEndpoint=(from,{vx,vy},seconds)=>({x:from.x+vx*seconds,y:from.y+vy*seconds});
  function clearBoltPath(world,from,end){
    return world.free(end.x,end.y,.02)&&world.clear(from,end);
  }
  // Save the caster's patrol slot, never a second copy of its combat stats.
  function flyingBolt(owner,flight,serial){
    const {ix,key,sx,sy}=owner;
    return Object.defineProperty({...flight,ix,key,sx,sy,serial},'owner',{value:owner});
  }
  // Track at the speed limit until exponential easing can take over.
  // A frame crossing that boundary spends only its remaining time easing.
  function trackingDelta(error,dt,rate){
    const distance=Math.abs(error),ease=14;
    const fastTime=Math.max(0,distance/rate-1/ease);
    if(dt<=fastTime)return Math.sign(error)*rate*dt;
    const remaining=Math.min(distance,rate/ease)*Math.exp(-ease*(dt-fastTime));
    return Math.sign(error)*(distance-remaining);
  }
  // Actor headings use the same north-zero, clockwise convention as the camera.
  // Resolve the shortest arc once per simulation step, including across ±PI.
  function turnTowards(yaw,target,dt,rate=6){
    if(!Number.isFinite(target))return Number.isFinite(yaw)?angle(yaw):0;
    if(!Number.isFinite(yaw))return angle(target);
    return angle(yaw+clamp(angle(target-yaw),-Math.max(0,dt)*rate,Math.max(0,dt)*rate));
  }
  const followerTurn=6,guideTurn=5;
  // A field impact can leave less than a millisecond in a tick. Keep
  // the same movement test for turning, walking and catch-up decisions.
  const stepThreshold=.0001;
  const tookStep=(distance,dt)=>distance>Math.min(stepThreshold,dt*.1);
  // A finite save value can still be too large to register a stride.
  const hasStridePrecision=value=>Number.isFinite(value)&&value+stepThreshold!==value;
  // Slide first so a wall can redirect a stride. Plant the feet if even
  // the next turn would leave the step behind the actor, then turn toward
  // the reachable direction. A narrower release angle prevents jitter.
  function plantForTurn(actor,x,y,dt,rate){
    const dx=actor.x-x,dy=actor.y-y;
    const heading=Math.atan2(dx,-dy);
    const threshold=actor.pivoting?Math.PI/4:Math.min(2*Math.PI/3,Math.PI/2+rate*dt);
    actor.pivoting=tookStep(Math.hypot(dx,dy),dt)&&Math.abs(angle(heading-actor.yaw))>threshold;
    if(!actor.pivoting)return;
    actor.x=x;actor.y=y;
    return heading;
  }
  // Observe resolved motion, not the requested velocity: wall slides and pack
  // avoidance change the direction an actor actually travels. Explicit facing
  // is reserved for intentional combat strafes, backsteps and stationary looks.
  function locomotion(actor,oldX,oldY,dt,facing,rate=6){
    const dx=actor.x-oldX,dy=actor.y-oldY,moved=Math.hypot(dx,dy);
    actor.walking=tookStep(moved,dt);
    actor.travelled=(actor.travelled||0)+moved;
    const direction=actor.walking?Math.atan2(dx,-dy):actor.yaw;
    actor.yaw=turnTowards(actor.yaw,facing??direction,dt,rate);
    const sn=Math.sin(actor.yaw),cs=Math.cos(actor.yaw);
    actor.moveForward=actor.walking?(dx*sn-dy*cs)/moved:0;
    actor.moveSide=actor.walking?(dx*cs+dy*sn)/moved:0;
    return moved;
  }
  function foeStride(m,x,y,dt,facing,rate){
    const moved=locomotion(m,x,y,dt,facing,rate);
    // A pursuing creature can also move backwards while turning.
    // Count resolved motion only, excluding blocked and lateral steps.
    if(m.moveForward<-.1)m.backstepDistance=(m.backstepDistance||0)+moved;
  }
  const offset=(o,d,u,v)=>({x:o.x-axes[d][1]*u+axes[d][0]*v,y:o.y+axes[d][0]*u+axes[d][1]*v});
  function plan(g){
    const areas=g.rooms.map(r=>{
      const {ix,scene,exits}=r,n=g.s.n,seed=ix*23+n*31;
      const boss=r.foes.includes(g.data.boss?.key);
      const hall=boss||!ix||['throne','ruby','bridge','chapel','palace'].includes(scene);
      const cave=['collapse','web','crystal','warren'].includes(scene);
      const size=hall?5.85:4.35+(seed%5)*.26;
      const a={ix,scene,seed,exits,x:r.x*stride,y:r.y*stride,z:!ix?0:((seed%5)-2)*.48,
        size,hall,cave,boss,roof:hall?7.3:cave?4.7:5.35,posts:[],ports:[]};
      for(let d=0;d<4;d++)if(exits[d]>=0)a.ports.push(d);
      if(hall||seed%3===1){
        const k=size-(hall?1.9:1.25);
        for(const x of [-k,k])for(const y of [-k,k])a.posts.push({x:a.x+x,y:a.y+y,r:hall ? .54:.4});
      }
      a.props=[];
      // Centre of the diagonal oak brace on the collapsed south wall.
      if(n===1&&ix===0)a.southBeam={x:a.x,y:a.y+size+southBrace.depth,r:.03};
      // The King’s escape arch faces north. Keep the read targets on the
      // inlaid glass, inset from the wall, outside the walking lane.
      if(n===2&&r.id==='king-hall'&&g.rooms[exits[0]]?.id==='hourglass-vault'){
        a.hourglasses=[-1,1].map(side=>({
          ...offset(a,0,side*(gap+.24),size-.46),z:a.z+1.92,r:0
        }));
      }
      if(['forge','throne','vault'].includes(scene)){
        // Leave each boss and escort a clear approach past the bone pile.
        const spread=boss?3.2:2.16;
        for(const s of [-1,1])a.props.push({brazier:true,x:a.x+spread*s,y:a.y+2.74,r:.44});
      }
      const add=(name,u,v,h,r,angle)=>a.props.push({name,x:a.x+u,y:a.y+v,h,r,angle});
      if(a.hall||ix%2===0){
        // Fit the casks between the north passage and the nearest pier.
        // Scale the tall one only when shifting it would narrow the route.
        const pier=a.posts.find(p=>p.x>a.x&&p.y<a.y);
        const edge=pier?pier.x-a.x-pier.r-.05:Infinity;
        const radius=Math.min(.56,(edge-gap)/2);
        add('Barrel',Math.min(2.73,edge-radius),-size+.9,1.24*(radius/.56),radius,.38);
        if(ix===0||seed%2)add('Barrel',hall?Math.min(3.08,edge-.39):3.08,-size+2.05,.93,.39,2);
      }
      if(n===6&&boss)a.pool={x:a.x-2.1,y:a.y-2.1,half:1};
      else if(a.hall)add('Candelabrum_tall',-2.78,-size+1.63,1.9,.26,.67);
      if(a.cave||boss)add('Bones',-2.24,2.8,.42,0,seed*.4);
      if(seed%3===2)add('Column_Broken',-size+1.17,-2.66,1.11,.61,.21);
      // Keep the stair landing and lift together, off both axes of travel.
      if(r.action==='stair'){
        const height=.72;
        add('Stairs',-2.15,1.79,height,0,0);
        a.landing={x:a.x-3.17,y:a.y+1.79,r:.76,h:height*.92};
      }
      // Private vaults lie entirely inside the 16 m cell, beyond a sliding relief.
      const blank=exits.indexOf(-1);
      if(blank>=0 && (ix===0 || seed%3===0 || scene==='vault')){
        const d=ix===0&&exits[3]<0?3:blank;
        a.secret={d,...offset(a,d,0,size-.12),back:offset(a,d,0,7.45)};
      }
      if(ix>1&&seed%4===1&&r.foes.length&&!boss){
        const d=exits[2]!==-1?2:a.ports[0];
        a.trap=offset(a,d,0,size-1.1);
      }
      // The web spans a blind west wall. The seam fits between the south
      // lintel and east corner, leaving all four Vein Cut approaches open.
      if(r.action==='pixie')a.anchor={...offset(a,3,0,size-.25),d:3};
      else if(r.action==='ore')a.anchor={...offset(a,2,-(gap+.48+size)/2,size-.27),d:2};
      // In a room with a southern vault, keep the return lift off its seal.
      else a.anchor=a.landing?{x:a.landing.x,y:a.landing.y}:
        ix===0?offset(a,2,a.secret?.d===2?2.18:0,size-1.35):
        r.action==='pordoom'?offset(a,2,.6,size-1.35):
        boss?offset(a,0,1.34,2.1):{x:a.x+(seed%2?-.88:.88),y:a.y-.65};
      // Match Stonework’s lit shards without adding a solid obstacle.
      if(a.anchor.d==null&&(cave||['forge','palace','mine'].includes(scene))){
        // Bring the west shards out of the broken pillar's shadow only on
        // solid walls. Doorways and secret reliefs need the middle clear.
        const separate=exits[3]===-1&&a.secret?.d!==3&&a.props.some(o=>o.name==='Column_Broken');
        a.crystals=[
          {x:a.x-(size-.49),y:a.y-(separate ? .7 : 2.53),r:0},
          {x:a.x+(size-.49),y:a.y+2.53,r:0}
        ];
      }
      // One searchable bundle against the east wall, clear of the passage.
      // Casks and wall objectives already have their own visual landmarks.
      if(a.anchor.d==null&&!a.props.some(p=>p.name==='Barrel')){
        a.tools={ix,x:a.x+size-.68,y:a.y-2.36,r:0};
      }
      return a;
    });
    const grid=new Map(areas.map(a=>[Math.round(a.x/stride)+100*Math.round(a.y/stride),a]));
    function cell(x,y){return grid.get(Math.round(x/stride)+100*Math.round(y/stride));}
    function floorAt(x,y){
      const a=cell(x,y);
      if(!a)return 0;
      const u=x-a.x,v=y-a.y,k=Math.max(Math.abs(u),Math.abs(v));
      if(k<=a.size&&a.landing&&Math.abs(y-a.landing.y)<a.landing.r&&x>=a.landing.x-a.landing.r){
        // Smooth camera ascent over the three stone treads only inside the room.
        // Outside, the floor must follow the corridor's rendered grade.
        return a.z+a.landing.h*clamp((a.x-1.65-x)/.88,0,1);
      }
      if(k<=a.size)return a.z;
      const d=Math.abs(u)>Math.abs(v)?(u>0?1:3):(v>0?2:0),b=areas[a.exits[d]];
      return b?a.z+(b.z-a.z)*(k-a.size)/(stride-a.size-b.size):a.z;
    }
    function clearTerrain(a,x,y,r){
      if(!a)return false;
      const u=x-a.x,v=y-a.y,U=Math.abs(u),V=Math.abs(v),k=a.size-r;
      if(U>k||V>k){
        const d=U>V?(u>0?1:3):(v>0?2:0),w=Math.min(U,V);
        if(a.exits[d]===-1){
          if(a.secret?.d!==d||!g.floor.open[a.ix]||w>1.19-r||Math.max(U,V)>7.52-r)return false;
        }else if(w>gap-r)return false;
      }
      return true;
    }
    function free(x,y,r=.29){
      const a=cell(x,y);
      if(!clearTerrain(a,x,y,r))return false;
      for(const p of a.props)if(p.r&&Math.hypot(p.x-x,p.y-y)<p.r+r)return false;
      for(const post of a.posts)if(Math.abs(post.x-x)<post.r+r&&Math.abs(post.y-y)<post.r+r)return false;
      return true;
    }
    // A line can clip a square pier between two terrain samples. Check the
    // separating axes of the square and the segment normal once per room.
    function hitsObstacle(room,a,b,dx,dy,r){
      // Sample the exact threshold too. An oblique strike can cross a
      // door jamb and enter the open passage between terrain samples.
      const edge=room.size-r;
      const secret=room.secret&&g.floor.open[room.ix]?room.secret.d:-1;
      for(let d=0;d<4;d++){
        if(room.exits[d]<0&&d!==secret)continue;
        const horizontal=d%2===1;
        const sign=d===1||d===2?1:-1;
        const start=horizontal?a.x-room.x:a.y-room.y;
        const delta=horizontal?dx:dy;
        if(!delta)continue;
        const t=(sign*edge-start)/delta;
        if(t<=0||t>=1)continue;
        const lateral=Math.abs(horizontal?a.y-room.y+dy*t:a.x-room.x+dx*t);
        if(lateral>(d===secret?1.19:gap)-r&&lateral<=edge)return true;
      }
      for(const p of room.posts){
        const h=p.r+r;
        if(Math.max(a.x,b.x)<=p.x-h||Math.min(a.x,b.x)>=p.x+h||
           Math.max(a.y,b.y)<=p.y-h||Math.min(a.y,b.y)>=p.y+h)continue;
        if(Math.abs(dx*(p.y-a.y)-dy*(p.x-a.x))<h*(Math.abs(dx)+Math.abs(dy)))return true;
      }
      // Project each solid prop centre onto the finite ray. Test the closest
      // point once, even for a grazing hit between terrain samples.
      const length2=dx*dx+dy*dy;
      for(const p of room.props){
        if(!p.r)continue;
        const x=p.x-a.x,y=p.y-a.y;
        const t=clamp((x*dx+y*dy)/length2,0,1);
        if((x-t*dx)**2+(y-t*dy)**2<(p.r+r)**2)return true;
      }
      return false;
    }
    function clear(a,b,r=.025){
      const dx=b.x-a.x,dy=b.y-a.y,steps=Math.ceil(dist(a,b)*4);
      if(steps===1){
        const room=cell(a.x,a.y);
        return !room||!hitsObstacle(room,a,b,dx,dy,r);
      }
      let previous;
      for(let i=1;i<steps;i++){
        const x=a.x+dx*i/steps,y=a.y+dy*i/steps,room=cell(x,y);
        if(!clearTerrain(room,x,y,r))return false;
        if(room!==previous&&hitsObstacle(room,a,b,dx,dy,r))return false;
        previous=room;
      }
      return true;
    }
    return {areas,grid,cell,floorAt,free,clear};
  }
  // Earlier saves accepted a 28 cm radius. At a corner both axes can
  // block the first 29 cm stride. Keep the original room and nearby pose.
  function restoreClearance(world,p,fallback){
    if(Number.isFinite(p.x)&&Number.isFinite(p.y)){
      if(world.free(p.x,p.y,.29))return;
      const room=world.cell(p.x,p.y);
      if(room&&world.free(p.x,p.y,.28)){
        for(const dx of [0,-.012,.012])for(const dy of [0,-.012,.012]){
          const x=p.x+dx,y=p.y+dy;
          if(world.cell(x,y)===room&&world.free(x,y,.29)){
            p.x=x;p.y=y;return;
          }
        }
        fallback=room;
      }
    }
    p.x=fallback.x;p.y=fallback.y;
  }
  // Casks shifted west away from the piers. Slide a trapped actor just
  // past the new west edge, preserving its room and combat position.
  function clearSavedCask(world,actor,r){
    const room=world.cell(actor.x,actor.y);
    if(!room)return;
    for(const b of room.props){
      if(b.name!=='Barrel'||dist(actor,b)>=b.r+r)continue;
      const x=b.x-Math.sqrt((b.r+r)**2-(actor.y-b.y)**2)-.01;
      if(world.free(x,actor.y,r))actor.x=x;
    }
  }
  // Saves from before the braziers moved can trap a living foe.
  // Keep its combat state and rewards without respawning the encounter.
  function restoreHallFoe(world,hall,m){
    const fire=hall.props.find(b=>b.brazier&&dist(m,b)<b.r+.35);
    if(!fire)return;
    const valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&
      world.cell(x,y)===hall&&world.free(x,y,.35);
    if(valid(m.sx,m.sy)){m.x=m.sx;m.y=m.sy;return;}
    // Missing spawn: project onto the closest clear edge, avoiding the corner post.
    const start=bearing(fire,m),radius=fire.r+.35+.01;
    for(const step of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8]){
      const a=start+step*Math.PI/8;
      const x=fire.x+Math.sin(a)*radius,y=fire.y-Math.cos(a)*radius;
      if(valid(x,y)){m.x=m.sx=x;m.y=m.sy=y;return;}
    }
  }
  const nextDose=seconds=>seconds>0?seconds-(Math.ceil(seconds/2)-1)*2:Infinity;
  // A bolt distance converted to seconds can round just below exact expiry.
  const beforeExpiry=(contact,remaining)=>remaining-contact>1e-9;
  const countdown=(remaining,dt)=>beforeExpiry(dt,remaining)?remaining-dt:0;
  const runeGuardDuration=1.8;
  // Combat timers last seconds. Allow a minute for legacy variants, but
  // discard corrupt durations so large that a frame cannot advance them.
  function savedDecimal(value){
    return typeof value==='string'&&/^-?(?:\d+|\d*\.\d+)$/.test(value.trim())?Number(value):value;
  }
  function savedFoeTimer(value){
    value=savedDecimal(value);
    return Number.isFinite(value)&&value>=0&&value<=60?value:0;
  }
  const turnSpeed=2.14;
  // Integrate each constant-speed part of a turning stride. The camera
  // already faces the final heading, so measure time back from frame end.
  function turningStride(player,rate,dt,stun,fast,speed,finish){
    let right=0,forward=0;
    function segment(start,duration,pace){
      if(duration<=0)return;
      const half=rate*duration*.5;
      const yaw=player.yaw-rate*(dt-start-duration*.5);
      const chord=pace*duration*(half?Math.sin(half)/half:1);
      right+=Math.cos(yaw)*chord;
      forward+=Math.sin(yaw)*chord;
    }
    segment(0,stun,.6);
    segment(stun,fast,speed);
    segment(stun+fast,dt-stun-fast,finish);
    return {right,forward};
  }
  const guardDelay=t=>Math.max(t.swing||0,t.stun||0,t.evade||0);
  const windDue=(wind,dt)=>wind>0&&!beforeExpiry(dt,wind);
  function attackOrder(mobs,dt){
    // Keep normal AI updates in place. Only concurrent windups need
    // sorting, and a cast may release a bolt before a later melee hit.
    let first=-1,due=null;
    for(let i=0;i<mobs.length;i++){
      const wind=mobs[i].wind;
      if(windDue(wind,dt)){
        if(first<0)first=i;
        else (due??=[first]).push(i);
      }
    }
    if(!due)return mobs;
    const actors=mobs.slice();
    const ordered=due.map(i=>actors[i]).sort((a,b)=>a.wind-b.wind);
    due.forEach((index,i)=>{actors[index]=ordered[i];});
    return actors;
  }
  function overlapsMelee(m,duration,mobs,step){
    // Earlier hunters have already advanced. Project only later windups
    // to this same instant, without moving their actual contact or timers.
    let pending=0;
    for(const other of step.enemyOrder||mobs){
      if(other===m){pending=step.enemyOrder?step.dt:0;continue;}
      if(other.hp<=0||!other.wind||other.casting)continue;
      const wind=countdown(other.wind,pending);
      if(wind&&(beforeExpiry(other.duration-wind,.12)||beforeExpiry(Math.abs(wind-duration),.32)))return true;
    }
    return false;
  }
  const riseDuration=1.4;
  const rising=(game,index)=>game.s.combat?.kinArrival?.[index]>0||
    game.revivals?.some(ghost=>ghost.origin===index);
  const kinWindDuration=[0,.53,.72,.65,.72];
  const kinCooldowns=[0,1.88,2.1,2.65,3.35];
  const prayerCooldown=12;
  const kinDelays=[0,.36,.72,1.14,1.5];
  const dodgeDuration=.27;
  const maulReach=2.78,maulArc=.63;
  const windupSeconds=attack=>attack==='Cast'?castDuration:attack==='Slam' ? .91:attack==='Pounce' ? .52:.58;
  function restoreWindup(m,game){
    // Preserve existing numeric legacy poses. Do not turn malformed text
    // into a new projectile for a melee-only actor.
    const cast=m.attack==='Cast'||(m.attack==null&&m.casting===true);
    if(m.wind&&(!cast||(m.key!=='orcChief'&&game.canLaunchBolt(m)))){
      m.wind=savedDecimal(m.wind);
      m.aim=savedDecimal(m.aim);
      if(m.duration!=null)m.duration=savedDecimal(m.duration);
    }
    if(!Number.isFinite(m.aim))delete m.aim;
    // A very large saved angle can swallow the entire player bearing
    // during subtraction. Reduce it before restoring the pose and hit arc.
    else if(Math.abs(m.aim)>tau)m.aim=angle(m.aim);
    if(m.hp<=0){m.wind=0;m.casting=false;return;}
    if(!m.wind){m.wind=0;return;}
    if(m.attack==null&&m.casting===true)m.attack='Cast';
    // The Chapel exchange has only two answerable committed moves. A malformed
    // save must restart its warning rather than resume a third attack.
    if(m.chapelDuel===true&&m.key==='fangedSkeleton'&&m.attack!=='Sweep'&&m.attack!=='Slam'){
      m.wind=0;m.casting=false;return;
    }
    const duration=m.chapelDuel===true&&m.key==='fangedSkeleton'&&m.attack==='Slam'&&m.duration===.58?
      windupSeconds('Sweep'):windupSeconds(m.attack);
    // Only moves with a known warning may resume partway through a strike.
    if(['Sweep','Slam','Pounce','Cast'].includes(m.attack)&&
      Number.isFinite(m.wind)&&m.wind>0&&m.wind<=duration&&Number.isFinite(m.aim)&&
      (m.duration==null||m.duration===duration)){
      m.duration=duration;
      m.casting=m.attack==='Cast';
      // The first render can precede the next AI tick. Match the locked
      // hit direction even if a legacy save omitted the body heading.
      m.yaw=m.aim;
      // A committed attack has already completed its approach turn.
      // Older saves can still carry the planted pose into the return walk.
      m.pivoting=false;
      m.turnToChase=false;
      m.walking=false;
      m.moveForward=m.moveSide=0;
      return;
    }
    // Let the AI telegraph a new strike instead of landing an unreadable hit.
    m.wind=0;m.casting=false;
  }
  function restoredSeconds(state,key,limit){
    const value=state[key];
    if(Number.isFinite(value)&&value>0&&value<=limit)return value;
    delete state[key];
    return 0;
  }
  // Keep fractional movement costs, but remove drift at whole stamina
  // points so the meter, guard and action checks see the same balance.
  function staminaBalance(value){
    const whole=Math.round(value);
    return Math.abs(value-whole)<1e-9?whole:value;
  }
  const guardBreakDuration=.56,staminaDelay=.67,drinkDelay=1.45,strikeCost=9,dodgeCost=22,guardArc=1.37,castDuration=.84;
  const fleeDelay=.55,fleeLimit=6;
  const roarDuration=.8,blessRange=10; // L4's five tabletop inches, two metres each.
  const flareDuration=1.3,flareRadius=2; // L6: one tabletop inch.
  const galleryDuration=1.6,galleryRadius=1.6,shieldDuration=4.5;
  // The central eye holds its aim for two cycles, then blinks for two.
  // Rebuild geometry from the campaign even when restoring an active fight.
  function gazeCone(m,p,saved){
    const {cone,cycleEverySec}=root.L8.BEHOLDER,duration=2*cycleEverySec;
    const valid=typeof saved?.open==='boolean'&&Number.isFinite(saved.yaw)&&Math.abs(saved.yaw)<=Math.PI&&
      Number.isFinite(saved.remaining)&&saved.remaining>0&&saved.remaining<=duration;
    return {x:m.x,y:m.y,angle:cone.angle*Math.PI/180,length:cone.lengthTiles,
      yaw:valid?saved.yaw:bearing(m,p),open:valid?saved.open:true,
      duration,remaining:valid?saved.remaining:duration};
  }
  const breathDuration=1.4,breathInterval=6; // Skip the next three-second combat window.
  function flameCone(dragon,yaw,remaining=breathDuration){
    const b=root.L9.MONSTERS.redDragon.breath;
    return {x:dragon.x,y:dragon.y,yaw,length:b.lengthTiles,mouth:b.widthAtMouthTiles,
      width:b.widthAtEndTiles,duration:breathDuration,remaining};
  }
  // Breath column of the classic fighter, thief and cleric saving throws.
  function breathSave(level,ally){
    if(ally===2)return [16,15,14][Math.floor((level-1)/4)];
    if(ally===4)return [16,15,13,12][Math.floor((level-1)/3)];
    return [17,16,13,12,9][Math.floor((level-1)/2)];
  }
  // Clues and compass pins must choose the same first exit on tied routes.
  function roomRoute(rooms,from,to){
    const queue=[[from]],seen=new Set([from]);
    for(const path of queue){
      const ix=path[path.length-1];
      if(ix===to)return path;
      for(const next of rooms[ix].exits)if(next>=0&&!seen.has(next)){
        queue.push([...path,next]);
        seen.add(next);
      }
    }
    return null;
  }
  // Navigation hints belong to this room instance, never to a save.
  const returnDetours=new WeakMap();
  const enteringHall=new WeakMap();
  function cornerDetour(world,m,room,axis,exit){
    const side=axis==='x'?'y':'x';
    const radius=.35;
    for(const prop of room.props){
      // Only route around stacks that leave less than a body width at the wall.
      if(!prop.r||(prop[axis]-room[axis])*exit+prop.r+2*radius<room.size)continue;
      if((prop[side]-room[side])*(m[side]-prop[side])<=0)continue;
      if(world.clear(m,room,radius))return {room};
      // Step away from the wall first if the direct diagonal clips the stack.
      const via={x:m.x,y:m.y};
      const inside=prop[axis]-exit*(prop.r+radius+.15);
      const clearRoute=()=>dist(m,via)>.12&&world.clear(m,via,radius)&&world.clear(via,room,radius);
      via[axis]=inside;
      if(clearRoute())return {room,via};
      // An adjacent stack can block the short diagonal. Try the room midline.
      via[axis]=room[axis];
      if(clearRoute())return {room,via};
      // A patrol tucked behind a barrel may need to step out toward the side wall.
      via[axis]=inside;
      via[side]=room[side]+Math.sign(m[side]-room[side])*(room.size-radius-.04);
      if(clearRoute())return {room,via};
      // Two touching stacks can require a turn along the wall before crossing.
      via[axis]=room[axis];
      const step={...via,[axis]:m[axis]};
      if(dist(m,step)>.12&&world.clear(m,step,radius)&&world.clear(step,via,radius)&&world.clear(via,room,radius))
        return {room,via:step,next:via};
    }
  }
  function returnWaypoint(world,m,home){
    const room=world.cell?.(m.x,m.y);
    if(!room?.exits||room===home)return home;
    if(room.exits.includes(m.ix)){
      // Turn toward the centre only when approaching from the side and
      // entirely outside the doorway. Leave room for escorts to pass.
      const dx=Math.abs(m.x-room.x),dy=Math.abs(m.y-room.y);
      const lateral=room.x===home.x?dx:dy;
      const along=room.x===home.x?dy:dx;
      // A corner supply stack can block both axes on the direct approach.
      // Once stalled, leave the edge before aiming through the doorway again.
      let detour=returnDetours.get(m);
      if(detour?.room!==room&&lateral>gap+.35&&along+.7>=lateral){
        const axis=room.x===home.x?'y':'x',side=axis==='x'?'y':'x';
        detour=cornerDetour(world,m,room,axis,Math.sign(home[axis]-room[axis]));
        // The same narrow pocket can face the adjoining wall.
        if(!detour){
          const adjacent=cornerDetour(world,m,room,side,Math.sign(m[side]-room[side]));
          // Away from the diagonal, divert only if supplies block the centre.
          if(Math.abs(along-lateral)<.35||adjacent?.via)detour=adjacent;
        }
        // Supplies against the rear wall can pin a patrol behind a post.
        if(!detour&&(m[axis]-room[axis])*(home[axis]-room[axis])<0)
          detour=cornerDetour(world,m,room,axis,Math.sign(m[axis]-room[axis]));
        if(detour)returnDetours.set(m,detour);
      }
      if(detour?.room===room){
        if(detour.via){
          if(dist(m,detour.via)>.12)return detour.via;
          if(detour.next){
            detour.via=detour.next;
            delete detour.next;
            return detour.via;
          }
          delete detour.via;
        }
        if(lateral>gap+.35)return room;
        returnDetours.delete(m);
      }
      // A sidestep around a guard can briefly cross the doorway threshold.
      // Keep aiming through the door until the patrol moves a body radius away.
      if(enteringHall.get(m)===room){
        if(lateral<=gap+.7)return home;
        enteringHall.delete(m);
      }else if(lateral<=gap+.35)enteringHall.set(m,room);
      return lateral>Math.max(along,gap+.35)?room:home;
    }
    // A pursuit can round a corner. On tied routes prefer the nearer passage.
    let via,other;
    for(const ix of room.exits){
      const next=world.areas[ix];
      if(!next?.exits?.includes(m.ix))continue;
      if(!via||dist(m,next)<dist(m,via)){other=via;via=next;}
      else other=next;
    }
    // Only divert in the corner facing both exits. A patrol behind a
    // supply stack there cannot slide along the wall to the closer door.
    if(other&&(m.x-room.x)*(home.x-room.x)>0&&(m.y-room.y)*(home.y-room.y)>0){
      const side=via.x===room.x?'x':'y',forward=side==='x'?'y':'x';
      if(room.props.some(o=>o.r&&Math.abs(o[forward]-m[forward])<o.r+.35&&
        (m[side]-o[side])*(o[side]-room[side])>0))return other;
    }
    return via||home;
  }
  class Expedition extends Game{
    constructor(book,state,rng){
      super(book,state,rng);
      this.time=0;this.pace=0;this.bob=0;this.reload();
    }
    reload(){
      const s=this.s,f=this.floor;
      // Zero means Walk alone. Restore the choice before building any actors.
      if(typeof s.scout==='string'&&/^[0-4]$/.test(s.scout.trim()))s.scout=Number(s.scout);
      // Combat defers automatic guide changes, but the pause menu reads the
      // selection immediately. Never expose an invalid roster index to it.
      if(s.scout!=null&&s.scout!==0&&(!Number.isInteger(s.scout)||!s.party[s.scout]?.up))
        s.scout=this.livingKin()[0]??null;
      // Preserve each valid companion cooldown when a save has partial timers.
      if(s.combat&&typeof s.combat==='object'){
        const arrival=s.combat.kinArrival;
        if(arrival!=null){
          const waits=s.party.map((p,i)=>i&&p.up&&p.hp>0&&s.n===1&&
            Number.isFinite(arrival[i])&&arrival[i]>0&&arrival[i]<=riseDuration?arrival[i]:0);
          if(waits.some(Boolean))s.combat.kinArrival=waits;
          else delete s.combat.kinArrival;
        }
        const saved=s.combat.kin;
        if(saved!=null)s.combat.kin=kinDelays.map((delay,i)=>
          Number.isFinite(saved[i])&&saved[i]>=0&&saved[i]<=kinCooldowns[i]?saved[i]:delay);
        const prayer=s.combat.prayer;
        if(prayer!=null&&(!Number.isFinite(prayer)||prayer<0||prayer>prayerCooldown))s.combat.prayer=0;
      }
      // Ranks are whole numbers from zero to three. Keep valid training while
      // repairing partial saves before stamina, damage and point arithmetic.
      const talents=s.talents&&typeof s.talents==='object'&&!Array.isArray(s.talents)?s.talents:{};
      s.talents=Object.fromEntries(['might','vigor','lore'].map(key=>
        [key,Number.isFinite(talents[key])?clamp(Math.floor(talents[key]),0,3):0]));
      f.open??={}; f.vaults??={}; f.traps??={}; f.awake??={};
      this.world=plan(this);
      // A claimed chest proves its seal was opened. Repair the passage
      // before checking whether the saved camera is inside solid rock.
      for(const {ix,secret} of this.world.areas){
        if(!secret)continue;
        const claimed=f.vaults[ix],open=f.open[ix];
        if(claimed===true||claimed===1)f.open[ix]=true;
        else if(open!=null&&open!==true&&open!==1&&open!==0)f.open[ix]=false;
      }
      this.pool=s.n===6?this.world.areas.find(a=>a.pool)?.pool:null;
      // Older saves know their room but have no continuous camera. Resume in
      // that room; spawning at the entrance would leave rules and space apart.
      const a=this.world.areas[s.ix]||this.world.areas[0];
      if(!s.eye||typeof s.eye!=='object'||Array.isArray(s.eye))
        s.eye={x:a.x,y:a.y+(a.ix===0?2.45:0)};
      const p=this.p=s.eye;
      if(Number.isFinite(p.x)&&Number.isFinite(p.y))clearSavedCask(this.world,p,.29);
      // Do not coerce null or strings: arithmetic can otherwise concatenate
      // saved coordinates or poison movement and stamina with NaN on tick.
      restoreClearance(this.world,p,a);
      p.yaw=Number.isFinite(p.yaw)?p.yaw:0;
      // The compass walks integer ticks before the first movement update.
      // At extreme bearings a one-tick increment can round back to itself.
      if(Math.abs(p.yaw)>tau)p.yaw=angle(p.yaw);
      // The map can open before the first movement tick after a restore.
      s.dir=cardinalIndex(p.yaw);
      p.pitch=Number.isFinite(p.pitch)?clamp(p.pitch,-1.08,1.05):0;
      p.stamina=Number.isFinite(p.stamina)?staminaBalance(clamp(p.stamina,0,100)):100;
      s.ix=this.world.cell(p.x,p.y).ix;
      s.look=undefined;
      this.timers={dig:0,swing:0,evade:0,hurt:0,shield:0,spell:0,guard:0,regen:0,brew:0,stun:0,poison:0,pulse:0,parry:0};
      this.timers.regen=restoredSeconds(s,'regenSeconds',staminaDelay);
      this.timers.stun=restoredSeconds(s,'stunSeconds',guardBreakDuration);
      this.timers.poison=restoredSeconds(s,'poisonSeconds',4);
      this.timers.brew=restoredSeconds(s,'brewSeconds',drinkDelay);
      // Rune effects resolve immediately. Resume only the remaining brace.
      this.timers.swing=restoredSeconds(s,'castSeconds',maulTiming.cast);
      this.swingKind=this.timers.swing?'rune':null;
      // Never restore a target or windup. Only an already resolved swing
      // can leave a recovery interval, mutually exclusive with a rune cast.
      if(this.timers.swing)delete s.maulRecovery;
      else{
        this.timers.swing=restoredSeconds(s,'maulRecovery',maulTiming.duration-maulTiming.contact+1e-9);
        if(this.timers.swing)this.swingKind='maul';
      }
      this.pendingStrike=null;this.interruptedDig=0;this.interruptedOre=false;this.guardPose=0;
      this.gate=null;this.bolt=null;this.guarding=false;this.sneak=false;this.running=false;this.winded=false;this.refillingGuard=false;
      this.mobs=[];this.locked=null;this.scout=null;
      this.pursuerSight=new WeakMap();
      this.sightRevision=0;
      this.kinCue=null;this.company=[];this.march=null;this.ranks=null;this.assembly=null;
      // Store settled poses separately from live actors. Reloading never replays a kill.
      // Non-array remains cannot carry stable projectile/corpse indices.
      // Preserve valid arrays, including invalid individual slots, for bolt recovery.
      if(!Array.isArray(f.remains))f.remains=[];
      const displaced=[];
      this.clearingRock=null;
      this.ogreEscape=null;
      if(s.n===4){
        // Earlier combat saves already paid for the captive as a fallen foe.
        const paid=f.remains.some(m=>{
          const key=typeof m?.key==='string'&&m.key.trim();
          return key?key==='ogress':typeof m?.art==='string'&&m.art.trim()==='ogre';
        });
        f.rescue??=0;
        if(paid||!Number.isInteger(f.rescue)||f.rescue<0||f.rescue>caveRules().boulders.count)
          f.rescue=caveRules().boulders.count;
      }
      // Retain unknown records in the save, but never send a missing texture
      // key or malformed pose to the renderer on the first frame after load.
      this.corpses=f.remains.filter(m=>typeof m?.art==='string'&&m.art.trim().length>0&&
        Number.isFinite(m.x)&&Number.isFinite(m.y)&&validFoeSize(m.size)&&
        (m.yaw==null||Number.isFinite(m.yaw))&&(m.fallDir==null||Number.isFinite(m.fallDir)))
        // Only settled pose data belongs on a body. Leave the saved record intact.
        .map(({key,art,x,y,size,yaw,fallDir})=>({key,art:art.trim(),x,y,size,yaw,fallDir,flash:0,fallenAt:this.time-2}));
      this.shots=[];this.effects=[];this.dash={x:0,y:0};
      const dodge=p.dodgeState;
      if(Number.isFinite(dodge?.remaining)&&dodge.remaining>0&&dodge.remaining<=dodgeDuration&&
        Number.isFinite(dodge.x)&&Number.isFinite(dodge.y)&&Math.abs(Math.hypot(dodge.x,dodge.y)-1)<1e-9){
        this.dash={x:dodge.x,y:dodge.y};
        this.timers.evade=dodge.remaining;
      }else delete p.dodgeState;
      for(const r of this.rooms){
        let recoveredKey=false;
        // Partial groups record real kills. An empty hostile room needs
        // either its encounter or its recorded victory restored.
        if(this.hostile(r)&&!f.foes[r.ix]?.length){
          if(f.boss&&r.foes.includes(this.data.boss?.key))f.cleared.push(r.ix);
          else this.spawn(r.ix,r.foes,false);
        }
        else for(const m of f.foes[r.ix]||[]){
          const area=this.world.areas[r.ix];
          // Identity recovery and rendering must compare the same artwork key.
          if(typeof m.art==='string')m.art=m.art.trim();
          // An explicit null is an unknown combatant, including during Bless.
          if(m.key!==null&&typeof m.key!=='string'&&(m.key!=null||r.action!=='door')){
            const recovered=recoverEnemyKey(this,r,m);
            if(m.key!=null||recovered!=='foe'){
              m.key=recovered;
              recoveredKey=true;
            }
          }
          // A lost key would make the player fight the ruby encounter twice.
          // Require matching saved identity and never replace a different key.
          if(r.action==='door'&&m.guard===true&&(m.key==null||typeof m.key==='string'&&!m.key.trim())){
            const guardian=this.monster(this.data.rubyGuardian.key);
            if(typeof m.name==='string'&&m.name.trim()===guardian.name&&m.art===guardian.art){
              m.name=guardian.name;
              m.key=guardian.key;
            }
          }
          // The encounter owns its pursuers even after they cross a doorway.
          // Restore the redundant room index before alert and kill attribution.
          if(typeof m.name!=='string'||!m.name.trim()){
            m.name=typeof m.key==='string'&&Object.hasOwn(root.Chambers.art,m.key)?
              this.monster(m.key).name:'Foe';
          }
          m.ix=r.ix;
          // The campaign identifies the boss by key at spawn. Rebuild the
          // same role before combat, rewards or rendering can read it.
          if(typeof m.key==='string')m.boss=m.key===this.data.boss?.key;
          // Only the fourth floor has Bless. Rebuild casting poses from
          // the shared rally clock before the first HUD and render pass.
          if(s.n!==4)delete m.blessed;
          delete m.roar;
          delete m.blessCast;
          // Only the ruby door encounter can release its lever. The same
          // creature type elsewhere remains an ordinary opponent.
          m.guard=r.action==='door'&&m.key===this.data.rubyGuardian.key;
          restoreFoeHealth(this,m);
          // An absent cooldown turns the next Math.max into NaN. Preserve
          // valid attack parity so a reloaded heavy still alternates swings.
          m.cd=savedFoeTimer(m.cd);
          // A missing damage roll otherwise reduces every hit to one HP.
          // Keep custom dice and fixed damage from saved encounter variants.
          if(!(typeof m.damage==='string'&&m.damage.trim())&&
            !(Number.isSafeInteger(m.damage)&&m.damage>0)&&
            typeof m.key==='string'&&Object.hasOwn(root.Chambers.art,m.key)){
            m.damage=this.monster(m.key).damage;
          }
          // Missing armor otherwise makes every noncritical attack miss.
          m.ac=savedCombatNumber(m.ac);
          if(!Number.isSafeInteger(m.ac)){
            m.ac=typeof m.key==='string'&&Object.hasOwn(root.Chambers.art,m.key)?this.monster(m.key).ac:13;
          }
          // Melee compares wards with weapon bonuses. Recover malformed
          // values before either Macar or a companion can land a hit.
          if(typeof m.ward==='string'&&/^\d+$/.test(m.ward.trim()))m.ward=Number(m.ward);
          if(!Number.isSafeInteger(m.ward)||m.ward<0){
            m.ward=typeof m.key==='string'&&Object.hasOwn(root.Chambers.art,m.key)?this.monster(m.key).ward:0;
          }
          m.hits=savedCombatNumber(m.hits);
          if(!Number.isSafeInteger(m.hits)||m.hits<0)m.hits=0;
          // Invalid transient timers must not interrupt the first combat tick.
          for(const key of ['recovery','stagger','flash','resetStep']){
            if(Object.hasOwn(m,key))m[key]=savedFoeTimer(m[key]);
          }
          // Rebuild missing render and collision data without rerolling combat.
          if(typeof m.art!=='string'||!m.art){
            const art=root.Chambers.art;
            m.art=typeof m.key==='string'&&Object.hasOwn(art,m.key)?art[m.key]:'goblin';
          }
          if(!validFoeSize(m.size))m.size=foeSize(m.key,m.boss,m.guard);
          // Both combat and peaceful encounters sum saved rewards. Repair
          // malformed values without rerolling a foe or losing a variant.
          if(!Number.isSafeInteger(m.xp)||m.xp<0){
            m.xp=typeof m.key==='string'&&m.key?this.monster(m.key).xp:0;
          }
          restoreWindup(m,this);
          if(m.key!=='fangedSkeleton'||m.skeletonGuard!==true||m.hp<=0||m.mode!=='chase'||m.recovery||m.stagger)delete m.skeletonGuard;
          if(m.chapelDuel===true&&m.key==='fangedSkeleton'&&m.hp>0){
            // A queued choice survives contention or reload only if it is a real move.
            // Reject malformed saves before they can commit an unguardable attack.
            if(m.nextMove!=='Sweep'&&m.nextMove!=='Slam')delete m.nextMove;
            m.counterWindow=restoredSeconds(m,'counterWindow',1.6);
            // An earned opening and an unresolved enemy wind cannot coexist.
            // Keep the committed warning; never restore an unearned opening.
            if(m.wind>0&&m.counterWindow){
              m.counterWindow=0;
              m.caughtSweep=m.evadedSlam=false;
            }
            m.skeletonGuard=!m.counterWindow;
            // A counter consumes both defenses. Never infer credit from truthy
            // malformed save values or an impossible pair of unspent defenses.
            m.caughtSweep=m.caughtSweep===true;
            m.evadedSlam=m.evadedSlam===true;
            if(m.counterWindow||m.caughtSweep&&m.evadedSlam)m.caughtSweep=m.evadedSlam=false;
          }else delete m.chapelDuel;
          // Only an active saved roll can retain this commitment's evidence.
          if(!m.chapelDuel||m.attack!=='Slam'||!m.wind||!this.timers.evade||m.chapelRollInArc!==true)
            delete m.chapelRollInArc;
          // Missing patrol state must not disable stealth or skip a turn.
          // A validated attack still owns its committed aim and warning.
          if(m.wind>0&&m.hp>0)m.mode='chase';
          else if(m.mode!=='idle'&&m.mode!=='return'&&m.mode!=='chase')m.mode='idle';
          // A pursuer can resume behind cover before sight refreshes its target.
          // A flank is a signed side choice, never a steering magnitude.
          if(m.flank!=null&&m.flank!==1&&m.flank!==-1)m.flank=0;
          if(m.lost!=null&&(!Number.isFinite(m.lost)||m.lost<0))m.lost=0;
          if(m.last!=null&&(!Number.isFinite(m.last.x)||!Number.isFinite(m.last.y)))delete m.last;
          if(m.runeGuard!=null){
            m.runeGuard=Number.isFinite(m.runeGuard)?clamp(m.runeGuard,0,runeGuardDuration):0;
          }
          if(m.hp>0){
            const {x,y}=m;
            // Resolve legacy prop overlaps before reconstructing a missing
            // patrol point, so a trapped foe can step onto nearby ground.
            if(Number.isFinite(m.x)&&Number.isFinite(m.y)){
              clearSavedCask(this.world,m,.35);
              if(area.boss)restoreHallFoe(this.world,area,m);
            }
            this.restoreFoeHome(area,m,f.foes[r.ix]);
            // A valid chase can cross rooms. A grid lookup alone also accepts
            // solid walls and some corrupt coordinates far outside the map.
            if(!Number.isFinite(m.x)||!Number.isFinite(m.y)||!this.world.free(m.x,m.y,.35)){
              m.x=m.sx;m.y=m.sy;
            }
            // A stale arrival flag bypasses doorway navigation in a different room.
            if(m.mode==='return'&&m.crossedHall&&this.world.cell(m.x,m.y)!==area)m.crossedHall=false;
            if(x!==m.x||y!==m.y)displaced.push({area,m});
          }else if(!Number.isFinite(m.x)||!Number.isFinite(m.y)||!this.world.free(m.x,m.y,0)){
            // A pending defeat still needs a position for the first draw and
            // fall direction. Keep it out of live actor separation.
            this.restoreFoeHome(area,m,f.foes[r.ix]);
            m.x=m.sx;m.y=m.sy;
          }
          // Restore the whole stride before validating direction and distance together.
          for(const field of ['phase','travelled','moveForward','moveSide','yaw']){
            if(typeof m[field]==='string')m[field]=savedDecimal(m[field]);
          }
          // The patrol path and animation share the phase assigned at spawn.
          if(!hasStridePrecision(m.phase))m.phase=f.foes[r.ix].indexOf(m)*1.51+r.ix;
          // Render can precede the first movement tick after loading.
          // Only real booleans can resume a stride or a planted turn.
          for(const flag of ['walking','pivoting']){
            if(Object.hasOwn(m,flag)&&typeof m[flag]!=='boolean')m[flag]=false;
          }
          // A save can retain the planted pose but lose the chase transition.
          // Resume only an existing pivot, never a combat sidestep.
          if(typeof m.turnToChase!=='boolean'&&m.mode==='chase'&&m.pivoting&&!m.walking)m.turnToChase=true;
          delete m.fallenAt;
          delete m.risingAt;
          // Allow roundoff from normalizing a stride and projecting it onto the facing axes.
          const directionLimit=1+8*Number.EPSILON;
          for(const field of ['hitSide','moveForward','moveSide']){
            if(m[field]!=null&&(!Number.isFinite(m[field])||Math.abs(m[field])>directionLimit))delete m[field];
          }
          if(m.yaw!=null&&!Number.isFinite(m.yaw))delete m.yaw;
          else if(Math.abs(m.yaw)>tau)m.yaw=angle(m.yaw);
          if(m.travelled!=null&&(!hasStridePrecision(m.travelled)||m.travelled<0))m.travelled=0;
          if(m.backstepDistance!=null&&(!Number.isFinite(m.backstepDistance)||
            m.backstepDistance<0||m.backstepDistance>(m.travelled||0)))delete m.backstepDistance;
          this.mobs.push(m);
        }
        // Room history ran before missing enemy identities were available.
        if(recoveredKey)this.restoreEscortVictory(r);
      }
      // Keep valid occupants in place regardless of save order.
      for(const {area,m} of displaced)this.separateRestoredFoe(area,m);
      this.flareImpact=null;
      this.emberLord=this.pool&&this.mobs.find(m=>m.key==='emberLord'&&m.hp>0)||null;
      if(this.emberLord)this.restoreEmberLord(this.emberLord);
      this.goblinKing=s.n===2?this.mobs.find(m=>m.key==='goblinKing'&&m.hp>0):null;
      if(this.goblinKing?.flee){
        const m=this.goblinKing,{delay,remaining}=m.flee;
        if(m.mode==='chase'&&Number.isFinite(delay)&&Number.isFinite(remaining)&&remaining>0){
          this.startFlight(m,clamp(delay,0,fleeDelay),Math.min(remaining,fleeLimit));
        }else delete m.flee;
      }
      this.chief=s.n===4?this.mobs.find(m=>m.key==='orcChief'&&m.hp>0):null;
      this.shaman=s.n===4?this.mobs.find(m=>m.key==='orcShaman'&&m.hp>0):null;
      if(s.n===4)this.restoreRally();
      this.tyrant=s.n===8?this.mobs.find(m=>m.key==='beholder'&&m.hp>0):null;
      if(this.tyrant?.mode==='chase'){
        const m=this.tyrant,saved=m.gaze;
        m.gaze=gazeCone(m,this.p,saved);
        if(saved)this.restoreAreaDefense(saved,m.gaze,0);
        if(m.gaze.open&&m.casting)m.wind=0;
      }
      this.dragonImpact=null;
      this.dragon=s.n===9?this.mobs.find(m=>m.key==='redDragon'&&m.hp>0):null;
      if(this.dragon)this.restoreBreath();
      this.galleryImpact=null;
      if(s.n===5&&f.galleryStrike){
        const saved=f.galleryStrike,{x,y,remaining}=saved;
        f.gallerySpent=true;
        if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(remaining)||
            remaining<=0||!this.world.cell(x,y)||!this.galleryPairAlive){
          delete f.galleryStrike;
        }else{
          f.galleryStrike={x,y,duration:galleryDuration,radius:galleryRadius,remaining:Math.min(remaining,galleryDuration)};
          this.restoreAreaDefense(saved,f.galleryStrike,this.galleryDanger ? .65 : 0);
        }
      }
      // Area warnings own their saved protection and grace deadlines.
      if(s.combat&&!this.pendingAreaAttack){
        const remaining=s.combat.orboSeconds;
        if(this.validShield(remaining))this.timers.shield=remaining;
        else delete s.combat.orboSeconds;
      }
      if(!s.combat&&!this.pendingAreaAttack&&this.validShieldTime(s.peacefulShieldSeconds)){
        this.timers.shield=s.peacefulShieldSeconds;
      }else delete s.peacefulShieldSeconds;
      // Check saved protection against the original record before repairing
      // the counter used by both weapon and rune contacts.
      if(s.combat){
        s.combat.round=combatCounter(s.combat.round);
        s.combat.initiative=combatCounter(s.combat.initiative,20);
      }
      // Restore combat only after validating defenses against the original
      // record. A live pursuit cannot be promoted to the safe save slot.
      if(!s.combat&&!s.dead&&!s.won&&this.mobs.some(m=>m.hp>0&&m.mode==='chase'))
        s.combat={round:0,initiative:0,dust:false};
      if(s.combat?.bolts)this.restoreBolts(s.combat);
      // An interrupted save can retain the defeat after combat has ended.
      // Resolve it on the first live step so rewards and feedback occur once.
      this.pendingDefeat=!s.combat&&this.mobs.some(m=>m.hp<=0);
      // Bodies belong to the place, while recruitment belongs to the saved roster.
      // Derive remains on reload so old saves gain them without replaying a revival.
      this.kinRemains=this.rooms.filter(r=>kin.some((k,i)=>i&&k.key===r.action)).map(r=>{
        const entry=this.world.areas[0];
        // Ground pose shared by the fallen figure, the rockfall and the rising spirit.
        const [x,y,burialYaw]={pordoom:[-.85,-.65,1.95],fendur:[-2.48,-1.72,-2.93],
          orbo:[.95,-.95,-2.20],talpor:[2.56,-1.97,2.51]}[r.action];
        return {x:entry.x+x,y:entry.y+y,ix:0,origin:r.ix,art:r.action,burialYaw,size:1.54,h:1.54,z:entry.z,
          yaw:(r.ix%2?1:-1)*.65,fallDir:(r.ix%2?1:-1)*.65,fallenAt:this.time-2};
      });
      this.revivals=[];
      this.refresh();this.scoutStep(0);
      if(!s.combat&&s.guideRecovery?.ally===s.scout)this.restoreKinRecovery(s.guideRecovery);
      if(Array.isArray(s.kinRecovery)){
        for(const pose of s.kinRecovery.slice(0,4))this.restoreKinRecovery(pose);
      }
      delete s.guideRecovery;
      delete s.kinRecovery;
      if(s.combat?.kinWind){
        this.restoreKinWind(s.combat.kinWind);
        delete s.combat.kinWind;
      }
    }
    saveSnapshot(){
      return this.s.combat?this.combatSnapshot():this.recoverySnapshot(this.s);
    }
    recoverySnapshot(state){
      // A second alert can arrive before the previous blow has finished.
      let kinRecovery;
      for(const a of this.company){
        // A missed attack has no impact effect, but still locks the stance in combat.
        if(!a.ally||!(a.recovery>0)||(!a.contact&&!state.combat))continue;
        const {ally,x,y,yaw,aim,travelled,recovery,contact}=a;
        kinRecovery??=[];
        kinRecovery.push({ally,x,y,yaw,aim,travelled,recovery,restore:a.restore===true,
          contact:contact?{x:contact.x,y:contact.y,z:contact.z}:null});
      }
      return kinRecovery?{...state,kinRecovery}:state;
    }
    restoreKinRecovery(saved){
      const i=saved?.ally;
      if(!Number.isInteger(i)||i<1||i>4)return;
      const a=this.scout&&i===this.s.scout?this.scout:this.company.find(actor=>actor.ally===i);
      if(!a||a.recovery)return;
      const {x,y,yaw,aim,travelled,recovery,contact}=saved;
      if(![x,y,yaw,aim,travelled,recovery].every(Number.isFinite)||
        recovery<=0||recovery>.46||Math.abs(yaw)>Math.PI||Math.abs(aim)>Math.PI||
        travelled<0||!hasStridePrecision(travelled)||dist(saved,this.p)>7||
        !this.world.free(x,y,.29))return;
      if(contact===null){
        // A miss has no visible impact. Let it finish before regrouping behind cover.
        if(!this.s.combat)return;
      }else{
        if(!contact||![contact.x,contact.y,contact.z].every(Number.isFinite)||
          dist(saved,contact)>12||Math.abs(contact.z)>32)return;
        // A pillar can hide a fighter who still has a clear path to his combat slot.
        if(!this.world.clear(saved,this.p)&&
          !(this.s.combat&&a.slot&&this.world.clear(saved,a.slot)))return;
      }
      if(this.s.combat&&(this.s.combat.kin??kinDelays)[i]<recovery)return;
      // Only the pose survives. Never restore a target or replay the hit.
      Object.assign(a,{ally:i,x,y,yaw,aim,travelled,recovery,contact,phase:i*.9,
        wind:0,enemy:null,walking:false,pivoting:false,casting:i===2||i===4,restore:i===4&&saved.restore===true,
        attack:i===3?'Slam':i===1?'Sweep':'Cast',duration:kinWindDuration[i]});
    }
    recoveryClocks(){
      // A new encounter can be saved before kinStep initializes the clocks.
      const deadlines=this.s.combat.kin??kinDelays;
      let clocks;
      for(const a of this.company){
        // A failed action can have a shorter retry timer than its recovery.
        // On reload the formation is rebuilt, so retain the later deadline.
        if(a.ally&&a.recovery>deadlines[a.ally]){
          clocks??=deadlines.slice();
          clocks[a.ally]=a.recovery;
        }
      }
      return clocks;
    }
    combatSnapshot(){
      // Save scalar references only. The live actors point into the enemy roster.
      const kinWind={},clocks=this.recoveryClocks();
      for(const a of this.company){
        const m=a.enemy;
        if(!a.ally||!a.wind)continue;
        const action=kinWind[a.ally]={x:a.x,y:a.y,yaw:a.yaw,aim:a.aim,wind:a.wind};
        if(a.ally===4&&a.restore){
          action.restore=true;
          continue;
        }
        // Finish a committed miss without redirecting it to another foe.
        const slot=m&&this.floor.foes[m.ix]?.indexOf(m);
        if(!m||m.hp<=0||!(slot>=0))action.lostTarget=true;
        else Object.assign(action,{ix:m.ix,slot,key:m.key,sx:m.sx,sy:m.sy});
      }
      const pending=Object.keys(kinWind).length;
      if(!pending&&!clocks&&!this.revivals.length)return this.recoverySnapshot(this.s);
      const combat={...this.s.combat};
      // A reload settles the artwork without letting a rising brother fight early.
      if(this.revivals.length){
        combat.kinArrival=combat.kinArrival?.slice()??[];
        for(const a of this.revivals)
          combat.kinArrival[a.origin]=countdown(a.riseDuration,this.time-a.risingAt);
      }
      if(clocks)combat.kin=clocks;
      if(pending)combat.kinWind=kinWind;
      return this.recoverySnapshot({...this.s,combat});
    }
    restoreKinWind(saved){
      for(const a of this.company){
        const i=a.ally,w=saved[i];
        if(!i||!w||this.s.combat.kin?.[i]!==0)continue;
        const ranged=i===2||i===4,duration=kinWindDuration[i];
        if(!Number.isFinite(w.wind)||
          w.wind<=0||w.wind>duration||![w.x,w.y,w.aim].every(Number.isFinite)||
          Math.abs(w.aim)>Math.PI||dist(w,this.p)>12||!this.world.free(w.x,w.y,.29))continue;
        let m=null;
        if(w.restore===true){
          if(i!==4||this.s.combat.prayer)continue;
        }else if(w.lostTarget!==true){
          if(!Number.isInteger(w.ix)||!Number.isInteger(w.slot))continue;
          m=this.floor.foes[w.ix]?.[w.slot];
          // Chase and sight are checked at contact, as in uninterrupted combat.
          if(!m||m.hp<=0||m.key!==w.key||m.sx!==w.sx||m.sy!==w.sy)continue;
        }
        const yaw=Number.isFinite(w.yaw)&&Math.abs(w.yaw)<=Math.PI?w.yaw:w.aim;
        Object.assign(a,{x:w.x,y:w.y,wind:w.wind,duration,aim:w.aim,yaw,enemy:m,
          restore:i===4&&w.restore===true,casting:ranged,attack:ranged?'Cast':i===3?'Slam':'Sweep'});
      }
    }
    spawnPoint(a,k,i,count,guard){
      const t=2*Math.PI*i/count;
      let x=a.x+(count===1?0:Math.cos(t)*(guard?2.85:1.65)),y=a.y+Math.sin(t)*(guard?2.85:1.65);
      // Stage the escorts outside the opening rune's 4.5 m radius.
      // The player can catch both by letting the escort close first.
      if(a.boss&&this.s.n===2&&k==='goblinBoss'){x=a.x-4.3;y=a.y-1;}
      // Keep the spider visible past the southwest pier from both doors.
      if(a.boss&&this.s.n===3&&k==='spider'){x=a.x-4.6;y=a.y+1.75;}
      if(a.boss&&this.s.n===9&&k==='firegiant'){x=a.x-2.4;y=a.y-3.2;}
      // Leave a view of the water from Ember Hall’s southern entrance.
      if(a.pool&&k==='salamander'){x=a.x-3.35;y=a.y-2.2;}
      // Opposite flanks keep the opening rune from hitting both leaders.
      if(this.s.n===4&&k==='orcChief'){x=a.x+2.55;y=a.y+2.15;}
      if(this.s.n===4&&k==='orcGuard'){x=a.x+.5;y=a.y+2.5;}
      if(this.s.n===4&&k==='orcShaman'){x=a.x-2.8;y=a.y-2.35;}
      return {x,y};
    }
    restoreFoeHome(area,m,group){
      const home=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&
        this.world.cell(x,y)===area&&this.world.free(x,y,.35);
      if(!home(m.sx,m.sy)){
        const {x,y}=this.spawnPoint(area,m.key,group.indexOf(m),group.length,m.guard);
        if(home(x,y)){m.sx=x;m.sy=y;}
        else if(home(m.x,m.y)){m.sx=m.x;m.sy=m.y;}
        else{m.sx=area.x;m.sy=area.y;}
      }
    }
    separateRestoredFoe(area,m){
      const radius=this.bodyRadius(m);
      const clearance=m.key==='firegiant'?giantClearance:.7;
      const clear=point=>dist(point,this.p)>=clearance&&!this.mobs.some(other=>
        other!==m&&other.hp>0&&dist(point,other)<radius+this.bodyRadius(other));
      if(clear(m))return;
      // Try nearby ground first. Keep the original patrol point and never
      // consume combat rolls or relocate a healthy pursuer to make space.
      for(let ring=1;ring<=6;ring++){
        for(let i=0;i<ring*8;i++){
          const angle=i*Math.PI/(ring*4);
          const x=m.x+ring*Math.cos(angle),y=m.y+ring*Math.sin(angle);
          if(this.world.cell(x,y)===area&&this.world.free(x,y,.35)&&clear({x,y})){
            m.x=x;m.y=y;return;
          }
        }
      }
    }
    spawn(ix,keys,guard){
      const a=this.world.areas[ix];
      this.floor.foes[ix]=keys.map((k,i)=>{
        const m=this.monster(k);
        const {x,y}=this.spawnPoint(a,k,i,keys.length,guard);
        const size=foeSize(k,m.boss,guard);
        return Object.assign(m,{ix,x,y,sx:x,sy:y,guard,size,phase:i*1.51+ix,mode:'idle',cd:.4+i*.17,wind:0,hits:0,flash:0});
      });
      this.mobs.push(...this.floor.foes[ix]);
    }
    get points(){return Math.max(0,this.s.lv-3-Object.values(this.s.talents).reduce((a,b)=>a+b,0));}
    get bonus(){return (this.suppressed?0:super.bonus)+this.s.talents.might;}
    ac(i,player=this.p){
      const actor=i?this.company.find(a=>a.ally===i):player;
      return actor&&this.inGaze(actor,this.eyeGaze)?kin[i].ac:super.ac(i);
    }
    train(key){
      const s=this.s,t=s.talents;
      if(!Object.hasOwn(t,key)||!this.points||t[key]>=3||s.combat)return;
      t[key]++;
      if(key==='vigor'){s.party[0].max+=6;this.heal(0,6);}
      this.say('Macar masters '+({might:'Hammer lore',vigor:'Iron lungs',lore:'Rune carving'})[key]+' · Rank '+t[key]);
    }
    get runeReach(){return 14;}
    runeTarget(){
      const target=this.aim(this.runeReach,.35);
      // A crossing enemy can enter the reticle while tracking catches up.
      if(this.locked?.hp>0&&target!==this.locked)return null;
      return target;
    }
    get enemies(){
      return this.runeTargets(this.runeTarget());
    }
    runeTargets(target){
      if(!target||target.hp<=0)return [];
      return [target,...this.mobs.filter(m=>m!==target&&m.hp>0&&dist(m,target)<4.5&&
        !this.suspended(m)&&this.world.clear(this.p,m))].slice(0,3);
    }
    get target(){return this.enemies[0];}
    get area(){return this.world.areas[this.s.ix];}
    get z(){return this.world.floorAt(this.p.x,this.p.y);}
    get eyeZ(){return this.z+(this.sneak ? .93:1.46);}
    // Move only the rendered eye. Combat, interaction and saves retain Macar's pose.
    behindCamera(eye=this.p){
      const dx=-Math.sin(eye.yaw),dy=Math.cos(eye.yaw),reach=2.6;
      const camera={...eye};
      function position(d){
        camera.x=eye.x+dx*d;
        camera.y=eye.y+dy*d;
      }
      // Limit the boom at the first solid item, even if its far end is clear.
      let distance=reach;
      function ease(t){return t*t*(3-2*t);}
      function limitBoom(item,radius,margin=0,weight=1){
        const x=item.x-eye.x,y=item.y-eye.y,along=x*dx+y*dy;
        if(along<=0)return;
        const lateral=Math.abs(x*dy-y*dx);
        if(lateral>=radius+margin)return;
        // Ease out past a cluster's edge instead of snapping to full reach.
        let limit=lateral<radius
          ?Math.max(0,along-Math.sqrt(radius**2-lateral**2))
          :along+(reach-along)*ease((lateral-radius)/margin);
        // Walkable shards can cross beside Macar as he turns. Apply their
        // limit gradually behind him. Solid objects always stop the boom.
        if(margin&&along<.45)limit=reach+(limit-reach)*ease(along/.45);
        if(weight<1)limit=reach+(limit-reach)*weight;
        distance=Math.min(distance,limit);
      }
      for(const item of this.items){
        if(solidItem(item,this.s.ix))limitBoom(item,itemClearance);
      }
      // Ease past a broken pillar's rim before the wall test would pull
      // the camera abruptly inward. Keep the same lens clearance as fits().
      for(const prop of this.area.props){
        if(prop.name==='Column_Broken')limitBoom(prop,prop.r+.24,.16);
      }
      // Stonework spreads seven leaning shards across each cluster.
      // Keep the lens in front of them without blocking Macar's path.
      const crystals=this.area.crystals;
      if(crystals)for(const crystal of crystals)limitBoom(crystal,.65,.16);
      // Door frames extend inside the walkable chamber. Keep the rear eye
      // clear of the masonry without constraining Macar's movement.
      for(const d of this.area.ports){
        const [nx,ny]=axes[d],toward=dx*nx+dy*ny;
        if(toward<=0)continue;
        const weight=ease(Math.min(1,toward/.45));
        for(const side of [-1,1]){
          const jamb=offset(this.area,d,side*(gap+.24),this.area.size-.09);
          limitBoom(jamb,.65,.16,weight);
        }
      }
      const fits=d=>{
        position(d);
        return this.world.free(camera.x,camera.y,.24)&&this.world.clear(eye,camera,.24);
      };
      if(!fits(distance)){
        let blocked=distance;
        distance=0;
        for(let i=0;i<10;i++){
          const mid=(distance+blocked)/2;
          if(fits(mid))distance=mid;
          else blocked=mid;
        }
        position(distance);
      }
      // Ease back to eye level in tight corners. Keep the reticle on the
      // original aim ray at 3.5 m, including while climbing or crouched.
      const z=eye.z??this.eyeZ;
      // Crouching lowers the eyes farther than the helmet. Scale the extra
      // lift with the boom and keep it below lintels on downhill passages.
      // At full reach both poses put the crown about .09 radians below aim.
      const lift=(this.sneak ? 1.04:.36)*Math.min(1,distance/1.8);
      const rise=Math.min(lift,Math.max(0,this.world.floorAt(camera.x,camera.y)+2.65-z));
      camera.distance=distance;
      camera.z=z+rise;
      camera.pitch=Math.atan2(3.5*Math.tan(eye.pitch)-rise,3.5+distance);
      return camera;
    }
    rearViewClear(chase){
      const crown=this.z+(this.sneak?1.20:1.48);
      return chase.distance>1.25&&
        chase.pitch-Math.atan2(crown-chase.z,chase.distance+(this.sneak ? .25:0))>=.045;
    }
    travel(to){
      const n=this.s.n;super.travel(to);
      if(n===this.s.n)return;
      delete this.s.eye;this.s.combat=null;this.reload();
    }
    face(dx,dy=0){
      // Ignore a damaged pointer axis without discarding the other axis.
      if(Number.isFinite(dx))this.p.yaw=angle(this.p.yaw+dx);
      if(Number.isFinite(dy))this.p.pitch=clamp(this.p.pitch+dy,-1.08,1.05);
      this.s.dir=cardinalIndex(this.p.yaw);
    }
    // Match the encounter panel before widening acquisition for a key press.
    encounterTarget(contenders){
      if(contenders)contenders.length=0;
      if(this.locked?.hp>0)return this.locked;
      const center=this.aim(16,.28,false,contenders);
      // A distant name must not hide the enemy Rune strike will hit.
      if(center&&this.s.combat&&this.mobs.length>1&&dist(this.p,center)>this.runeReach)
        return this.runeTarget()||center;
      return center||this.aim(3,.36,true)||(this.s.combat?this.runeTarget():null);
    }
    toggleLock(){
      if(this.locked){this.locked=null;this.message='Free look';return;}
      // Include small enemies just below the reticle at melee distance.
      const shown=this.encounterTarget();
      const reach=14;
      const m=shown&&dist(this.p,shown)<=reach?shown:this.aim(reach,.45,true);
      this.locked=m;
      this.message=m?'Tracking '+m.name:shown?'Move within '+reach+' m to track it.':'Face a visible foe to track it.';
    }
    track(dt,defense){
      const m=this.locked;
      if(!m)return;
      const p=this.p,d=dist(p,m);
      if(m.hp<=0||!this.mobs.includes(m)||d>16||!this.world.clear(p,m)){
        this.locked=null;return;
      }
      // Follow the Queen’s eyes as she rises at close range. Keep the
      // camera independent of the animated jaw and each frame's recoil.
      const height=m.size*(m.key==='spiderQueen' ? .31+.10*clamp((4.5-d)/4,0,1) :
        m.key==='spider'||m.key==='spiderHuge' ? .29:.56);
      const pitch=Math.atan2(this.world.floorAt(m.x,m.y)+height-this.eyeZ,d);
      const error=angle(bearing(p,m)-p.yaw);
      if(defense)defense.trackingError=error;
      this.face(trackingDelta(error,dt,6),
        trackingDelta(pitch-p.pitch,dt,3));
    }
    pitchOffset(m,d){
      const h=this.world.floorAt(m.x,m.y),eye=this.eyeZ;
      return this.p.pitch-clamp(this.p.pitch,Math.atan2(h-eye,d),Math.atan2(h+m.size-eye,d));
    }
    aimOffset(m,side,d,arc,acquiring=false,contenders){
      // Skip terrain height and pitch calculations outside the horizontal arc.
      const edge=arc+Math.atan2(.36,d);
      // Keep nearby entrants for the next frame without widening actual aim.
      if(contenders&&side<edge+.04)contenders.push(m);
      if(side>=edge)return Infinity;
      const vertical=Math.abs(this.pitchOffset(m,d));
      return vertical<(acquiring&&d<3 ? .97:.36)?vertical:Infinity;
    }
    trackingBand(){
      const m=this.locked;
      if(!m||m.hp<=0)return null;
      const d=dist(this.p,m);
      if(d>this.runeReach)return 'far';
      if(d>maulReach)return this.runeAligned(m,d)?'cast':'turn';
      const side=Math.abs(angle(bearing(this.p,m)-this.p.yaw));
      return Number.isFinite(this.aimOffset(m,side,d,maulArc))?'strike':'close';
    }
    // A foe can leave the encounter panel while still inside a maul swing.
    freeLookBand(m,d){
      if(d>maulReach)return 'outside';
      const delta=angle(bearing(this.p,m)-this.p.yaw),side=Math.abs(delta);
      if(Number.isFinite(this.aimOffset(m,side,d,.36,true)))return 'center';
      if(!Number.isFinite(this.aimOffset(m,side,d,maulArc)))return 'outside';
      return delta<0?'left':'right';
    }
    runeAligned(m,d){
      const side=Math.abs(angle(bearing(this.p,m)-this.p.yaw));
      return Number.isFinite(this.aimOffset(m,side,d,.35));
    }
    aimScore(m,range,arc,acquiring,contenders){
      if(m.hp<=0)return Infinity;
      const p=this.p,d=dist(p,m);
      if(d>range)return Infinity;
      const side=Math.abs(angle(bearing(p,m)-p.yaw));
      return d*.045+side+this.aimOffset(m,side,d,arc,acquiring,contenders);
    }
    aim(range,arc=.35,acquiring=false,contenders){
      const p=this.p;
      let best=null,score=Infinity;
      for(const m of this.mobs){
        const value=this.aimScore(m,range,arc,acquiring,contenders);
        if(!Number.isFinite(value))continue;
        // Only a tracked foe can displace a better visible candidate.
        if(m!==this.locked&&value>=score)continue;
        if(this.world.clear(p,m)){
          if(m===this.locked)return m;
          best=m;score=value;
        }
      }
      return best;
    }
    altarPrompt(ready=actions.ritual[1]){
      const hammer=this.s.found.includes('holy_hammer'),anvil=this.s.found.includes('holy_anvil');
      if(!hammer&&!anvil)return 'Altar · Need both relics';
      if(!hammer)return 'Altar · Need Holy Hammer';
      if(!anvil)return 'Altar · Need Holy Anvil';
      return ready;
    }
    landmarks(emptyChests=[]){
      const f=this.floor,out=[];
      for(const a of this.world.areas){
        const r=this.rooms[a.ix],act=this.active(r);
        if(this.s.n===4&&r.action==='eggs'&&f.rescue<caveRules().boulders.count)
          out.push({x:a.x-2.55,y:a.y+.05,z:a.z,ix:a.ix,h:1,act:'rescue',label:'Free the ogress'});
        if(act){
          const art=actions[act][0]||'lift';
          const spirit=kin.some(k=>k.key===act);
          const body=this.kinRemains.find(o=>o.art===act);
          const h=spirit?1.94:({door:2.8,stair:2.3,return:2.15,lift:2.3,noz:1.6,
            lever:1.5,chest:1.03,eggs:.9,crown:.98,tooth:1.28,ore:1.4,pixie:1.25}[act]||1.4);
          const location=body||{...a.anchor,ix:a.ix,z:a.z+(a.landing?.h||0)};
          out.push({...location,act,art,spirit,
            h:a.landing?1.86:h,dormant:spirit,label:spirit?'Awaken '+kin.find(k=>k.key===act).name+'’s spirit':
              act==='ritual'?this.altarPrompt():
              act==='stair'&&!this.stair?'Stair sealed · '+this.stairRequirement:actions[act][1]});
        }else if(r.action==='chest'&&f.looted.includes(a.ix)){
          emptyChests.push({...a.anchor,ix:a.ix,z:a.z+(a.landing?.h||0),act:'chest',art:'chest',spent:true});
        }else if(r.action==='crown'||r.action==='tooth'||r.action==='bronze'){
          // active() already accounts for carried, traded and returned teeth.
          // Leave only scenery, with no target or new collision footprint.
          out.push({...a.anchor,ix:a.ix,z:a.z,h:r.action==='bronze'?1.4:1.28,act:'emptyAltar',spent:true});
        }else if(r.action==='eggs'&&f.looted.includes(a.ix)){
          out.push({...a.anchor,ix:a.ix,z:a.z,h:.25,act:'emptyNest',spent:true});
        }else if(a.anchor.d!=null&&(r.action==='pixie'?this.s.flags.dust:f.looted.includes(a.ix))){
          // Render the torn web from the same rescue flag used by active().
          const web=r.action==='pixie';
          out.push({...a.anchor,ix:a.ix,z:a.z,h:web?1.25:1.4,act:web?'cutWeb':'mined',spent:true});
        }
        if(a.secret){
          if(!f.open[a.ix])out.push({...a.secret,z:a.z,ix:a.ix,act:'panel',h:2.9,label:'Press the glowing seal'});
          else{
            const loc=offset(a,a.secret.d,0,(a.size+7.52)*.5);
            const chest={...loc,z:a.z,ix:a.ix,act:'vault',h:.94,art:'chest'};
            if(f.vaults[a.ix])emptyChests.push({...chest,spent:true});
            else out.push({...chest,label:'Loot the secret vault'});
          }
        }
        if(a.trap&&!f.traps[a.ix])out.push({...a.trap,ix:a.ix,z:a.z,act:'trap',h:.15,label:'Disarm the pressure plate'});
      }
      // One optional cache per cave floor. Use static room data so looting a
      // chest or awakening a brother can never move the site or replenish it.
      const cave=this.world.areas.find(a=>a.cave&&!a.boss&&
        (!this.rooms[a.ix].action||this.kinRemains.some(o=>o.origin===a.ix)));
      if(cave){
        const stage=f.dig??0;
        const label=['Dig loose earth','Clear rubble','Unearth cache'][stage];
        out.push({x:cave.x+1.35,y:cave.y+1.55,z:cave.z,ix:cave.ix,h:.16,act:stage<3?'dig':'dug',stage,label});
      }
      return out;
    }
    refresh(){
      // Empty shells are scenery only. Keep them out of Use, guidance and escape checks.
      this.emptyChests=[];
      this.items=this.landmarks(this.emptyChests);this.guidance();
    }
    guidance(){
      this.routeBlocked=false;
      const f=this.floor,n=this.s.n;
      // Arriving by lift or loading a restored room can also reach a pin.
      if(f.pin!==undefined){
        // Map labels and arrival checks need the same numeric room id.
        if(typeof f.pin==='string'&&/^\d+$/.test(f.pin))f.pin=Number(f.pin);
        if(!Number.isInteger(f.pin)||!this.world.areas[f.pin]||f.pin===this.s.ix)delete f.pin;
      }
      let target=this.world.areas[f.pin],goal;
      if(!target){
        const find=(...keys)=>this.items.find(o=>keys.includes(o.act));
        if(n===1&&!f.guard&&this.allies<4)goal=find('pordoom','talpor','fendur','orbo');
        else if(this.riteLift)goal=find('return');
        else if(n===10)goal=find('ritual','smash');
        else if(n===8||n===9)goal=find('hammer','anvil');
        if(!goal)goal=find('lever','lift')||(this.stair&&find('stair'))||find('crown','tooth')||find('door');
        target=this.world.areas[goal?.ix];
      }
      // Clear the previous destination before searching. An unreachable pin
      // must not keep a guide pointing along a stale route.
      this.guide=null;
      if(!target)return;
      const path=roomRoute(this.rooms,this.s.ix,target.ix);
      if(!path)return;
      const towards=path.length>1?this.world.areas[path[1]]:goal||target;
      const name=goal?.dormant?kin.find(k=>k.key===goal.act).name:this.rooms[target.ix].name;
      // Follow the compass route around walls. Only the first leg
      // changes while walking. End at the item rather than its room centre.
      const destination=goal||target;
      let waypoint=destination,remaining=0;
      for(let i=path.length-2;i>0;i--){
        const area=this.world.areas[path[i]];
        remaining+=dist(area,waypoint);
        waypoint=area;
      }
      const next={towards,goal:destination,name,ix:target.ix,waypoint,remaining};
      // Room ownership changes halfway down a corridor. Finish the
      // approach before pointing across a corner through posts or stone.
      const area=this.world.areas[this.s.ix];
      const across=towards.x===area.x?'x':'y';
      if(path.length>1&&this.p&&(Math.abs(this.p[across]-area[across])>gap-.29||itemInPath(this,towards))){
        const approach={...next,towards:area,waypoint:area,remaining:dist(area,waypoint)+remaining,
          afterTurn:next,across};
        this.guide=approach;
        // A player pinning a room from behind a chest or stair needs
        // a clear first step before heading back to the central aisle.
        const obstacle=itemInPath(this,area);
        if(obstacle){
          const dx=area.x-this.p.x,dy=area.y-this.p.y;
          const side=dx*(obstacle.y-this.p.y)-dy*(obstacle.x-this.p.x)>0?-1:1;
          const scale=side/dist(area,this.p);
          // Close behind the altar or a lift, the diagonal to its side still crosses it.
          // Try stepping sideways first, then rejoin the same route.
          let via={x:obstacle.x-dy*scale,y:obstacle.y+dx*scale};
          if((obstacle.art==='lift'||obstacle.act==='ritual'||obstacle.act==='smash')&&itemInPath(this,via)){
            if(area.ix===0&&area.x!==obstacle.x){
              const direction=Math.sign(this.p.x-obstacle.x)||1;
              via={x:obstacle.x+direction*1.5,y:this.p.y};
              // A pier beside the offset lift can cut the sidestep short.
              if(!this.world.free(via.x,via.y))via={x:obstacle.x+direction*.9,y:obstacle.y};
            }else{
              // Leave room to turn back towards the centre on short steps.
              const sidestep=obstacle.art==='lift'?.75:.85;
              via={x:this.p.x-dy*scale*sidestep,y:this.p.y+dx*scale*sidestep};
            }
          }
          if(this.world.free(via.x,via.y)&&!itemInPath(this,via)){
            this.guide={...approach,towards:via,waypoint:via,remaining:dist(via,area)+approach.remaining,via:approach};
          }
        }
        if(!this.world.clear(this.p,this.guide.towards,.29)){
          // Behind the arrival lift, walk() already replans the crosswise leg.
          const behindLift=area.ix===0&&this.p.y>area.anchor.y;
          const aroundItem=this.guide.via&&aisleRoute(this,area,approach);
          // Barrels can block the north aisle beside an arrival pier.
          const detour=aroundItem||(!behindLift&&aisleRoute(this,area,approach,'y'));
          if(detour)this.guide=detour;
          else if(!behindLift&&!this.guide.via){
            const outside=aisleRoute(this,area,approach);
            if(outside)this.guide=outside;
            else if(this.world.cell(this.p.x,this.p.y)===area){
              // Keep the east-west turn first. Behind barrels the only
              // clear way to the centre may start along the other aisle.
              for(const cross of ['x','y']){
                const turn=cross==='x'?{x:area.x,y:this.p.y}:{x:this.p.x,y:area.y};
                if(!this.world.free(turn.x,turn.y)||!clearAisle(this,this.p,turn)||!clearAisle(this,turn,area))continue;
                // Head straight down an open passage instead of turning back to the centre.
                const leg=towards[cross]===area[cross]&&clearAisle(this,turn,towards)?next:approach;
                this.guide={...leg,towards:turn,waypoint:turn,remaining:dist(turn,leg.waypoint)+leg.remaining,
                  aisle:leg,cross};
                break;
              }
              // Wedged between casks, step out past their rims before
              // turning down the aisle. Keep any clear single turn.
              if(this.guide===approach){
                const barrels=area.props.filter(p=>p.name==='Barrel');
                if(barrels.length)this.guide=aisleRoute(this,area,approach,'x',barrels)||approach;
              }
            }
          }
        }
      }else if(path.length===1&&this.p&&(goal?.act==='ritual'||goal?.act==='smash')&&!this.world.clear(this.p,towards,.29)){
        this.guide=aisleRoute(this,area,next)||aisleRoute(this,area,next,'y')||next;
        if(this.guide===next){
          const step={x:this.p.x,y:area.y};
          if(this.world.free(step.x,step.y)&&clearAisle(this,this.p,step)&&clearAisle(this,step,goal))
            this.guide={...next,towards:step,waypoint:step,remaining:dist(step,goal),aisle:next,cross:'y'};
        }
      }else this.guide=next;
    }
    nextScout(){
      const ids=[0,...this.livingKin()];
      if(ids.length===1)return null;
      // A dispersed guide must not turn the next selection into solo travel.
      const current=ids.indexOf(this.s.scout||0);
      return current<0?ids[1]:ids[(current+1)%ids.length];
    }
    chooseScout(index){
      if(!this.allies){this.message="Find a brother to guide you.";return;}
      const s=this.s;
      if(index==null)index=this.nextScout();
      if(index==null){this.message='Rest to restore your kin.';return;}
      if(index&&(!s.party[index]?.up||!s.party[index].hp))return;
      // Dismissing the formation cancels casts without shortening recovery.
      if(index===0&&s.combat){
        const clocks=this.recoveryClocks();
        if(clocks)s.combat.kin=clocks;
      }
      s.scout=index;this.scout=null;this.assembly=null;this.scoutStep(0);
      this.message=index?kin[index].name+' will lead the way.':'The company falls back.';
    }
    // Keep the actors out of saved state. The roster is the sole authority
    // for recruitment and health, including saves from before party travel.
    livingKin(){
      return kin.map((_,i)=>i).filter(i=>i&&this.s.party[i].up&&this.s.party[i].hp>0);
    }
    rally(){
      if(this.s.combat){this.message='Rally once the fighting ends.';return;}
      const ids=this.livingKin();
      if(!ids.length){this.message=this.allies?'Rest to restore your kin.':'Awaken a brother first.';return;}
      if(!ids.includes(this.s.scout))this.s.scout=ids[0];
      this.assembly={x:this.p.x,y:this.p.y,yaw:this.p.yaw};
      this.scout=null;
      this.company=[];
      this.scoutStep(0);
      this.message='Company gathered · Move to set out.';
    }
    // Try formation slots first. Against a wall or in a narrow tunnel,
    // fold the ranks into a file on the same walkable floor as the player.
    station(yaw,side,forward,taken){
      const {p,world:w}=this;
      const slot=(x,y)=>{
        const q={x:p.x+Math.cos(yaw)*x+Math.sin(yaw)*y,y:p.y+Math.sin(yaw)*x-Math.cos(yaw)*y};
        if(!w.free(q.x,q.y,.4)||taken.some(a=>dist(q,a)<1.13)||
           this.items.some(o=>o.art&&dist(o,q)<.88)||!w.clear(p,q))return null;
        return q;
      };
      const ideal=slot(side,forward);
      if(ideal)return ideal;
      const sign=Math.sign(side)||1,dir=Math.sign(forward);
      for(const row of [2.6,4,1.45,5.3,-1.6,-3,-4.4]){
        for(const x of [sign*.68,-sign*.68,sign*1.95,-sign*1.95,0]){
          const q=slot(x,row*dir);
          if(q)return q;
        }
      }
      for(let r=1.35;r<=5.6;r+=.65)for(let j=0;j<20;j++){
        const q=slot(Math.sin(j*Math.PI/10)*r,Math.cos(j*Math.PI/10)*r);
        if(q)return q;
      }
      // At rally, a narrow gap between props can fall between the
      // ordinary 18-degree samples. Try finer bearings at spaced depths.
      if(this.assembly)for(const r of [1.95,3.2,4.5,5.8]){
        for(let j=1;j<120;j++){
          if(j%6===0)continue;
          const a=j*Math.PI/60*(taken.length%2?1:-1);
          const q=slot(Math.sin(a)*r,Math.cos(a)*r);
          if(q)return q;
        }
      }
    }
    // A companion commits to one target. Positions and animation references
    // stay on the transient actors. Only cooldowns belong in the saved fight.
    kinTarget(a,reach=11){
      let pick=null,score=Infinity;
      for(const m of this.mobs){
        if(m.hp<=0||m.mode!=='chase'||this.suspended(m))continue;
        const distance=dist(a,m);
        if(distance>reach||a!==this.p&&dist(m,this.p)>11)continue;
        const rank=distance-(m===this.locked?6:0)-(m.wind?1:0);
        // A lock or telegraph must not suppress a reachable alternative.
        if(rank>=score||!this.world.clear(this.p,m)||a!==this.p&&!this.world.clear(a,m))continue;
        score=rank;pick=m;
      }
      return pick;
    }
    kinStep(dt){
      const {s,world,p}=this,combat=s.combat;
      if(!combat||s.dead||!this.company.length)return;
      if(combat.prayer)combat.prayer=countdown(combat.prayer,dt);
      const clocks=combat.kin??=kinDelays.slice();
      for(const a of this.company){
        const i=a.ally;
        if(!i||!s.party[i].hp)continue;
        const ranged=i===2||i===4;
        clocks[i]=countdown(clocks[i],dt);
        // The rising spirit is still at the body. Its hidden formation
        // actor cannot telegraph an attack until the handoff is complete.
        if(rising(this,i))continue;
        a.recovery=countdown(a.recovery,dt);
        a.flash=Math.max(0,(a.flash||0)-dt);
        if(a.recovery)continue;
        // Talpor's prayer and spirit fire require a clear casting position.
        if(i===4&&this.inGaze(a,this.eyeGaze)){a.wind=0;a.enemy=null;continue;}
        if(!a.wind){
          if(clocks[i])continue;
          const m=this.kinTarget(a,ranged?11:2.42);
          if(!m)continue;
          a.enemy=m;a.contact=null;
          a.restore=i===4&&s.party.some(h=>h.up&&h.hp>0&&h.hp<h.max*.55)&&!combat.prayer;
          a.casting=ranged;
          a.attack=ranged?'Cast':i===3?'Slam':'Sweep';
          a.wind=a.duration=kinWindDuration[i];
          a.aim=bearing(a,m);
          continue;
        }
        const m=a.enemy;
        a.wind=countdown(a.wind,dt);
        if(a.wind)continue;
        a.enemy=null;a.recovery=.46;
        // Talpor is healing the company, not attacking the selected enemy.
        if(!a.restore&&(!m||m.hp<=0||this.suspended(m)||!this.mobs.includes(m)||m.mode!=='chase'||
            dist(m,p)>12||dist(a,m)>(ranged?12:2.9)||!world.clear(a,m)||!world.clear(p,m))){
          clocks[i]=.35;continue;
        }
        clocks[i]=kinCooldowns[i];
        let amount=0,caption;
        if(a.restore){
          // A potion or another heal may have landed during the cast.
          const low=s.party.filter(h=>h.up&&h.hp>0&&h.hp<h.max).sort((u,v)=>u.hp/u.max-v.hp/v.max)[0];
          if(!low){a.restore=false;clocks[i]=.35;continue;}
          const j=s.party.indexOf(low),hp=low.hp;
          this.heal(j,4+Math.floor(s.lv/2));
          combat.prayer=prayerCooldown;
          caption='Talpor heals '+kin[j].name+' +'+(low.hp-hp);
          this.note(caption);
        }else{
          const hp=m.hp;
          amount=m.chapelDuel?0:this.blow(i,m,false);
          if(amount){
            this.recoil(m,a,Math.min(hp,amount));
            if(i===3&&m.wind&&!m.boss){
              m.wind=0;m.cd=1.65;m.recovery=.46;m.stagger=.75;m.outcome='interrupted';
              delete m.skeletonGuard;
            }
          }
          const name=['','Cleave','Deadeye','Shield bash','Spirit fire'][i];
          caption=kin[i].name+' · '+name+(amount?' −'+Math.min(hp,amount):' · Miss');
        }
        const contact=a.restore?a:m;
        a.contact={x:contact.x,y:contact.y,z:world.floorAt(contact.x,contact.y)+contact.size*.52};
        this.fx.kin={actor:a,amount,restore:a.restore};
        this.kinCue={caption,until:this.time+1.12};
      }
    }
    scoutStep(dt){
      const {s,p,world:w}=this;
      if(!this.allies||s.scout===0){
        this.company=[];this.assembly=null;this.scout=null;return;
      }
      // Cancel unfinished windups, but let the last impact fade in place.
      // Count down here only in peace. During combat kinStep owns recovery.
      let releasedAt;
      if(!s.combat)for(const a of this.company){
        if(!a.ally)continue;
        // The finisher can lead or rejoin the ranks if the guide changes.
        if(a.contact&&a.recovery>0&&a.recovery<=dt){
          releasedAt??=new Map();
          releasedAt.set(a,a.recovery);
        }
        a.enemy=null;a.wind=0;a.flash=0;
        a.recovery=a.contact?Math.max(0,a.recovery-dt):0;
        if(!a.recovery)a.contact=null;
      }
      const ids=this.livingKin();
      // After combat a fallen leader cannot guide. Hand the route to a
      // living brother using his existing pose, never the old guide's actor.
      if(!s.combat&&!ids.includes(s.scout)){
        s.scout=ids[0]??null;
        this.scout=null;
      }
      if(this.assembly&&(this.time>=this.assembly.until||dist(this.assembly,p)>.32||s.combat||this.sneak))this.assembly=null;
      const form=this.assembly;
      if(form)this.scout=null;
      else this.leadStep(dt,releasedAt);
      const guide=this.scout;
      const rest=ids.filter(i=>!guide||i!==s.scout);
      const members=guide?[guide]:[],placed=guide?[guide.destination||guide]:[];
      // Follow movement, never the camera. Looking back reveals the rear rank.
      const prev=this.march;
      if(!prev||dist(p,prev)>.42){
        this.march={x:p.x,y:p.y,yaw:prev?bearing(prev,p):p.yaw};
      }
      const front=s.combat?this.kinTarget(p):null;
      const yaw=front?bearing(p,front):form?form.yaw:this.march.yaw;
      const update=!this.ranks||this.ranks.front!==front||this.ranks.form!==form||this.ranks.march!==this.march||
        this.ranks.ids!==rest.join()||this.time>=this.ranks.next;
      if(update)this.ranks={form,front,march:this.march,ids:rest.join(),next:this.time+.22};
      for(const [j,i] of rest.entries()){
        let a=this.company.find(o=>o.art===kin[i].key&&o!==guide);
        const separation=a?dist(a,p):0;
        const distant=separation>6.8;
        let q=a?.slot;
        if(update||!q||distant){
          const x=form?(j-(rest.length-1)/2)*1.43:(j%2?1:-1)*(j<2?1.7:.93);
          const y=form?3.55-Math.abs(x)*.19:j<2?-1.65:-3.4;
          if(front){
            const melee=i===1||i===3,side=i<=2?-1:1;
            const span=melee?1.32:2.46;
            const depth=melee?clamp(dist(p,front)-.58,1.55,6.25):clamp(dist(p,front)*.52,1.35,3.15);
            q=this.station(yaw,side*span,depth,placed);
          }else q=this.station(yaw,x,y,placed);
        }
        // At a corner Macar can lose sight of the enemy or a brother
        // before the route back to that brother’s station closes. Keep
        // walking the clear route instead of snapping into the new rank.
        const visible=a&&w.clear(a,p);
        const canReturn=distant&&!a.returnBlocked&&!form&&q&&(visible||s.combat&&separation<=11&&w.clear(a,q));
        // A crowded entrance or narrow corridor may have no free formation
        // slot yet. Keep the spirit in the roster at a safe position and
        // retry the rank search instead of dropping that brother entirely.
        if(!q){
          const wait=visible&&!distant?a:p;
          q={x:wait.x,y:wait.y};
        }
        // A new front rank must not replace a committed attack with a fresh one.
        const committed=s.combat&&a&&(a.wind||a.recovery);
        if(!committed&&(!a||(distant&&!canReturn)||(!visible&&!w.clear(a,q)))){
          // A previously valid slot can lose sight of Macar between rank updates.
          if(!w.clear(q,p))q={x:p.x,y:p.y};
          a={...q,art:kin[i].key,size:1.54,spirit:true,yaw:form?bearing(q,p):yaw,travelled:0,phase:i*.9};
        }
        placed.push(q);
        a.ally=i;
        a.slot=q;
        const goal=(!visible&&canReturn)||w.clear(a,q)?q:p,d=dist(a,goal),dir=bearing(a,goal);
        const oldX=a.x,oldY=a.y;
        // In combat kinStep advances recovery after the formation moves.
        // Split the last locked turn from the first free stride.
        const released=s.combat&&a.recovery>0&&a.recovery<dt;
        const delay=released?a.recovery:releasedAt?.get(a)??0;
        const strideTime=dt-delay;
        if(delay)a.yaw=turnTowards(a.yaw,a.aim??a.yaw,delay,followerTurn);
        const moving=d>.11&&!a.wind&&(!a.recovery||released);
        const step=moving?Math.min(d,strideTime*(front?7.3:this.running?8.2:5.1)):0;
        if(step)this.slide(a,Math.sin(dir)*step,-Math.cos(dir)*step,.29,true);
        const pivot=!form&&!s.combat?plantForTurn(a,oldX,oldY,strideTime,followerTurn):undefined;
        if(form||s.combat)a.pivoting=false;
        const moved=Math.hypot(a.x-oldX,a.y-oldY);
        // Sight can clear a post too narrow for the body. Retry with the
        // normal regroup next frame only after an actual failed stride.
        a.returnBlocked=!!(canReturn&&pivot===undefined&&step>.0001&&!tookStep(moved,dt));
        // Follow the threat while strafing or backing into a combat slot.
        // A short rank adjustment must not turn a brother away from the fight.
        const facing=a.wind||a.recovery&&!released?a.aim??a.yaw:
          front?bearing(a,front):pivot!==undefined?pivot:tookStep(moved,dt)?undefined:form?bearing(a,p):undefined;
        locomotion(a,oldX,oldY,strideTime,facing,followerTurn);
        members.push(a);
      }
      this.company=members;
    }
    // A guide is an echo of a recruited spirit. It cannot trigger encounters,
    // spend a turn, collide with Macar, collect loot or disarm a plate.
    leadStep(dt,releasedAt){
      const {s,world:w,p,guide}=this,i=s.scout;
      if(!i||!s.party[i]?.up||!s.party[i].hp||s.combat||!guide||this.sneak){
        this.scout=null;return;
      }
      let a=this.scout;
      const goal=guide.towards;
      if(!a||a.ally||(dist(a,p)>7&&!w.clear(a,p))){
        // Keep a visible brother's stride when he takes the lead, but leave
        // combat timers, formation slots and old waypoints behind.
        const brother=this.company.find(o=>o.art===kin[i].key);
        const from=brother&&w.clear(brother,p)?brother:null;
        // Keep the finishing actor visible as the guide until recovery ends.
        if(from?.recovery){
          this.scout=from;
          locomotion(from,from.x,from.y,dt,from.aim,guideTurn);
          return;
        }
        const guideDelay=releasedAt?.get(from);
        if(guideDelay>0){
          from.yaw=turnTowards(from.yaw,from.aim??from.yaw,guideDelay,guideTurn);
          dt-=guideDelay;
        }
        this.scout=a={art:kin[i].key,size:1.54,spirit:true,x:from?.x??p.x,y:from?.y??p.y,
          travelled:from?.travelled??0,yaw:from?.yaw??bearing(p,goal),phase:from?.phase,pivoting:from?.pivoting,
          walking:false,next:0};
      }
      const refresh=a.guide!==guide||this.time>=a.next;
      if(refresh){
        a.next=this.time+.19;a.guide=guide;
        const step=dist(p,goal),target=guide.ix===s.ix?goal:this.area;
        const direction=target===goal?bearing(p,goal):bearing(target,goal);
        // Approach the mouth of the connecting corridor before crossing it.
        const exit={x:target.x+Math.sin(direction)*target.size,y:target.y-Math.cos(direction)*target.size};
        const dest=target!==goal&&dist(exit,p)>1.3&&dist(p,goal)>dist(exit,goal)?exit:goal;
        const facing=bearing(p,dest),length=Math.min(3.65,Math.max(1.25,step-1.35));
        let best=Infinity,waypoint;
        for(const angle of [-.24,.24,0,-.51,.51,-.95,.95,-1.4,1.4]){
          const d=facing+angle;
          const reach=step<2?1.6:length;
          const dir=step<2?d+(angle<0?-1.14:1.14):d;
          const q={x:p.x+Math.sin(dir)*reach,y:p.y-Math.cos(dir)*reach};
          if(!w.free(q.x,q.y,.46)||!w.clear(p,q))continue;
          if(this.items.some(o=>o.act==='trap'&&dist(o,q)<.85))continue;
          const cost=dist(q,dest)+dist(q,a)*.22+(!angle ? .65:0)+(angle>0 ? .07:0);
          if(cost<best){best=cost;waypoint=q;}
        }
        a.destination=waypoint||p;
      }
      const next=w.clear(a,a.destination)?a.destination:p;
      const d=dist(a,next),dir=bearing(a,next);
      const oldX=a.x,oldY=a.y;
      a.walking=false;
      let pivot;
      if(d>.22){
        const pace=Math.min(d,dt*(this.running?7.4:4.45));
        const x=a.x,y=a.y;
        this.slide(a,Math.sin(dir)*pace,-Math.cos(dir)*pace,.28,true);
        // A barrel can block one axis as the guide clips a pillar corner.
        // Clear the near face before resuming the route to the waypoint.
        if(a.x===x&&a.y===y&&pace>.0001&&d>1&&dist(p,a)>1.5&&w.clear(a,p)){
          for(const post of w.cell?.(x,y)?.posts||[]){
            const rx=x-post.x,ry=y-post.y,h=post.r+.28;
            if(Math.abs(rx+Math.sin(dir)*pace)>=h||Math.abs(ry-Math.cos(dir)*pace)>=h)continue;
            if(Math.abs(rx)>=h&&Math.abs(ry)>post.r)this.slide(a,0,Math.sign(ry)*pace,.28);
            else if(Math.abs(ry)>=h&&Math.abs(rx)>post.r)this.slide(a,Math.sign(rx)*pace,0,.28);
            break;
          }
        }
        const moved=Math.hypot(x-a.x,y-a.y);
        pivot=plantForTurn(a,x,y,dt,guideTurn);
        a.walking=tookStep(moved,dt)&&pivot===undefined;
        if(pace>.0001&&!tookStep(moved,dt)&&dist(p,a)>1.5&&(!w.clear(a,p)||d>1)){
          // Retry a stale waypoint once before moving a visible guide back to Macar.
          const blockedByProp=!refresh&&w.clear(a,p)&&w.cell?.(x,y)?.props?.some(o=>o.r&&dist(a,o)<o.r+.28+pace);
          if(!blockedByProp){a.x=p.x;a.y=p.y;}
          a.next=0;
        }
      }else a.pivoting=false;
      const facing=pivot!==undefined?pivot:a.walking?undefined:dist(p,goal)<3?bearing(a,p):bearing(a,goal);
      // A catch-up teleport is not a stride and must not advance the gait.
      locomotion(a,a.walking?oldX:a.x,a.walking?oldY:a.y,dt,facing,guideTurn);
    }
    mobBlocksEscape(end){
      const dx=end.x-this.p.x,dy=end.y-this.p.y,length2=dx*dx+dy*dy;
      if(!length2)return false;
      const margin=(6.55/30)*Math.abs(dx*dy)/length2;
      for(const m of this.mobs){
        if(m.hp<=0)continue;
        const x=m.x-this.p.x,y=m.y-this.p.y;
        const t=Math.min(1,(x*dx+y*dy)/length2);
        if(t<=0)continue;
        const r=playerClearance(m)+margin;
        if((x-t*dx)**2+(y-t*dy)**2<r*r)return true;
      }
      return false;
    }
    itemBlocksEscape(end){
      // An escape must clear the hazard before reaching a solid item.
      return !!itemInPath(this,end,this.p,true);
    }
    canReachProp(prop,aim=prop){
      const p=this.p,d=dist(p,prop);
      if(d<=prop.r||d>2.4||Math.abs(angle(bearing(p,aim)-p.yaw))>.55)return false;
      return this.clearPropRim(prop,d);
    }
    sightAt(distance){
      if(this.behindMacar){
        const chase=this.behindCamera();
        if(this.rearViewClear(chase)){
          const slope=Math.tan(chase.pitch);
          return {height:chase.z+(distance+chase.distance)*slope,slope};
        }
      }
      const slope=Math.tan(this.p.pitch);
      return {height:this.eyeZ+distance*slope,slope};
    }
    aimedAtPickEdge(tools){
      // Metres across the 1.14 m rubble billboard, positive to the right.
      // Only the exposed timber, angled shaft and head extend the normal
      // assist. Leave the gaps and low rubble to the proximity shortcut.
      const d=dist(this.p,tools),turn=this.p.yaw-bearing(this.p,tools);
      const x=d*Math.sin(turn),z=this.sightAt(d*Math.cos(turn)).height-this.area.z;
      return x>=-.32&&x<=-.18&&z>=.43&&z<=.58||
        z>=.43&&z<=.55&&Math.abs(x-(.283+.55*(z-.48)))<=.02||
        x>=.30&&x<=.37&&z>=.55&&z<=.61;
    }
    aimedAtBowl(fire,offset,base=1.01){
      const d=dist(this.p,fire);
      if(d*Math.sin(offset)>fire.r)return false;
      const z=this.sightAt(d*Math.cos(offset)).height-this.area.z;
      return z>=base&&z<=1.8;
    }
    aimedAtCrown(item,offset){
      // The prompt height doesn't cover both cards drawn by View.
      const d=dist(this.p,item),side=d*Math.sin(offset),depth=d*Math.cos(offset);
      if(side>.64||depth<0&&(!this.behindMacar||!this.rearViewClear(this.behindCamera())))return false;
      const z=this.sightAt(depth).height-item.z;
      return z>=-.044&&z<=1.236||side<=.415&&z>=.87&&z<=1.70;
    }
    aimedAtSolid(item,offset,radius,top){
      // Test the full depth of the rendered object, including the near
      // edge visible when sneaking. Item heights only locate prompts.
      const d=dist(this.p,item),side=d*Math.sin(offset);
      if(side>radius)return false;
      const depth=Math.sqrt(radius*radius-side*side),along=d*Math.cos(offset);
      if(along+depth<0)return false;
      const {height,slope}=this.sightAt(along);
      const z=height-item.z,span=Math.abs(slope)*depth;
      return z-span<=top&&z+span>=0;
    }
    // A sightline into the cavity crosses both octagons of the barrel
    // mesh. A look at the rim or staves still allows proximity shortcuts.
    lookingIntoCask(cask){
      const {height,slope}=this.sightAt(0);
      if(slope>=0)return false;
      const p=this.p,cs=Math.cos(cask.angle),sn=Math.sin(cask.angle);
      const inside=(z,axis,diagonal)=>{
        const d=(this.area.z+cask.h*z/4096-height)/slope;
        if(d<=0)return false;
        const x=p.x+d*Math.sin(p.yaw)-cask.x,y=p.y-d*Math.cos(p.yaw)-cask.y;
        const u=Math.abs(x*cs+y*sn),v=Math.abs(y*cs-x*sn);
        return Math.max(u,v)+Math.min(u,v)*(axis/diagonal-1)<axis*cask.h/4096;
      };
      return inside(4096,1142,807)&&inside(3826,1073,759);
    }
    aimedAtCask(cask,offset){
      const d=dist(this.p,cask),side=d*Math.sin(offset);
      if(side>cask.r)return false;
      const {height,slope}=this.sightAt(d*Math.cos(offset));
      const z=height-this.area.z;
      if(z>=0&&z<=cask.h)return true;
      // The tapered ends are narrower than the hoops. A sloping ray can
      // meet the far lid or near foot even when it misses the centre plane.
      const rim=.338*cask.h;
      if(side>rim)return false;
      const rise=Math.abs(slope)*Math.sqrt(rim*rim-side*side);
      return z>=-rise&&z<=cask.h+rise;
    }
    // Keep the original centre assist. A precise look at either end of the
    // timber can also select it. Only the sightline starts at the rear camera.
    aimedAtBrace(beam,distant){
      const p=this.p,south=-Math.cos(p.yaw);
      if(south<=0)return false;
      const distance=(beam.y-p.y)/south;
      if(distance<=beam.r||distance>4||(distance>2.4)!==distant)return false;
      const b=southBrace,x=p.x+distance*Math.sin(p.yaw);
      const dx=b.right-b.left,dz=b.low-b.high,u=x-beam.x-b.left;
      if(u < -b.halfWidth||u>dx+b.halfWidth)return false;
      const {height}=this.sightAt(distance);
      const v=height-this.area.z-b.high,length2=dx*dx+dz*dz;
      const along=u*dx+v*dz,across=u*dz-v*dx;
      if(along<0||along>length2||across*across>b.halfWidth*b.halfWidth*length2)return false;
      return this.clearPropRim({x,y:beam.y,r:beam.r},distance);
    }
    distantLandmark(){
      // Identify a visible landmark without extending Use.
      const beam=this.area.southBeam;
      if(beam&&(this.aimedDistantProp(beam)||this.aimedAtBrace(beam,true)))return 'beam';
      // The Chapel holds a tooth after either choice about the crown.
      if(!guidedLandmarks.has(this.room.action))return null;
      const act=this.active();
      if(!act)return null;
      const target=this.area.anchor,p=this.p,d=dist(p,target);
      return d>useReach&&d<=6&&Math.abs(angle(bearing(p,target)-p.yaw))<.15&&
        this.world.clear(p,target)?act:null;
    }
    aimedDistantProp(prop,limit=4){
      const p=this.p,d=dist(p,prop);
      return d>2.4&&d<=limit&&Math.abs(angle(bearing(p,prop)-p.yaw))<.15&&this.clearPropRim(prop,d);
    }
    distantHourglass(){
      const {hourglasses,anchor,props}=this.area,p=this.p;
      const glass=hourglasses?.find(o=>p.y>o.y&&this.aimedDistantProp(o,6));
      if(!glass||this.interactionGuarded('hourglass'))return false;
      // Keep a better aimed altar or barrel hint when the sightlines overlap.
      const error=o=>Math.abs(angle(bearing(p,o)-p.yaw));
      const aim=error(glass);
      if(this.distantLandmark()&&error(anchor)<=aim)return false;
      return !props.some(o=>o.name==='Barrel'&&error(o)<=aim&&
        (this.canReachProp(o)||this.aimedDistantProp(o)));
    }
    // Beyond the ordinary hint range require a downward hit on the cask,
    // including its tapered lid and foot.
    farAltarCask(){
      const p=this.p;
      return p.pitch<-.02&&this.area.props.some(o=>o.name==='Barrel'&&
        dist(p,o)>4&&this.aimedDistantProp(o,6)&&this.aimedAtCask(o,Math.abs(angle(bearing(p,o)-p.yaw))));
    }
    distantSupply(){
      const {tools,props}=this.area;
      const sealed=this.area.secret&&!this.floor.open[this.s.ix];
      const shortcut=sealed||this.area.trap||this.room.action==='chest';
      // The pick disappears after searching, but the barrels remain.
      if(tools&&!this.floor.searched.includes(this.s.ix)){
        if(this.aimedDistantProp(tools))return 'tools';
        // Beyond four metres, only a hit on the painted pick or timber
        // should take priority over a nearby chest, seal or plate.
        if(shortcut&&this.p.pitch<-.02&&
            this.aimedDistantProp(tools,6)&&this.aimedAtPickEdge(tools))return 'tools';
      }
      if(props.some(b=>b.name==='Barrel'&&this.aimedDistantProp(b)))return 'supplies';
      return (shortcut||this.room.action==='door'||
        altarPickups.has(this.room.action))&&this.farAltarCask()?'supplies':null;
    }
    sightsCandle(o){
      // The branches spread wider than the stand's collision radius.
      const p=this.p,offset=Math.abs(angle(bearing(p,o)-p.yaw)),d=dist(p,o),side=d*Math.sin(offset);
      if(!this.sightsStone(o,offset,0,o.h))return false;
      return side<=o.r||(side<=.49&&this.sightAt(d*Math.cos(offset)-.49).height>=this.area.z+1.2);
    }
    distantCandle(aimed,limit=4){
      // Across the crown altar or ruby door, extend the hint beyond
      // four metres only for a downward hit on the stand.
      const farHint=!aimed&&this.p.pitch<-.02&&(this.room.action==='crown'||this.room.action==='door');
      return this.area.props.some(o=>o.name==='Candelabrum_tall'&&this.aimedDistantProp(o,farHint?6:limit)&&
        (aimed?aimed(o):!farHint||dist(this.p,o)<=limit||this.sightsCandle(o)))&&
        !this.s.combat&&!this.hostile(this.room)&&!this.approach();
    }
    distantBones(){
      const p=this.p;
      if(p.pitch>=-.02||this.s.combat||this.hostile(this.room))return false;
      const pile=this.area.props.find(o=>o.name==='Bones');
      if(!pile)return false;
      const d=dist(p,pile),offset=Math.abs(angle(bearing(p,pile)-p.yaw));
      return d>2.4&&d<=4&&offset<.15&&d*Math.sin(offset)<=pile.h&&
        this.sightsStone(pile,offset,0,pile.h)&&this.world.clear(p,pile);
    }
    distantBrazier(){
      return this.area.props.some(b=>b.brazier&&this.aimedDistantProp(b));
    }
    clearPropRim(prop,d){
      const p=this.p;
      // Test the near rim, since the centre lies inside a solid prop.
      const t=(prop.r+.03)/d;
      return this.world.clear(p,{x:prop.x+(p.x-prop.x)*t,y:prop.y+(p.y-prop.y)*t});
    }
    lookingOverSupplies(prop){
      // Above 45 degrees, drop the proximity assist. Keep a direct rim hit.
      return this.p.pitch>Math.PI/4&&(prop===this.area.tools||
        !this.aimedAtCask(prop,Math.abs(angle(bearing(this.p,prop)-this.p.yaw))));
    }
    spentSupplyInReach(){
      if(!this.floor.searched.includes(this.s.ix))return false;
      const {tools,props}=this.area;
      return !!tools&&this.canReachProp(tools)&&!this.lookingOverSupplies(tools)||
        props.some(prop=>prop.name==='Barrel'&&this.canReachProp(prop)&&!this.lookingOverSupplies(prop));
    }
    facingBrazier(){
      return this.area.props.find(b=>b.brazier&&this.canReachProp(b))||null;
    }
    brazierInReach(){
      return this.floor.spentBraziers?.[this.s.ix]===true?null:this.facingBrazier();
    }
    bonesInReach(){
      const pile=this.area.props.find(prop=>prop.name==='Bones');
      return pile&&dist(this.p,pile)<=2.4&&Math.abs(angle(bearing(this.p,pile)-this.p.yaw))<=.55&&
        this.world.clear(this.p,pile)?pile:null;
    }
    nearby(onDistantKin){
      const p=this.p;
      // Collinear bodies can differ by a few rounding bits. Prefer the
      // visible front brother when the aim angles are indistinguishable.
      const closerAim=(diff,score,d,other)=>diff+1e-9<score||
        (Math.abs(diff-score)<=1e-9&&d<dist(p,other));
      let beyondAngle=Infinity,distant=null,direct=null,aimedPlate=null;
      let best=null,score=Infinity;
      for(const item of this.items){
        if(item.ix!==this.s.ix||item.spent||item.act==='dug'||item.act==='vault'&&this.timers.gate>.28)continue;
        const d=dist(p,item);
        const reach=item.dormant?3.35:item.act==='panel'?2.4:useReach;
        if(d>reach&&!item.dormant)continue;
        const diff=Math.abs(angle(bearing(p,item)-p.yaw));
        if(d>reach){
          // Aiming at another fallen brother should prompt an approach,
          // never summon a different one just inside the wider use cone.
          if(diff<.15&&closerAim(diff,beyondAngle,d,distant)&&this.world.clear(p,item)){
            beyondAngle=diff;distant=item;
          }
          continue;
        }
        // At the west stones the nest can be within the underfoot radius
        // behind Macar. Do not turn another Use into an unseen pickup.
        if(item.act==='eggs'&&diff>=Math.PI/2)continue;
        if(item.act==='rescue'&&diff>.45)continue;
        if(diff<.15&&item.act==='trap')aimedPlate=item;
        if(diff<.15&&item.act==='dig')direct=item;
        // A deliberate aim at an outer brother should beat a closer body.
        // Keep proximity selection when looking between the two rows.
        const v=item.dormant&&diff<.15?diff:d+diff;
        const better=item.dormant&&best?.dormant&&diff<.15?closerAim(v,score,d,best):v<score;
        if((d<.96||diff<useAngle)&&better&&this.world.clear(p,item)){best=item;score=v;}
      }
      // A seal or vault selected by proximity alone must not steal a look at distant kin.
      if(distant&&(!best||best.dormant&&beyondAngle+1e-9<score||
          (best.act==='panel'||best.act==='vault')&&Math.abs(angle(bearing(p,best)-p.yaw))>=useAngle)){
        // A reachable stand can line up with a brother across the room.
        // Keep the approach hint when aim favors him or the angles tie.
        if(!this.s.combat&&!this.hostile(this.room)){
          const candle=this.candleInReach(o=>Math.abs(angle(bearing(p,o)-p.yaw))+1e-9<beyondAngle);
          if(candle)return candle;
        }
        onDistantKin?.(distant);
        return null;
      }
      // A nearby brother or seal beside Macar can yield to a direct
      // supply search without yielding to clues or fires off to the side.
      const error=o=>Math.abs(angle(bearing(p,o)-p.yaw));
      // Don't spend gold on a tooth or risk steam from a nearby plate
      // while looking down at the lit shards across this room.
      const aimedDistantCrystal=()=>p.pitch<-.02&&this.area.crystals?.some(c=>
        this.aimedDistantProp(c,Infinity)&&dist(p,c)*Math.sin(error(c))<=.5&&
        this.sightsStone(c,error(c),0,1.5));
      const diff=best?error(best):Infinity;
      const lateral=diff<=Math.PI/2;
      const questFallback=best&&(best.dormant||supplyFallbacks.has(best.act));
      // A downward look at a distant candle should not trigger an assisted action.
      // Keep the level shortcut and let direct aim win.
      if(best&&candleConflicts.has(best.act)&&diff>=.15&&p.pitch<0&&
          this.distantCandle(o=>this.sightsStone(o,error(o),0,o.h))&&!this.interactionGuarded(best.act))return null;
      // A guarded mound can line up with the plate and hide Disarm.
      if(best?.act==='dig'&&aimedPlate&&(diff>=useAngle||this.interactionGuarded('dig'))&&
          this.world.clear(p,aimedPlate))return aimedPlate;
      const inspect=pile=>({...pile,ix:this.s.ix,act:'remains',label:'Examine bones'});
      // An assisted pickup can be beside Macar while the reticle rests
      // on a barrel. Preserve direct pickup aim and the level shortcut.
      if(best&&caskConflicts.has(best.act)&&diff>=.15&&p.pitch<0&&
          (best.act!=='crown'||!this.aimedAtCrown(best,diff))&&
          (best.act!=='vault'||!this.aimedAtSolid(best,diff,.59,1))&&!this.interactionGuarded(best.act)&&!this.approach()){
        // A missed stave can otherwise complete the rite behind Macar.
        const rearAltar=!lateral&&(best.act==='ritual'||best.act==='smash');
        const cask=this.area.props.find(o=>o.name==='Barrel'&&(rearAltar||error(o)<.15)&&
          this.canReachProp(o)&&this.aimedAtCask(o,error(o)));
        if(cask)return this.floor.searched.includes(this.s.ix)?null:{...cask,ix:this.s.ix,act:'barrel',label:'Search supplies'};
        if(this.area.props.some(o=>o.name==='Barrel'&&this.aimedDistantProp(o)&&this.aimedAtCask(o,error(o))))return null;
        // Keep the lid selectable if it blocks the sightline to the cask.
        if(best.act==='chest'&&this.farAltarCask()&&!this.aimedAtSolid(best,diff,.676,1))return null;
        if(altarPickups.has(best.act)&&this.farAltarCask()){
          // A nearer altar can cover the barrel, including in chase view.
          const d=dist(p,best),depth=d*Math.cos(diff);
          if(d*Math.sin(diff)>best.h/2)return null;
          if(depth<0&&(!this.behindMacar||!this.rearViewClear(this.behindCamera())))return null;
          const height=this.sightAt(depth).height-best.z;
          if(height<-.044||height>best.h-.044)return null;
        }
      }
      // An object behind Macar can still be in front of the chase camera.
      const lookingPast=()=>{
        if(lateral||p.pitch>=-.02||this.interactionGuarded(best.act)||this.approach())return false;
        if(!this.behindMacar||!this.rearViewClear(this.behindCamera()))return true;
        if(best.act==='door')return false;
        // Keep the altar, hammer or chest available until the sightline clears its top.
        const depth=dist(p,best)*Math.cos(diff);
        // The bronze altar card sits 44 mm below its nominal base.
        const top=best.act==='vault'?1:best.act==='bronze'?best.h-.044:best.h;
        return this.sightAt(depth).height-best.z>top;
      };
      // A crown behind Macar can still cover the stand in chase view.
      const pastLandmark=(best?.act==='door'||best?.act==='bronze'||best?.act==='tooth'||best?.act==='crown')&&lookingPast()&&
        (best.act!=='crown'||!this.aimedAtCrown(best,diff));
      if(pastLandmark&&this.distantCandle(o=>this.sightsCandle(o),6))return null;
      if(best?.act==='vault'&&lookingPast()&&this.distantCandle(o=>this.sightsStone(o,error(o),0,o.h)))return null;
      if(best&&pillarConflicts.has(best.act)&&lookingPast()){
        for(const prop of this.area.props){
          if((best.act==='bronze'||best.act==='door')&&prop.name==='Barrel'&&
              this.aimedDistantProp(prop,6)&&this.aimedAtCask(prop,error(prop)))return null;
          if(prop.name!=='Column_Broken')continue;
          // The bronze fork sits off the shaft and has its own sightline.
          const shaft=error(prop);
          if(this.aimedDistantProp(prop,Infinity)&&dist(p,prop)*Math.sin(shaft)<=prop.r&&
              this.sightsStone(prop,shaft,0,prop.h))return null;
          const fork=forkAnchor(prop);
          if(this.sightsFork(prop,fork,error(fork))&&this.world.clear(p,fork))return null;
        }
      }
      const {focus,ix}=this.s;
      const canDraw=Number.isInteger(focus)&&focus>=0&&focus<3;
      const distantBowl=b=>b.brazier&&canDraw&&this.floor.spentBraziers?.[ix]!==true&&
        this.aimedDistantProp(b)&&this.aimedAtBowl(b,error(b));
      // Only a downward look at the visible pick should defer a shortcut.
      // Searching the room removes its card and restores normal proximity use.
      const aimedDistantPick=()=>{
        const tools=this.area.tools;
        return tools&&p.pitch<-.02&&this.distantSupply()==='tools'&&
          this.sightsStone(tools,error(tools),0,.96);
      };
      // The pick can line up beyond a nearby chest. Keep the chest
      // selectable on its lid, but let a look above it reach the tools.
      if(best?.act==='chest'&&p.pitch<-.02&&
          (diff>=.15&&this.area.props.some(distantBowl)||
           aimedDistantPick()&&!this.aimedAtSolid(best,diff,.676,1))&&
          !this.interactionGuarded('chest')&&!this.approach())return null;
      // Include the outer rubble and the exposed lid at every dig stage.
      if(best?.act==='dig'&&diff>=.15&&(aimedDistantCrystal()||aimedDistantPick())&&
          !this.interactionGuarded('dig')&&!this.approach()&&!this.aimedAtSolid(best,diff,1.01,.51))return null;
      if(best?.act==='vault'&&diff>=.15&&(aimedDistantCrystal()||aimedDistantPick())&&
          !this.interactionGuarded('vault')&&!this.approach()&&!this.aimedAtSolid(best,diff,.59,1))return null;
      // Keep the Holy Hammer and field forge selectable across their full
      // painted cards. A downward look past them can land on distant shards,
      // tools or a charged fire. Preserve direct and level shortcuts.
      const questTarget=()=>{
        if((best.act!=='hammer'&&best.act!=='forge')||diff<.15||p.pitch>=-.02||
            !(aimedDistantCrystal()||aimedDistantPick()||this.area.props.some(distantBowl))||
            this.interactionGuarded(best.act)||this.approach())return best;
        const d=dist(p,best);
        if(!lateral||d*Math.sin(diff)>best.h/2)return null;
        const z=this.sightAt(d*Math.cos(diff)).height-best.z;
        return z>=-.044&&z<=best.h-.044?best:null;
      };
      // A nearby plate can share the bones' bearing. Keep Disarm on the
      // raised plate itself, including the vent slots, but not above it.
      if(best?.act==='trap'&&this.distantBones()&&!this.aimedAtSolid(best,diff,.68,.136)&&
          !this.approach())return null;
      // Keep a downward look into a full or spent rune bowl from selecting a plate
      // beside or behind Macar. Level aim still offers the Disarm shortcut.
      if(best?.act==='trap'&&diff>=useAngle&&p.pitch<-.02&&(this.s.focus===3||this.floor.spentBraziers?.[ix]===true)&&
          !this.s.combat&&!this.hostile(this.room)&&!this.approach()){
        const bowl=this.facingBrazier();
        // Only the coals and flame count here. Aim below the coal bed
        // (1.18 in Stonework) still allows the nearby plate.
        if(bowl&&error(bowl)<.15&&this.aimedAtBowl(bowl,error(bowl),1.18))return null;
      }
      // Repeating Search into a spent barrel must not disarm a nearby plate.
      if(best?.act==='trap'&&diff>=useAngle&&p.pitch<-.02&&this.floor.searched.includes(ix)&&
          !this.s.combat&&!this.hostile(this.room)&&this.area.props.some(o=>o.name==='Barrel'&&
            this.canReachProp(o)&&this.lookingIntoCask(o))&&!this.approach())return null;
      const aimedDistantCask=b=>b.name==='Barrel'&&this.aimedDistantProp(b,6)&&
        this.aimedAtCask(b,error(b));
      // Keep a plate under the reticle selectable even when tools line up behind it.
      const pickBeyondPlate=()=>aimedDistantPick()&&this.aimedAtPickEdge(this.area.tools)&&
        !this.aimedAtSolid(best,diff,.68,.136);
      // Test only when the seal would win. Nearby clues keep their priority.
      const pastSeal=()=>best.act==='panel'&&diff>=.15&&(aimedDistantCrystal()||aimedDistantPick())&&
        !this.interactionGuarded('panel')&&!this.approach();
      if(diff<useAngle&&!best.dormant){
        if(pastSeal())return null;
        // Looking past the altar at a crystal must not buy the tooth.
        if(best.act==='tooth'&&diff>=.15&&aimedDistantCrystal()&&
            !this.interactionGuarded('tooth')&&!this.approach())return null;
        // A distant plate can still be in the forward cone when looking
        // down at ribs underfoot. Allow 8 cm for the depth of the pile.
        if(best.act==='trap'&&diff>=.15&&p.pitch<0&&!this.s.combat&&!this.hostile(this.room)){
          const pile=this.bonesInReach();
          if(pile&&error(pile)<.15&&dist(p,pile)<dist(p,best)&&
              p.pitch<=Math.atan2(this.area.z+pile.h-this.eyeZ,dist(p,pile)+.08)&&
              !this.approach())return inspect(pile);
          // A far barrel can sit above a plate in the forward use cone.
          if(p.pitch<-.02&&this.area.props.some(aimedDistantCask)&&
              !this.aimedAtSolid(best,diff,.68,.136)&&!this.approach())return null;
          if((pickBeyondPlate()||aimedDistantCrystal()||p.pitch<-.02&&this.area.props.some(distantBowl))&&!this.approach())return null;
        }
        return questTarget();
      }
      // A seal or vault selected only by proximity must not open while
      // Macar is looking at an objective across a cleared room.
      const secretFallback=()=>pastSeal()||
        (!this.s.combat&&!this.hostile(this.room)&&this.distantLandmark())?null:best;
      if(best?.act==='vault')return secretFallback();
      // Talpor can lie directly below the barrel. Keep ties and looks
      // below its near rim on him, otherwise use normal supply prompts.
      if(best?.dormant&&diff<.15){
        const barrel=this.area.props.some(b=>b.name==='Barrel'&&error(b)+1e-9<diff&&
          p.pitch>=Math.atan2(this.area.z-this.eyeZ,dist(p,b)-b.r)&&
          (this.canReachProp(b)||this.aimedDistantProp(b)));
        if(!barrel)return best;
      }
      // Preserve level Use for plates and seals beside or behind Macar.
      const aimedBeyondReach=()=>p.pitch<-.02&&this.area.props.some(b=>aimedDistantCask(b)||distantBowl(b));
      const drawTarget=bowl=>({...bowl,ix,act:'brazier',label:'Draw one rune'});
      if(lateral&&!questFallback&&best.act!=='panel'){
        // A deliberate look at a fire or bones in a cleared room should
        // not roll Disarm on a pressure plate beside Macar.
        if(best.act==='trap'&&!this.s.combat&&!this.hostile(this.room)){
          const bowl=canDraw&&this.brazierInReach();
          if(bowl&&Math.abs(angle(bearing(p,bowl)-p.yaw))<.15&&!this.approach())return drawTarget(bowl);
          const pile=this.bonesInReach();
          if(pile&&Math.abs(angle(bearing(p,pile)-p.yaw))<.15&&!this.approach())return inspect(pile);
          if((aimedBeyondReach()||aimedDistantCrystal()||pickBeyondPlate())&&!this.approach())return null;
        }
        return best;
      }
      if(best?.act==='trap'&&direct&&!this.interactionGuarded('dig')&&
          this.world.clear(p,direct))return direct;
      // The King's arch shares its sightlines with a barrel and a candle.
      // Let assisted props win only when aimed closer than the inlaid glass.
      let glass;
      if(this.area.hourglasses&&(!best||best.act==='tooth'&&!lateral)){
        const mark=this.area.hourglasses.find(o=>p.y>o.y&&error(o)<.15&&this.canReachProp(o));
        if(mark&&!this.interactionGuarded('hourglass')&&!this.approach()){
          glass={...mark,ix,act:'hourglass',label:'Read the hourglass'};
          // A tooth behind Macar should never charge him for reading the glass.
          if(best)return glass;
        }
      }
      // For wider aim stay inside the painted staves, clear of lid and floor.
      // The collision radius extends beyond the visible rim.
      const onStaves=o=>{
        const offset=error(o);
        return dist(p,o)*Math.sin(offset)<=.338*o.h&&this.sightsStone(o,offset,.08*o.h,.92*o.h);
      };
      // Keep the barrel ahead of a rear tooth even if a patrol moves into
      // view between searches.
      if(best?.act==='tooth'&&!lateral&&p.pitch<0&&!this.s.combat&&!this.hostile(this.room)){
        const cask=this.area.props.find(o=>o.name==='Barrel'&&this.canReachProp(o)&&onStaves(o));
        if(cask)return this.floor.searched.includes(ix)?null:{...cask,ix,act:'barrel',label:'Search supplies'};
      }
      const aimed=prop=>best?error(prop)<.15:!glass||error(prop)<=error(glass);
      // A mound at Macar's heels must not steal a deliberate look at a crystal.
      if(best?.act==='dig'){
        if(this.s.combat||this.hostile(this.room))return best;
        return this.crystalInReach(aimed)||best;
      }
      const rearTrap=best?.act==='trap';
      if(best&&!questFallback&&!rearTrap&&best.act!=='panel')return best;
      // Undetected searches use the same rules as F, even with foes nearby.
      if(!this.s.combat&&!this.floor.searched.includes(this.s.ix)){
        // Keep the room's single search for F or a look at the supplies
        // when the reticle passes beside them onto a distant crystal.
        const pastSupply=(o,radius)=>!best&&p.pitch<-.02&&error(o)>=.15&&
          dist(p,o)*Math.sin(error(o))>radius&&!this.hostile(this.room)&&aimedDistantCrystal();
        const rearSeal=best?.act==='panel'&&!lateral&&p.pitch<-.02&&!this.interactionGuarded('panel');
        const tools=this.area.tools;
        if(tools&&this.canReachProp(tools)&&(aimed(tools)||rearSeal&&this.aimedAtPickEdge(tools))){
          // A sentry down the passage can share the prompt with a directly
          // aimed pick in a safe room. Keep proximity targets and wider aim intact.
          if(this.approach()&&(best||error(tools)>=.15||this.hostile(this.room)))return best;
          if(this.lookingOverSupplies(tools)||pastSupply(tools,.57))return null;
          return {...tools,act:'tools',label:'Search tools'};
        }
        // The seal's jambs and iron collars project .445 m from the wall.
        // Keep the wider barrel aim clear of that frame even in chase view.
        const clearOfJamb=()=>{
          const [nx,ny]=axes[best.d];
          const chase=this.behindMacar&&this.behindCamera();
          const eye=chase&&this.rearViewClear(chase)?chase:p;
          return (eye.x-this.area.x)*nx+(eye.y-this.area.y)*ny<this.area.size-.445;
        };
        for(const cask of this.area.props){
          if(cask.name!=='Barrel'||!this.canReachProp(cask)||
              !(aimed(cask)||rearSeal&&clearOfJamb()&&onStaves(cask)))continue;
          // Keep the patrol alone when looking over or past the barrel.
          if(this.approach()){
            if(best||this.hostile(this.room))return best;
            if(!this.aimedAtCask(cask,error(cask)))continue;
          }
          // Decline the shortcut here so a rear target cannot inherit Use.
          if(this.lookingOverSupplies(cask)||pastSupply(cask,cask.r))return null;
          return {...cask,ix:this.s.ix,act:'barrel',label:'Search supplies'};
        }
      }
      // Looking into an open barrel should never press a seal behind Macar.
      // On the staves keep the shortcut unless the seal is directly opposite.
      if(best?.act==='panel'&&!lateral&&p.pitch<-.02&&this.floor.searched.includes(ix)&&
          !this.interactionGuarded('panel')&&this.area.props.some(o=>o.name==='Barrel'&&
            this.canReachProp(o)&&(this.lookingIntoCask(o)||
              diff>Math.PI-.15&&aimed(o)&&this.aimedAtCask(o,error(o))))&&!this.approach())return null;
      if(lateral&&best.act==='panel'){
        // A seal beside Macar can be in reach while he aims at a crystal.
        if(!this.interactionGuarded('panel')){
          const crystal=this.crystalInReach(aimed);
          if(crystal)return crystal;
          if(aimedBeyondReach()&&!this.approach())return null;
        }
        return secretFallback();
      }
      if(questFallback){
        // An assisted target can yield to a candle.
        if(!this.s.combat){
          const candle=best.dormant&&!this.hostile(this.room)&&this.candleInReach(aimed);
          if(candle)return candle;
          if(best.dormant&&!lateral&&!this.hostile(this.room)){
            const crystal=this.crystalInReach(aimed);
            if(crystal)return crystal;
          }
          // Don't spend gold, wake kin or strike an altar while aiming at supplies.
          const spentBarrel=this.floor.searched.includes(this.s.ix)&&
            this.area.props.some(b=>b.name==='Barrel'&&aimed(b)&&this.canReachProp(b));
          if(best.act==='tooth'&&!this.interactionGuarded('tooth')&&
              aimedDistantCrystal()&&!this.approach())return null;
          const distantGlass=best.act==='tooth'&&!lateral&&this.distantHourglass();
          if((spentBarrel||this.distantSupply()||distantGlass)&&!this.approach())return null;
        }
        return questTarget();
      }
      const bowl=canDraw?this.brazierInReach():null;
      const fire=bowl&&aimed(bowl)?bowl:null;
      if(fire){
        const patrol=this.approach();
        if(patrol){
          if(rearTrap)return best;
          if(best||this.hostile(this.room)||!Number.isInteger(patrol.ix))return null;
          // Share the prompt only on the flared bowl and its glowing rune.
          return this.aimedAtBowl(fire,error(fire))?drawTarget(fire):null;
        }
      }
      // A plate behind Macar can yield to bones directly in his sights.
      // Keep the plate available during a fight and when aiming off the pile.
      const canInspect=best&&!rearTrap?best.act==='panel'&&!this.interactionGuarded('panel'):
        !this.s.combat&&!this.hostile(this.room);
      const pile=canInspect&&this.bonesInReach();
      if(pile&&aimed(pile)){
        // Looking above the foot of a distant objective should give its
        // approach hint. Keep direct and downward looks on the bones.
        if(!best&&error(pile)>=.15&&this.distantLandmark()&&
            p.pitch>=Math.atan2(this.area.z-this.eyeZ,dist(p,this.area.anchor)))return null;
        // The left bowl and bones can line up. Keep level controls usable
        // by yaw alone, but let a deliberate tilt pick the lower target.
        const aimError=(o,height)=>{
          const pitch=Math.atan2(this.area.z+height-this.eyeZ,dist(p,o));
          return Math.hypot(angle(bearing(p,o)-p.yaw),Math.min(Math.abs(p.pitch),Math.abs(p.pitch-pitch)));
        };
        if(!fire||aimError(pile,pile.h/2)<=aimError(fire,1.2)){
          return inspect(pile);
        }
      }
      if(fire){
        // The two bowls share one charge. Keep the level shortcut, but
        // don't drain both when the reticle passes beside the nearer bowl.
        if(!best&&canInspect&&error(fire)>=.15&&!this.aimedAtBowl(fire,error(fire))&&
            (aimedDistantCrystal()||this.distantBones()))return null;
        return drawTarget(fire);
      }
      if((rearTrap||best?.act==='panel')&&canInspect&&
          (this.distantSupply()==='tools'||rearTrap&&(aimedBeyondReach()||aimedDistantCrystal()))&&!this.approach())return null;
      if(rearTrap||this.s.combat||this.hostile(this.room))return best;
      const candle=this.candleInReach(aimed);
      if(candle)return candle;
      if(best&&!canInspect)return best;
      const crystal=this.crystalInReach(aimed,!best);
      if(best){
        // Keep the level seal shortcut. A deliberate tilt can pick the
        // bronze fork above the shaft, even with the seal at Macar's back.
        const tilted=Math.abs(p.pitch)>.02;
        if(!crystal&&(p.pitch<0||tilted)&&!this.approach()){
          const pillar=this.area.props.find(o=>o.name==='Column_Broken');
          if(pillar){
            const shaft=error(pillar),anchor=forkAnchor(pillar);
            const onShaft=p.pitch<0&&shaft<.15&&this.sightsStone(pillar,shaft,0,pillar.h);
            if(onShaft&&this.canReachProp(pillar)||tilted&&this.sightsFork(pillar,anchor,error(anchor))&&this.canReachProp(pillar,anchor))
              return {...pillar,ix,act:'stone',label:'Sound the pillar'};
            // Just outside reach, keep a downward look at the shaft off the seal behind Macar.
            if(onShaft&&lookingPast()&&this.aimedDistantProp(pillar)&&dist(p,pillar)*Math.sin(shaft)<=pillar.r)return null;
          }
        }
        if(!crystal&&best.act==='panel'&&aimedBeyondReach()&&!this.approach())return null;
        return crystal||secretFallback();
      }
      if(glass)return glass;
      // A pillar and a crystal can share the wider assisted aim cone.
      const pillar=this.area.props.find(o=>o.name==='Column_Broken');
      const beam=this.area.southBeam;
      if(beam&&!crystal&&!pillar&&
          (this.canReachProp(beam)||this.aimedAtBrace(beam,false))&&!this.approach()){
        return {...beam,ix,act:'beam',label:'Knock on the beam'};
      }
      if(!pillar)return crystal;
      const anchor=forkAnchor(pillar),shaft=error(pillar),fork=error(anchor);
      if((shaft<.15||fork<.1)&&(!crystal||Math.min(shaft,fork)<error(crystal))&&
          this.canReachProp(pillar,fork<.1?anchor:pillar)){
        // The sounding fork is mounted above and to one side of the shaft.
        if(this.approach()&&!(shaft<.15&&this.sightsStone(pillar,shaft,0,pillar.h))&&
           !this.sightsFork(pillar,anchor,fork))return crystal;
        return {...pillar,ix,act:'stone',label:'Sound the pillar'};
      }
      return crystal;
    }
    candleInReach(aimed){
      const stand=this.area.props.find(prop=>prop.name==='Candelabrum_tall'&&this.canReachProp(prop)&&aimed(prop));
      return stand&&!this.approach()?{...stand,ix:this.s.ix,act:'candle',label:'Read the flames'}:null;
    }
    sightsFork(pillar,anchor,offset){
      return offset<.1&&this.sightsStone(anchor,offset,.86*pillar.h,1.48*pillar.h);
    }
    sightsStone(target,offset,low,high){
      const z=this.sightAt(dist(this.p,target)*Math.cos(offset)).height-this.area.z;
      return z>=low&&z<=high;
    }
    crystalInReach(aimed,sharePatrol=false){
      const crystal=this.area.crystals?.find(c=>aimed(c)&&this.canReachProp(c));
      if(!crystal)return null;
      if(this.approach()){
        // Keep distant encounters alone outside the glowing cluster.
        const offset=Math.abs(angle(bearing(this.p,crystal)-this.p.yaw));
        if(!sharePatrol||offset>=.15||!this.sightsStone(crystal,offset,0,1.5))return null;
      }
      return {...crystal,ix:this.s.ix,act:'stone',label:'Sound the stone'};
    }
    // Count connected passages, including unexplored rooms. Equal distances
    // resolve in compass order. Reading a clue never reveals or opens a room.
    nearestChamber(matches){
      const queue=[this.s.ix],seen=new Set(queue);
      for(const ix of queue){
        const room=this.world.areas[ix];
        if(matches(room))return ix;
        for(const next of room.exits)if(next>=0&&!seen.has(next)){
          queue.push(next);seen.add(next);
        }
      }
      return null;
    }
    stoneClue(){
      const site=this.items.find(o=>o.act==='ore')||this.items.find(o=>o.act==='dig');
      if(site)return {ix:site.ix,kind:site.act};
      return this.supplyClue();
    }
    supplyClue(){
      const ix=this.nearestChamber(a=>!this.floor.searched.includes(a.ix)&&
        (a.tools||a.props.some(p=>p.name==='Barrel')));
      return {ix,kind:'supplies'};
    }
    candleClue(){
      const spent=this.floor.spentBraziers;
      return {ix:this.nearestChamber(a=>spent?.[a.ix]!==true&&a.props.some(p=>p.brazier))};
    }
    remainsClue(){
      const {s,floor,world}=this;
      const ix=this.nearestChamber(a=>a.secret&&!floor.vaults[a.ix]);
      if(ix===null)return {ix};
      const helper=s.scout!==0&&[1,2].find(i=>s.party[i].up&&s.party[i].hp>0);
      return {ix,wall:root.Chambers.cardinal[world.areas[ix].secret.d].toLowerCase(),
        open:!!floor.open[ix],reader:helper?kin[helper].name:null};
    }
    approach(){
      if(this.s.dead||this.s.won)return null;
      const m=this.aim(13);
      if(!m||this.s.combat||m.guard||this.floor.awake[m.ix])return null;
      const room=this.rooms[m.ix],check=this.checkFor(room);
      if(!check||!this.hostile(room))return null;
      const bait=this.s.n===4&&room.id.startsWith('moved-wargs-')&&m.key==='warg';
      return {...check,ix:m.ix,bait};
    }
    // Both peaceful routes use the encounter's XP without kill rewards.
    passUnseen(ix){
      const f=this.floor;
      const xp=f.foes[ix].reduce((sum,m)=>sum+m.xp,0);
      f.foes[ix]=[];f.cleared.push(ix);
      this.mobs=this.mobs.filter(m=>m.ix!==ix);
      if(this.locked?.ix===ix)this.locked=null;
      this.xp(xp);this.fx.loot=true;
      return xp;
    }
    baitPack(ix){
      const a=this.approach();
      if(!a?.bait||ix!==a.ix||!Number.isInteger(this.s.bag.rations)||this.s.bag.rations<1)return;
      this.s.bag.rations--;
      const xp=this.passUnseen(ix);
      this.say('The pack tears into your ration. You slip past. · +'+xp+' XP');
    }
    tryApproach(){
      const a=this.approach();if(!a)return;
      const d=this.roll(20),success=d===20||d!==1&&d+a.bonus>=a.dc,ix=a.ix;
      this.fx.die=d;
      if(success)this.passUnseen(ix);
      else this.alert(ix);
      this.say(a.actor+' · '+a.ability+' '+d+' '+(a.bonus>=0?'+ ':'− ')+Math.abs(a.bonus)+' vs '+a.dc+(success?' · Passed unseen.':' · The sentries give chase!'));
    }
    alert(ix){
      const s=this.s;
      if(!s.combat){
        const initiative=this.roll(20);
        s.combat={round:0,dust:!!s.flags.dust,initiative};
        // Initiative may begin after this tick has already recorded defenses.
        this.recordShield();
        this.fx.battle=true;this.fx.die=initiative;
        this.say('Initiative '+initiative+' · '+this.rooms[ix].name);
      }
      if(!this.floor.awake[ix]&&this.chief?.ix===ix&&this.shaman?.ix===ix){
        const duration=roarDuration+root.L4.SHAMAN.segments.Bless;
        this.floor.chiefRally={duration,remaining:duration};
        this.syncRally();
        this.fx.roar=true;
      }
      this.floor.awake[ix]=true;
      for(const m of this.floor.foes[ix]){
        if(m.mode==='chase')continue;
        m.turnToChase=!m.guard&&!this.world.areas[ix].boss&&
          (m.mode==='idle'||m.mode==='return')&&Number.isFinite(m.yaw)&&
          Math.abs(angle(bearing(m,this.p)-m.yaw))>Math.PI/2;
        if(m===this.tyrant)this.setGaze(m,true);
        if(m===this.dragon&&this.breathReady)this.drawBreath(m);
        // A room alert gives the group one shared position until each foe sees Macar.
        m.last={x:this.p.x,y:this.p.y};
        m.mode='chase';m.cd=Math.max(m.cd,s.combat.initiative>=9 ? .85:.25);
        m.lost=0;
      }
    }
    begin(keys,from,guard){
      if(!this.floor.foes[from]?.length)this.spawn(from,keys,guard);
      this.alert(from);
    }
    search(){
      if(this.s.combat){this.message='Lose your pursuers first.';return;}
      super.search();
      const secret=this.area.secret;
      if(secret&&!this.floor.open[this.s.ix])this.message+=' A draught comes from the '+root.Chambers.cardinal[secret.d].toLowerCase()+' wall.';
    }
    interactionGuarded(act,ix=this.s.ix){
      // Traps and braziers work in combat. Supplies can be searched
      // undetected, even when the room still has a patrol.
      if(act==='trap'||act==='brazier')return false;
      if(this.s.combat)return true;
      // An old room clear can coexist with living defenders in a restored save.
      // Keep the marker so cleanup cannot award a second room bonus.
      // Summoned ruby guardians do not patrol the vault after an escape.
      const vaultPatrol=(act==='panel'||act==='vault')&&this.rooms[ix].foes.length>0&&this.floor.cleared.includes(ix);
      if((guardedRewards.has(act)||vaultPatrol)&&this.floor.foes[ix]?.some(m=>m.hp>0))return true;
      return act!=='tools'&&act!=='barrel'&&this.hostile(this.rooms[ix]);
    }
    clearBoulders(dt){
      const site=this.nearby();
      if(site?.act!=='rescue'||this.interactionGuarded('rescue')){
        this.clearingRock=null;
        return;
      }
      this.clearingRock-=dt;
      if(this.clearingRock>1e-9)return;
      if(++this.floor.rescue<caveRules().boulders.count){
        this.clearingRock+=caveRules().boulders.secondsEach;
        this.fx.dig={...site,stage:this.floor.rescue};
        return;
      }
      this.clearingRock=null;
      this.ogreEscape=this.time;
      this.refresh();
      const xp=caveRules().prisoner.rescueXp;
      this.xp(xp);this.fx.loot=true;this.fx.rescue=true;
      this.say('The ogress runs free · +'+xp+' XP');
    }
    interact(){
      let distantKin;
      const item=this.nearby(body=>{distantKin=body;}),f=this.floor,ix=this.s.ix;
      if(!item){
        this.message='Move closer and face the object.';
        if(distantKin||this.approach()||this.distantHourglass())return;
        // Both bowls stay visible after their shared rune is spent.
        const spent=f.spentBraziers?.[ix]===true;
        if((spent||this.s.focus===3)&&this.facingBrazier())
          this.message=spent?'Rune already drawn.':'Runes full.';
        else if(!this.s.combat&&f.searched.includes(ix)&&(this.spentSupplyInReach()||this.distantSupply()))
          this.message='Supplies already searched.';
        return;
      }
      if(this.interactionGuarded(item.act)){
        this.message='The approach is guarded. Clear the hall first.';return;
      }
      if(item.act==='rescue'){
        this.clearingRock??=caveRules().boulders.secondsEach;
        return;
      }
      if(item.act==='trap'){this.pressure(true);return;}
      if(item.act==='barrel'||item.act==='tools'){this.search();return;}
      if(item.act==='brazier'){
        // Both bowls draw from one chamber charge, independent of combat.
        if(Array.isArray(f.spentBraziers))f.spentBraziers={...f.spentBraziers};
        else if(!f.spentBraziers||typeof f.spentBraziers!=='object')f.spentBraziers={};
        f.spentBraziers[ix]=true;
        this.s.focus++;
        this.fx.magic=this.fx.brazier=true;
        this.say('The marks fade from both flames. One rune restored.');
        return;
      }
      if(item.act==='hourglass'){
        const vault=this.rooms[this.area.exits[0]];
        const buyer=this.s.flags.bronze&&this.rooms.find(r=>r.action==='noz');
        this.fx.stone=buyer?{kind:'noz',ix:buyer.ix}:
          this.active(vault)==='bronze'?{kind:'bronze',ix:vault.ix}:{kind:'traded',ix:null};
        return;
      }
      if(item.act==='stone'){
        this.fx.stone=item.name==='Column_Broken'?{...this.supplyClue(),pillar:true}:this.stoneClue();
        return;
      }
      if(item.act==='beam'){
        this.fx.knock=true;
        const brother=this.items.find(o=>o.dormant&&!o.spent&&o.ix===ix);
        const name=brother&&kin.find(k=>k.key===brother.act)?.name;
        this.message='Two quick knocks. One slow. '+(name?
          'Only stone answers. Turn back and awaken '+name+'.':'The way south is lost. Take the north passage.');
        return;
      }
      if(item.act==='candle'){this.fx.candle=this.candleClue();return;}
      if(item.act==='remains'){this.fx.remains=this.remainsClue();return;}
      if(item.act==='dig'){
        const stage=f.dig=item.stage+1;
        this.timers.dig+=maulTiming.dig;
        this.fx.dig={x:item.x,y:item.y,z:item.z,stage};
        if(stage===3){
          const gold=5+this.s.n;
          this.s.bag.gp+=gold;this.s.bag.ironstone++;
          this.fx.loot=true;
          this.say('Buried cache · '+gold+' gold and 1 ironstone.');
        }else this.message=stage===1?'Loose stones shift beneath the dirt.':'A buried chest comes into view.';
      }else if(item.act==='panel'){
        f.open[ix]=true;this.fx.loot=true;this.fx.sealOpened=true;this.gate=this.area;this.timers.gate=.82;
        this.say('The seal sinks into the wall. A hidden vault opens.');this.xp(120);
      }else if(item.act==='vault'){
        f.vaults[ix]=true;this.treasure(true);this.xp(150);
      }else if(item.dormant||this.active()===item.act){
        this.use(item.dormant?item:null);
        if(item.act==='ore'){
          this.timers.dig=maulTiming.dig;
          // The scoop reaches the wall 36% into the stroke, then chips fall.
          this.timers.ore=maulTiming.dig*.36+.55;
        }
        if(item.act==='pixie'&&this.s.flags.dust)this.timers.pixie=1.2;
        // The tooth breaks on Use. Show the follow-through without starting combat recovery.
        if(item.act==='smash'&&this.fx.swing)this.timers.rite=maulTiming.duration-maulTiming.contact;
        if(item.spirit&&this.s.scout==null&&this.fx.speech){
          this.s.scout=kin.findIndex(k=>k.key===item.act);
          this.fx.speech.tail+=' I’ll lead you to the compass marker. Press G to switch guides or walk alone.';
        }
      }
      this.refresh();
      if(item.spirit&&this.fx.speech){
        if(this.s.scout!==0){
          const notice=this.message;this.rally();this.message=notice;
          if(this.assembly&&this.allies===1)this.assembly.until=this.time+.45;
        }
        this.fx.speech.tail+=' Press X to gather the company in front of you.';
        const body=this.kinRemains.find(a=>a.art===item.art);
        if(body){
          this.revivals.push({...body,fallenAt:undefined,risingAt:this.time,
            riseDuration,spirit:true,speech:this.fx.speech});
          this.fx.awaken=true;
          this.message=kin.find(k=>k.key===body.art).name+'’s spirit rises from the fallen body.';
        }
      }
    }
    revivalStep(){
      // Simulation time makes the transition deterministic and pauses it with the game.
      const ready=this.revivals.find(a=>!beforeExpiry(this.time-a.risingAt,a.riseDuration));
      if(!ready)return;
      // The formation may have moved while its rising member was hidden.
      // Hand the visible pose to that actor at the body, then let the normal
      // locomotion step take him to his rank. Do not pull a distant party
      // member back through a wall when Macar has already left the entrance.
      const actor=this.company.find(a=>a.art===ready.art);
      if(actor&&!this.s.combat&&dist(ready,this.p)<=6.8&&
          this.world.free(ready.x,ready.y,.29)&&this.world.clear(ready,this.p)){
        Object.assign(actor,{x:ready.x,y:ready.y,yaw:ready.yaw,travelled:0,
          walking:false,pivoting:false,moveForward:0,moveSide:0});
        if(actor===this.scout)actor.next=0;
      }
      this.revivals=this.revivals.filter(a=>a!==ready);
      this.fx.speech=ready.speech;
    }
    crossesPlate(plate,x,y,dodging){
      // A dodge passes over plates. Only its landing can trigger one.
      if(dodging)return dist(this.p,plate)<.68;
      const dx=this.p.x-x,dy=this.p.y-y;
      const u=clamp(((plate.x-x)*dx+(plate.y-y)*dy)/(dx*dx+dy*dy),0,1);
      return Math.hypot(plate.x-x-u*dx,plate.y-y-u*dy)<.68;
    }
    pressure(manual){
      const f=this.floor,s=this.s,ix=s.ix;
      if(!this.area.trap||f.traps[ix])return;
      f.traps[ix]=true;
      const fendur=s.party[2];
      const die=this.roll(20),bonus=manual?(fendur.up&&fendur.hp>0?8:4):1;
      this.fx.die=die;
      if(die+bonus>=12){this.say('Dexterity '+die+' + '+bonus+' · The trap clicks harmlessly.');this.xp(90);}
      else {const damage=this.dice('1d6')+s.n;this.wound(0,damage);this.say('A burst of scalding steam!');}
      this.refresh();
    }
    // Enemy bodies have different footprints. Old saves may start inside
    // another footprint, so movement away from an overlap is always legal.
    blockedFlank(m,blocker,x,y){
      const radius=this.bodyRadius(m);
      for(const peer of this.mobs){
        if(peer===m||peer===blocker||peer.hp<=0)continue;
        const dx=x-peer.x,dy=y-peer.y;
        if(Math.abs(dx)>1.32||Math.abs(dy)>1.32)continue;
        const space=radius+this.bodyRadius(peer);
        if(dx*dx+dy*dy<space*space)return true;
      }
      return false;
    }
    bodyRadius(m){return clamp(m.size*.28,.30,.66);}
    slide(o,x,y,r,glide=false,dodging=this.timers.evade>0){
      // The west rock face blocks movement, including dodges, but not sight.
      // A legacy position inside it can still move out in either direction.
      const rocks=o===this.p&&this.s.n===4&&this.floor.rescue<caveRules().boulders.count&&
        this.items.find(a=>a.act==='rescue'&&a.ix===this.s.ix);
      const rockDistance=(x,y)=>Math.hypot(x-rocks.x,Math.max(0,Math.abs(y-rocks.y)-.6));
      const free=(x,y)=>{
        if(rocks&&rockDistance(x,y)<.78&&rockDistance(x,y)<rockDistance(o.x,o.y))return false;
        if(!this.world.free(x,y,r))return false;
        if(o===this.p){
          if(dodging)return true;
          for(const m of this.mobs){
            const clearance=playerClearance(m);
            if(m.hp<=0||Math.abs(m.x-x)>=clearance)continue;
            const after=Math.hypot(m.x-x,m.y-y);
            if(after<clearance&&after<dist(m,o))return false;
          }
          for(const a of this.items)if(solidItem(a,this.s.ix)&&Math.hypot(a.x-x,a.y-y)<itemClearance&&Math.hypot(a.x-x,a.y-y)<dist(a,o))return false;
        }else if(o.mode){
          if(o===this.emberLord&&this.crossesPool(o,x,y,r))return false;
          if(o.key==='firegiant'&&!this.timers.evade){
            const after=Math.hypot(this.p.x-x,this.p.y-y);
            if(after<giantClearance&&after<dist(this.p,o))return false;
          }
          for(const b of this.mobs){
            if(b===o||b.hp<=0||Math.abs(x-b.x)>1.32||Math.abs(y-b.y)>1.32)continue;
            const radius=this.bodyRadius(o)+this.bodyRadius(b);
            const after=(x-b.x)**2+(y-b.y)**2;
            if(after<radius*radius&&after<(o.x-b.x)**2+(o.y-b.y)**2)return false;
          }
        }
        return true;
      };
      const startX=o.x,startY=o.y;
      if(free(o.x+x,o.y))o.x+=x;
      if(free(o.x,o.y+y))o.y+=y;
      if(!glide||o.x!==startX||o.y!==startY)return;
      // Both axes can point into a round obstacle on a glancing approach.
      // Keep only the stride along its tangent and recheck all collisions.
      const glidePast=(prop,clearance)=>{
        if(Math.hypot(o.x+x-prop.x,o.y+y-prop.y)>=clearance)return false;
        const nx=o.x-prop.x,ny=o.y-prop.y;
        const length=Math.hypot(nx,ny);
        if(!length)return true;
        const along=(y*nx-x*ny)/length;
        if(Math.abs(along)<.1*Math.hypot(x,y))return true;
        const tx=o.x-ny*along/length,ty=o.y+nx*along/length;
        if(free(tx,ty)){o.x=tx;o.y=ty;}
        return true;
      };
      for(const prop of this.world.cell(o.x,o.y).props)if(prop.r&&glidePast(prop,prop.r+r))return;
      if(o!==this.p||dodging)return;
      for(const m of this.mobs)if(m.hp>0&&glidePast(m,playerClearance(m)))return;
      for(const item of this.items){
        if(solidItem(item,this.s.ix)&&glidePast(item,itemClearance))return;
      }
    }
    spend(n,elapsedSinceCost=0){
      if(this.p.stamina<n)return false;
      this.p.stamina=staminaBalance(this.p.stamina-n);
      this.timers.regen=this.s.regenSeconds=Math.max(this.timers.regen||0,staminaDelay-elapsedSinceCost);
      return true;
    }
    get canDodge(){return !this.timers.evade&&this.p.stamina>=dodgeCost;}
    canDodgeThrough(mark){
      return this.canDodge&&beforeExpiry(mark.remaining,dodgeDuration);
    }
    dodge(dx=0,dy=0){
      // Ignore invalid controller axes before spending stamina or changing position.
      if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
      if(!this.canDodge){
        if(!this.timers.evade)this.message='Dodge requires '+dodgeCost+' stamina.';
        return;
      }
      this.spend(dodgeCost);
      // In the marked Chapel duel, neutral Dodge is a right sidestep.
      // Explicit movement axes still select any direction, including retreat.
      const chapel=this.mobs.some(m=>m.chapelDuel&&m.hp>0&&m.ix===this.s.ix);
      const yaw=this.p.yaw+(dx||dy?Math.atan2(dx,dy):chapel?Math.PI/2:Math.PI);
      this.dash={x:Math.sin(yaw),y:-Math.cos(yaw)};
      this.p.dodgeState={...this.dash,remaining:dodgeDuration};
      this.timers.evade=dodgeDuration;this.fx.dodge=true;
      this.trackChapelDodge();
    }
    // An out-of-contact escape must start inside the committed attack.
    // Do not grant credit for passing through danger between sampled frames.
    // Direct contact during an active evade still uses receive().
    trackChapelDodge(){
      for(const m of this.mobs){
        if(!m.chapelDuel)continue;
        delete m.chapelRollInArc;
        if(m.hp>0&&m.wind>0&&m.attack==='Slam'&&
          inSwing(m,this.p,dist(m,this.p))&&this.world.clear(m,this.p))m.chapelRollInArc=true;
      }
    }
    walk(dt,input,dashDt=Math.min(dt,this.timers.evade),stunDt=Math.min(dt,this.timers.stun),guardFrom=0){
      const p=this.p,s=this.s,t=this.timers;
      const dx=input.side||0,dy=input.forward||0,mag=Math.max(1,Math.hypot(dx,dy));
      const wasGuarding=this.guarding;
      // Only a Block held from exhaustion waits for a full point.
      // A fresh press with fractional stamina can still parry immediately.
      this.refillingGuard=this.waitingForGuard(input);
      this.guarding=!!input.block&&!this.refillingGuard&&!t.stun&&p.stamina>0&&!t.swing&&!t.evade;
      this.sneak=!!input.sneak;
      // A guard break can expire partway through a stride.
      const freeDt=Math.max(0,dt-stunDt);
      // A queued block slows only the stride after the maul is ready.
      const openDt=this.guarding?Math.max(0,Math.min(dt,guardFrom)-stunDt):freeDt;
      const sprintCost=17*openDt;
      const held=!!input.run&&dy>0&&!this.sneak;
      const ready=held&&openDt>1e-9&&!t.stun&&!dashDt&&!t.evade;
      // A single regenerated frame of sprint resets the recovery delay.
      // After exhaustion, let a held sprint refill to the first meter tick.
      if(!held||p.stamina>=strikeCost)this.winded=false;
      if(ready&&p.stamina<=0)this.winded=true;
      const sprint=ready&&!this.winded&&!this.refillingGuard;
      const speed=this.sneak?1.68:sprint?6.55:3.62;
      // Exhaustion at the transition leaves no stamina to raise Block.
      const exhausted=sprint&&p.stamina<=sprintCost+1e-9;
      // Exhaustion may precede the next frame or a queued guard.
      const fastDt=exhausted?Math.min(openDt,p.stamina/17):openDt;
      const finish=exhausted?3.62:1.8;
      const x=p.x,y=p.y;
      // The timer already reflects frame end. Only the dodge segment
      // passes through actors, including its last fraction of a frame.
      if(dashDt>0)this.slide(p,this.dash.x*dashDt*10,this.dash.y*dashDt*10,.29,false,true);
      else if(dx||dy){
        let cs,sn,length=1;
        if(input.turn){
          const arc=turningStride(p,input.turn*turnSpeed,dt,stunDt,fastDt,speed,finish);
          cs=arc.right;sn=arc.forward;
        }else{
          length=.6*stunDt+speed*fastDt+finish*(freeDt-fastDt);
          cs=Math.cos(p.yaw);sn=Math.sin(p.yaw);
        }
        this.slide(p,(dx*cs+dy*sn)*length/mag,(dx*sn-dy*cs)*length/mag,.29,true);
      }
      const moved=dist(p,{x,y});
      // A completely blocked stride costs nothing and must not delay recovery.
      if(sprint&&moved>0){
        // Exhaustion or a queued guard can end the sprint before frame end.
        this.spend(exhausted?p.stamina:sprintCost,freeDt-fastDt);
        if(exhausted){this.guarding=false;this.winded=true;}
      }
      this.running=sprint&&moved>0&&!this.guarding&&!exhausted;
      if(this.guarding&&!wasGuarding)t.parry=.27;
      // Match the 60 Hz camera response even when a contact splits the frame.
      const targetBob=moved>0?1:0;
      // A dodge without held movement can end before this frame does.
      const active=moved&&dashDt>0?dashDt:dt;
      if(this.bob!==targetBob)this.bob+=(targetBob-this.bob)*(1-(5/6)**(60*active));
      if(active<dt)this.bob*=(5/6)**(60*(dt-active));
      // Settle the last four micrometres of head motion so a stationary
      // camera has an identical projection on the next software frame.
      if(!moved&&this.bob<.0001)this.bob=0;
      // Circling a pier can invalidate a route without changing rooms.
      // A glancing collision may slide very slowly along a broken column.
      const throne=s.n===10&&this.guide&&this.room.action==='ritual';
      if(throne||this.guide&&s.ix!==0&&this.floor.pin!==undefined){
        const blocked=moved<dt*.25*Math.min(1,Math.abs(dx)+Math.abs(dy));
        if(moved&&!blocked)this.routeBlocked=false;
        else if(blocked&&freeDt>0&&!dashDt&&!s.combat&&!this.routeBlocked&&
          (throne||followingMarker(p,this.guide,dx,dy))){
          if(!clearAisle(this,p,this.guide.towards))this.guidance();
          this.routeBlocked=true;
        }
      }
      if(!moved)return;
      const step=Math.floor(this.pace/1.33);
      this.pace+=moved;
      if(Math.floor(this.pace/1.33)>step){s.steps++;this.fx.foot=true;}
      const a=this.world.cell(p.x,p.y);
      if(a.ix!==s.ix){
        s.ix=a.ix;
        if(!this.floor.visited.includes(s.ix)){this.floor.visited.push(s.ix);this.fx.discover=true;this.xp(25);}
        this.guidance();
      }else if(a.ix===0&&s.n>1&&p.y>a.anchor.y&&this.guide?.ix&&itemInPath(this,this.guide.towards)){
        // Circling behind the arrival lift can block the route without a room change.
        this.guidance();
      }
      const guide=this.guide;
      if(guide?.aisle){
        // Keep a steering margin at the first turn. Someone already
        // walking down the aisle can skip a missed corner.
        const turn=guide.towards,next=guide.aisle;
        const passed=!next.aisle||Math.abs(p[guide.cross]-a[guide.cross])<Math.abs(turn[guide.cross]-a[guide.cross])-.25;
        if(dist(p,turn)<.25||(passed&&clearAisle(this,p,next.towards)))this.guide=next;
      }else if(guide?.via){
        if(!itemInPath(this,a))this.guide=guide.via;
      }else if(guide?.afterTurn){
        // Allow an early turn into the clear lane without sending the
        // player back to the centre if they cut the corner themselves.
        const lateral=Math.abs(p[guide.across]-a[guide.across]);
        const aligned=lateral<.35||(lateral<=gap-.29&&dist(p,guide.afterTurn.towards)<stride);
        if(aligned&&!itemInPath(this,guide.afterTurn.towards))this.guide=guide.afterTurn;
      }
      if(a.trap&&!this.floor.traps[a.ix]&&!t.evade&&this.crossesPlate(a.trap,x,y,dashDt>0))this.pressure(false);
    }

    wound(i,amount){
      const p=this.s.party[i];
      p.hp=Math.max(0,p.hp-amount);
      const actor=i&&this.company.find(a=>a.ally===i);
      if(actor)actor.flash=.32;
      // Several contacts can land before the HUD reads this frame.
      if(this.fx.hurtTarget==null)this.fx.hurtTarget=i;
      else if(this.fx.hurtTarget!==i)this.fx.sharedDamage=true;
      this.fx.hurt=(this.fx.hurt||0)+amount;this.timers.hurt=.34;
      if(!this.s.party[0].hp){this.s.dead=true;this.pendingStrike=null;}
    }
    get chiefRally(){return this.s.n===4?this.floor.chiefRally||null:null;}
    restoreRally(){
      const r=this.chiefRally,duration=roarDuration+root.L4.SHAMAN.segments.Bless;
      for(const m of this.mobs){
        if(m.blessed!=null)m.blessed=Number.isFinite(m.blessed)&&typeof m.key==='string'&&m.key.startsWith('orc')?
          clamp(m.blessed,0,root.L4.SHAMAN.bless.rounds):0;
      }
      if(r){
        if(this.chief?.mode!=='chase'||this.shaman?.mode!=='chase'||
            !Number.isFinite(r.remaining)||r.remaining<=0)delete this.floor.chiefRally;
        else{
          this.floor.awake[this.chief.ix]=true;
          this.floor.chiefRally={duration,remaining:Math.min(r.remaining,duration)};
        }
      }
      this.syncRally();
    }
    syncRally(){
      const remaining=this.chiefRally?.remaining||0,cast=root.L4.SHAMAN.segments.Bless;
      if(this.chief)this.chief.roar=Math.max(0,remaining-cast);
      if(this.shaman)this.shaman.blessCast=remaining<=cast?remaining:0;
    }
    breakRally(){
      // An interrupted prayer must not give the shaman an earlier attack.
      const spell=root.L4.SHAMAN;
      this.shaman.cd=Math.max(this.shaman.cd,this.chiefRally.remaining+spell.spellEverySec-spell.segments.Bless);
      delete this.floor.chiefRally;
      this.syncRally();
      this.fx.blessBroken=true;
    }
    rallyStep(dt,r){
      // Six one-second combat rounds. A blow already in flight uses the
      // blessing at contact, before the clock advances at the end of a step.
      for(const m of this.mobs)if(m.blessed)m.blessed=beforeExpiry(dt,m.blessed)?m.blessed-dt:0;
      // A fallen caster can still have a spell in flight. Count its blessing
      // down once per owner, even if two bolts are travelling together.
      let fallen;
      for(const b of this.shots)if(b.fallen!=null&&b.owner.blessed&&!fallen?.has(b.owner)){
        const m=b.owner;
        (fallen??=new Set()).add(m);
        m.blessed=beforeExpiry(dt,m.blessed)?m.blessed-dt:0;
        this.floor.remains[b.fallen].flight.blessed=m.blessed;
      }
      if(!r||this.chiefRally!==r)return;
      if(beforeExpiry(dt,r.remaining)){
        r.remaining-=dt;
        if(Math.abs(r.remaining-root.L4.SHAMAN.segments.Bless)<1e-9)r.remaining=root.L4.SHAMAN.segments.Bless;
        this.syncRally();return;
      }
      delete this.floor.chiefRally;
      this.syncRally();
      const caster=this.shaman,spell=root.L4.SHAMAN;
      caster.cd=Math.max(caster.cd,spell.spellEverySec-spell.segments.Bless);
      for(const m of this.mobs){
        if(typeof m.key==='string'&&m.key.startsWith('orc')&&dist(caster,m)<=blessRange&&this.world.clear(caster,m))m.blessed=spell.bless.rounds;
      }
      this.fx.bless=true;
    }
    get eyeGaze(){return this.tyrant?.mode==='chase'?this.tyrant.gaze:null;}
    get suppressed(){return this.inGaze(this.p,this.eyeGaze);}
    inGaze(point,cone){
      if(!cone?.open||dist(cone,point)>cone.length)return false;
      const offset=Math.abs(angle(bearing(cone,point)-cone.yaw));
      return offset<cone.angle/2-1e-9&&this.world.clear(cone,point);
    }
    setGaze(m,open){
      m.gaze=gazeCone(m,this.p);
      m.gaze.open=open;
      m.gaze.shield=this.timers.shield;
      if(open)this.fx.gazeOpen=true;
      else this.fx.gazeBlink=true;
    }
    gazeStep(dt,cone){
      if(this.eyeGaze!==cone)return;
      const m=this.tyrant;
      cone.x=m.x;cone.y=m.y;
      if(beforeExpiry(dt,cone.remaining))cone.remaining-=dt;
      else this.setGaze(m,!cone.open);
    }
    get dragonBreath(){return this.dragon?.breath||null;}
    get breathDanger(){return this.inBreath(this.p,this.dragonBreath);}
    get spentDragonBreaths(){
      // The day also advances when resting on a different floor.
      const lair=this.s.floors[9];
      if(!lair)return null;
      const dragon=Object.values(lair.foes).flat().find(m=>m.key==='redDragon'&&m.hp>0);
      if(!dragon||dragon.breathDay!==this.s.days||!Number.isInteger(dragon.breathsUsed)||dragon.breathsUsed<1)return null;
      const total=root.L9.DRAGON.breathsPerDay;
      return {remaining:Math.max(0,total-dragon.breathsUsed),total};
    }
    get breathReady(){
      const m=this.dragon;
      return !!m&&m.hp>0&&m.mode!=='chase'&&!m.breath&&(m.breathDay!==this.s.days||
        (!m.breathCooldown&&m.breathsUsed<root.L9.DRAGON.breathsPerDay));
    }
    inBreath(point,cone){
      if(!cone)return false;
      const dx=point.x-cone.x,dy=point.y-cone.y;
      const sn=Math.sin(cone.yaw),cs=Math.cos(cone.yaw),along=dx*sn-dy*cs;
      if(along<0||along>cone.length)return false;
      const width=cone.mouth+(cone.width-cone.mouth)*along/cone.length;
      return width/2-Math.abs(dx*cs+dy*sn)>1e-9&&this.world.clear(cone,point);
    }
    inPool(point){
      const pool=this.pool;
      return !!pool&&Math.abs(point.x-pool.x)<=pool.half&&Math.abs(point.y-pool.y)<=pool.half;
    }
    get quenched(){return this.inPool(this.p);}
    // slide() attempts one axis at a time. Check the whole step so even
    // a large stride cannot tunnel through the water.
    crossesPool(m,x,y,r){
      const pool=this.pool,k=pool.half+r;
      return Math.min(m.x,x)<pool.x+k&&Math.max(m.x,x)>pool.x-k&&
        Math.min(m.y,y)<pool.y+k&&Math.max(m.y,y)>pool.y-k;
    }
    restoreEmberLord(m){
      if(this.crossesPool(m,m.x,m.y,.35)){
        // Pre-pool saves may put the Lord on a wet tile. Prefer the
        // nearest dry edge that also clears the hall's other occupants.
        const p=this.pool,k=p.half+.36;
        const edges=[{x:p.x+k,y:m.y},{x:m.x,y:p.y+k},{x:p.x-k,y:m.y},{x:m.x,y:p.y-k}];
        const dry=edges.sort((a,b)=>dist(a,m)-dist(b,m)).find(q=>
          this.world.free(q.x,q.y,.35)&&dist(q,this.p)>.61&&
          this.mobs.every(o=>o===m||dist(o,q)>=this.bodyRadius(o)+this.bodyRadius(m)));
        m.x=dry?.x??m.sx;m.y=dry?.y??m.sy;
      }
      const saved=m.flare;
      if(!saved)return;
      m.flareSpent=true;
      if(m.mode!=='chase'||!Number.isFinite(saved.remaining)||saved.remaining<=0){
        delete m.flare;return;
      }
      this.prepareFlare(m,Math.min(saved.remaining,flareDuration));
      this.restoreAreaDefense(saved,m.flare,this.flareDanger ? .8 : 0);
    }
    get emberFlare(){return this.emberLord?.flare||null;}
    flareContains(point,mark){
      return !!mark&&mark.radius-dist(mark,point)>1e-9&&!this.inPool(point)&&this.world.clear(mark,point);
    }
    get flareDanger(){return this.flareContains(this.p,this.emberFlare);}
    prepareFlare(m,remaining){
      m.flare={x:m.x,y:m.y,radius:flareRadius,duration:flareDuration,remaining};
      m.attack='Flare';m.outcome=null;m.wind=0;m.recovery=0;m.casting=false;m.walking=false;
    }
    kindle(m){
      if(m.flareSpent||m.hp<=0||m.hp>=m.max*root.L6.LORD.flare.belowHpFraction)return;
      m.flareSpent=true;
      this.prepareFlare(m,flareDuration);
      m.flare.shield=this.timers.shield;
      this.fx.flareCast=true;
    }
    // The HUD uses current timers. On impact, use the same rule with the
    // timers captured before this frame consumed part of the defence.
    areaProtection(mark,defense=this.timers){
      if(!mark)return null;
      if(beforeExpiry(mark.remaining,defense.shield))return 'shield';
      return beforeExpiry(mark.remaining,defense.evade)?'evade':null;
    }
    flareStep(dt,defense){
      if(this.flareImpact){
        this.flareImpact.remaining-=dt;
        if(this.flareImpact.remaining<=0)this.flareImpact=null;
      }
      const m=this.emberLord,mark=this.emberFlare;
      if(!mark)return;
      if(beforeExpiry(dt,mark.remaining)){mark.remaining-=dt;return;}
      delete m.flare;
      m.outcome='flare';m.recovery=.46;m.cd=Math.max(m.cd,1.4);
      this.flareImpact={...mark,duration:.32,remaining:.32};
      this.fx.flareImpact=true;
      this.fx.partyFlare=this.company.some(a=>a.ally);
      if(this.quenched&&dist(mark,this.p)<mark.radius)this.fx.quench=true;
      const cover=this.areaProtection(mark,defense);
      if(cover==='shield')return;
      const damage=this.dice(root.L6.LORD.flare.damage);
      if(!cover&&this.flareContains(this.p,mark))this.breathHit(0,damage);
      if(this.s.dead)return;
      for(const a of this.company)if(a.ally&&this.flareContains(a,mark))this.breathHit(a.ally,damage);
    }
    get pendingAreaAttack(){
      if(this.s.n===6)return this.emberFlare;
      if(this.s.n===8)return this.eyeGaze;
      return this.s.n===9?this.dragonBreath:this.s.n===5?this.galleryStrike:null;
    }
    validShield(seconds){
      const {combat}=this.s;
      return combat&&Number.isInteger(combat.round)&&combat.round>=0&&this.validShieldTime(seconds);
    }
    validShieldTime(seconds){
      const {party}=this.s;
      return party[3].up===true&&party[3].hp>0&&Number.isFinite(seconds)&&seconds>0&&seconds<=shieldDuration;
    }
    recordShield(){
      const {combat}=this.s,mark=this.pendingAreaAttack,seconds=this.timers.shield;
      if(!combat&&!mark&&seconds>0)this.s.peacefulShieldSeconds=seconds;
      else if(this.s.peacefulShieldSeconds!==undefined)delete this.s.peacefulShieldSeconds;
      if(mark)mark.shield=seconds;
      if(!combat)return;
      // A warning can resolve later this tick, before the next save.
      if(seconds>0)combat.orboSeconds=seconds;
      else if(combat.orboSeconds!==undefined)delete combat.orboSeconds;
    }
    restoreAreaDefense(saved,mark,grace){
      // Only a valid, active warning can carry Orbo’s remaining shield.
      // Never extend a protected deadline beyond its saved protection.
      const shield=saved.shield;
      if(this.validShield(shield)&&Object.keys(mark).every(k=>saved[k]===mark[k])){
        mark.shield=this.timers.shield=shield;
      }
      if(!beforeExpiry(mark.remaining,Math.max(this.timers.shield,this.timers.evade)))mark.remaining=Math.max(grace,mark.remaining);
    }
    restoreBreath(){
      const m=this.dragon,b=m.breath;
      m.breathsUsed=Number.isInteger(m.breathsUsed)?clamp(m.breathsUsed,0,root.L9.DRAGON.breathsPerDay):0;
      m.breathCooldown=Number.isFinite(m.breathCooldown)?clamp(m.breathCooldown,0,breathInterval):0;
      if(!b)return;
      if(!Number.isFinite(b.yaw)||!Number.isFinite(b.remaining)||b.remaining<=0||m.mode!=='chase'){
        delete m.breath;return;
      }
      m.breathDay=this.s.days;m.breathsUsed=Math.max(1,m.breathsUsed);
      this.prepareBreath(m,flameCone(m,b.yaw,Math.min(b.remaining,breathDuration)));
      // Retain the saved heading for shield validation. Normalize before
      // steering so a large angle cannot erase the dragon's current yaw.
      this.restoreAreaDefense(b,m.breath,this.breathDanger ? .9 : 0);
      if(Math.abs(m.breath.yaw)>tau)m.breath.yaw=angle(m.breath.yaw);
    }
    drawBreath(m){
      const cone=flameCone(m,bearing(m,this.p));
      if(!this.inBreath(this.p,cone)&&this.company.filter(a=>a.ally&&this.inBreath(a,cone)).length<2)return;
      if(m.breathDay!==this.s.days){m.breathDay=this.s.days;m.breathsUsed=0;}
      m.breathsUsed++;
      this.prepareBreath(m,cone);
      cone.shield=this.timers.shield;
      this.fx.breathCast=true;
    }
    prepareBreath(m,cone){
      m.attack='Breath';m.outcome=null;m.recovery=0;
      m.breath=cone;m.wind=0;m.casting=false;m.walking=false;
    }
    breathHit(i,damage){
      if(!this.s.party[i].hp)return;
      const roll=this.roll(20),dc=breathSave(this.s.lv,i);
      const hit=Math.min(this.s.party[i].hp,roll>=dc?Math.ceil(damage/2):damage);
      this.wound(i,hit);
      this.note(kin[i].name+' · Breath save '+roll+' vs '+dc+' · −'+hit+' HP');
    }
    breathStep(dt,defense){
      if(this.dragonImpact){
        this.dragonImpact.remaining-=dt;
        if(this.dragonImpact.remaining<=0)this.dragonImpact=null;
      }
      const cone=this.dragonBreath,m=this.dragon;
      if(!cone)return;
      if(beforeExpiry(dt,cone.remaining)){cone.remaining-=dt;return;}
      delete m.breath;
      m.outcome='breath';m.breathCooldown=breathInterval;m.recovery=.46;m.cd=1.4;
      this.dragonImpact={...cone,duration:.35,remaining:.35};
      this.fx.breathImpact=true;
      // A split step can remove the last fallen ally before the HUD runs.
      this.fx.partyBreath=this.company.some(a=>a.ally);
      const damage=m.hp,cover=this.areaProtection(cone,defense);
      const burn=(i,point)=>{
        if(cover!=='shield'&&this.inBreath(point,cone))this.breathHit(i,damage);
      };
      if(!cover)burn(0,this.p);
      if(this.s.dead)return;
      for(const a of this.company)if(a.ally)burn(a.ally,a);
      // Fire giants ignore the flame. A hound caught in it saves as a 5 HD fighter.
      for(const foe of this.mobs)if(foe.key==='hellHound'&&this.inBreath(foe,cone)){
        const hit=this.roll(20)>=12?Math.ceil(damage/2):damage;
        foe.hp-=hit;this.recoil(foe,m,hit);
      }
      this.cleanup();
    }
    get galleryStrike(){return this.s.n===5?this.floor.galleryStrike||null:null;}
    get galleryPairAlive(){
      return this.mobs.some(m=>m.key==='drowMage'&&m.hp>0)&&this.mobs.some(m=>m.key==='drowMatron'&&m.hp>0);
    }
    get galleryReady(){return this.s.n===5&&!this.floor.gallerySpent&&this.galleryPairAlive;}
    get galleryDanger(){
      const mark=this.galleryStrike;
      return !!mark&&mark.radius-dist(this.p,mark)>1e-9&&this.world.clear(mark,this.p);
    }
    suspended(m){return m.key==='drowMatron'&&!!this.galleryStrike;}
    callGallery(m){
      if(this.s.n!==5||this.floor.gallerySpent||m.hp>=m.max*root.L5.MATRON.levitateBelowHpFraction||
          !this.mobs.some(foe=>foe.key==='drowMage'&&foe.hp>0))return;
      // Channel through the Matron. The original mage stays in her gallery,
      // with one health pool and one reward. Even a lethal hit can trigger it.
      m.hp=Math.max(1,m.hp);
      m.wind=0;m.casting=false;m.walking=false;
      this.floor.gallerySpent=true;
      this.floor.galleryStrike={x:this.p.x,y:this.p.y,radius:galleryRadius,duration:galleryDuration,remaining:galleryDuration};
      this.floor.galleryStrike.shield=this.timers.shield;
      this.fx.galleryCast=true;
    }
    galleryStep(dt,defense){
      if(this.galleryImpact){
        this.galleryImpact.remaining-=dt;
        if(this.galleryImpact.remaining<=0)this.galleryImpact=null;
      }
      const mark=this.galleryStrike;
      if(!mark)return;
      if(beforeExpiry(dt,mark.remaining)){mark.remaining-=dt;return;}
      const hit=this.galleryDanger&&!this.areaProtection(mark,defense);
      delete this.floor.galleryStrike;
      this.galleryImpact={...mark,duration:.28,remaining:.28};
      this.fx.galleryImpact=true;
      if(hit)this.wound(0,this.dice(root.L5.MAGE.level+'d6'));
    }
    checkKingMorale(m){
      // Resolve once after the entire hit. A second real-time rune can land
      // before a tabletop round has elapsed. A lethal hit never starts flight.
      const {morale,call}=root.L2.KING;
      if(m.hp<=0||m.hp>=m.max*morale.belowHpFraction||m.moraleChecked)return;
      m.moraleChecked=true;
      const roll=this.roll(100),held=roll<=morale.holdOnOrUnder;
      this.fx.morale={roll,held,escort:false};
      if(held)return;
      // The room already owns its guard. Never summon a replacement.
      const guards=this.floor.foes[m.ix].filter(a=>a.key==='goblinBoss'&&a.hp>0);
      for(const guard of guards.slice(0,this.dice(call))){
        guard.mode='chase';guard.lost=0;
        if(dist(m,this.p)<17&&this.world.clear(m,this.p))guard.last={x:this.p.x,y:this.p.y};
        this.fx.morale.escort=true;
      }
      this.startFlight(m,fleeDelay,fleeLimit);
    }
    startFlight(m,delay,remaining){
      // Stop inside the north throat, before the Hourglass Vault boundary.
      const hall=this.world.areas[m.ix];
      m.flee={x:hall.x,y:hall.y-7,delay,remaining};
      m.moraleChecked=true;m.mode='chase';m.lost=0;
      m.wind=0;m.casting=false;m.recovery=0;m.resetStep=0;
    }
    escortWaypoint(m,goal){
      // Approach from the open aisle instead of the gap between brazier and post.
      const hall=this.world.areas[m.ix],dx=goal.x-m.x,dy=goal.y-m.y;
      for(const fire of hall.props){
        if(!fire.brazier||m.y>=fire.y||goal.y<=fire.y)continue;
        const x=fire.x-m.x,y=fire.y-m.y,r=fire.r+.35;
        const t=clamp((x*dx+y*dy)/(dx*dx+dy*dy),0,1);
        if((x-t*dx)**2+(y-t*dy)**2<r*r){
          return {x:fire.x+Math.sign(hall.x-fire.x)*r*1.6,y:fire.y-r};
        }
      }
      return goal;
    }
    flightWaypoint(m){
      // Turn through the hall centre from a side passage, keeping the
      // visible escape trail on the same route as the King.
      const hall=this.world.areas[m.ix];
      // Test body clearance, not just line of sight past a pillar.
      const clear=to=>{
        const steps=Math.ceil(dist(m,to)*5);
        for(let i=1;i<=steps;i++){
          if(!this.world.free(m.x+(to.x-m.x)*i/steps,m.y+(to.y-m.y)*i/steps,.35))return false;
        }
        return true;
      };
      if(clear(m.flee))return m.flee;
      if(clear(hall))return hall;
      const edge=hall.x+Math.sign(m.x-hall.x)*(hall.size-.55);
      const aisle={x:edge,y:hall.y};
      if(clear(aisle))return aisle;
      const sidestep={x:edge,y:m.y};
      return clear(sidestep)?sidestep:{x:hall.x,y:m.y};
    }
    flightGoal(m,dt){
      const f=m.flee;
      const pause=Math.min(dt,f.delay);
      f.delay-=pause;
      if(pause>0)m.yaw=turnTowards(m.yaw,bearing(m,f),pause,7);
      if(dt<=pause)return null;
      f.remaining-=dt-pause;
      const goal=this.flightWaypoint(m);
      const blocking=dist(m,this.p)<1.2&&this.world.clear(m,this.p)&&Math.cos(bearing(m,this.p)-bearing(m,goal))>0;
      if(blocking||f.remaining<=0||dist(m,f)<.16||m.y<=f.y){
        delete m.flee;m.cornered=true;m.cd=Math.max(.4,m.cd);
        this.fx.cornered=true;return null;
      }
      return {goal,travelTime:dt-pause};
    }
    recoil(m,source,amount){
      if(m===this.emberLord)this.kindle(m);
      if(m===this.goblinKing)this.checkKingMorale(m);
      if(m.key==='drowMatron')this.callGallery(m);
      m.flash=.32;m.hitAt=this.time;m.damageTaken=amount;
      // Keep a hit direction in the actor's frame. Never store the attacker
      // itself in the saved enemy (a companion can be targeting this actor).
      const side=Math.sin(bearing(m,source)-(m.yaw??bearing(m,this.p)));
      m.hitSide=Math.abs(side)>.14?side:(m.hitSide>0?-.45:.45);
    }
    get maulTarget(){return this.aim(maulReach,maulArc);}
    inMaulAim(m){
      return !this.suspended(m)&&dist(this.p,m)<=maulReach&&this.maulTarget===m;
    }
    canCounter(m,inAim){
      const t=this.timers;
      return !t.swing&&!t.stun&&!t.evade&&!this.s.dead&&!this.s.won&&
        this.p.stamina>=strikeCost&&(inAim??this.inMaulAim(m));
    }
    // Opt-in Chapel duel. Campaign enemies retain their usual rules.
    startChapelDuel(m){
      if(!this.mobs.includes(m)||m.key!=='fangedSkeleton'||m.hp<=0||m.chapelDuel)return false;
      delete this.s.chapelDuelCleared;
      Object.assign(m,{chapelDuel:true,skeletonGuard:true,counterWindow:0,
        caughtSweep:false,evadedSlam:false,lastMove:null,repeatMove:false,
        cd:.65+this.rng()*.6});
      return true;
    }
    chapelMove(m){
      // Choose once, before committing aim. A delayed attack never rerolls
      // because another enemy is already swinging or Macar changes input.
      if(m.nextMove!=='Sweep'&&m.nextMove!=='Slam'){
        // Independent attack choice: recent attacks do not increase the odds
        // of the opposite move. A pending commitment still draws exactly once.
        m.nextMove=this.rng()<.5?'Sweep':'Slam';
      }
      return m.nextMove;
    }
    chapelContact(m,elapsed){
      if(m.attack==='Sweep'&&(m.outcome==='block'||m.outcome==='parry'))m.caughtSweep=true;
      if(m.attack==='Slam'&&m.outcome==='dodge')m.evadedSlam=true;
      if(m.attack==='Slam'?m.outcome!=='dodge':!['block','parry'].includes(m.outcome)){
        m.evadedSlam=m.caughtSweep=false;
        // A miss or unguarded hit may leave the previous success message up.
        // Clear only that stale advice; preserve a newer impact or guard-break message.
        if(this.message==='Sweep defended · Read the blade'||this.message==='Heavy dodged · Read the blade')
          this.message='Defense sequence reset · Read the blade';
      }
      m.skeletonGuard=true;
      if(!m.caughtSweep||!m.evadedSlam){
        // A single successful defense is not an opening. Report the earned
        // defense without predicting the next committed attack.
        if(m.caughtSweep)this.message='Sweep defended · Read the blade';
        else if(m.evadedSlam)this.message='Heavy dodged · Read the blade';
        return;
      }
      // Leave time to step back into reach after a full backward dodge.
      m.counterWindow=countdown(1.6,elapsed);
      m.skeletonGuard=false;
      m.recovery=m.stagger=m.counterWindow;
      m.cd=Math.max(m.cd,m.counterWindow);
      m.caughtSweep=m.evadedSlam=false;
      this.message='Guard open · Counter now';
    }
    canRiposte(m,inAim){
      // Match meleeStep's actual deadline, including restored timer discrepancies.
      const remaining=m.chapelDuel?m.counterWindow:m.stagger;
      return beforeExpiry(maulTiming.contact,remaining)&&this.canCounter(m,inAim);
    }
    defenseHint({attack,spell,guardable,seconds,sector,source,outsideSwing}){
      // A nearby committed Chapel swing is not a current contact threat.
      if(outsideSwing)return 'Stay clear';
      // A neutral backstep stays in the path of a head-on Eye ray.
      const frontalRay=spell&&sector===0&&source&&source===this.tyrant;
      // A marked sweep can hit through evade immunity. If a block is not
      // viable, recommend leaving the actual contact sector, not a roll.
      const markedSweep=source?.chapelDuel&&attack==='Sweep'&&!spell;
      if(!guardable||beforeExpiry(seconds,guardDelay(this.timers))){
        if(markedSweep||!this.canDodge)return 'Step clear';
        return frontalRay?'Dodge sideways':'Dodge';
      }
      if(this.guarding&&beforeExpiry(seconds,this.timers.parry))return 'Parry';
      if(this.p.stamina<this.guardCost(attack))return !markedSweep&&this.canDodge?'Dodge':'Step clear';
      if(frontalRay&&this.canDodge)return 'Block or dodge sideways';
      if((spell||this.guarding&&attack==='Slam')&&this.canDodge)return 'Block or dodge';
      return attack==='Slam'&&this.canDodge?'Parry or dodge':'Block';
    }
    guardsAgainst(m,yaw=this.p.yaw){return this.guarding&&Math.abs(angle(bearing(this.p,m)-yaw))<guardArc;}
    guardCost(attack){return attack==='Slam'?24:10;}
    receive(m,ranged=false,source=m,contact=0,defense=this.timers,player=this.p){
      const t=this.timers,s=this.s;
      // A bolt may still reach the pool after its owner falls.
      if(m.key==='emberLord'&&this.inPool(player)){this.fx.quench=true;return 'ward';}
      // One arrival cue per tick, from the first bolt’s path.
      if(ranged)this.fx.boltImpact??=source;
      // A broad Chapel sweep still connects with a roll inside its actual
      // contact sector. Spatial escapes are resolved before receive(); other
      // foes and the committed heavy retain normal evade immunity.
      const dodged=beforeExpiry(contact,defense.evade)&&
        !(m.chapelDuel&&m.attack==='Sweep'&&!ranged);
      if(dodged||beforeExpiry(contact,defense.shield)&&!this.inGaze(player,this.eyeGaze)){
        if(!dodged||ranged)this.fx.block=true;
        return dodged?'dodge':'ward';
      }
      // A projectile can reach the guard before the current turn finishes.
      let yaw=this.p.yaw;
      if(ranged&&defense.startYaw!=null){
        yaw=defense.startYaw+(defense.trackingError!=null?
          trackingDelta(defense.trackingError,contact,6):defense.turnRate*contact);
      }
      const braced=!beforeExpiry(contact,defense.guardFrom??0)&&this.guardsAgainst(source,yaw);
      const crushing=m.chapelDuel&&m.attack==='Slam'&&!ranged;
      const guarding=braced&&!crushing;
      if(braced&&crushing){
        t.stun=s.stunSeconds=countdown(guardBreakDuration,Math.max(0,(defense.dt??contact)-contact));
        this.guarding=false;this.message='Slam breaks guard · Dodge';
      }
      if(guarding&&beforeExpiry(contact,defense.parry)){
        const full=s.focus===3;
        this.fx.block=true;m.cd=2.6;s.focus=Math.min(3,s.focus+1);
        if(ranged&&defense.dt!=null){
          // A bolt may resolve before its caster takes this step.
          // Charge only the time after deflection, exactly once.
          m.cd=countdown(m.cd,defense.dt-contact);
          (defense.deflected??=new Set()).add(m);
        }
        if(!ranged)m.stagger=1.05;
        this.p.stamina=Math.min(100,this.p.stamina+14);
        const counter=!ranged&&this.canRiposte(m);
        this.message=ranged?(full?'Deflected · Runes full':'Deflected · Rune restored'):
          counter?'Parried · Strike now for double damage':'Parried · Foe staggered';
        if(counter)this.fx.riposteOffer={target:m,message:this.message};
        return 'parry';
      }
      const bless=s.n===4&&beforeExpiry(contact,m.blessed)?root.L4.SHAMAN.bless.bonus:0;
      const roll=this.roll(20),atk=2+Math.floor(s.n*.7)+(m.boss?2:0)+bless;
      let i=0;
      // The marked duel commits its melee contact to Macar. Companion damage
      // sharing remains available to ordinary enemies, not a failed duel defense.
      if(!guarding&&!(m.chapelDuel&&!ranged)&&this.rng()<.38){
        // Only deployed spirits can share incoming damage. A peaceful guide
        // can become a combatant before the next formation update.
        const options=s.scout===0?[]:s.party.map((p,j)=>j&&p.up&&p.hp>0&&!rising(this,j)&&
          this.company.some(a=>a.ally===j||a.art===kin[j].key)?j:0).filter(Boolean);
        if(options.length)i=options[this.roll(options.length)-1];
      }
      // Macar intercepted the blow even if he lacks the stamina to block it.
      const elapsed=Math.max(0,(defense.dt??contact)-contact);
      const block=guarding&&this.spend(this.guardCost(ranged?'Cast':m.attack),elapsed);
      if(block){
        // A later impact in this step must see the same empty guard as the next frame.
        if(this.p.stamina===0)this.guarding=false;
        this.fx.block=true;
        s.focus=Math.min(3,s.focus+1);
      }else if(guarding){
        // Charge the time since impact, including the partial step before a save.
        t.stun=s.stunSeconds=countdown(guardBreakDuration,elapsed);
        this.guarding=false;this.message='Guard broken';
      }
      // In solo practice, a connected, undefended cut always hurts. Range,
      // cover, evasion, wards and parries have already been resolved.
      if(m.chapelDuel&&!block||roll===20||(roll!==1&&roll+atk>=this.ac(i,player)+(block?3:0))){
        const damage=m.chapelDuel&&!block?(crushing?12:8):
          Math.ceil(this.dice(m.damage)*(block ? .24:1))+(ranged&&!block?1:0);
        const hit=Math.min(s.party[i].hp,damage);
        this.wound(i,hit);
        this.note(m.chapelDuel&&!block?m.attack+' · −'+hit+' HP':
          m.name+' → '+kin[i].name+' · '+roll+' + '+atk+' · −'+hit+' HP');
        if(i===0&&!block&&venomous(m)&&this.roll(20)+4<12){
          // The hit can precede the end of this simulation step.
          const elapsed=Math.max(0,(defense.dt??0)-contact);
          t.poison=s.poisonSeconds=4-elapsed;
        }
        return block?'block':'hit';
      }else this.note(m.name+' misses · '+roll+' + '+atk);
      return block?'block':'miss';
    }
    // Fan out around Macar until each hunter has a clear approach.
    // Sum both shoulders so the middle hunter in a line can run straight.
    packAngle(m){
      const from=bearing(this.p,m);
      let turn=0;
      for(const mate of this.mobs){
        if(mate===m||mate.hp<=0||mate.mode!=='chase'||dist(m,mate)>4||!pounces(mate))continue;
        const gap=angle(bearing(this.p,mate)-from);
        if(Math.abs(gap)>=1.15||!this.world.clear(m,mate))continue;
        const side=Math.sign(gap)||(this.mobs.indexOf(mate)>this.mobs.indexOf(m)?1:-1);
        turn+=side*(1.15-Math.abs(gap));
      }
      return clamp(turn,-.8,.8);
    }
    // Keep facing Macar. When backed against a wall, try the open shoulder
    // instead of turning away or walking into the stone.
    retreatStep(m,d,dt,clearance){
      if(dt<=0)return;
      const face=bearing(m,this.p),x=m.x,y=m.y;
      const step=Math.min(1.65*dt,clearance-d);
      if(step>0){
        const side=m.hits%2?1:-1;
        for(const offset of [Math.PI,side*Math.PI/2,-side*Math.PI/2]){
          this.slide(m,Math.sin(face+offset)*step,-Math.cos(face+offset)*step,.35);
          // An oblique retreat can slide a few millimetres along a wall.
          // Reject that partial step and try a full sidestep instead.
          if(Math.hypot(m.x-x,m.y-y)>=step*.5)break;
          m.x=x;m.y=y;
        }
      }
      foeStride(m,x,y,dt,face,7);
    }
    think(m,dt,defense=this.timers){
      // A restored defeat awaits cleanup, but cannot alert or attack.
      if(m.hp<=0)return;
      const p=this.p,t=this.time,d=dist(m,p),w=this.world;
      const previousSide=m.strafe;
      m.walking=false;m.moveForward=0;m.moveSide=0;m.strafe=0;
      if(m.runeGuard>0)m.runeGuard=beforeExpiry(dt,m.runeGuard)?m.runeGuard-dt:0;
      // Recovery and stagger overlap. Pursuit can use only the
      // portion of the frame after both movement locks expire.
      const movementDelay=Math.max(m.stagger||0,m.recovery||0,m.chapelDuel?m.counterWindow||0:0);
      if(m.chapelDuel&&m.counterWindow){
        m.counterWindow=countdown(m.counterWindow,dt);
        if(!m.counterWindow){
          m.skeletonGuard=true;
          if(this.message==='Guard open · Counter now')this.message='Skeleton recovers';
        }
      }
      m.stagger=countdown(m.stagger,dt);
      if(m===this.dragon&&m.breathCooldown)m.breathCooldown=countdown(m.breathCooldown,dt);
      if(d>26&&m.mode==='idle')return;
      m.flash=Math.max(0,m.flash-dt);m.recovery=countdown(m.recovery,dt);
      if(!defense.deflected?.has(m))m.cd=countdown(m.cd,dt);
      if(this.suspended(m)||m===this.emberLord&&m.flare)return;
      const sight=d<17&&w.clear(m,p);
      // Reuse the AI trace for cover changes without adding fields to saves.
      if(m.mode==='chase'&&this.pursuerSight&&this.pursuerSight.get(m)!==sight){
        if(this.pursuerSight.has(m))this.sightRevision++;
        this.pursuerSight.set(m,sight);
      }
      // A returning foe can see the player just beyond its patrol range.
      // Let it walk home instead of rolling initiative every frame.
      const withdrawing=m.mode==='return'&&(beyondPursuit(m,m)||beyondPursuit(m,p));
      if(m.mode!=='chase'&&!withdrawing&&sight){
        // Leave roughly half a second of quiet walking inside maul reach.
        // Patrols already alerted and entire boss rooms retain their vigilance.
        const quiet=this.sneak&&this.ambushable(m);
        const detection=quiet?1.9:this.sneak?3.1:this.running?11:7.1;
        if(d<detection)this.alert(m.ix);
      }
      if((m===this.chief&&m.roar>0)||(m===this.shaman&&this.chiefRally)){
        m.yaw=turnTowards(m.yaw,bearing(m,p),dt,7);return;
      }
      if(m===this.dragon&&m.breath){
        m.yaw=turnTowards(m.yaw,m.breath.yaw,dt,7);return;
      }
      let goal,velocity,flankAngle=0;
      if(m===this.goblinKing&&m.flee){
        const flight=this.flightGoal(m,dt);
        if(!flight)return;
        goal=flight.goal;velocity=3.25;dt=flight.travelTime;
      }else if(m.mode==='chase'){
        // Reacquiring Macar behind a searcher requires a turn even if
        // the patrol is still walking toward its last sighting.
        if(sight&&m.lost>0&&
          Math.abs(angle(bearing(m,p)-m.yaw))>Math.PI/2)m.turnToChase=true;
        m.lost=sight?0:(m.lost||0)+dt;
        if(!beforeExpiry(m.lost,5)||d>18||beyondPursuit(m,m)){
          returnDetours.delete(m);
          enteringHall.delete(m);
          m.mode='return';m.crossedHall=false;m.wind=0;delete m.skeletonGuard;
          if(m.chapelDuel){
            m.caughtSweep=m.evadedSlam=false;m.counterWindow=0;m.skeletonGuard=true;
            delete m.chapelRollInArc;
            // A disengaged duel no longer owns earned defense or counter advice.
            // Do not replace a newer unrelated warning.
            if(this.message==='Sweep defended · Read the blade'||this.message==='Heavy dodged · Read the blade'||
                this.message==='Guard open · Counter now')this.message='Defense sequence reset · Read the blade';
          }
          return;
        }
        if(sight)m.last={x:p.x,y:p.y};
        const ranged=this.canLaunchBolt(m);
        // Leave room for the complete silhouette and the player's response.
        const reach=meleeReach(m);
        if(m.wind>0){
          const windRemaining=Math.abs(m.wind-dt)<=1e-9?dt:m.wind;
          m.wind=Math.max(0,windRemaining-dt);
          if(!m.wind){
            // Keep attack parity and the next projectile serial representable.
            if(m.hits===Number.MAX_SAFE_INTEGER)m.hits=1;
            delete m.skeletonGuard;
            // A lateral step beats a committed slam or pounce. A sweep
            // covers a wider arc, so back away, dodge through or guard it.
            if(m.casting){this.launch(m,dt-windRemaining);m.outcome='cast';}
            else{
              const contact=sight&&inSwing(m,p,d);
              // Ordinary foes retain the generic evade outcome. The marked
              // heavy needs a real escape, not a roll in already-safe space.
              m.outcome=contact?this.receive(m,false,m,windRemaining,defense):
                beforeExpiry(windRemaining,defense.evade)&&
                (!m.chapelDuel||m.attack!=='Slam'||m.chapelRollInArc===true)?'dodge':'miss';
              // A missed roll and a clean evasion both carry through air.
              if(m.outcome==='miss'||m.outcome==='dodge'){
                this.fx.miss=true;
                this.fx.missPan??=Math.sin(bearing(p,m)-p.yaw);
              }
              else this.fx.impact=m;
            }
            // The riposte window opens on contact, not at the end of this step.
            const elapsed=dt-windRemaining;
            if(m.outcome==='parry'){
              m.stagger=countdown(m.stagger,elapsed);
              m.cd=countdown(m.cd,elapsed);
            }
            // After a denied attack, change the angle of approach while the
            // cooldown runs. Root motion stays locked through impact/recovery.
            m.resetStep=['parry','block','dodge','miss','ward'].includes(m.outcome)?.41:0;
            m.recovery=countdown(.46,dt-windRemaining);m.hits++;
            // Existing cooldowns already advanced at the start of think.
            const cooldown=(m.boss?1.4:1.86)+this.rng()*.58;
            m.cd=Math.max(m.cd,countdown(cooldown,elapsed));
            if(m.chapelDuel){
              m.resetStep=0;
              m.cd=Math.max(m.stagger||0,countdown(.75+this.rng()*.9,elapsed));
              this.chapelContact(m,elapsed);
              if(this.message==='Sweep defended · Read the blade'||this.message==='Heavy dodged · Read the blade'||
                  this.message==='Guard open · Counter now')this.fx.chapelAdvice={target:m,message:this.message};
              delete m.chapelRollInArc;
            }
          }
          return;
        }
        // Recovery is committed even if another effect shortens the cooldown.
        if(m.recovery||m.stagger||(m.chapelDuel&&m.counterWindow))return;
        // An aligned attacker can commit at release. Turning toward Macar
        // uses only the time remaining after both locks expire.
        const turnTime=Math.max(0,dt-movementDelay);
        // Hold the central eye still. A close fighter can still be bitten.
        // Leave time for a complete eye-ray windup before reopening.
        if(m===this.tyrant&&m.gaze){
          if(m.gaze.open&&(d>reach||!this.suppressed)){
            m.yaw=turnTowards(m.yaw,m.gaze.yaw,turnTime,7);return;
          }
          if(!m.gaze.open&&d>reach&&!m.cd&&m.gaze.remaining<=castDuration+dt)return;
        }
        // A dodge may end inside the giant's stance. Give ground during
        // cooldown without interrupting a crossing or delaying the next hit.
        if(m.key==='firegiant'&&sight&&m.cd&&!this.timers.evade&&d<giantClearance-1e-6){
          this.retreatStep(m,d,dt-movementDelay,giantClearance);return;
        }
        if(m.resetStep>0&&sight&&m.cd&&d<reach+.26){
          const step=Math.min(dt-movementDelay,m.resetStep),face=bearing(m,p);
          if(step<=0)return;
          const back=d<reach-.23?.7:.06;
          const x=m.x,y=m.y,cs=Math.cos(face),sn=Math.sin(face);
          // Keep the open shoulder for the rest of this recovery stride.
          const direction=previousSide===1||previousSide===-1?previousSide:(m.hits%2?1:-1);
          const side=direction*1.14;
          this.slide(m,(cs*side-sn*back)*step,(sn*side+cs*back)*step,.35);
          const first=(m.x-x)*cs+(m.y-y)*sn;
          if(first*direction<step*.5){
            const ax=m.x,ay=m.y;
            m.x=x;m.y=y;
            this.slide(m,(-cs*side-sn*back)*step,(-sn*side+cs*back)*step,.35);
            if(((m.x-x)*cs+(m.y-y)*sn)*-direction<=Math.abs(first)){
              m.x=ax;m.y=ay;
            }
          }
          m.resetStep-=step;
          foeStride(m,x,y,step,face,7);
          const lateral=(m.x-x)*cs+(m.y-y)*sn;
          m.strafe=m.walking&&Math.abs(lateral)>step*.1?Math.sign(lateral):0;
          return;
        }
        m.strafe=0;m.resetStep=0;
        const heavy=m.boss||/orc|ogre|giant|hulk|guard|stone|king|chief|duergar/i.test(m.key);
        const beast=pounces(m);
        if(sight&&!m.cd&&(d<reach||ranged&&d<10.5)){
          // Finish turning before committing a telegraph. An actor coming out
          // of a flank must not snap instantly to face a new target bearing.
          const targetYaw=bearing(m,p);
          m.yaw=turnTowards(m.yaw,targetYaw,turnTime,7);
          if(Math.abs(angle(targetYaw-m.yaw))>1e-7)return;
          const cast=ranged&&d>reach;
          // Punish a raised guard with a slower, costlier blow. A timed
          // parry or sidestep still counters it after the windup begins.
          const slam=heavy&&(!(m.hits%2)||(!ranged&&this.guardsAgainst(m)));
          const attack=m.chapelDuel?this.chapelMove(m):cast?'Cast':beast?'Pounce':slam?'Slam':'Sweep';
          const duration=m.chapelDuel?windupSeconds('Sweep'):windupSeconds(attack);
          // Give each melee impact its own response window. A faster
          // strike can still land first if the heavy swing has time left.
          // Check before locking aim, so a waiting actor can lose range.
          if(!cast&&overlapsMelee(m,duration,this.mobs,defense))return;
          // A close ambush can reach windup without a pursuit step.
          m.turnToChase=false;
          // Committing the attack completes the turn, even if pursuit ends mid-swing.
          m.pivoting=false;
          if(m.chapelDuel){
            m.repeatMove=attack===m.lastMove;m.lastMove=attack;delete m.nextMove;
            delete m.chapelRollInArc;
          }
          m.casting=cast;m.attack=attack;
          m.outcome=null;m.strikeDistance=d;
          m.wind=m.duration=duration;
          m.aim=bearing(m,p);m.yaw=m.aim;this.fx.wind=m;return;
        }
        if(sight&&ranged&&!m.boss&&m.cd&&d<8){
          this.retreatStep(m,d,dt-movementDelay,5);return;
        }
        if(sight&&d<reach-.24){
          m.yaw=turnTowards(m.yaw,bearing(m,p),turnTime,7);return;
        }
        if(sight&&beast&&d>reach+.35&&d<7)flankAngle=this.packAngle(m);
        // Older saves can lack a sighting. Keep the search clock running
        // without following the player's unseen position through cover.
        dt-=movementDelay;
        if(dt<=0)return;
        goal=sight?p:m.last;
        if(!goal)return;
        velocity=m===this.chief?3.12:m.boss?1.76:/wolf|rat|hound|warg/i.test(m.key)?2.65:1.88;
        if(heavy&&!ranged&&sight&&m.cd&&m.outcome==='hit')velocity=2.54;
        if(this.goblinKing?.flee&&m.ix===this.goblinKing.ix&&m.key==='goblinBoss'){
          velocity=3.25;
          goal=this.escortWaypoint(m,goal);
        }
      }else{
        // Losing pursuit does not cancel a stagger or attack recovery.
        dt-=movementDelay;
        if(dt<=0)return;
        if(m.mode==='return'){
          // Rejoin a stable slot before following the moving patrol target.
          goal={x:m.sx,y:m.sy};
          const home=w.areas[m.ix];
          // Aim through the doorway before turning toward a flank, even in small rooms.
          // Re-evaluating the route on the way out can reverse every step.
          if(!m.crossedHall){
            if(dist(m,home)<=home.size*.53||dist(m,goal)<=2)m.crossedHall=true;
            else goal=returnWaypoint(w,m,home);
          }
        }else goal={x:m.sx+Math.sin(t*.68+m.phase)*.71,y:m.sy+Math.cos(t*.47+m.phase)*.87};
        velocity=m.mode==='return'?1.55:.44;
        if(dist(m,goal)<.1){m.mode='idle';return;}
      }
      let dir=bearing(m,goal);
      if(flankAngle&&w.free(m.x+Math.sin(dir+flankAngle)*.65,m.y-Math.cos(dir+flankAngle)*.65,.35))dir+=flankAngle;
      let vx=Math.sin(dir),vy=-Math.cos(dir);
      // When another attacker occupies the direct line, steer around
      // its near shoulder instead of continually pushing into its back.
      const dx=vx,dy=vy;
      let obstructed=false;
      for(const other of this.mobs){
        if(other===m||other.hp<=0)continue;
        const x=other.x-m.x,y=other.y-m.y;
        if(Math.abs(x)>1.85||Math.abs(y)>1.85)continue;
        const len=Math.hypot(x,y);
        const space=this.bodyRadius(m)+this.bodyRadius(other);
        if(len>space+.48)continue;
        if(len<.001){
          const turn=this.mobs.indexOf(m)<this.mobs.indexOf(other)?1:-1;
          vx=-dy*turn;vy=dx*turn;continue;
        }
        const repel=Math.max(0,space+.14-len)*1.7/len;
        vx-=x*repel;vy-=y*repel;
        const across=dx*y-dy*x;
        if((m.mode!=='chase'&&m.mode!=='return')||x*dx+y*dy<.1||Math.abs(across)>space)continue;
        if(obstructed)continue;
        let side=m.flank||(across>0?-1:1);
        // Pick an open shoulder before committing to a route between guards.
        if(m.mode==='return'&&m.flank===0&&this.blockedFlank(m,other,m.x-dy*side*.58,m.y+dx*side*.58))side=-side;
        // If both shoulders are blocked, swapping each frame traps a returning patrol in a pivot.
        if(!w.free(m.x-dy*side*.58,m.y+dx*side*.58,.35)&&
          (m.mode!=='return'||w.free(m.x+dy*side*.58,m.y-dx*side*.58,.35)))side=-side;
        obstructed=true;
        m.flank=side;
        const nudge=side*(1.68-.42*Math.abs(across)/space);
        vx-=dy*nudge;vy+=dx*nudge;
        // Project out the inward component near contact, leaving a tangent
        // the collision solver can follow instead of pinning on both axes.
        const inward=(vx*x+vy*y)/len;
        if(len<space+.1&&inward>0){
          vx-=x*(inward+.21)/len;vy-=y*(inward+.21)/len;
        }
      }
      if(!obstructed)m.flank=0;
      // Stop at the last sighting instead of crossing it and reversing every frame.
      const strideLength=goal===m.last?Math.min(velocity*dt,dist(m,goal)):velocity*dt;
      const k=strideLength/Math.max(1,Math.hypot(vx,vy));
      const x=m.x,y=m.y;
      let stepX=vx*k,stepY=vy*k;
      // A sight line can skim a square post while the pursuer's body cannot.
      // A last sighting can be just inside the edge after a sidestep.
      // Follow that side of the post without consulting the hidden player.
      if((goal===p||goal===m.last)&&!obstructed&&Math.min(Math.abs(vx),Math.abs(vy))<pillarApproach){
        for(const post of w.cell?.(x,y)?.posts||[]){
          const rx=x-post.x,ry=y-post.y,h=post.r+.35;
          const edge=goal===p?post.r:post.r*.5;
          if(Math.abs(rx+stepX)>=h||Math.abs(ry+stepY)>=h)continue;
          if(Math.abs(rx)>=h&&Math.abs(ry)>edge&&ry*(goal.y-post.y)>0){
            stepX=0;stepY=Math.sign(ry)*strideLength;
          }else if(Math.abs(ry)>=h&&Math.abs(rx)>edge&&rx*(goal.x-post.x)>0){
            stepY=0;stepX=Math.sign(rx)*strideLength;
          }
          break;
        }
      }
      // A narrow gap admits a sight line but not a pursuer. Follow the
      // outside tangent, using only the last sighting when the prop occludes Macar.
      if(!obstructed&&(goal===p||goal===m.last)){
        const room=w.cell?.(x,y);
        for(const prop of room?.props||[]){
          const nx=x-prop.x,ny=y-prop.y;
          if(!prop.r||(!nx&&!ny)||nx*vx+ny*vy>=0||nx*nx+ny*ny>(prop.r+.35+strideLength)**2)continue;
          for(const post of room.posts){
            const dx=prop.x-post.x,dy=prop.y-post.y;
            if(Math.min(Math.abs(dx),Math.abs(dy))>=post.r)continue;
            const gap=Math.max(Math.abs(dx),Math.abs(dy))-post.r-prop.r;
            if(gap<=0||gap>=.7)continue;
            const cross=dx*vy-dy*vx;
            if(Math.abs(cross)>Math.abs(dx*vx+dy*vy)){
              const turn=Math.sign(cross)*strideLength/Math.hypot(nx,ny);
              stepX=-ny*turn;stepY=nx*turn;
              break;
            }
          }
        }
      }
      this.slide(m,stepX,stepY,.35,true);
      if(m.mode==='return'&&m.x===x&&m.y===y&&!m.crossedHall){
        const room=w.cell(x,y);
        if(room?.exits?.includes(m.ix)){
          if(goal===w.areas[m.ix])returnDetours.set(m,{room});
          // A reload can leave a patrol partway around a stack without its waypoint.
          if(goal===room&&!obstructed){
            const home=w.areas[m.ix],axis=room.x===home.x?'y':'x';
            const route=cornerDetour(w,m,room,axis,Math.sign(home[axis]-room[axis]));
            if(route?.via)returnDetours.set(m,route);
          }
        }
      }
      const rate=m.mode==='chase'?7:4;
      // A surprised patrol plants for its first turn. Once underway,
      // leave combat sidesteps, knockback recovery and pursuit free.
      // Hits count lifetime attacks, including fights before returning home.
      const opening=m.turnToChase===true&&!(m===this.goblinKing&&m.flee);
      const pivot=m.mode==='idle'||m.mode==='return'||opening?plantForTurn(m,x,y,dt,rate):undefined;
      if(m.turnToChase&&(!opening||!m.pivoting))m.turnToChase=false;
      foeStride(m,x,y,dt,pivot,rate);
    }
    // Prioritize the earliest impact, including spells already in flight.
    // A bolt passing beside Macar should not mask a closer, imminent blow.
    incoming(onlySource=null){
      const p=this.p,gaze=this.eyeGaze;
      // A blink can end while a strike is winding up or a ray is in flight.
      // Only the dodge is certain to protect Macar past the next opening.
      const shield=this.suppressed?0:this.timers?.shield||0;
      const evade=this.timers?.evade||0;
      const blink=gaze&&!gaze.open?gaze.remaining:Infinity;
      let best=null;
      const consider=(from,seconds,span,velocity,flight,source=from,outsideSwing=false)=>{
        if(onlySource&&source!==onlySource)return;
        const spell=!!velocity;
        // An absorbed hit must not hide the next attack after protection ends.
        // Contact resolves before the Eye reopens on a tie. Shield and dodge
        // timers themselves must still last beyond the hit.
        // A connected Chapel sweep can still hit during a roll (see receive).
        const sweepContact=source.chapelDuel&&from.attack==='Sweep'&&!spell&&!outsideSwing;
        if((beforeExpiry(seconds,evade)&&!sweepContact)||
            (beforeExpiry(seconds,shield)&&!beforeExpiry(blink,seconds)))return;
        // A visible near miss is useful context, never a higher priority than a real impact.
        if(best&&!best.outsideSwing&&outsideSwing)return;
        const comparable=best&&!!best.outsideSwing===outsideSwing;
        const tied=comparable&&Math.abs(seconds-best.seconds)<=1e-9;
        if(comparable){
          const delta=seconds-best.seconds;
          // Keep the earliest impact and existing melee-over-spell priority.
          // Among simultaneous melee threats, a blow outside the guard arc
          // takes precedence over one Macar can block.
          if(delta>1e-9||tied&&(spell||!best.spell&&!best.guardable))return;
        }
        // Only trace cover when this impact could replace the warning.
        if(spell){
          if(!clearBoltPath(this.world,from,boltEndpoint(from,velocity,flight)))return;
          from=boltSource(p,velocity);
        }else if(!this.world.clear(from,p))return;
        const offset=angle(bearing(p,from)-p.yaw);
        const sector=(Math.round(offset/(Math.PI/4))+8)%8;
        const guardable=Math.abs(offset)<guardArc&&!(source.chapelDuel&&from.attack==='Slam');
        if(tied&&!spell&&!best.spell&&guardable)return;
        best={source,seconds,spell,sector,venom:venomous(source),guardable,attack:from.attack||'Strike',progress:clamp(1-seconds/span,0,1)};
        if(outsideSwing)best.outsideSwing=true;
      };
      for(const m of this.mobs){
        // A secondary warning queries one source. Skip unrelated geometry before tracing it.
        if(onlySource&&m!==onlySource)continue;
        if(!m.wind||m.hp<=0||m===this.emberLord&&this.quenched)continue;
        if(m.casting){
          const velocity=boltVelocity(m.aim),flight=boltContact(m,p,velocity);
          if(beforeExpiry(flight,boltLife))consider(m,m.wind+flight,2.8,velocity,flight);
        }else{
          const d=dist(m,p);
          if(inSwing(m,p,d))consider(m,m.wind,m.duration||.58);
          // Keep the marked commitment visible just outside contact range/arc.
          // Use the same clearance around the committed contact sector, not
          // a full circle around the enemy that would warn well behind it.
          // Heavy guard-breaking swings get additional forward approach context.
          // At sprint speed the original .75m margin is crossed in ~115ms.
          // Extend only the preview sector, not the real contact or defense window.
          else if(m.chapelDuel&&inSwing(m,p,d,.75,m.attack==='Slam'?.75:0))consider(m,m.wind,m.duration||.58,null,null,m,true);
        }
      }
      for(const b of this.shots){
        if(onlySource&&(b.owner||b)!==onlySource)continue;
        if(b.owner?.key==='emberLord'&&this.quenched)continue;
        const seconds=boltContact(b,p,b);
        if(beforeExpiry(seconds,b.life))consider(b,seconds,2.8,b,seconds,b.owner||b);
      }
      if(best?.spell)best.withinDodge=beforeExpiry(best.seconds,dodgeDuration);
      return best;
    }
    canLaunchBolt(m){
      return (m.boss&&m!==this.chief)||/shaman|mage|seer|elf|drow|priest|beholder|elemental/i.test(m.key);
    }
    campaignCaster(ix,key){
      const room=this.rooms[ix];
      return room&&(room.foes.includes(key)||room.action==='door'&&this.data.rubyGuardian.key===key);
    }
    fallenCaster(b,owners){
      const {fallen,ix,key,sx,sy,serial,life}=b;
      if(!Number.isSafeInteger(fallen)||fallen<0||!Number.isSafeInteger(ix)||
        !Number.isFinite(sx)||!Number.isFinite(sy)||typeof key!=='string')return;
      const body=this.floor.remains[fallen],stamp=body?.flight,room=this.rooms[ix];
      // Never grant a flight from the bolt alone. Match the original patrol
      // and the releases still airborne when this particular caster fell.
      if(!stamp||!room||body.key!==key||stamp.ix!==ix||stamp.sx!==sx||stamp.sy!==sy||
        this.world.cell(sx,sy)!==this.world.areas[ix]||
        !Number.isSafeInteger(stamp.hits)||!Array.isArray(stamp.releases)||stamp.releases.length>2||
        !stamp.releases.some(r=>r&&r.serial===serial&&r.life===life)||
        !this.campaignCaster(ix,key)||
        this.mobs.some(m=>m.ix===ix&&m.key===key&&m.sx===sx&&m.sy===sy))return;
      if(!owners.has(fallen)){
        // Derive damage and boss status from the campaign. This owner never
        // joins the living encounter, grants XP or acts again.
        const m=this.monster(key);
        // Compare the same model key as the settled pose without rewriting the save.
        if(typeof body.art!=='string'||m.art!==body.art.trim()||key==='orcChief')return;
        const blessed=this.s.n===4&&key.startsWith('orc')&&Number.isFinite(stamp.blessed)?
          clamp(stamp.blessed,0,root.L4.SHAMAN.bless.rounds):0;
        owners.set(fallen,{...m,hp:0,ix,sx,sy,hits:stamp.hits,blessed});
      }
      return owners.get(fallen);
    }
    restoreBolts(combat){
      const saved=combat.bolts;
      delete combat.bolts;
      if(!Array.isArray(saved)||saved.length>(this.mobs.length+this.floor.remains.length)*2)return;
      const owners=new Map();
      for(const b of saved){
        if(!b)continue;
        const {x,y,z,vx,vy,life,ix,key,sx,sy,serial}=b;
        if(![x,y,z,vx,vy,life].every(Number.isFinite)||life<=0||life>boltLife||
          Math.abs(Math.hypot(vx,vy)-boltSpeed)>1e-8||!this.world.free(x,y,.02)||
          Math.abs(z-this.world.floorAt(x,y))>10)continue;
        // Before cleanup the original caster still owns the release. Only
        // a campaign caster can hand it off to a newly recorded body.
        const owner=b.fallen==null?this.mobs.find(m=>m.ix===ix&&m.key===key&&m.sx===sx&&m.sy===sy&&
          (m.hp>0||key!=='orcChief'&&this.campaignCaster(ix,key)&&m.art===root.Chambers.art[key])):
          this.fallenCaster(b,owners);
        if(!owner||!this.canLaunchBolt(owner)||!Number.isSafeInteger(serial)||serial<1||serial>owner.hits||serial<owner.hits-1||
          this.shots.some(shot=>shot.ix===ix&&shot.key===key&&shot.sx===sx&&shot.sy===sy&&
            (shot.owner!==owner||shot.serial===serial)))continue;
        // Reject paths that could only have reached this position through cover.
        const origin=boltEndpoint(b,b,life-boltLife);
        if(!this.world.free(origin.x,origin.y,.02)||!this.world.clear(origin,b))continue;
        const shot=flyingBolt(owner,{x,y,z,vx,vy,life},serial);
        if(b.fallen!=null)shot.fallen=b.fallen;
        this.shots.push(shot);
      }
      if(this.shots.length)combat.bolts=this.shots;
    }
    launch(m,firstStep){
      this.shots.push(flyingBolt(m,{x:m.x,y:m.y,z:this.world.floorAt(m.x,m.y)+m.size*.61,
        ...boltVelocity(m.aim),life:boltLife,firstStep},m.hits+1));
    }
    projectiles(dt,defense=this.timers,before=Infinity){
      if(!this.shots.length||this.s.dead||this.s.won)return;
      // Plan without moving any bolt. A lethal impact freezes all remaining shots.
      const impacts=[],moves=before===Infinity?new Map():null;
      for(const b of this.shots){
        if(b.life<=0)continue;
        // A new bolt only travels for the part of this tick after release.
        const flight=b.firstStep??dt;
        const contact=strideContact(b,this.p,dt,flight,defense);
        const hit=contact<=flight&&beforeExpiry(contact,b.life);
        const at=dt-flight+contact;
        // Before a melee contact, resolve only strictly earlier hits. Leave
        // ties to melee and advance surviving bolts once at the end of the tick.
        if(!moves&&(!hit||before-at<=1e-9))continue;
        const elapsed=hit?contact:Math.min(flight,b.life);
        const end=boltEndpoint(b,b,elapsed);
        // Cover beyond a valid impact must not swallow the hit.
        if(!clearBoltPath(this.world,b,end))continue;
        if(hit)impacts.push({b,at});
        else if(beforeExpiry(elapsed,b.life))moves.set(b,{end,elapsed});
      }
      // Include release delays in the impact order. Keep launch order on ties.
      impacts.sort((a,b)=>a.at-b.at);
      let resolved=0;
      for(const {b,at} of impacts){
        // Water and gaze protection depend on position at impact.
        const player=this.eyeGaze?.open||b.owner.key==='emberLord'?
          stridePoint(defense,this.p,dt,at):this.p;
        this.receive(b.owner,true,boltSource(this.p,b),at,defense,player);
        resolved++;
        if(this.s.dead||this.s.won)break;
      }
      if(!moves||this.s.dead||this.s.won){
        if(resolved){
          const spent=new Set(impacts.slice(0,resolved).map(hit=>hit.b));
          this.shots=this.shots.filter(shot=>!spent.has(shot));
        }
        return;
      }
      this.shots=Array.from(moves.keys());
      for(const [b,{end,elapsed}] of moves){
        b.firstStep=undefined;
        b.x=end.x;b.y=end.y;b.life-=elapsed;
        b.z+=(this.eyeZ-.2-b.z)*Math.min(1,elapsed*2.2);
      }
    }
    cleanup(){
      this.pendingDefeat=false;
      const dead=this.mobs.filter(m=>m.hp<=0);
      if(dead.length){
        for(const m of dead){
          if(this.locked===m)this.locked=null;
          const body={key:m.key,art:m.art,x:m.x,y:m.y,size:m.size,yaw:m.yaw??bearing(m,this.p),
            fallDir:bearing(this.p,m),flash:0};
          for(const b of this.shots)if(b.owner===m)b.fallen=this.floor.remains.length;
          this.floor.remains.push(body);
          this.corpses.push({...body,fallenAt:this.time});
        }
        this.reward(dead);
        this.mobs=this.mobs.filter(m=>m.hp>0);
        if(this.emberLord&&this.emberLord.hp<=0){
          delete this.emberLord.flare;delete this.fx.flareCast;this.emberLord=null;
        }
        if(this.goblinKing&&this.goblinKing.hp<=0){delete this.goblinKing.flee;this.goblinKing=null;}
        if(this.chiefRally&&(this.chief.hp<=0||this.shaman.hp<=0))this.breakRally();
        if(this.chief&&this.chief.hp<=0)this.chief=null;
        if(this.shaman&&this.shaman.hp<=0)this.shaman=null;
        if(this.tyrant&&this.tyrant.hp<=0)this.tyrant=null;
        if(this.dragon&&this.dragon.hp<=0)this.dragon=null;
        if(this.galleryStrike&&!this.galleryPairAlive)delete this.floor.galleryStrike;
        for(const m of dead){
          const f=this.floor,ix=m.ix,group=f.foes[ix];
          f.foes[ix]=group.filter(e=>e.hp>0);
          // The ruby encounter owns its lever independently of ordinary room clears.
          if(f.foes[ix].length||(m.guard?f.guard:f.cleared.includes(ix)))continue;
          if(m.guard)f.guard=true;else f.cleared.push(ix);
          if(this.s.n===10&&f.boss&&this.rooms[ix].action==='ritual')this.xp(Math.max(0,this.data.pacing.cumulativeXp-this.s.xp));
          this.s.bag.rations+=this.roll(3)===1?1:0;
          this.fx.victory=true;
          this.say(m.guard?'The ruby goes dark. The lever is free.':this.rooms[ix].name+' cleared · +'+group.reduce((n,e)=>n+e.xp,0)+' XP');
        }
        this.refresh();
      }
      if(this.s.combat){
        // Keep the release record only while the flight exists. A later
        // checkpoint must not be able to replay a spent bolt.
        for(const b of this.s.combat.bolts||[])if(b.fallen!=null)delete this.floor.remains[b.fallen].flight;
        for(const b of this.shots)if(b.fallen!=null){
          const {ix,sx,sy,hits,blessed}=b.owner;
          const stamp=this.floor.remains[b.fallen].flight??={ix,sx,sy,hits,blessed,releases:[]};
          stamp.releases.push({serial:b.serial,life:b.life});
        }
        if(this.shots.length)this.s.combat.bolts=this.shots;
        else if(this.s.combat.bolts)delete this.s.combat.bolts;
      }
      if(this.s.combat&&!this.shots.length&&!this.mobs.some(m=>m.mode==='chase')){
        this.s.combat=null;
        this.recordShield();
        if(!dead.length)this.message='You slipped out of sight.';
      }
    }
    // Resolve the ward per victim before applying damage, so hitting a
    // nearby wight with an area rune cannot bypass the King's defence.
    runeDamage(foe,base){
      if(this.suspended(foe))return 0;
      const damage=base+2*this.s.talents.lore;
      if(foe.key!=='king'||this.s.n!==10)return damage;
      const guarded=foe.runeGuard>0;
      foe.runeGuard=runeGuardDuration;
      if(!guarded)return damage;
      this.fx.runeGuard=true;
      return Math.ceil(damage/2);
    }
    ambushable(m){
      return !this.s.combat&&!this.floor.awake[m.ix]&&m.mode==='idle'&&!m.guard&&!m.boss&&!this.world.areas[m.ix]?.boss;
    }
    get ambushTarget(){
      const t=this.timers;
      if(!this.sneak||this.s.dead||this.s.won||t.swing||t.evade||t.stun||this.p.stamina<strikeCost)return null;
      const m=this.maulTarget;
      return m&&this.ambushable(m)?m:null;
    }
    get needsHealing(){return this.s.party.some(p=>p.up&&p.hp<p.max);}
    get strikeDelay(){return guardDelay(this.timers);}
    get staminaRate(){return 20+4*this.s.talents.vigor;}
    get heldStrikeDelay(){
      const missing=strikeCost-this.p.stamina;
      if(missing<=0)return this.strikeDelay;
      return Math.max(this.strikeDelay,this.timers.regen+missing/this.staminaRate);
    }
    strike(rune,freshPress=true){
      const s=this.s,t=this.timers,cast=rune!=null;
      if(s.dead||s.won)return;
      const wait=this.strikeDelay;
      if(wait){
        if(cast)this.message='Wait '+(Math.ceil(wait*10)/10).toFixed(1)+' s before casting.';
        return;
      }
      if(cast&&(!s.focus||!s.party[rune]?.up||s.party[rune].hp<=0)){
        this.message='Land a strike or guard to recharge your runes.';return;
      }
      if(rune===4&&!this.needsHealing){
        this.message='Company at full health · No rune spent';return;
      }
      const ambush=cast?null:this.ambushTarget;
      const support=rune===3||rune===4;
      const m=support?null:cast?this.runeTarget():ambush||this.maulTarget;
      if(m&&!support&&this.suspended(m)){this.message='Wait for the Matron to land.';return;}
      // Alert the eye before spending focus, including an opening ranged shot.
      if(cast&&this.tyrant){
        if(!support&&m?.ix===this.tyrant.ix&&this.tyrant.mode!=='chase')this.alert(m.ix);
        if(this.suppressed){
          this.fx.suppressed=true;
          this.message='Gaze blocked the spell · No rune spent';
          return;
        }
      }
      if(cast&&!m&&!support){
        this.message=this.locked?.hp>0&&dist(this.p,this.locked)<=this.runeReach?
          'Tracking · Wait to cast':'Aim at an enemy within '+this.runeReach+' metres.';
        return;
      }
      if(!cast&&!this.spend(strikeCost)){
        this.message='Strike requires '+strikeCost+' stamina.'+(this.guarding?' Release Block to recover.':'');
        return;
      }
      this.interruptedDig=t.dig;
      this.interruptedOre=!!(t.dig&&t.ore);
      if(t.ore>.55)t.ore=0;
      t.dig=0; // A committed attack supersedes any remaining excavation strokes.
      t.swing=cast ? maulTiming.cast:maulTiming.duration;this.guarding=false;
      this.swingKind=cast?'rune':'maul';
      if(cast)s.castSeconds=t.swing;
      if(!cast){
        // Commit one target and direction at windup; never retarget mid-swing.
        this.pendingStrike={target:m,world:this.world,yaw:this.p.yaw,pitch:this.p.pitch,
          surprise:!!ambush,remaining:maulTiming.contact};
        if(m?.chapelDuel)this.pendingStrike.chapelCounter=freshPress&&m.counterWindow>0;
        if(m)this.alert(m.ix);
        else{
          const distant=this.aim(this.runeReach);
          if(!distant)return;
          // A crossing foe can enter free aim while Rune still requires the lock.
          const tracking=this.locked?.hp>0&&this.locked!==distant;
          this.message=tracking&&dist(this.p,this.locked)>this.runeReach?
            'Move closer to the tracked foe.':
            this.suspended(tracking?this.locked:distant)?'Wait for the Matron to land.':
            !s.focus?'Move closer · Hit or block to restore a rune.':
            this.suppressed?'Move closer or wait for the Eye to blink.':
            tracking?'Tracking · Wait to cast':'Move closer or cast a rune.';
        }
        return;
      }
      this.fx.swing=true;
      // Damage, interrupts and recoil all use the same committed targets.
      if(m)this.alert(m.ix);
      const victims=support?[]:rune===1?[m]:this.runeTargets(m);
      if(victims.some(foe=>foe.chapelDuel)){
        this.message='Skeleton wards the rune · Counter with the maul';
        return;
      }
      const before=victims.map(foe=>foe.hp);
      if(!this.power(rune,victims))return;
      t.spell=.62;this.bolt=support?null:{x:m.x,y:m.y,z:this.world.floorAt(m.x,m.y)+m.size*.53};
      if(rune===3){
        t.shield=shieldDuration;
        this.recordShield();
      }
      if(!support){
        if(this.fx.runeGuard)this.message+=' · Rune damage to King halved';
        for(const foe of victims){
          if(this.suspended(foe))continue;
          this.alert(foe.ix);foe.flash=.24;
          if(foe===this.shaman&&this.chiefRally&&(foe===m||rune===2))this.breakRally();
          if(rune===2){
            foe.wind=0;foe.cd=2.8;
            delete foe.skeletonGuard;
            if(foe===this.dragon&&foe.breath){
              delete foe.breath;delete this.fx.breathCast;
              foe.breathCooldown=breathInterval;
            }
          }
        }
      }
      if(m&&!support)s.combat.round++;
      const assist=m&&!support?this.crownAssist(m):null;
      victims.forEach((foe,i)=>{
        if(foe.hp<before[i])this.recoil(foe,this.p,before[i]-Math.max(0,foe.hp));
      });
      this.finishStrike(assist);
    }
    finishStrike(assist){
      this.cleanup();
      // A room-clear notice replaces the initial hit or miss.
      if(assist)this.message+=' · '+assist;
    }
    crownAssist(target){
      if(this.s.flags.crownChoice!=='wear')return;
      const dealt=Math.min(2,target.hp);
      target.hp-=2;
      if(dealt>0){
        const caption='Crown thrall · '+dealt+' damage';
        this.note(caption+' · '+target.name);
        return caption;
      }
    }
    meleeStep(dt,wardAtStart=this.pendingStrike?.target?.runeGuard){
      const attack=this.pendingStrike;
      if(!attack)return;
      if(this.s.dead||this.s.won||attack.world!==this.world||this.timers.stun){
        this.pendingStrike=null;return;
      }
      const contact=attack.remaining;
      attack.remaining-=dt;
      if(attack.remaining>1e-9)return;
      this.pendingStrike=null; // Consume before effects/cleanup: exactly one impact.
      if(this.timers.swing>0)this.s.maulRecovery=this.timers.swing;
      this.fx.swing=true;
      const m=attack.target,p=this.p,s=this.s;
      if(!m||m.hp<=0||this.suspended(m)||!this.mobs.includes(m))return;
      const direction=bearing(p,m),d=dist(p,m);
      const side=Math.abs(angle(direction-attack.yaw)),facing=Math.abs(angle(direction-p.yaw));
      const h=this.world.floorAt(m.x,m.y);
      const look=clamp(attack.pitch,Math.atan2(h-this.eyeZ,d),Math.atan2(h+m.size-this.eyeZ,d));
      const viewLook=clamp(p.pitch,Math.atan2(h-this.eyeZ,d),Math.atan2(h+m.size-this.eyeZ,d));
      const cone=maulArc+Math.atan2(.36,d);
      if(d>maulReach||side>=cone||facing>=cone||Math.abs(attack.pitch-look)>=.36||Math.abs(p.pitch-viewLook)>=.36||!this.world.clear(p,m)){
        this.message='The maul finds only air.';return;
      }
      if(m.chapelDuel){
        if(s.combat)s.combat.round++;
        if(!attack.chapelCounter||!beforeExpiry(contact,m.counterWindow)){
          this.message='Skeleton guards · Read the blade';
          this.fx.guardDeflection={target:m,message:this.message};
          return;
        }
        // A well-aimed, earned counter ends the trial without a second
        // random accuracy check. Use normal recoil, XP and room cleanup.
        const damage=m.hp;
        m.hp=0;m.counterWindow=0;m.stagger=0;
        this.s.chapelDuelCleared=true;
        this.fx.maulPan=Math.sin(direction-p.yaw);
        this.message='Riposte · '+damage+' damage';
        this.note(this.message);
        this.recoil(m,p,damage);
        this.finishStrike(null);
        return;
      }
      // A wounded Chapel skeleton guards its front through the sweep windup.
      // Flanks, surprise and earned counters bypass this defense.
      const frontal=m.key==='fangedSkeleton'&&Math.abs(angle(bearing(m,p)-m.yaw))<Math.PI/3;
      const riposte=beforeExpiry(contact,m.stagger);
      const recovering=beforeExpiry(contact,m.recovery);
      if(frontal&&m.skeletonGuard===true&&m.mode==='chase'&&!recovering&&!attack.surprise&&!riposte&&
        (!m.wind||beforeExpiry(contact,m.wind))){
        this.message='Skeleton guards · Wait for its sweep, then counter';
        this.fx.guardDeflection={target:m,message:this.message};
        if(s.combat)s.combat.round++;
        return;
      }
      const hp=m.hp,dealt=this.blow(0,m,false);
      if(dealt){
        this.fx.maulPan=Math.sin(direction-p.yaw);
        m.flash=.21;
        if(m===this.shaman&&this.chiefRally)this.breakRally();
        // Enemy timers still reflect the start of the step at maul contact.
        if(beforeExpiry(contact,m.stagger)){m.stagger=0;m.hp-=dealt;this.message='Riposte · '+(dealt*2)+' damage';}
        else if(attack.surprise){m.hp-=dealt;this.message='Ambush · '+(dealt*2)+' damage';}
        if(beforeExpiry(contact,wardAtStart)){
          m.runeGuard=0;
          this.message+=' · Ward broken';
        }
        s.focus=Math.min(3,s.focus+1);
        if(frontal&&!attack.surprise&&!riposte&&m.hp>0&&!recovering){
          m.skeletonGuard=true;
          this.message+=' · Skeleton raises its guard';
        }
      }
      if(s.combat)s.combat.round++;
      const assist=this.crownAssist(m);
      if(m.hp<hp)this.recoil(m,p,hp-Math.max(0,m.hp));
      this.finishStrike(assist);
    }
    enemyStep(m,dt,defense){
      if(this.shots.length&&!m.casting&&windDue(m.wind,dt)){
        this.projectiles(dt,defense,m.wind);
        if(this.s.dead||this.s.won)return;
      }
      this.think(m,dt,defense);
    }
    tick(dt,input={}){
      if(this.s.dead||this.s.won){this.pendingStrike=null;return;}
      // Invalid elapsed time must not advance combat, movement or timers.
      // Zero remains valid for input-only ticks.
      if(!Number.isFinite(dt)||dt<0)return;
      // Treat a missing input sample as neutral controls.
      if(input==null)input={};
      // Combined keyboard and movement-stick samples can reach ±2.
      // Reject larger finite values too; they can overflow movement or
      // turn Macar abruptly. Keep valid axes and buttons unchanged.
      if(!validControlAxis(input.side??0)||!validControlAxis(input.forward??0)||
        !validControlAxis(input.turn??0)||!validControlAxis(input.tilt??0)){
        input={...input,side:validControlAxis(input.side)?input.side:0,
          forward:validControlAxis(input.forward)?input.forward:0,
          turn:validControlAxis(input.turn)?input.turn:0,tilt:validControlAxis(input.tilt)?input.tilt:0};
      }
      this.fx={};this.message='';
      // Resolve movement and earlier contacts up to the next field transition.
      // Share feedback across both intervals and sample attack only once.
      const impact=this.pendingAreaAttack?.remaining||this.chiefRally?.remaining;
      // A held attack starts its next windup at recovery, even between frames.
      this.freshStrike=!!input.attack&&!this.holdingStrike;
      this.holdingStrike=!!input.attack;
      const ready=input.attack&&!input.block?this.heldStrikeDelay:0;
      const attackAt=ready>0&&beforeExpiry(ready,dt)?ready:dt;
      const fieldAt=impact>0&&beforeExpiry(impact,dt)?impact:dt;
      const first=Math.min(attackAt,fieldAt),last=Math.max(attackAt,fieldAt);
      this.stepToContact(first,input,first===attackAt);
      if(first===dt||this.s.dead||this.s.won)return;
      if(last>first){
        this.stepToContact(last-first,input,last===attackAt);
        if(this.s.dead||this.s.won)return;
      }
      if(last<dt)this.stepToContact(dt-last,input,false);
    }
    waitingForGuard(input){
      const stamina=this.p.stamina;
      return !!input.block&&stamina<1&&(this.refillingGuard||stamina===0);
    }
    stepToContact(dt,input,allowAttack){
      // Snapshot deadlines before advancing. Movement after an impact cannot
      // change reach or guard angle, and a cancelled attack cannot stall time.
      let contacts;
      // Resume an exhausted sprint at the first stamina mark, even mid-frame.
      if(this.winded&&input.run&&input.forward>0&&!input.sneak&&!input.block&&this.p.stamina<strikeCost){
        const restart=this.timers.regen+(strikeCost-this.p.stamina)/this.staminaRate;
        if(beforeExpiry(restart,dt))contacts=[restart];
      }
      // Poison resolves before other actions in advanceStep. Even at rest,
      // split out earlier contacts so a later dose cannot cancel them.
      const dose=nextDose(this.timers.poison);
      const doseDue=!beforeExpiry(dt,dose);
      if(doseDue||input.forward||input.side||input.turn||input.tilt||this.timers.evade||this.locked){
        const strike=this.pendingStrike;
        if(strike?.target&&strike.remaining>0&&beforeExpiry(strike.remaining,dt))(contacts??=[]).push(strike.remaining);
        if(this.s.combat||this.timers.evade)for(const foe of this.mobs){
          // Release a spell before a pending dose so its flight can reach Macar first.
          if(foe.wind>0&&beforeExpiry(foe.wind,dt)&&foe.mode==='chase'&&!this.suspended(foe)&&
              (!foe.casting||(doseDue&&beforeExpiry(foe.wind,dose))))
            (contacts??=[]).push(foe.wind);
        }
      }
      // Resolve committed companion actions at contact. A prayer can prevent
      // a lethal hit and a bash can open a riposte before the maul lands.
      // Enemies still win ties. A discarded attack must not advance other foes.
      if(this.s.combat)for(const a of this.company){
        if(!a.ally||!(a.wind>0)||!beforeExpiry(a.wind,dt))continue;
        const m=a.enemy;
        // Talpor heals the party even if the selected enemy has fallen.
        if(!a.restore&&(!(m?.hp>0)||m.mode!=='chase'||!this.mobs.includes(m)||this.suspended(m)))continue;
        // All participants draw from the same dice, even on different
        // targets. Preserve chronological rolls before later hits or poison.
        (contacts??=[]).push(a.wind);
      }
      // Split at the first visible stamina point so Block stops regeneration
      // at the same instant across frame rates.
      if(this.waitingForGuard(input)){
        const ready=this.timers.regen+(1-this.p.stamina)/this.staminaRate;
        if(beforeExpiry(ready,dt))(contacts??=[]).push(ready);
      }
      // Stop the movement path at the dose. A later step must not change
      // whether a flying spell arrived before poison.
      if(this.shots.length&&beforeExpiry(dose,dt))(contacts??=[]).push(dose);
      let elapsed=0;
      if(contacts){
        if(contacts.length>1)contacts.sort((a,b)=>a-b);
        for(const contact of contacts){
          if(contact<=elapsed)continue;
          this.advanceStep(contact-elapsed,input,false);
          if(this.s.dead||this.s.won)return;
          elapsed=contact;
        }
      }
      this.advanceStep(dt-elapsed,input,allowAttack);
    }
    applyPoisonDose(){
      this.fx.poisonDamage=2;
      this.wound(0,this.fx.poisonDamage);
    }
    advanceStep(dt,input,allowAttack){
      const gallery=this.s.n===5&&(this.galleryStrike||this.galleryImpact);
      const flare=this.emberFlare||this.flareImpact;
      const rally=this.chiefRally;
      const gaze=this.eyeGaze;
      const breath=this.s.n===9&&(this.dragonBreath||this.dragonImpact);
      this.time+=dt;
      const dashDt=Math.min(dt,this.timers.evade);
      const stunDt=Math.min(dt,this.timers.stun);
      const t=this.timers,oldPoison=Math.ceil(t.poison/2),heldParry=this.guarding?t.parry:null;
      const dose=nextDose(t.poison);
      // A hit may land before a defense expires in the same tick.
      const defense={dt,evade:t.evade,shield:t.shield,parry:heldParry,guardFrom:guardDelay(t)};
      // Only the part of this step after the swing can show a queued scoop.
      const scoopDt=Math.max(0,dt-t.swing);
      const recoveryDelay=t.regen;
      // Clear roundoff before action checks, HUD countdowns and save writes.
      for(const k in t){
        const elapsed=k==='dig'||(k==='ore'&&t.ore>.55)?scoopDt:dt;
        t[k]=beforeExpiry(elapsed,t[k])?t[k]-elapsed:0;
      }
      if(this.swingKind==='rune'&&t.swing>0)this.s.castSeconds=t.swing;
      else if(this.s.castSeconds!==undefined)delete this.s.castSeconds;
      if(this.s.maulRecovery!==undefined){
        if(t.swing>0)this.s.maulRecovery=t.swing;
        else delete this.s.maulRecovery;
      }
      if(t.stun>0)this.s.stunSeconds=t.stun;
      else if(this.s.stunSeconds!==undefined)delete this.s.stunSeconds;
      if(t.brew>0)this.s.brewSeconds=t.brew;
      else if(this.s.brewSeconds!==undefined)delete this.s.brewSeconds;
      if(this.p.dodgeState){
        if(t.evade>0)this.p.dodgeState.remaining=t.evade;
        else delete this.p.dodgeState;
      }
      this.recordShield();
      // Roundoff must not defer a dose to the next frame or save a
      // fractional remainder after the final tick.
      if(t.poison>0){
        const boundary=(oldPoison-1)*2;
        if(t.poison>boundary&&!beforeExpiry(boundary,t.poison))t.poison=boundary;
      }
      if(t.poison>0)this.s.poisonSeconds=t.poison;
      else if(this.s.poisonSeconds!==undefined)delete this.s.poisonSeconds;
      const doseDue=Math.ceil(t.poison/2)<oldPoison;
      // Keep the immediate stop on lethal poison for distant bolts. Even
      // a head-on dodge can close at most 10 m/s plus the spell's speed.
      const checkBolts=doseDue&&this.shots.some(b=>b.life>0&&
        dist(b,this.p)<=boltRadius+(10+Math.hypot(b.vx,b.vy))*dose);
      if(doseDue&&!checkBolts)this.applyPoisonDose();
      if(this.s.dead||this.s.won)return;
      defense.startYaw=this.p.yaw;
      defense.turnRate=(input.turn||0)*turnSpeed;
      this.face(defense.turnRate*dt,(input.tilt||0)*dt*1.3);
      const startX=this.p.x,startY=this.p.y;
      // A dodge can end between frames. Even with no movement input, the
      // bolt path needs the instant Macar stopped, not an averaged velocity.
      const splitDash=dashDt>0&&beforeExpiry(dashDt,dt);
      const resumeStride=splitDash&&(input.forward||input.side);
      if(resumeStride)this.walk(dashDt,input,dashDt);
      else this.walk(dt,input,dashDt,stunDt,defense.guardFrom);
      if(splitDash){
        defense.corner={x:this.p.x,y:this.p.y};defense.split=dashDt;
        if(resumeStride&&!this.s.dead&&!this.s.won)this.walk(dt-dashDt,input,0,Math.max(0,stunDt-dashDt),defense.guardFrom-dashDt);
      }
      if(this.clearingRock!=null&&!this.s.dead)this.clearBoulders(dt);
      if(defense.corner||startX!==this.p.x||startY!==this.p.y){defense.x=startX;defense.y=startY;}
      // Lower the maul during recovery. Raise it only for the portion of
      // this step when Block is available, even across a split dodge.
      const lowered=this.guarding?Math.min(dt,defense.guardFrom):dt;
      this.guardPose=Math.min(1,Math.max(0,this.guardPose-lowered/.12)+(dt-lowered)/.12);
      if(this.s.dead||this.s.won)return;
      if(t.regen>0)this.s.regenSeconds=t.regen;
      else if(this.s.regenSeconds!==undefined)delete this.s.regenSeconds;
      // Movement may have spent stamina and restarted the delay.
      // Recovery ends when a queued guard rises, even partway through a frame.
      const recoveryDt=Math.max(0,lowered-recoveryDelay);
      if(recoveryDt&&!t.regen){
        const rate=this.staminaRate;
        this.p.stamina=Math.min(100,staminaBalance(this.p.stamina+recoveryDt*rate));
      }
      if(input.turn||input.tilt)this.locked=null;
      this.track(dt,defense);
      // A queued guard only starts when the swing, stun or dodge ends.
      if(heldParry===null&&this.guarding){
        defense.parry=defense.guardFrom+t.parry;
        t.parry=Math.max(0,defense.parry-dt);
      }
      if(checkBolts){
        // Use the actual stride and guard angle. Poison wins ties and
        // surviving shots advance just once in the normal projectile pass.
        this.projectiles(dt,defense,dose);
        if(this.s.dead||this.s.won)return;
        // An earlier drow hit can replace the old poison with a fresh
        // four-second timer. Match a hit resolved on the preceding frame.
        if(t.poison<=2)this.applyPoisonDose();
        if(this.s.dead||this.s.won)return;
      }
      // Resolve earlier blows and releases before the maul removes its
      // target. Macar still wins exact ties. Only advance each hunter once.
      const contact=this.pendingStrike?.remaining;
      // A King who swings first advances his timers before meleeStep.
      // Compare contact and ward expiry from the same instant.
      const wardAtStart=this.pendingStrike?.target?.runeGuard;
      let early;
      if(contact<=dt+1e-9){
        early=this.mobs.filter(m=>m.wind>0&&beforeExpiry(m.wind,contact)).sort((a,b)=>a.wind-b.wind);
        for(const m of early){
          this.enemyStep(m,dt,defense);
          if(this.s.dead||this.s.won)return;
        }
        if(this.shots.length)this.projectiles(dt,defense,contact);
        if(this.s.dead||this.s.won)return;
      }
      this.meleeStep(dt,wardAtStart);
      if(allowAttack&&input.attack&&!this.guarding&&!t.swing&&this.p.stamina>=strikeCost)this.strike(undefined,this.freshStrike);
      defense.enemyOrder=attackOrder(this.mobs,dt);
      for(const m of defense.enemyOrder){
        if(early?.includes(m))continue;
        this.enemyStep(m,dt,defense);
        if(this.s.dead||this.s.won)return;
      }
      this.projectiles(dt,defense);
      if(this.s.dead||this.s.won)return;
      // A finishing hit can end combat partway through this frame.
      // Present the contact pose before peaceful movement consumes recovery.
      if(this.s.combat||!this.fx.kin)this.scoutStep(dt);
      this.kinStep(dt);
      const arrival=this.s.combat?.kinArrival;
      if(arrival){
        for(let i=1;i<arrival.length;i++)arrival[i]=countdown(arrival[i],dt);
        if(!arrival.some(Boolean))delete this.s.combat.kinArrival;
      }
      this.revivalStep();
      if(this.s.combat||this.pendingDefeat)this.cleanup();
      // A kill through this instant cancels the mark. A new cast made
      // during this interval must still receive its full warning time.
      if(flare)this.flareStep(dt,defense);
      if(gallery)this.galleryStep(dt,defense);
      if(breath)this.breathStep(dt,defense);
      if(gaze)this.gazeStep(dt,gaze);
      if(this.s.n===4)this.rallyStep(dt,rally);
    }
    finishCamp(){
      // Nothing started before rest should move Macar or land a hit at dawn.
      for(const key in this.timers)this.timers[key]=0;
      for(const key of ['peacefulShieldSeconds','poisonSeconds','brewSeconds','castSeconds','maulRecovery','regenSeconds','stunSeconds'])delete this.s[key];
      this.p.stamina=100;
      delete this.p.dodgeState;
      this.dash={x:0,y:0};
      this.pendingStrike=null;
      this.swingKind=null;
      this.interruptedDig=0;this.interruptedOre=false;
      this.guarding=false;
      this.guardPose=0;
      this.bolt=null;
    }
    command(cmd,arg){
      const s=this.s;
      this.fx={};this.message='';
      if(s.won||s.dead)return;
      switch(cmd){
        case 'scout':this.chooseScout(arg);break;
        case 'rally':this.rally();break;
        case 'lock':this.toggleLock();break;
        case 'train':this.train(arg);break;
        case 'use':this.interact();break;
        case 'attack':this.strike();break;
        case 'power':this.strike(+arg);break;
        case 'dodge':this.dodge(arg?.side,arg?.forward);break;
        case 'check':this.tryApproach();break;
        case 'bait':this.baitPack(arg);break;
        case 'pin': {
          // Use the same numeric room identity as guidance and restored pins.
          const ix=typeof arg==='string'&&/^\d+$/.test(arg)?Number(arg):arg;
          if(!Number.isInteger(ix)||!this.world.areas[ix])break;
          if(ix===s.ix||this.floor.pin===ix)delete this.floor.pin;
          else this.floor.pin=ix;
          this.guidance();break;
        }
        case 'potion':case 'ale':
          if(this.timers.brew)this.message='Wait '+(Math.ceil(this.timers.brew*10)/10).toFixed(1)+' s before drinking again.';
          else if(this.drink(cmd))this.timers.brew=s.brewSeconds=drinkDelay;
          break;
        case 'search':this.search();break;
        case 'camp':case 'craft':case 'crown':case 'trade':case 'equip':case 'travel':
          if(s.combat)break;
          if(cmd==='trade'&&this.interactionGuarded('noz'))break;
          super.act(cmd,arg);
          if(cmd==='camp')this.finishCamp();
          this.refresh();this.scoutStep(0);break;
      }
    }
  }
  const api={Expedition,southBrace,forkAnchor,useAngle,roomRoute,strikeCost,dodgeCost,axes,gap,stride,offset,dist,angle,bearing,clamp,turnTowards,locomotion};
  if(typeof module==='object')module.exports=api;else root.MacarWorld=api;
})(globalThis);
