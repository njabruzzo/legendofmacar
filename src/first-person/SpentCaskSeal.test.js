'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const aim of ['level','turn']){
  test('South South spent barrel protects the rear seal until '+aim+', touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners,document}=await boot({coarse});
    for(let n=2;n<=4;n++){g.floor.lever=true;g.command('travel',n);}
    const ix=10,x=48.846444638736315,y=-4.994697137949915;
    g.s.ix=ix;
    assert.equal(g.room.name,'South South');
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    const barrel=g.area.props.find(p=>p.name==='Barrel');
    const seal=g.items.find(a=>a.ix===ix&&a.act==='panel');
    const bearing=o=>Math.atan2(o.x-x,y-o.y);
    assert(g.world.free(x,y,.29));
    assert(Math.cos(bearing(seal)-bearing(barrel))<-.99);
    Object.assign(g.p,{x,y,yaw:bearing(barrel),pitch:-.40674707172597074});
    let timeStamp=100,pointerId=0;
    function advance(){
      for(let i=0;i<16;i++){frame(50);timeStamp+=50;}
    }
    function use(){
      if(!coarse){
        listeners.keydown({key:'e',repeat:false,timeStamp,preventDefault(){}});
        listeners.keyup({key:'e',timeStamp,preventDefault(){}});
        return;
      }
      // The touch player can only tap Use when the HUD exposes it.
      if(!elements.prompt.innerHTML.includes('data-cmd="use"'))return;
      const button={dataset:{cmd:'use',arg:''}},target={closest:()=>button};
      document.elementFromPoint=()=>target;
      const event={target,pointerId:++pointerId,pointerType:'touch',isPrimary:true,
        clientX:180,clientY:320,timeStamp};
      listeners.pointerdown({...event,type:'pointerdown'});
      listeners.pointerup({...event,type:'pointerup'});
      listeners.click({...event,detail:1});
    }
    advance();
    assert.equal(g.nearby()?.act,'barrel');
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    use();
    assert(g.floor.searched.includes(ix));
    const bag={...g.s.bag};
    // Exceed the 250 ms repeat guard so the targeting decision stands alone.
    advance();
    use();
    advance();
    assert(!g.floor.open[ix],'Aiming down at the searched barrel opened the rear seal');
    assert.equal(g.nearby(),null);
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    assert.match(elements.hint.innerHTML,/Supplies already searched/);
    assert.deepEqual({...g.s.bag},bag);

    if(aim==='level')g.p.pitch=0;
    else g.p.yaw=bearing(seal);
    advance();
    assert.equal(g.nearby()?.act,'panel');
    assert.match(elements.prompt.innerHTML,/Press the glowing seal/);
    use();
    assert.equal(g.floor.open[ix],true);
    assert.equal(g.floor.searched.filter(i=>i===ix).length,1);
  });
}
