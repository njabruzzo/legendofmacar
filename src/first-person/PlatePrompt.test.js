'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,x,y,act] of [[6,5,31.35,34.97,'brazier'],[7,4,.6,28.31,'barrel']]){
  for(const first of ['trap',act])for(const key of ['Enter','e']){
    test('Stale '+first+' prompt beside '+act+' via '+key,async()=>{
      const {game:g,frame,elements,listeners}=await boot();
      for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
      g.s.ix=ix;
      g.passUnseen(ix);
      g.s.focus=1;
      const prop=g.area.props.find(o=>act==='brazier'?o.brazier:o.name==='Barrel');
      const aim=(action,ms)=>{
        const target=action==='trap'?g.area.trap:prop;
        Object.assign(g.p,{x,y,yaw:Math.atan2(target.x-x,y-target.y)});
        frame(ms);
        assert.equal(g.nearby()?.act,action);
      };
      const next=first==='trap'?act:'trap';
      const use=()=>listeners.keydown({key,preventDefault(){}});
      aim(first,100);
      const before=elements.prompt.innerHTML;
      aim(next,10);
      assert.equal(elements.prompt.innerHTML,before);
      use();
      assert(!g.floor.traps[ix]&&!g.floor.searched.includes(ix)&&g.s.focus===1);
      assert.notEqual(elements.prompt.innerHTML,before);
      use();
      assert.equal(!!g.floor.traps[ix],next==='trap');
      assert.equal(g.floor.searched.includes(ix),next==='barrel');
      assert.equal(g.s.focus,next==='brazier'?2:1);
    });
  }
}
