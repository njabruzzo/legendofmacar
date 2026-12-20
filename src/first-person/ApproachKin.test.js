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
