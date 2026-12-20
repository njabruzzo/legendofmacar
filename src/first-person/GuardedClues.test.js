'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const save='legendofmacar.underworld.book1.v2';

const clues=[
  ['panel','goblin-post',/blue seal/i,['guarded','cleared']],
  ['vault','goblin-post',/chest/i,['guarded','cleared']],
  ['dig','west-rats',/mound/i,['guarded','cleared','unvisited','visited']],
  ['barrel','east-leader',/barrel/i,['patrolled']]
];
for(const [act,room,hint,states] of clues)for(const state of states){
  for(const coarse of [false,true])test((coarse?'Touch':'Keyboard')+' clue for '+act+' · '+state,async()=>{
    const {game:seed}=await boot();
    const bones=act==='panel'||act==='vault';
    if(!bones){seed.floor.lever=true;seed.travel(2);}
    const remote=state==='unvisited'||state==='visited';
    const target=seed.rooms.findIndex(r=>r.id===room);
    const ix=remote?seed.rooms.findIndex(r=>r.id==='east-goblins'):target;
    const f=seed.floor;
    seed.s.ix=ix;
    f.visited.push(ix);
    if(state==='visited')f.visited.push(target);
    f.cleared.push(ix); // Old saves can retain both the clear marker and live defenders.
    if(remote||state==='cleared')f.foes[ix]=[];
    if(bones)f.searched.push(ix);
    if(act==='vault')f.open[ix]=true;
    if(act==='barrel')f.dig=3;
    const area=seed.world.areas[ix];
    const source=bones?area.props.find(p=>p.name==='Bones'):area.crystals[0];
    Object.assign(seed.p,{x:source.x,y:source.y+1.4,yaw:0});
    const raw=JSON.stringify(seed.s);
    const {game:g,elements,listeners}=await boot({coarse,localStorage:{getItem:k=>k===save?raw:null,setItem(){}}});
    assert(!g.s.combat);
    assert.equal(g.nearby()?.act,bones?'remains':'stone');
    assert.equal((bones?g.remainsClue():g.stoneClue()).ix,target);
    assert.equal(g.floor.visited.includes(target),state!=='unvisited');
    assert.equal(g.floor.foes[target].length>0,state!=='cleared');
    assert.equal(g.interactionGuarded(act,target),state!=='cleared'&&act!=='barrel');
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const read=()=>coarse?click('use'):listeners.keydown({key:'e',preventDefault(){}});
    read();
    assert(elements.modal.open);
    const text=elements.modal.innerHTML.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
    assert.match(text,hint);
    if(state==='guarded')assert.match(text,/Clear the hall first/);
    else if(state==='visited')assert.match(text,/When you arrive, clear the hall first/);
    else assert.doesNotMatch(text,/guarded|clear the hall/i);
    if(state==='unvisited'){
      assert.match(text,/Mark on compass/);
      click('pin',String(target));
      assert.equal(g.floor.pin,target);
      read();
      assert(elements.modal.open);
      assert.match(elements.modal.innerHTML,/Already marked/);
      assert(!g.floor.visited.includes(target));
      assert.doesNotMatch(elements.modal.innerHTML,/guarded|clear the hall/i);
    }
  });
}

test('Candle clues still offer a usable brazier in a known hostile room',async()=>{
  const {game:g,elements,listeners,frame}=await boot();
  Object.assign(g.p,{x:31.12,y:59.78,yaw:-Math.PI/2,pitch:-.15});
  g.floor.spentBraziers={6:true,16:true};
  g.floor.visited.push(15);
  frame(100);
  assert.match(elements.prompt.innerHTML,/Read the flames/);
  assert.equal(g.candleClue().ix,15);
  assert(g.hostile(g.rooms[15]));
  assert(!g.interactionGuarded('brazier',15));
  listeners.keydown({key:'e',preventDefault(){}});
  assert(elements.modal.open);
  assert.match(elements.modal.innerHTML,/Draw one rune/);
  assert.doesNotMatch(elements.modal.innerHTML,/guarded|clear the hall/i);
});

test('A crystal can point to usable tools in a visited room with a live patrol',async()=>{
  const {game:g,elements,listeners}=await boot();
  const source=g.rooms.find(r=>r.id==='east-cut').ix;
  const target=g.rooms.find(r=>r.id==='goblin-post').ix;
  g.s.ix=source;
  g.floor.visited.push(source,target);
  g.floor.searched.push(source);
  g.floor.dig=3;
  g.refresh();
  const crystal=g.area.crystals[0];
  Object.assign(g.p,{x:crystal.x,y:crystal.y+1.4,yaw:0});
  assert.equal(g.nearby()?.act,'stone');
  assert.equal(g.stoneClue().ix,target);
  assert(g.hostile(g.rooms[target])&&g.floor.foes[target].some(m=>m.hp>0));
  assert(!g.interactionGuarded('tools',target));
  listeners.keydown({key:'e',preventDefault(){}});
  assert(elements.modal.open);
  assert.match(elements.modal.innerHTML,/Search the tools/);
  assert.doesNotMatch(elements.modal.innerHTML,/guarded|clear the hall/i);
});
