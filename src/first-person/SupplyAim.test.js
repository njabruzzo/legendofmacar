'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const [ix,x,y,action,label,other] of [
  [13,67.67,15.24,'tools','Search tools','panel'],
  [0,34.348,61.217,'barrel','Search supplies','talpor']
]){
  test('Touch can search the aimed '+action+' then turn back to '+other,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true});
    g.s.ix=ix;
    Object.assign(g.p,{x,y,pitch:-.65});
    const prop=action==='tools'?g.area.tools:g.area.props.find(p=>p.name==='Barrel'&&p.h>1);
    const rear=g.items.find(a=>a.ix===ix&&a.act===other);
    const bearing=a=>Math.atan2(a.x-x,y-a.y);
    const look=yaw=>{g.p.yaw=yaw;frame(80);};
    const tap=()=>listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    assert.ok(g.world.free(x,y,.29));
    assert.ok(Math.cos(bearing(rear)-bearing(prop))<0);
    look(bearing(prop)-.2);
    assert.equal(g.nearby()?.act,other,'Keep the proximity fallback when looking off target');
    look(bearing(prop));
    assert.ok(g.canReachProp(prop));
    assert.ok(elements.prompt.innerHTML.includes('aria-label="'+label+'"'),elements.prompt.innerHTML);
    assert.equal(g.nearby()?.act,action);
    tap();
    assert.ok(g.floor.searched.includes(ix));
    assert.ok(!g.floor.open[ix]);
    assert.equal(g.allies,0);
    assert.equal(g.revivals.length,0);

    look(bearing(rear));
    assert.equal(g.nearby()?.act,other);
    assert.ok(elements.prompt.innerHTML.includes(rear.label));
    tap();
    if(other==='panel')assert.equal(g.floor.open[ix],true);
    else assert.equal(g.revivals[0]?.art,'talpor');
    assert.equal(g.floor.searched.filter(room=>room===ix).length,1);
  });
}
