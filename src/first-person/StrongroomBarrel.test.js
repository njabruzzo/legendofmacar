'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  const ix=12,x=63.7,y=30.9,yaw=.9855296945327436,pitch=-.24;
  async function strongroom(){
    const {game:g,frame,listeners:l,elements}=await boot({coarse});
    for(let n=2;n<=3;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    g.floor.visited.push(ix);
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.x===67.08);
    const chest=g.items.find(o=>o.ix===ix&&o.act==='chest');
    function aim(pose){
      Object.assign(g.p,{x,y,yaw,pitch},pose);
      frame(100);
      assert(g.world.free(g.p.x,g.p.y,.33)&&g.world.clear(g.area,g.p,.33));
    }
    function use(){
      if(coarse)l.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else{
        l.keydown({key:'e',preventDefault(){}});
        l.keyup({key:'e'});
      }
      frame(100);
    }
    aim();
    assert(!g.aimedDistantProp(barrel)&&g.aimedDistantProp(barrel,6)&&g.aimedAtCask(barrel,0));
    return {g,aim,use,barrel,chest,...elements};
  }

  test('Strongroom · distant barrel leaves rear chest closed before and after search, touch='+coarse,async()=>{
    const {g,use,hint,prompt}=await strongroom();
    for(const searched of [false,true]){
      if(searched)g.command('search');
      const bag=JSON.stringify(g.s.bag);
      use();
      assert(!g.floor.looted.includes(ix));
      assert.equal(g.floor.searched.includes(ix),searched);
      assert.equal(JSON.stringify(g.s.bag),bag);
      assert.equal(g.nearby(),null);
      assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
      if(searched)assert.match(hint.innerHTML,/Supplies already searched/);
      else{
        assert.match(hint.innerHTML,/Move closer to search supplies/);
        assert.match(hint.innerHTML,coarse?/Menu → Search room/:/press F/);
      }
    }
  });

  test('Strongroom · level aim, missed staves and direct chest aim retain the chest, touch='+coarse,async()=>{
    const {g,aim,use,barrel,chest,prompt}=await strongroom();
    aim({pitch:0});
    assert.equal(g.nearby()?.act,'chest');
    for(const delta of [-.11,.11]){
      aim({yaw:yaw+delta});
      assert(g.aimedDistantProp(barrel,6)&&!g.aimedAtCask(barrel,Math.abs(delta)));
      assert.equal(g.nearby()?.act,'chest');
    }
    aim({yaw:Math.atan2(chest.x-x,y-chest.y)});
    assert.match(prompt.innerHTML,/Open chest/);
    use();
    assert(g.floor.looted.includes(ix)&&!g.floor.searched.includes(ix));
  });

  test('Strongroom · approaching the barrel enables a supply search, touch='+coarse,async()=>{
    const {g,aim,use,barrel,hint,prompt}=await strongroom();
    function approach(d,pitch){
      aim({x:barrel.x-d*Math.sin(yaw),y:barrel.y+d*Math.cos(yaw),pitch});
    }
    approach(3.97,pitch);
    assert.match(hint.innerHTML,/Move closer to search supplies/);
    assert.equal(g.nearby(),null);
    approach(2.3,-.39);
    assert.match(prompt.innerHTML,/Search supplies/);
    use();
    assert(g.floor.searched.includes(ix)&&!g.floor.looted.includes(ix));
  });
}
