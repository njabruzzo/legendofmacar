'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [n,ix] of [[2,23],[3,4],[4,1],[5,3],[6,3],[7,3]])for(const side of [-.16,.16]){
  test('Search barrel flank before rear tooth on '+n+' at '+side,async()=>{
    const {game:g,listeners,frame,elements}=await boot();
    for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
    g.s.ix=ix;g.alert(ix);
    for(const m of g.floor.foes[ix])m.hp=0;
    g.cleanup();
    const b=g.area.props.find(o=>o.name==='Barrel'&&o.h>1);
    const tooth=g.items.find(o=>o.ix===ix&&o.act==='tooth'),a=5*Math.PI/32;
    Object.assign(g.p,{x:b.x-2.3*Math.sin(a),y:b.y+2.3*Math.cos(a),yaw:a+side,
      pitch:Math.atan2(.55*b.h-g.eyeZ,2.3)});
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(b)&&g.aimedAtCask(b,.16));
    const use=()=>{
      frame(100);
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e'});
    };
    const id='grond_tooth_electrum_'+n;
    use();
    assert(g.floor.searched.includes(ix)&&!g.s.found.includes(id));
    const bag=JSON.stringify(g.s.bag);
    // The adjacent pack on IV enters the approach cone after the search.
    const patrol=n===4&&side<0;
    if(patrol)frame(100);
    use();
    if(patrol){
      assert.equal(g.approach()?.ix,12);
      assert.match(elements.prompt.innerHTML,/data-cmd="approach"/);
      assert.doesNotMatch(elements.prompt.innerHTML,/Take the tooth/);
    }else assert.match(elements.hint.innerHTML,/Supplies already searched/);
    assert.equal(JSON.stringify(g.s.bag),bag);
    const gold=g.s.bag.gp;
    g.p.yaw=Math.atan2(tooth.x-g.p.x,g.p.y-tooth.y);
    use();
    assert(g.s.found.includes(id));
    assert.equal(g.s.bag.gp,gold-1);
  });
}
