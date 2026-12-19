'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const mode of ['e','Enter','tap'])for(const reverse of [false,true]){
  test('A stale awakening prompt cannot raise the other brother via '+mode+', reverse='+reverse,async()=>{
    const {game:g,document,frame,elements,listeners}=await boot({coarse:mode==='tap'});
    const [first,next]=reverse?['orbo','pordoom']:['pordoom','orbo'];
    const aim=key=>{
      const body=g.items.find(o=>o.act===key);
      g.p.yaw=Math.atan2(body.x-g.p.x,g.p.y-body.y);
      assert.equal(g.nearby()?.act,key);
      return body.label;
    };
    function use(){
      if(mode!=='tap')return listeners.keydown({key:mode,preventDefault(){}});
      const button={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>button;
      for(const type of ['pointerdown','pointerup','click']){
        listeners[type]({type,target:button,pointerId:1,isPrimary:true,pointerType:'touch',
          button:0,clientX:120,clientY:340,detail:1,preventDefault(){}});
      }
    }
    g.p.y=65;
    const original=aim(first);
    frame(100);
    const updated=aim(next);
    frame(10);
    assert(elements.prompt.innerHTML.includes(original));
    use();
    assert.equal(g.allies,0);
    assert(elements.prompt.innerHTML.includes(updated));
    use();
    assert.equal(g.allies,1);
    assert.equal(g.revivals[0].art,next);
  });
}
