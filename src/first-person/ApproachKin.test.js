'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
for(const coarse of [false,true]){
  test('Aiming beyond reach names the fallen brother without offering a different revival, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    const start={...g.p};
    for(const name of ['Pordum','Fendur','Orbo','Talpor']){
      const body=g.items.find(item=>item.dormant&&item.label.includes(name));
      Object.assign(g.p,start);
      const yaw=Math.atan2(body.x-g.p.x,g.p.y-body.y);
      Object.assign(g.p,{yaw,x:body.x-4*Math.sin(yaw),y:body.y+4*Math.cos(yaw)});
      frame(80);
      assert.equal(g.nearby(),null);
      assert.match(elements.hint.innerHTML,/class="kin-approach"/);
      assert.match(elements.hint.innerHTML,new RegExp('Move closer to '+name));
      assert.doesNotMatch(elements.prompt.innerHTML,/Awaken/);
      g.command('use');
      assert.equal(g.allies,0);
      Object.assign(g.p,{x:body.x-2.5*Math.sin(yaw),y:body.y+2.5*Math.cos(yaw)});
      frame(80);
      assert.match(elements.prompt.innerHTML,/class="interact awaken"/);
      assert.match(elements.prompt.innerHTML,new RegExp('Awaken '+name));
      assert.doesNotMatch(elements.hint.innerHTML,/Move closer|kin-approach/);
    }
    Object.assign(g.p,start,{yaw:Math.PI});
    frame(80);
    assert.equal(elements.hint.innerHTML,'Move closer to knock on the beam');
    assert.doesNotMatch(elements.prompt.innerHTML,/Awaken/);
    g.p.yaw+=.3;
    frame(80);
    assert.doesNotMatch(elements.hint.innerHTML,/Move closer|kin-approach/);
  });
}

for(const coarse of [false,true])test('Crossing into awakening range refreshes the prompt on the first stride, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
  const body=g.items.find(o=>o.act==='fendur');
  const yaw=Math.atan2(body.x-g.p.x,g.p.y-body.y);
  Object.assign(g.p,{yaw,x:body.x-3.36*Math.sin(yaw),y:body.y+3.36*Math.cos(yaw)});
  frame(80);frame(80);
  assert.match(elements.hint.innerHTML,/Move closer to Fendur/);
  if(coarse){
    for(const [type,clientY] of [['pointerdown',280],['pointermove',230]]){
      listeners[type]({type,pointerId:1,pointerType:'touch',isPrimary:true,button:0,
        clientX:120,clientY,target:{closest:()=>null}});
    }
  }else listeners.keydown({key:'w',preventDefault(){}});
  frame(16);
  assert.equal(g.nearby()?.act,'fendur');
  assert.match(elements.prompt.innerHTML,/Awaken Fendur/);
  assert.doesNotMatch(elements.hint.innerHTML,/Move closer/);
  assert.equal(g.allies,0);
});

for(const coarse of [false,true])for(const [floor,act,x,y,approach,label,subject] of [
  [3,'pixie',11.9,27,/Move closer to free the pixie/,/Cut the web/,/pixie/i],
  [7,'ore',16,21.4,/Move closer to mine the seam/,/Mine the seam/,/seam/i]
])test('Aiming at '+act+' shows guards, approach and first stride into reach, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const item=g.items.find(o=>o.act===act),ix=item.ix,yaw=item.d*Math.PI/2;
  g.s.ix=ix;
  const face=distance=>{
    Object.assign(g.p,{yaw,x:item.x-distance*Math.sin(yaw),y:item.y+distance*Math.cos(yaw)});
    frame(80);
  };
  if(act==='pixie'){
    face(4);
    assert.match(elements.hint.innerHTML,/Pixie trapped · Clear the hall/);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    g.floor.cleared.push(ix);
    g.floor.foes[ix]=[];
  }
  face(4);
  assert.equal(g.nearby(),null);
  assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  assert.match(elements.hint.innerHTML,approach);
  g.p.yaw+=Math.PI;
  frame(80);
  assert.doesNotMatch(elements.hint.innerHTML,subject);
  face(6.1);
  assert.doesNotMatch(elements.hint.innerHTML,subject);
  face(6);
  assert.match(elements.hint.innerHTML,approach);
  Object.assign(g.p,{x,y,yaw:Math.atan2(item.x-x,y-item.y)});
  frame(80);
  assert(!g.world.clear(g.p,item));
  assert.doesNotMatch(elements.hint.innerHTML,subject);
  assert.doesNotMatch(elements.prompt.innerHTML,label);
  face(2.71);
  assert.match(elements.hint.innerHTML,approach);
  if(coarse){
    for(const [type,clientY] of [['pointerdown',280],['pointermove',230]]){
      listeners[type]({type,pointerId:1,pointerType:'touch',isPrimary:true,button:0,
        clientX:120,clientY,target:{closest:()=>null}});
    }
  }else listeners.keydown({key:'w',preventDefault(){}});
  frame(16);
  assert.equal(g.nearby()?.act,act);
  assert.doesNotMatch(elements.prompt.innerHTML,/\bawaken\b/);
  assert.match(elements.prompt.innerHTML,label);
  assert.doesNotMatch(elements.hint.innerHTML,subject);
  face(2);
  assert.match(elements.prompt.innerHTML,label);
  const iron=g.s.bag.ironstone;
  g.command('use');
  assert(g.floor.looted.includes(ix));
  if(act==='pixie')assert.equal(g.s.flags.dust,true);
  else assert.equal(g.s.bag.ironstone,iron+3);
  face(4);
  assert.doesNotMatch(elements.hint.innerHTML,subject);
  assert.doesNotMatch(elements.prompt.innerHTML,label);
});

for(const coarse of [false,true])test('Golden eggs show guards, approach and a single reward, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const nest=g.items.find(o=>o.act==='eggs'),ix=nest.ix;
  g.s.ix=ix;
  const face=d=>{
    Object.assign(g.p,{x:nest.x,y:nest.y-d,yaw:Math.PI});
    frame(80);
  };
  // Keep the living patrol off the sightline and outside detection range.
  for(const [i,m] of g.floor.foes[ix].entries())Object.assign(m,{x:-3.6,y:31+i});
  listeners.keydown({key:'c',preventDefault(){}});
  for(const d of [3.5,2]){
    face(d);
    assert(!g.s.combat&&!g.approach());
    assert.match(elements.hint.innerHTML,/Nest guarded · Clear the hall/);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  }
  listeners.keyup({key:'c',preventDefault(){}});
  g.floor.cleared.push(ix);
  g.floor.foes[ix]=[];
  face(6.1);
  assert.doesNotMatch(elements.hint.innerHTML,/eggs|nest/i);
  face(6);
  assert(g.world.clear(g.p,nest));
  assert.match(elements.hint.innerHTML,/Move closer to take the eggs/);
  g.p.yaw+=.16;
  frame(80);
  assert.doesNotMatch(elements.hint.innerHTML,/eggs|nest/i);
  face(2.71);
  assert.match(elements.hint.innerHTML,/Move closer to take the eggs/);
  assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  const gold=g.s.bag.gp;
  g.command('use');
  assert.equal(g.s.bag.gp,gold);
  face(2.69);
  assert.match(elements.prompt.innerHTML,/Gather the golden eggs/);
  assert.doesNotMatch(elements.hint.innerHTML,/eggs|nest/i);
  g.command('use');
  assert.equal(g.s.bag.gp,gold+90);
  face(4);
  assert.doesNotMatch(elements.hint.innerHTML,/eggs|nest/i);
  assert.doesNotMatch(elements.prompt.innerHTML,/Gather the golden eggs/);
});

for(const coarse of [false,true])test('Chapel guidance follows the crown choice through tooth pickup, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  const altar=g.items.find(o=>o.act==='crown'),ix=altar.ix;
  g.s.ix=ix;
  const face=d=>{
    Object.assign(g.p,{x:altar.x,y:altar.y+d,yaw:0});
    frame(80);
  };
  // Keep both skeletons away from the south entrance.
  for(const [i,m] of g.floor.foes[ix].entries())Object.assign(m,{x:35.4-i,y:-3});
  listeners.keydown({key:'c',preventDefault(){}});
  face(4);
  assert(!g.s.combat&&!g.approach());
  assert.match(elements.hint.innerHTML,/Altar guarded · Clear the hall/);
  assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  listeners.keyup({key:'c',preventDefault(){}});
  g.floor.cleared.push(ix);
  g.floor.foes[ix]=[];
  const guidance=/Move closer to (examine the crown|take the tooth)|Altar guarded/;
  for(const [act,hint,label] of [
    ['crown',/Move closer to examine the crown/,/Examine the crown/],
    ['tooth',/Move closer to take the tooth/,/Take the tooth/]
  ]){
    face(6.1);
    assert.doesNotMatch(elements.hint.innerHTML,guidance);
    face(6);
    assert(g.world.clear(g.p,altar));
    assert.match(elements.hint.innerHTML,hint);
    g.p.yaw+=.16;
    frame(80);
    assert.doesNotMatch(elements.hint.innerHTML,guidance);
    face(2.71);
    assert.match(elements.hint.innerHTML,hint);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    g.command('use');
    assert.notEqual(g.fx.panel,'crown');
    assert(!g.s.found.includes(g.data.quest.id));
    face(2.69);
    assert.equal(g.nearby()?.act,act);
    assert.doesNotMatch(elements.prompt.innerHTML,/\bawaken\b/);
    assert.match(elements.prompt.innerHTML,label);
    assert.doesNotMatch(elements.hint.innerHTML,guidance);
    g.command('use');
    if(act==='crown'){
      assert.equal(g.fx.panel,'crown');
      g.command('crown',coarse?'wear':'break');
    }
  }
  assert(g.s.found.includes(g.data.quest.id));
  for(const d of [4,2]){
    face(d);
    assert.doesNotMatch(elements.hint.innerHTML,guidance);
    assert.doesNotMatch(elements.prompt.innerHTML,/Examine the crown|Take the tooth/);
  }
});

for(const coarse of [false,true])for(const [floor,act,name] of [
  [8,'hammer','Hammer'],[9,'anvil','Anvil']
])test('Holy '+name+' shows guards and approach until claimed, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const relic=g.items.find(o=>o.act===act),ix=relic.ix,id=g.data.quest.id;
  const hint=new RegExp('Move closer to claim the Holy '+name),label=new RegExp('Claim the Holy '+name);
  g.s.ix=ix;
  const face=d=>{
    Object.assign(g.p,{x:relic.x,y:relic.y+d,yaw:0});
    frame(80);
  };
  // Keep the living guards away from the south entrance.
  for(const [i,m] of g.floor.foes[ix].entries())Object.assign(m,{x:g.area.x-3.5,y:g.area.y-3.4+i});
  listeners.keydown({key:'c',preventDefault(){}});
  for(const d of [4,2.5]){
    face(d);
    assert(!g.s.combat&&!g.approach());
    assert.match(elements.hint.innerHTML,/Guarded · Clear the hall first/);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  }
  listeners.keyup({key:'c',preventDefault(){}});
  g.alert(ix);
  face(4);
  assert(g.s.combat);
  assert.doesNotMatch(elements.hint.innerHTML,/Guarded · Clear the hall first|Move closer to claim/);
  for(const m of g.floor.foes[ix])m.hp=0;
  g.cleanup();
  face(6.1);
  assert.doesNotMatch(elements.hint.innerHTML,hint);
  face(6);
  assert(g.world.clear(g.p,relic));
  assert.match(elements.hint.innerHTML,hint);
  g.p.yaw+=.16;
  frame(80);
  assert.doesNotMatch(elements.hint.innerHTML,hint);
  face(2.71);
  assert.match(elements.hint.innerHTML,hint);
  assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  g.command('use');
  assert(!g.s.found.includes(id));
  face(2.69);
  assert.match(elements.prompt.innerHTML,label);
  assert.doesNotMatch(elements.hint.innerHTML,hint);
  g.command('use');
  assert(g.s.found.includes(id));
  if(act==='hammer')assert(g.s.gear.includes(id));
  for(const d of [4,2]){
    face(d);
    assert.doesNotMatch(elements.hint.innerHTML,/Guarded · Clear the hall first|Move closer to claim/);
    assert.doesNotMatch(elements.prompt.innerHTML,label);
  }
});

for(const coarse of [false,true])test('Floor X altar guides the approach without preparing or striking from afar, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
  const altar=g.items.find(o=>o.act==='ritual'),ix=altar.ix;
  g.s.ix=ix;
  const face=d=>{
    Object.assign(g.p,{x:altar.x,y:altar.y+d,yaw:0});
    frame(80);
  };
  // Leave the King and escort alive but out of the sightline.
  for(const [i,m] of g.floor.foes[ix].entries())Object.assign(m,{x:g.area.x-2.5,y:g.area.y-3+i*1.5});
  listeners.keydown({key:'c',preventDefault(){}});
  for(const d of [4,2.5]){
    face(d);
    assert.equal(elements.hint.innerHTML,'Altar guarded · Clear the hall');
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  }
  listeners.keyup({key:'c',preventDefault(){}});
  g.alert(ix);
  face(4);
  assert(g.s.combat);
  assert.doesNotMatch(elements.hint.innerHTML,/altar/i);
  for(const m of g.floor.foes[ix])m.hp=0;
  g.cleanup();
  face(6.1);
  assert.doesNotMatch(elements.hint.innerHTML,/altar/i);
  face(6);
  assert.equal(elements.hint.innerHTML,'Altar · Need both relics');
  g.p.yaw+=.16;
  frame(80);
  assert.doesNotMatch(elements.hint.innerHTML,/altar/i);
  // Look directly at the altar through the north-east pillar.
  const x=21.2,y=-4.9;
  Object.assign(g.p,{x,y,yaw:Math.atan2(altar.x-x,y-altar.y)});
  frame(80);
  assert(!g.world.clear(g.p,altar));
  assert.doesNotMatch(elements.hint.innerHTML,/altar/i);
  g.s.found.push(coarse?'holy_hammer':'holy_anvil');
  g.refresh();
  face(4);
  assert.equal(elements.hint.innerHTML,coarse?'Altar · Need Holy Anvil':'Altar · Need Holy Hammer');
  g.s.found.push(coarse?'holy_anvil':'holy_hammer');
  g.refresh();
  for(const [hint,label] of [
    ['Move closer to prepare the altar',/Prepare the altar/],
    ['Move closer to the prepared altar',coarse?
      /aria-label="Smash tooth with the Holy Hammer"><kbd>E<\/kbd>Smash tooth<\/button>/:
      /aria-label="Strike with the Holy Hammer"><kbd>E<\/kbd>Strike with the Holy Hammer<\/button>/]
  ]){
    face(2.71);
    assert.equal(elements.hint.innerHTML,hint);
    assert.equal(g.nearby(),null);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    const prepared=g.s.flags.set;
    g.command('use');
    assert.equal(g.s.flags.set,prepared);
    assert.equal(g.s.smashes,0);
    face(2.69);
    assert.match(elements.prompt.innerHTML,label);
    assert.doesNotMatch(elements.hint.innerHTML,/altar/i);
    g.command('use');
  }
  assert.equal(g.s.smashes,1);
});

for(const coarse of [false,true])test('Sealed Treasury guides a guarded chest through a single opening, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  const chest=g.items.find(o=>o.act==='chest'&&g.floor.foes[o.ix]?.length),ix=chest.ix;
  const guarded=/Guarded · Clear the hall first/,hint=/Move closer to open the chest/;
  g.s.ix=ix;
  const face=d=>{
    Object.assign(g.p,{x:chest.x,y:chest.y+d,yaw:0});
    frame(80);
  };
  // Keep the patrol alive and away from the south entrance.
  for(const [i,m] of g.floor.foes[ix].entries())Object.assign(m,{x:g.area.x-3,y:g.area.y-3+i});
  listeners.keydown({key:'c',preventDefault(){}});
  for(const d of [4,2.5]){
    face(d);
    assert(!g.s.combat);
    assert.match(elements.hint.innerHTML,guarded);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  }
  listeners.keyup({key:'c',preventDefault(){}});
  g.floor.cleared.push(ix);
  g.floor.foes[ix]=[];
  face(6.1);
  assert.doesNotMatch(elements.hint.innerHTML,hint);
  face(6);
  assert(g.world.clear(g.p,chest));
  assert.match(elements.hint.innerHTML,hint);
  g.p.yaw+=.16;
  frame(80);
  assert.doesNotMatch(elements.hint.innerHTML,hint);
  face(2.71);
  assert.match(elements.hint.innerHTML,hint);
  assert.equal(g.nearby(),null);
  assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  const potions=g.s.bag.potion;
  g.command('use');
  assert.equal(g.s.bag.potion,potions);
  assert(!g.floor.looted.includes(ix));
  face(2.69);
  assert.match(elements.prompt.innerHTML,/Open chest/);
  assert.doesNotMatch(elements.hint.innerHTML,hint);
  g.command('use');
  assert(g.floor.looted.includes(ix));
  for(const d of [4,2]){
    face(d);
    assert.doesNotMatch(elements.hint.innerHTML,hint);
    assert.doesNotMatch(elements.prompt.innerHTML,/Open chest/);
  }
  g.command('use');
  assert.equal(g.s.bag.potion,potions+1);
});

for(const coarse of [false,true])test('Obsolete reach notice clears when use becomes available, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  const body=g.items.find(o=>o.act==='fendur');
  const yaw=Math.atan2(body.x-g.p.x,g.p.y-body.y);
  const face=d=>{
    Object.assign(g.p,{yaw,x:body.x-d*Math.sin(yaw),y:body.y+d*Math.cos(yaw)});
    frame(80);
  };
  const use=()=>{
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e',preventDefault(){}});
  };
  const generic=/Move closer and face the object/;
  const opening=elements.notice.innerHTML;
  face(2.5);
  assert.match(elements.prompt.innerHTML,/Awaken Fendur/);
  assert.equal(elements.notice.hidden,false);
  assert.equal(elements.notice.innerHTML,opening);
  face(4);
  use();
  assert.equal(elements.notice.hidden,false);
  assert.match(elements.notice.innerHTML,generic);
  frame(80);
  assert.equal(elements.notice.hidden,false);
  face(2.5);
  assert.match(elements.prompt.innerHTML,/Awaken Fendur/);
  assert.equal(elements.notice.hidden,true);
  assert.equal(g.allies,0);
});

for(const coarse of [false,true])test('Guarded chest advice supersedes a missed use, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  const chest=g.items.find(o=>o.act==='chest'&&g.floor.foes[o.ix]?.length);
  g.s.ix=chest.ix;
  for(const [i,m] of g.floor.foes[chest.ix].entries())Object.assign(m,{x:g.area.x-3,y:g.area.y-3+i});
  listeners.keydown({key:'c',preventDefault(){}});
  const use=()=>{
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e',preventDefault(){}});
  };
  Object.assign(g.p,{x:chest.x,y:chest.y+4,yaw:0});
  frame(80);
  assert.match(elements.hint.innerHTML,/Guarded · Clear the hall first/);
  use();
  frame(80);
  assert.equal(elements.notice.hidden,true);
  g.p.y=chest.y+2.5;
  frame(80);
  assert(!g.s.combat);
  assert.match(elements.hint.innerHTML,/Guarded · Clear the hall first/);
  assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
  assert.equal(elements.notice.hidden,true);
  use();
  assert.equal(elements.notice.hidden,false);
  assert.match(elements.notice.innerHTML,/guarded.*Clear the hall first/);
  assert(!g.floor.looted.includes(chest.ix));
  frame(80);
  assert.equal(elements.notice.hidden,false);
  const fire=g.area.props.find(p=>p.brazier&&p.x>chest.x);
  const fireYaw=Math.atan2(fire.x-g.p.x,g.p.y-fire.y);
  g.p.yaw=fireYaw;
  frame(80);
  assert.match(elements.hint.innerHTML,/Runes full/);
  assert.equal(elements.notice.hidden,true);
  use();
  frame(80);
  assert.match(elements.notice.innerHTML,/Runes full/);
  assert.equal(elements.notice.hidden,false);
  g.p.yaw=0;
  frame(80);
  assert.match(elements.hint.innerHTML,/Guarded · Clear the hall first/);
  assert.equal(elements.notice.hidden,true);
  assert.equal(g.s.focus,3);
  // The same patrol guards the chest but cannot stop a rune draw.
  use();
  assert.equal(elements.notice.hidden,false);
  g.s.focus=2;
  g.p.yaw=fireYaw;
  frame(80);
  assert.match(elements.prompt.innerHTML,/Draw one rune/);
  assert.equal(elements.notice.hidden,true);
  assert.equal(g.s.focus,2);
  assert(g.interactionGuarded('chest'));
});

for(const coarse of [false,true])for(const target of ['talpor','fendur'])
test('Turning from searched supplies to '+target+' clears the refusal, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  g.floor.searched.push(g.s.ix);
  Object.assign(g.p,{x:33,y:59.25});
  const face=o=>{
    g.p.yaw=Math.atan2(o.x-g.p.x,g.p.y-o.y);
    frame(80);
  };
  face(g.area.props.find(p=>p.name==='Barrel'));
  listeners.keydown({key:'e',preventDefault(){}});
  listeners.keyup({key:'e',preventDefault(){}});
  assert.equal(elements.notice.hidden,false);
  assert.match(elements.notice.innerHTML,/Supplies already searched/);
  face(g.items.find(o=>o.act===target));
  if(target==='fendur')assert.match(elements.hint.innerHTML,/Move closer to Fendur/);
  else assert.match(elements.prompt.innerHTML,/Awaken Talpor/);
  assert.equal(elements.notice.hidden,true);
  assert.equal(g.allies,0);
});

for(const stale of [false,true])for(const coarse of [false,true]){
  test('Fendur clears the chest refusal on his last hit, old clear='+stale+', coarse='+coarse,async()=>{
    const {game:seed}=await boot();
    const chest=seed.items.find(o=>o.act==='chest'&&seed.floor.foes[o.ix]?.length),ix=chest.ix;
    seed.s.ix=ix;
    Object.assign(seed.p,{x:chest.x,y:chest.y+2.65,yaw:0,pitch:-.14});
    seed.s.party[2].up=true;
    seed.s.scout=2;
    if(stale)seed.floor.cleared.push(ix);
    const raw=JSON.stringify(seed.s);
    const {game:g,frame,elements,listeners}=await boot({coarse,localStorage:{
      getItem:key=>key==='legendofmacar.underworld.book1.v2'?raw:null,setItem(){}
    }});
    g.rng=()=>.99;
    const tap=key=>{
      listeners.keydown({key,preventDefault(){}});
      listeners.keyup({key,preventDefault(){}});
    };
    assert.equal(g.floor.foes[ix].length,2);
    tap('1'); // Macar kills the chief while Fendur lines up Deadeye.
    for(let i=0;i<100&&!g.fx.hurt;i++)frame(1000/60);
    assert.equal(g.floor.foes[ix].length,1);
    tap('e');
    assert(!elements.notice.hidden);
    assert.match(elements.notice.innerHTML,/guarded/);
    assert(!g.floor.looted.includes(ix));
    for(let i=0;i<10&&g.s.combat;i++)frame(1000/60);
    frame(80);
    assert(!g.s.combat);
    assert.match(g.kinCue.caption,/Fendur · Deadeye/);
    assert.match(elements.prompt.innerHTML,/Open chest/);
    if(stale)assert(elements.notice.hidden,'the guarded refusal should retire');
    else {
      assert(!elements.notice.hidden);
      assert.match(elements.notice.innerHTML,/Sealed Treasury cleared/);
    }
    const previous=g.s.bag.potion;
    tap('e');tap('e');
    assert.equal(g.s.bag.potion,previous+1);
  });
}

for(const coarse of [false,true])for(const [x,y,from,to,hint] of [
  [51,33,'fire','barrel',coarse?'search supplies\nor use Menu → Search room':'search supplies or press F'],
  [51,31.5,'barrel','fire','restore a rune'],
  [47,36,'leftFire','chest','open the chest']
])test('Floor V clears the old refusal when turning to '+to+', touch='+coarse,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse});
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.rooms.findIndex(r=>r.id==='chest');
  const [leftFire,fire]=g.area.props.filter(p=>p.brazier);
  const barrel=g.area.props.filter(p=>p.name==='Barrel')[1];
  const targets={leftFire,fire,barrel,chest:g.area.anchor};
  const face=p=>{g.p.yaw=Math.atan2(p.x-x,y-p.y);frame(80);};
  const use=()=>{
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e',preventDefault(){}});
    frame(80);
  };
  assert(g.world.free(x,y,.29));
  Object.assign(g.p,{x,y});
  g.s.focus=from==='barrel'?2:3;
  face(targets[from]);
  if(from==='barrel')use();
  use();
  assert.equal(elements.notice.hidden,false);
  assert.match(elements.notice.innerHTML,from==='barrel'?/Supplies already searched/:/Runes full/);
  face(targets[to]);
  assert.equal(elements.hint.innerHTML,'Move closer to '+hint);
  assert.equal(elements.prompt.innerHTML,'');
  assert.equal(elements.notice.hidden,true);
});
