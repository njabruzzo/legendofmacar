'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const act of ['crown','bronze']){
  test(act+' altar only shows the relic prompt outside combat and before pickup',async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse:true});
    if(act==='bronze'){g.floor.lever=true;g.travel(2);}
    const site=g.items.find(o=>o.act===act);
    g.s.ix=site.ix;
    Object.assign(g.p,{x:site.x,y:site.y+1.6,yaw:0,pitch:-.3});
    const prompt=()=>{frame(100);return elements.prompt.innerHTML;};
    const expectRelic=label=>{
      assert.match(prompt(),/class="interact relic" data-cmd="use"/);
      assert.ok(elements.prompt.innerHTML.includes('aria-label="'+label+'"'));
    };

    // The bronze vault has no defenders of its own. Alert a patrol elsewhere.
    g.alert(act==='bronze'?g.mobs[0].ix:site.ix);
    assert.doesNotMatch(prompt(),/data-cmd="use"/);
    assert.ok(g.s.combat);
    assert.equal(g.nearby()?.act,act);
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(act==='crown'){
      assert.match(prompt(),/class="interact" data-cmd="use"[^>]*aria-label="Examine the crown"/);
      g.command('crown','wear');
      expectRelic('Take the tooth');
    }else expectRelic('Pry out the bronze tooth');

    const use=()=>listeners.keydown({key:'e',code:'KeyE',preventDefault(){}});
    use();
    assert.equal(prompt(),'');
    assert.ok(act==='bronze'?g.s.flags.bronze:g.s.found.includes(g.data.quest.id));
    assert.ok(!g.nearby());
    const xp=g.s.xp,gold=g.s.bag.gp;
    listeners.keyup({key:'e',code:'KeyE'});
    use();
    assert.equal(prompt(),'');
    assert.equal(g.s.xp,xp);
    assert.equal(g.s.bag.gp,gold);
  });
}
