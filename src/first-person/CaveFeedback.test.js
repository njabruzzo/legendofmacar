'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function cave(coarse,x,y){
  const saves=new Map();
  const localStorage={getItem:key=>saves.get(key)??null,setItem:(key,value)=>saves.set(key,value)};
  const {game:g,frame,document,listeners,elements}=await boot({coarse,localStorage});
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const rocks=g.items.find(a=>a.act==='rescue'),nest=g.items.find(a=>a.act==='eggs');
  g.s.ix=rocks.ix;
  for(const guard of g.floor.foes[rocks.ix])guard.hp=0;
  g.cleanup();
  assert(g.world.free(x,y,.33));
  Object.assign(g.p,{x,y,pitch:0});
  const face=item=>{g.p.yaw=Math.atan2(item.x-x,y-item.y);frame(80);};
  face(rocks);
  let pointerId=0;
  const use=()=>{
    assert.match(elements.prompt.innerHTML,/data-cmd="use"/);
    if(!coarse){
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e'});
      return;
    }
    const button={dataset:{cmd:'use',arg:''}},target={closest:()=>button};
    document.elementFromPoint=()=>target;
    const tap={pointerType:'touch',pointerId:++pointerId,isPrimary:true,target,
      clientX:195,clientY:482,timeStamp:g.time*1000};
    listeners.pointerdown({...tap,type:'pointerdown'});
    listeners.pointerup({...tap,type:'pointerup'});
    listeners.click({...tap,detail:1});
  };
  return {g,frame,face,rocks,nest,use,listeners,localStorage,...elements};
}

for(const coarse of [false,true]){
  test('Turning to the nest clears the stone instructions, touch='+coarse,async()=>{
    const {g,frame,face,nest,use,prompt,hint,notice}=await cave(coarse,-1.05,32.05);
    use();
    frame(80);
    assert.match(prompt.innerHTML,/Stone 1\/3/);
    assert.match(hint.innerHTML,/Keep facing the stones/);
    assert.doesNotMatch(notice.innerHTML,/Keep facing the stones/);
    face(nest);
    assert.equal(g.clearingRock,null);
    assert.equal(g.floor.rescue,0);
    assert.doesNotMatch(hint.innerHTML+notice.innerHTML,/Keep facing the stones/);
    assert.match(prompt.innerHTML,/Gather the golden eggs/);
  });

  test('Rescue leaves the nearby eggs behind Macar until he turns, touch='+coarse,async()=>{
    // The nest is inside the normal 0.96 m proximity shortcut.
    const {g,frame,face,nest,use,listeners,prompt,hint,notice,localStorage}=await cave(coarse,.02,31.52);
    const {xp,bag:{gp}}=g.s;
    assert.match(prompt.innerHTML,/Free the ogress/);
    use();
    for(let i=0;i<602;i++)frame(50);
    assert.equal(g.floor.rescue,3);
    assert.equal(g.s.xp,xp+185);
    assert.equal(notice.hidden,false);
    assert.match(notice.className,/\brescue\b/);
    assert.match(notice.innerHTML,/\+185 XP/);
    assert.doesNotMatch(hint.innerHTML,/Keep facing the stones/);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"|Gather the golden eggs/);
    assert.notEqual(g.nearby()?.act,'eggs');
    if(coarse)g.command('use');
    else{
      // A fresh E press reaches dispatch even though held-key repeats are ignored.
      const completion=notice.innerHTML;
      listeners.keydown({key:'e',repeat:false,preventDefault(){}});
      listeners.keyup({key:'e'});
      frame(80);
      assert.equal(notice.hidden,false);
      assert.equal(notice.innerHTML,completion);
      assert.equal(g.s.xp,xp+185);
    }
    assert.equal(g.s.bag.gp,gp);
    assert(!g.floor.looted.includes(nest.ix));

    face(nest);
    assert.equal(g.nearby()?.act,'eggs');
    const visible=prompt.innerHTML.replace(/<[^>]+>/g,'');
    assert.match(visible,coarse?/Gather eggs/:/Gather the golden eggs/);
    assert.match(visible,/90 gold/);
    use();
    frame(80);
    assert.equal(g.s.bag.gp,gp+90);
    assert.doesNotMatch(prompt.innerHTML,/Gather the golden eggs/);
    frame(2500);
    const {game:loaded}=await boot({coarse,localStorage});
    loaded.command('use');
    assert.equal(loaded.s.xp,xp+185);
    assert.equal(loaded.s.bag.gp,gp+90);
    assert.equal(loaded.floor.looted.filter(ix=>ix===nest.ix).length,1);
    assert(!loaded.items.some(a=>a.act==='eggs'||a.act==='rescue'));
  });
}
