'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [n,ix,x,y,act] of [
  [1,6,47.052,50.04,'toy'],[1,16,15.052,50.04,'forge'],
  [1,16,13.84,52.29,'panel'],[2,9,63.052,50.04,'chest']
])for(const touch of [false,true])for(const draw of [false,true]){
  test(act+' · turn '+(draw?'toward':'away from')+' a fire, touch='+touch,async()=>{
    const {game:g,document,elements,frame,listeners}=await boot({coarse:touch,audio:{innerWidth:1280,innerHeight:390}});
    if(n===2){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    g.s.focus=1;
    const fire=g.area.props.find(p=>p.brazier),item=g.items.find(o=>o.ix===ix&&o.act===act);
    assert.ok(g.world.free(x,y,.29));
    const yaw=target=>Math.atan2(target.x-x,y-target.y);
    function use(){
      if(!touch)return listeners.keydown({key:'e',preventDefault(){}});
      const button={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>button;
      for(const type of ['pointerdown','pointerup'])listeners[type]({type,target:button,
        pointerId:2,pointerType:'touch',isPrimary:false,button:0,clientX:120,clientY:340});
    }
    Object.assign(g.p,{x,y,yaw:yaw(draw?item:fire)});
    frame(100);
    assert.equal(g.nearby()?.act,draw?act:'brazier');
    const before=elements.prompt.innerHTML,gold=g.s.bag.gp;
    assert.ok(before.includes(draw?item.label:'Draw one rune'));
    // Turn before the prompt refreshes. Keep the steering finger down during Use.
    const angle=yaw(draw?fire:item)-g.p.yaw;
    const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
    if(touch){
      const drag=(type,clientX)=>listeners[type]({type,clientX,clientY:190,pointerId:1,
        pointerType:'touch',isPrimary:true,button:0,target:{closest:()=>null}});
      drag('pointerdown',670);
      drag('pointermove',670+delta/.0058);
      frame(10);
    }else{
      document.pointerLockElement=elements.game;
      listeners.mousemove({movementX:delta/.00235,movementY:0});
    }
    assert.equal(g.nearby()?.act,draw?'brazier':act);
    assert.equal(elements.prompt.innerHTML,before);
    use();
    assert.equal(g.s.focus,1);
    assert.equal(g.s.bag.gp,gold);
    assert.ok(!g.floor.looted.includes(ix));
    assert.ok(!g.floor.spentBraziers?.[ix]&&!g.floor.open[ix]&&!g.fx.loot&&!elements.modal.open&&!g.s.flags.toy);
    assert.ok(elements.prompt.innerHTML.includes(draw?'Draw one rune':item.label));
    use();
    assert.equal(g.s.focus,draw?2:1);
    assert.equal(!!g.floor.spentBraziers?.[ix],draw);
    assert.equal(!!g.floor.open[ix],!draw&&act==='panel');
    assert.equal(!!g.s.flags.toy,!draw&&act==='toy');
    assert.equal(g.floor.looted.includes(ix),!draw&&(act==='chest'||act==='toy'));
    assert.equal(!!elements.modal.open,!draw&&(act==='forge'||act==='toy'));
    if(elements.modal.open)assert.equal(elements.modal.className,act==='toy'?'speech':'forge');
  });
}
