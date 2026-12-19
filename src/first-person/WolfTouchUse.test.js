'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const mode of ['touch','click','keyboard'])for(const [act,x,y,end] of [['dig',-.45,19.25,278],['trap',1,17.57,300]]){
  test('A swipe during Wolf Den '+act+' cannot commit the other action via '+mode,async()=>{
    const {game:g,frame,document,listeners,elements}=await boot({
      coarse:true,audio:{innerWidth:390,innerHeight:844}
    });
    for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
    const mound=g.items.find(i=>i.act==='dig'),ix=mound.ix;
    const plate=g.items.find(i=>i.act==='trap'&&i.ix===ix);
    g.s.ix=ix;g.alert(ix);
    for(const foe of g.floor.foes[ix])foe.hp=0;
    g.cleanup();
    const target=act==='dig'?mound:plate;
    Object.assign(g.p,{x,y,yaw:Math.atan2(target.x-x,y-target.y),pitch:-.5});
    // Reuse the mounted button until Play writes new prompt markup.
    const world={closest:()=>null};
    let button,markup;
    Object.defineProperty(elements.prompt,'innerHTML',{
      get(){return markup;},
      set(value){
        markup=value;
        const data=value.match(/data-cmd="(use)" data-arg="([^"]*)"/);
        button=data?{dataset:{cmd:data[1],arg:data[2]},closest(){return this;}}:null;
      }
    });
    document.elementFromPoint=()=>button;
    function send(type,id,X=195){
      listeners[type]({type,pointerType:'touch',pointerId:id,isPrimary:id===1,button:0,
        clientX:X,clientY:id===1?400:490,target:id===1?world:button,
        detail:type==='click'?1:0,preventDefault(){}});
    }
    frame(100);
    send('pointerdown',1,270);send('pointermove',1,275);frame(80);
    const before=button;
    assert.match(markup,act==='dig'?/Dig loose earth/:/Disarm the pressure plate/);
    function activate(){
      if(mode==='keyboard')listeners.keydown({key:'e',preventDefault(){}});
      else if(mode==='click')listeners.click({target:button,pointerType:'mouse',detail:1});
      else {send('pointerup',2);send('click',2);}
    }
    if(mode==='touch')send('pointerdown',2);
    frame(16);frame(16);
    send('pointermove',1,end);frame(16);
    const other=act==='dig'?'trap':'dig';
    assert.equal(g.nearby()?.act,other);
    assert.equal(button,before,'HUD has not redrawn yet');
    activate();
    assert(!g.floor.traps[ix],'Stale tap disarmed the plate');
    assert(!g.floor.dig,'Stale tap dug the mound');
    assert.match(markup,other==='dig'?/Dig loose earth/:/Disarm the pressure plate/);
    if(mode==='touch')send('pointerdown',2);
    activate();
    assert.equal(!!g.floor.traps[ix],other==='trap');
    assert.equal(g.floor.dig||0,other==='dig'?1:0);
    send('pointerup',1,end);
  });
}
