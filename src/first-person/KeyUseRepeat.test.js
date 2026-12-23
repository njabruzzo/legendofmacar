'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,x,y,source] of [
  [6,5,32.19,34.62,'brazier'],
  [7,4,.6,28.31,'barrel'],
  [1,13,67.67,15.24,'tools']
])for(const [key,delay,turn,blocked] of [
  ['e',75,false,true],['Enter',250,false,true],
  ['e',251,false,false],['Enter',75,true,false]
]){
  test('Use '+source+' then '+key+' after '+delay+' ms, turn='+turn,async()=>{
    const {game:g,listeners,frame}=await boot();
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    for(const foe of g.floor.foes[ix]||[])foe.hp=0;
    g.cleanup();
    const prop=source==='tools'?g.area.tools:g.area.props.find(o=>source==='barrel'?o.name==='Barrel':o.brazier);
    const face=o=>Math.atan2(o.x-x,y-o.y);
    g.s.focus=1;
    Object.assign(g.p,{x,y,yaw:face(prop),pitch:-.35});
    frame(100);
    assert.equal(g.nearby()?.act,source);
    const press=timeStamp=>{
      listeners.keydown({key,timeStamp,repeat:false,preventDefault(){}});
      listeners.keyup({key,timeStamp:timeStamp+30});
    };
    g.roll=()=>1;
    press(1000);
    assert(source==='brazier'?g.floor.spentBraziers[ix]:g.floor.searched.includes(ix));
    const next=g.nearby();
    const seal=source==='tools';
    assert.equal(next?.act,seal?'panel':'trap');
    const taken=()=>seal?g.floor.open[ix]:g.floor.traps[ix];
    const hp=g.s.party[0].hp,xp=g.s.xp;
    if(turn)g.p.yaw=face(next);
    frame(delay);
    press(1000+delay);
    if(blocked){
      assert(!taken());
      assert.equal(g.s.party[0].hp,hp);
      assert.equal(g.s.xp,xp);
      // A fresh third press always works, even inside the first window.
      press(1040+delay);
    }
    assert(taken());
    if(seal)assert.equal(g.s.xp,xp+120);
    else assert(g.s.party[0].hp<hp);
  });
}

test('Changing from E to Enter after searching does not open the forge behind Macar',async()=>{
  const {game:g,listeners,frame,elements}=await boot();
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=7;
  for(const foe of g.floor.foes[7]||[])foe.hp=0;
  g.cleanup();
  const {x,y}=g.area.tools;
  Object.assign(g.p,{x:1.68,y:30.9,pitch:-.55,yaw:Math.atan2(x-1.68,30.9-y)});
  frame(100);
  assert.equal(g.nearby()?.act,'tools');
  listeners.keydown({key:'e',timeStamp:1000,preventDefault(){}});
  listeners.keydown({key:'e',timeStamp:1020,repeat:true,preventDefault(){}});
  listeners.keyup({key:'e',timeStamp:1040});
  frame(100);
  assert.equal(g.nearby()?.act,'forge');
  listeners.keydown({key:'Enter',timeStamp:1100,preventDefault(){}});
  assert(!elements.modal.open);
  listeners.keyup({key:'Enter',timeStamp:1140});
  listeners.keydown({key:'Enter',timeStamp:1180,preventDefault(){}});
  assert(elements.modal.open);
  assert.match(elements.modal.innerHTML,/Field crafting/);
});

for(const key of ['Enter',' ']){
  test('Native focused Use then Enter after the prompt loses focus, key='+key,async()=>{
    const {game:g,listeners,frame}=await boot();
    for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=5;
    g.passUnseen(5);
    g.s.focus=1;
    const bowl=g.area.props.find(o=>o.brazier);
    Object.assign(g.p,{x:32.19,y:34.62,yaw:Math.atan2(bowl.x-32.19,34.62-bowl.y)});
    frame(100);
    const target={dataset:{cmd:'use'},closest(){return this;},
      matches:s=>s==='button[data-cmd]:focus-visible'};
    const hp=g.s.party[0].hp;
    g.roll=()=>1;
    listeners.keydown({key,target,timeStamp:1000,preventDefault(){assert.fail('Native activation suppressed');}});
    if(key===' ')listeners.keyup({key,timeStamp:1010});
    listeners.click({target,detail:0,timeStamp:1011});
    if(key==='Enter')listeners.keyup({key,timeStamp:1020});
    frame(100);
    assert.equal(g.s.focus,2);
    assert.equal(g.nearby()?.act,'trap');
    listeners.keydown({key:'Enter',timeStamp:1111,preventDefault(){}});
    assert(!g.floor.traps[5]);
    assert.equal(g.s.party[0].hp,hp);
  });
}
