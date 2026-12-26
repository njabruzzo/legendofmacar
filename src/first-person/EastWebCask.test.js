'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [yaw,aim,expected,pose,chase] of [
  [1.60721,'left stave','barrel'],
  [1.92721,'right stave','barrel'],
  [1.49721,'just outside the wood','panel'],
  [-1.10197,'directly at the seal','panel'],
  [1.68375,'with the door frame blocking the stave','panel',{x:32.83832,y:11.69256,pitch:-.49577}],
  [1.787982,'with the frame blocking the crouched chase view','panel',{x:32.427789,y:12.150232,pitch:-.075},true]
]){
  test('East Web cleared · Use '+aim+', touch='+coarse,async()=>{
    const {game:g,frame,listeners,document,elements:{prompt}}=await boot({coarse});
    g.rng=()=>.5;
    for(let n=2;n<=3;n++){g.floor.lever=true;g.travel(n);}
    const ix=6;
    g.s.ix=ix;
    g.alert(ix);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    g.refresh();
    Object.assign(g.p,{x:32.77,y:11.90,yaw,pitch:-.46},pose);
    if(chase){
      g.behindMacar=true;
      listeners.keydown({key:'c',preventDefault(){}});
      frame(80);
    }
    frame(80);
    if(chase)assert(g.sneak&&g.rearViewClear(g.behindCamera()));
    assert(g.floor.cleared.includes(ix));
    assert(g.world.free(g.p.x,g.p.y,.29));
    const xp=g.s.xp,search=expected==='barrel';
    const target=g.nearby()?.act,label=prompt.innerHTML;
    function use(id){
      const timeStamp=id*160;
      if(!coarse){
        listeners.keydown({key:'e',timeStamp,preventDefault(){}});
        listeners.keyup({key:'e',timeStamp});
        return;
      }
      const button={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>button;
      for(const type of ['pointerdown','pointerup','click'])listeners[type]({
        type,target:button,pointerId:id,pointerType:'touch',isPrimary:true,button:0,
        clientX:150,clientY:180,timeStamp,detail:type==='click'?1:0
      });
    }
    const check=()=>{
      assert.equal(g.s.ix,ix);
      assert.equal(g.s.xp,xp+(search?0:120));
      assert.equal(g.floor.searched.includes(ix),search);
      assert.equal(!!g.floor.open[ix],!search);
    };
    use(1);
    check();
    assert.equal(target,expected);
    assert.match(label,search?/Search supplies/:/glowing seal/);
    // A quick repeat at the same spot must not press the newly exposed seal.
    if(search){
      frame(80);
      use(2);
      check();
    }
    g.s=JSON.parse(JSON.stringify(g.s));
    g.reload();
    check();
  });
}
