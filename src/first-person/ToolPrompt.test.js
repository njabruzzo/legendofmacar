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
