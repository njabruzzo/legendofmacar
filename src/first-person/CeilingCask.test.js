'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const rear of [false,true])for(const [mode,pitch,key,rolls] of [
  ['ceiling',1.05,'e',0],['spent',1.05,'e',1],
  ['edge',Math.PI/4,'e',1],['above',Math.PI/4+.001,'e',0],
  ['level',0,'e',1],['rim',-.487,'e',1],['shortcut',1.05,'f',1]
]){
  test('Deep Seam cask '+mode+', rear='+rear,async()=>{
    const {game:g,listeners:l,frame,elements}=await boot();
    g.openingView=false;
    g.behindMacar=rear;
    Object.assign(g.p,{x:34.97,y:61.2,yaw:0,pitch});
    assert(g.world.free(g.p.x,g.p.y,.29));
    if(mode==='spent')g.command('search');
    frame(100);
    const bag=JSON.stringify(g.s.bag);
    const prompt=elements.prompt.innerHTML,hint=elements.hint.innerHTML;
    l.keydown({key,preventDefault(){}});
    l.keyup({key});
    frame(100);
    assert.equal(g.allies,0);
    assert(g.items.find(o=>o.act==='talpor').dormant);
    assert.equal(g.floor.searched.length,rolls);
    if(!rolls||mode==='spent'){
      assert.equal(JSON.stringify(g.s.bag),bag);
      assert.doesNotMatch(prompt,/Search supplies|Awaken Talpor/);
      assert.doesNotMatch(hint,/Supplies already searched/);
      assert.doesNotMatch(g.message||'',/Supplies already searched/);
    }else if(key==='e')assert.match(prompt,/Search supplies/);
  });
}
