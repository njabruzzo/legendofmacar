'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const bearing=(p,o)=>Math.atan2(o.x-p.x,p.y-o.y);

for(const [floor,ix,x,y] of [[6,5,32.19,34.62],[6,9,48.16,19.11],[9,6,.19,18.86]]){
  for(const input of ['E','repeat','turn']){
    test(`Floor ${floor} room ${ix} · draw a rune beside a lateral plate · ${input}`,async()=>{
      const coarse=input!=='E';
      const {game:g,frame,elements,document,listeners}=await boot({coarse,audio:{innerWidth:480,innerHeight:280}});
      for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
      g.s.ix=ix;
      const bowl=g.area.props.find(o=>o.brazier),plate=g.area.trap;
      Object.assign(g.p,{x,y,yaw:bearing({x,y},bowl),pitch:0});
      const side=Math.acos(Math.cos(bearing(g.p,plate)-g.p.yaw));
      assert(side>.67&&side<Math.PI/2);
      const distance=Math.hypot(plate.x-x,plate.y-y);
      assert(distance>.68&&distance<.96);
      assert(g.world.free(x,y,.29)&&g.canReachProp(bowl));
      g.s.focus=1;
      assert(g.hostile(g.room));
      assert.equal(g.nearby()?.act,'trap');
      g.passUnseen(ix);
      g.s.focus=3;
      assert.equal(g.nearby()?.act,'trap');
      g.s.focus=1;
      g.p.yaw-=.2;
      assert.equal(g.nearby()?.act,'trap');
      g.p.yaw=bearing(g.p,plate);
      assert.equal(g.nearby()?.act,'trap');
      g.p.yaw=bearing(g.p,bowl);
      frame(100);
      assert.match(elements.prompt.innerHTML,/Draw one rune/);
      const use=(pointerId,timeStamp,repeat=false)=>{
        if(!coarse)return listeners.keydown({key:'e',repeat,preventDefault(){}});
        const target={dataset:{cmd:'use'},closest(){return this;}};
        document.elementFromPoint=()=>target;
        for(const type of ['pointerdown','pointerup','click']){
          listeners[type]({type,target,pointerType:'touch',pointerId,isPrimary:true,isTrusted:true,
            button:0,clientX:240,clientY:196,detail:type==='click'?1:0,timeStamp:timeStamp+(type==='pointerdown'?0:8)});
        }
      };
      const hp=g.s.party[0].hp;
      g.roll=()=>1;
      use(11,1000);
      assert.equal(g.s.focus,2);
      assert(g.floor.spentBraziers[ix]&&!g.floor.traps[ix]);
      if(input==='turn')g.p.yaw=bearing(g.p,plate);
      frame(120);
      assert.match(elements.prompt.innerHTML,/Disarm/);
      use(12,1120,true);
      if(input!=='turn'){
        assert(!g.floor.traps[ix]);
        assert.equal(g.s.party[0].hp,hp);
        g.p.yaw=bearing(g.p,plate);
        frame(100);
        use(13,1220);
      }
      assert(g.floor.traps[ix]);
      assert.equal(g.s.focus,2);
    });
  }
}
