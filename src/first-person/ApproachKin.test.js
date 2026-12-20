'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
for(const coarse of [false,true]){
  test('Aiming beyond reach names the fallen brother without offering a different revival, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    const start={...g.p};
    for(const name of ['Pordum','Fendur','Orbo','Talpor']){
      const body=g.items.find(item=>item.dormant&&item.label.includes(name));
      Object.assign(g.p,start);
      const yaw=Math.atan2(body.x-g.p.x,g.p.y-body.y);
      Object.assign(g.p,{yaw,x:body.x-4*Math.sin(yaw),y:body.y+4*Math.cos(yaw)});
      frame(80);
      assert.equal(g.nearby(),null);
      assert.match(elements.hint.innerHTML,/class="kin-approach"/);
      assert.match(elements.hint.innerHTML,new RegExp('Move closer to '+name));
      assert.doesNotMatch(elements.prompt.innerHTML,/Awaken/);
      g.command('use');
      assert.equal(g.allies,0);
      Object.assign(g.p,{x:body.x-2.5*Math.sin(yaw),y:body.y+2.5*Math.cos(yaw)});
      frame(80);
      assert.match(elements.prompt.innerHTML,new RegExp('Awaken '+name));
      assert.doesNotMatch(elements.hint.innerHTML,/Move closer|kin-approach/);
    }
    Object.assign(g.p,start,{yaw:Math.PI});
    frame(80);
    assert.doesNotMatch(elements.hint.innerHTML,/Move closer|kin-approach/);
  });
}

for(const coarse of [false,true])test('Crossing into awakening range refreshes the prompt on the first stride, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
  const body=g.items.find(o=>o.act==='fendur');
  const yaw=Math.atan2(body.x-g.p.x,g.p.y-body.y);
  Object.assign(g.p,{yaw,x:body.x-3.36*Math.sin(yaw),y:body.y+3.36*Math.cos(yaw)});
  frame(80);frame(80);
  assert.match(elements.hint.innerHTML,/Move closer to Fendur/);
  if(coarse){
    for(const [type,clientY] of [['pointerdown',280],['pointermove',230]]){
      listeners[type]({type,pointerId:1,pointerType:'touch',isPrimary:true,button:0,
        clientX:120,clientY,target:{closest:()=>null}});
    }
  }else listeners.keydown({key:'w',preventDefault(){}});
  frame(16);
  assert.equal(g.nearby()?.act,'fendur');
  assert.match(elements.prompt.innerHTML,/Awaken Fendur/);
  assert.doesNotMatch(elements.hint.innerHTML,/Move closer/);
  assert.equal(g.allies,0);
});
