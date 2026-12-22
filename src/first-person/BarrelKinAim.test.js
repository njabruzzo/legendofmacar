'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const searched of [false,true]){
  test('Deep Seam barrel beside Talpor, touch='+coarse+', already searched='+searched,async()=>{
    const {game:g,listeners:l,frame,elements,document}=await boot({coarse});
    let id=0;
    const use=()=>{
      if(!coarse){
        l.keydown({key:'e',preventDefault(){}});
        l.keyup({key:'e'});
        return;
      }
      const button={dataset:{cmd:'use'},closest(){return this;}};
      document.elementFromPoint=()=>button;
      id++;
      for(const type of ['pointerdown','pointerup'])l[type]({type,pointerType:'touch',pointerId:id,
        isPrimary:true,button:0,buttons:type==='pointerdown'?1:0,clientX:150,clientY:180,target:button});
    };
    const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h<1);
    const talpor=g.items.find(o=>o.act==='talpor');
    Object.assign(g.p,{x:34.97,y:62.57,yaw:0,pitch:-.4});
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(barrel));
    assert(Math.abs(bearing(barrel))<1e-9);
    // Talpor is off the crosshair but just inside the assisted use cone.
    assert(Math.abs(bearing(talpor))>.6&&Math.abs(bearing(talpor))<.67);
    g.rng=()=>.5;
    const gold=g.s.bag.gp;
    if(searched)g.command('search');
    frame(100);
    if(!searched){
      assert.match(elements.prompt.innerHTML,/Search supplies/);
      use();
      frame(100);
    }
    assert.equal(elements.prompt.innerHTML,'');
    assert.match(elements.hint.innerHTML,/Supplies already searched/);
    assert.equal(g.s.bag.gp,gold+6);
    const bag=JSON.stringify(g.s.bag);
    // Even a repeated Use delivered after the prompt disappears must be safe.
    use();
    frame(100);
    assert.equal(g.allies,0);
    assert(talpor.dormant);
    assert.equal(JSON.stringify(g.s.bag),bag);
    assert.equal(g.floor.searched.filter(ix=>ix===0).length,1);

    g.p.yaw=bearing(talpor);
    frame(100);
    assert.equal(g.nearby(),talpor);
    assert.match(elements.prompt.innerHTML,/Awaken Talpor/);
    use();
    frame(100);
    assert.equal(g.allies,1);
    assert.equal(g.revivals[0].art,'talpor');
    assert.equal(JSON.stringify(g.s.bag),bag);
  });
}

for(const coarse of [false,true]){
  test('Approaching the Deep Seam barrel from 2.55 m leaves Talpor asleep, touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    assert.equal(g.nearby()?.act,'pordoom','default entrance awakening');
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h<1);
    const talpor=g.items.find(o=>o.act==='talpor');
    Object.assign(g.p,{x:barrel.x,y:barrel.y+2.55,yaw:0,pitch:-.4});
    assert(g.world.free(g.p.x,g.p.y,.29));
    frame(100);
    assert.equal(g.nearby(),null);
    assert.match(elements.hint.innerHTML,/Move closer to search supplies/);
    g.command('use');
    assert.equal(g.allies,0);
    assert(!g.floor.searched.includes(0));

    g.p.yaw=Math.atan2(talpor.x-g.p.x,g.p.y-talpor.y);
    assert.equal(g.nearby(),talpor,'a deliberate turn still selects Talpor');
    g.p.yaw=0;
    for(let i=0;i<10&&!g.canReachProp(barrel);i++)g.tick(1/60,{forward:1});
    frame(100);
    assert.equal(g.nearby()?.act,'barrel');
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    assert(talpor.dormant);
  });
}
