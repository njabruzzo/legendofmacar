'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const [n,ix,x] of [[1,13,67.73913],[6,9,52.51913]]){
  for(const [delay,turn,offset=0] of [
    [0,false],[120,false],[250,false],[251,false],[120,true],[120,false,12],[120,false,13]
  ]){
    test('Floor '+n+' · Menu Search then seal tap at '+delay+' ms, turn='+turn+', offset='+offset,async()=>{
      const {game:g,frame,document,elements,listeners}=await boot({coarse:true,
        audio:{innerWidth:390,innerHeight:844}});
      for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
      g.s.ix=ix;
      if(g.hostile(g.room))g.passUnseen(ix);
      g.refresh();
      Object.assign(g.p,{x,y:16.60617,yaw:-.02330193,pitch:-.325485});
      frame(100);
      assert.match(elements.hint.innerHTML,/Menu → Search room/);
      const xp=g.s.xp,hp=g.s.party[0].hp,gold=g.s.bag.gp;
      g.roll=()=>20;
      // In portrait the new Use button overlaps Search room at (114,496).
      function tap(cmd,id,at,arg){
        const target={dataset:{cmd,arg},closest(){return this;}};
        document.elementFromPoint=()=>target;
        for(const type of ['pointerdown','pointerup','click'])listeners[type]({
          type,target,pointerType:'touch',pointerId:id,isPrimary:true,isTrusted:true,
          clientX:114+(id===3?offset:0),clientY:496,button:0,detail:type==='click'?1:0,
          timeStamp:at+(type==='pointerdown'?0:8)
        });
      }
      tap('menu',1,600);
      assert(elements.modal.open);
      assert.match(elements.modal.innerHTML,/Search room/);
      tap('search',2,1000,'room-'+n+'-'+ix);
      assert(!elements.modal.open);
      assert(g.floor.searched.includes(ix));
      assert.equal(g.s.bag.gp,gold+n+5);
      const bag=JSON.stringify(g.s.bag);
      if(turn)g.p.yaw=Math.atan2(g.area.secret.x-g.p.x,g.p.y-g.area.secret.y);
      frame(delay);
      assert.match(elements.prompt.innerHTML,/Press the glowing seal/);
      const at=1008+delay;
      tap('use',3,at);
      if(!turn&&delay<=250&&offset<=12){
        assert(!g.floor.open[ix],'A quick repeat opened the side seal');
        assert.equal(g.s.xp,xp);
        frame(40);
        tap('use',4,at+40);
      }
      assert(g.floor.open[ix],'A deliberate tap should open the seal');
      assert.equal(g.s.xp,xp+120);
      assert.equal(g.s.party[0].hp,hp);
      assert.equal(JSON.stringify(g.s.bag),bag);
    });
  }
}
