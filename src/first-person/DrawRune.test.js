'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('A flame offers a single rune through the combat HUD, coarse='+coarse,async()=>{
    const data=new Map(),localStorage={getItem:key=>data.get(key)??null,setItem:(key,val)=>data.set(key,val)};
    const {game:g,elements,frame,listeners}=await boot({coarse,localStorage});
    g.s.ix=6;
    const fire=g.area.props.find(p=>p.brazier);
    Object.assign(g.p,{x:fire.x,y:fire.y-1.6,yaw:Math.PI});
    assert.ok(g.world.free(g.p.x,g.p.y));
    frame(100);
    assert.match(elements.hint.innerHTML,/Runes full/);
    assert.doesNotMatch(elements.prompt.innerHTML,/Draw one rune/);
    g.s.focus=1;
    g.s.combat={round:1};
    // Refresh through a command without advancing the simulated fight.
    const key=key=>listeners.keydown({key,preventDefault(){}});
    key('z');
    assert.match(elements.prompt.innerHTML,/Draw one rune/);
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:0});
    else key('e');
    assert.equal(g.s.focus,2);
    assert.match(elements.notice.innerHTML,/rune restored/i);
    assert.doesNotMatch(elements.prompt.innerHTML,/Draw one rune/);
    const {game:restored}=await boot({localStorage});
    assert.equal(restored.s.focus,2);
    assert.equal(restored.brazierInReach(),null);
    restored.command('use');
    assert.equal(restored.s.focus,2);
  });
}

test('Damaged saves restore a usable rune count without refilling spent power',async()=>{
  const id='legendofmacar.underworld.book1.v2';
  const {game:g}=await boot();
  g.s.ix=6;
  const fire=g.area.props.find(p=>p.brazier);
  Object.assign(g.p,{x:fire.x,y:fire.y-1.6,yaw:Math.PI});
  for(const [focus,expected] of [[undefined,0],[null,0],['2',2],['lost',0],[-1,0],[2.9,2],[9,3],[{},0],[true,0],[0,0],[1,1],[2,2],[3,3]]){
    for(const slot of [id,id+'.checkpoint']){
      const bytes=JSON.stringify({...g.s,focus});
      const localStorage={getItem:k=>k===slot?bytes:null,setItem(){}};
      const {game:loaded}=await boot({localStorage});
      assert.equal(loaded.s.focus,expected);
      loaded.command('use');
      assert.equal(loaded.s.focus,Math.min(3,expected+1));
      assert.equal(!!loaded.fx.brazier,expected<3);
    }
  }
});

test('A cached world without brazier support still renders a full-rune HUD',async()=>{
  const {game:g,elements,frame}=await boot();
  // Pages can cache the world and HUD scripts independently across releases.
  g.brazierInReach=undefined;
  g.p.yaw=Math.PI;
  assert.equal(g.s.focus,3);
  assert.equal(g.nearby(),null);
  frame(100);
  assert.doesNotMatch(elements.hint.innerHTML,/Runes full/);
  g.p.yaw=0;
  frame(100);
  assert.match(elements.prompt.innerHTML,/Pordum/);
});

for(const coarse of [false,true]){
  test('Both fires explain their shared spent rune while exploring, coarse='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.s.ix=6;
    g.s.focus=1;
    const pair=g.area.props.filter(p=>p.brazier);
    assert.equal(pair.length,2);
    for(const fire of pair){
      Object.assign(g.p,{x:fire.x,y:fire.y-1.6,yaw:Math.PI});
      if(fire===pair[0])g.command('use');
      frame(100);
      assert.equal(elements.hint.innerHTML,'Both fires share one rune · Already drawn');
      assert.equal(elements.prompt.innerHTML,'');
      assert.equal(g.s.focus,2);
      g.p.yaw=0;
      frame(100);
      assert.doesNotMatch(elements.hint.innerHTML,/Already drawn/);
    }
  });
}

test('Floor IX Use explains full and spent braziers only within reach',async()=>{
  const {game:g,elements,frame,listeners}=await boot();
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=5;
  g.floor.cleared.push(5);g.floor.foes[5]=[];
  g.mobs=g.mobs.filter(m=>m.ix!==5);
  const [left,right]=g.area.props.filter(p=>p.brazier);
  const face=(b,d=1.6)=>{
    Object.assign(g.p,{x:b.x,y:b.y-d,yaw:Math.PI});
    assert.ok(g.world.free(g.p.x,g.p.y,.29));
    frame(100);
  };
  const use=()=>{
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e'});
  };
  face(right);
  use();
  assert.match(elements.notice.innerHTML,/full/i);
  assert.equal(g.s.focus,3);
  assert.ok(!g.floor.spentBraziers?.[5]);
  g.s.focus=1;
  face(right);
  assert.match(elements.prompt.innerHTML,/Draw one rune/);
  use();
  assert.equal(g.s.focus,2);
  assert.equal(g.floor.spentBraziers[5],true);
  face(left);
  use();
  assert.match(elements.notice.innerHTML,/already drawn|spent/i);
  assert.equal(g.s.focus,2);
  g.s.focus=3; // A spent pair takes precedence over a full pool.
  face(right);
  use();
  assert.match(elements.notice.innerHTML,/already drawn|spent/i);
  assert.equal(g.s.focus,3);
  g.s.focus=2;
  face(left,2.45);
  use();
  assert.match(elements.notice.innerHTML,/Move closer/);
  assert.equal(g.s.focus,2);
});

for(const coarse of [false,true])for(const spent of [false,true]){
  test('Turning to Froren’s toy clears a '+(spent?'spent':'full')+' rune notice, coarse='+coarse,async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    g.s.ix=6;
    const fire=g.area.props.find(p=>p.brazier),toy=g.items.find(o=>o.act==='toy');
    // Both targets are in reach from the midpoint. Only the facing changes.
    const x=(fire.x+toy.x)/2,y=(fire.y+toy.y)/2;
    Object.assign(g.p,{x,y,yaw:Math.atan2(fire.x-x,y-fire.y)});
    assert(g.world.free(x,y,.29));
    const use=()=>{
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e',preventDefault(){}});
    };
    if(spent){
      g.s.focus=1;
      frame(80);
      use();
      assert.equal(g.floor.spentBraziers[6],true);
    }
    frame(80);
    use();
    frame(80);
    assert.equal(elements.notice.hidden,false);
    assert.match(elements.notice.innerHTML,spent?/Rune already drawn/:/Runes full/);
    g.p.yaw+=Math.PI;
    frame(80);
    assert.match(elements.prompt.innerHTML,/Wind Froren’s toy/);
    assert.equal(elements.notice.hidden,true);
    assert.equal(g.s.focus,spent?2:3);
    assert(!g.s.flags.toy);
  });
}
