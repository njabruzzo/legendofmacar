'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix] of [[1,15],[2,2],[2,9],[2,25],[3,12],[5,10],[6,12],[7,10],[8,8],[9,8],[10,8]]){
  const room='Floor '+floor+' room '+ix;
  async function strongroom(){
    const {game:g,listeners,frame,elements:{prompt,hint}}=await boot();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    for(const foe of g.floor.foes[ix]||[])foe.hp=0;
    g.cleanup();
    g.s.focus=1;
    const chest=g.items.find(o=>o.ix===ix&&o.act==='chest');
    const bowl=g.area.props.find(o=>o.brazier&&Math.abs(o.x-chest.x)>3);
    // The far bowl lies just inside hint range with the chest behind Macar.
    const x=chest.x+.4*Math.sign(bowl.x-chest.x);
    Object.assign(g.p,{x,y:chest.y+.45,pitch:-.08});
    const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    const face=o=>{g.p.yaw=bearing(o);frame(80);};
    const use=()=>{
      listeners.keydown({key:'e',preventDefault(){}});
      listeners.keyup({key:'e'});
    };
    assert(g.world.free(x,g.p.y,.33));
    assert(!g.interactionGuarded('chest'));
    face(bowl);
    assert(Math.cos(bearing(chest)-g.p.yaw)<-.99);
    assert(g.aimedDistantProp(bowl)&&g.aimedAtBowl(bowl,0));
    assert(!g.canReachProp(bowl)&&!g.floor.spentBraziers?.[ix]);
    return {g,ix,prompt,hint,use,face,chest,bowl,listeners,frame};
  }

  test(room+' · sighting a distant charged brazier leaves the chest closed',async()=>{
    const {g,ix,prompt,hint,use}=await strongroom();
    const bag={...g.s.bag},xp=g.s.xp;
    use();
    assert(!g.floor.looted.includes(ix),'Use opened the chest behind Macar');
    assert.deepEqual({...g.s.bag},bag);
    assert.equal(g.s.xp,xp);
    assert.equal(g.s.focus,1);
    assert(!g.floor.spentBraziers?.[ix]);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
    assert.match(hint.innerHTML,/Move closer to restore a rune/);
  });

  test(room+' · turning from the brazier still opens the chest',async()=>{
    const {g,ix,prompt,use,face,chest}=await strongroom();
    face(chest);
    assert.equal(g.nearby()?.act,'chest');
    assert.match(prompt.innerHTML,/Open chest/);
    use();
    assert(g.floor.looted.includes(ix));
    assert.equal(g.s.focus,1);
    assert(!g.floor.spentBraziers?.[ix]);
  });

  test(room+' · level aim, low aim, full runes and spent fire retain chest access',async()=>{
    const {g,ix,frame,bowl}=await strongroom();
    function expectChest(){
      frame(80);
      assert.equal(g.nearby()?.act,'chest');
    }
    g.p.pitch=0;
    expectChest();
    g.p.pitch=-.3;
    assert(!g.aimedAtBowl(bowl,0));
    expectChest();
    g.p.pitch=-.08;
    g.s.focus=3;
    expectChest();
    g.s.focus=1;
    g.floor.spentBraziers??={};
    g.floor.spentBraziers[ix]=true;
    expectChest();
  });

  test(room+' · walking to the brazier allows a rune draw',async()=>{
    const {g,ix,bowl,listeners,frame,prompt,use}=await strongroom();
    listeners.keydown({key:'w',preventDefault(){}});
    for(let i=0;i<60&&!g.canReachProp(bowl);i++)frame(16);
    listeners.keyup({key:'w'});
    frame(16);
    assert.equal(g.nearby()?.act,'brazier');
    assert.match(prompt.innerHTML,/Draw one rune/);
    use();
    assert.equal(g.s.focus,2);
    assert(g.floor.spentBraziers[ix]);
    assert(!g.floor.looted.includes(ix));
  });
}
