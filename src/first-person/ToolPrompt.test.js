'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Only unsearched tools get the landscape search button, and one tap searches them',async()=>{
  const {game:g,elements,document,listeners,frame}=await boot({coarse:true,audio:{innerWidth:640,innerHeight:360}});
  function face(prop){
    Object.assign(g.p,{x:prop.x-1.5,y:prop.y,yaw:Math.PI/2});
    frame(100);
    return elements.prompt.innerHTML;
  }
  const barrel=face(g.area.props.find(prop=>prop.name==='Barrel'));
  assert.match(barrel,/Search supplies/);
  assert.doesNotMatch(barrel,/tool-search/);

  g.s.ix=g.rooms.findIndex(room=>room.id==='burial');
  const tools=face(g.area.tools);
  assert.match(tools,/<button[^>]*class="[^"]*\btool-search\b[^"]*"[^>]*data-cmd="use"[^>]*aria-label="Search tools"/);
  assert.ok(!g.floor.searched.includes(g.s.ix));

  const button={dataset:{cmd:'use'},closest(){return this;}};
  document.elementFromPoint=()=>button;
  for(const type of ['pointerdown','pointerup'])listeners[type]({type,target:button,
    pointerId:1,pointerType:'touch',isPrimary:true,button:0,clientX:483,clientY:240});
  frame(100);
  assert.equal(g.floor.searched.filter(ix=>ix===g.s.ix).length,1);
  assert.equal(elements.prompt.innerHTML,'');
});

for(const [width,height] of [[480,280],[640,380],[640,381],[844,390]]){
  test('Searching tools leaves a separate seal action at '+width+'×'+height,async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse:true,audio:{innerWidth:width,innerHeight:height}});
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=9;
    g.s.steps=25;
    Object.assign(g.p,{x:68.71,y:47.44,yaw:.16,pitch:-.25});
    listeners.keydown({key:'c',code:'KeyC',preventDefault(){}});
    const advance=()=>{for(let i=0;i<5;i++)frame(80);};
    const use=()=>listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    advance();
    assert.match(elements.prompt.innerHTML,/Search tools/);
    assert.equal(elements.hint.innerHTML,'Moving quietly');
    const xp=g.s.xp;
    use();
    advance();
    assert.ok(g.floor.searched.includes(9));
    assert.ok(!g.floor.open[9]);
    assert.equal(g.s.xp,xp);
    assert.match(elements.prompt.innerHTML,/class="interact seal"[^>]*aria-label="Press the glowing seal"/);
    assert.equal(elements.hint.innerHTML,height<=380?'':'Moving quietly');
    const bag={...g.s.bag};
    use();
    advance();
    assert.equal(g.floor.open[9],true);
    assert.equal(g.s.xp,xp+120);
    assert.deepEqual({...g.s.bag},bag);
    assert.ok(!g.floor.vaults[9]);
    assert.doesNotMatch(elements.prompt.innerHTML,/Press the glowing seal/);
  });
}
