'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');
const MacarWorld=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const restore=g=>new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6);

// Capture the same dynamic triangle streams that reach both renderers.
// Exclude other scenery so the only basalt belongs to the rescue.
function caveView(){
  const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData(){},drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},
    closePath(){},clip(){},fillRect(){},createRadialGradient:()=>({addColorStop(){}})};
  const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
  let batches;
  const env={MacarWorld,MacarMaul:{pose:require('./Maul').pose,draw(){}},
    document:{getElementById:()=>el,createElement:()=>el},
    MacarSoftware:()=>({soft:true,reset(){},draw(camera,stat,groups){
      batches=Object.fromEntries(groups.map(b=>[b.key,b.data]));
    }})};
  const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
  load('Models');load('Stonework');
  env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
  load('View');env.MacarView.prepare();
  const rock=env.MacarStone.batches();
  rock.model('Rock4',{x:0,y:0},0,1);
  const length=rock.finish()[0].data.length;
  return (g,quiet,count)=>{
    const view=Object.assign(Object.create(g),{items:g.items.filter(i=>i.act==='rescue'),
      mobs:[],corpses:[],company:[],kinRemains:[]});
    env.MacarView.render(view,quiet);
    assert.equal(batches.basalt?.length||0,count*length);
    return batches.ogre;
  };
}

for(const quiet of [false,true])test('Cave stones, north exit and restored flight, reduced motion='+quiet,()=>{
  const draw=caveView(),g=fresh();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  const site=g.items.find(i=>i.act==='rescue');
  g.s.ix=site.ix;
  for(const guard of g.floor.foes[site.ix])guard.hp=0;
  g.cleanup();
  Object.assign(g.p,{x:site.x+1.6,y:site.y,yaw:-Math.PI/2});
  g.command('use');
  for(let left=3;left>0;left--){
    assert.ok(draw(g,quiet,left));
    assert.ok(draw(restore(g),quiet,left));
    for(let i=0;i<200;i++)g.tick(.05,{});
  }
  assert.equal(g.floor.rescue,3);
  assert.ok(Number.isFinite(g.ogreEscape));
  g.p.yaw=-.35;
  for(const [elapsed,x,y] of [[0,-3.52,32.05],[.68,-2.98,30.95],[1.76,-1.35,29.86],
    [2.85,0,28.45],[3.999,0,26.402]]){
    g.time=g.ogreEscape+elapsed;
    const card=draw(g,quiet,0);
    assert.equal(card.length,48);
    assert.ok(Math.abs((card[0]+card[8])/2-x)<.001);
    assert.ok(Math.abs((card[1]+card[9])/2-y)<.001);
    assert.ok(g.world.free(x,y,.75));
    if(elapsed===1.76)assert.equal(draw(restore(g),quiet,0),undefined);
  }
  g.time=g.ogreEscape+4;
  assert.equal(draw(g,quiet,0),undefined);
  assert.equal(draw(restore(g),quiet,0),undefined);
});
