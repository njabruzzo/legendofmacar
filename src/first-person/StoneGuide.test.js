'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

const caveCrystal={
  act:'stone',label:'Sound the stone',strafe:17,dragY:-33.06,
  direction:/Follow the compass diamond/,story:/Crystal trail.*The answering stone.*The Cave-In.*loose earth.*You’re here/
};
const routes=[
  {...caveCrystal,name:'East Cave-In crystal',east:true,forward:87,ticks:100},
  {...caveCrystal,name:'West Cave-In crystal',east:false,forward:115,ticks:132},
  {act:'stone',label:'Sound the stone',forward:28,strafe:19,dragY:-33.25,ticks:32,
   direction:/Follow the compass diamond to Fendur/,story:/Crystal trail.*The answering stone.*The Cave-In.*north exit.*loose earth/},
  {act:'remains',label:'Examine bones',forward:87,strafe:5,dragY:-33.06,ticks:100,
   direction:/Follow the compass diamond/,story:/Vault trail.*Among the bones.*The Deep Seam.*south exit.*west wall/}
];
for(const route of routes)
for(const coarse of [false,true])for(const rear of [false,true])for(const pin of [false,true])
test((route.name||route.label)+' after Pordum, touch='+coarse+', rear='+rear+', pin='+pin,async()=>{
  const {game:g,frame,listeners:l,elements:{prompt,hint,modal}}=await boot({coarse,audio:{innerWidth:460,innerHeight:250}});
  const key=(key,down=true)=>l[down?'keydown':'keyup']({key,preventDefault(){}});
  const use=(cmd='use')=>coarse?l.click({target:{closest:()=>({dataset:{cmd}})},detail:1}):key('e');
  const hold=(k,n)=>{key(k);for(let i=0;i<n;i++)frame(50);key(k,false);};
  const drag=(id,x,y,dx,dy,ticks=0)=>{
    const point=(type,clientX,clientY)=>l[type]({type,pointerId:id,pointerType:'touch',button:0,clientX,clientY,target:{closest:()=>null}});
    point('pointerdown',x,y);point('pointermove',x+dx,y+dy);
    for(let i=0;i<ticks;i++)frame(50);
    point('pointerup',x+dx,y+dy);
  };
  if(rear)key('o');
  frame(50);use();
  for(let i=0;i<50&&!modal.open;i++)frame(50);
  assert(modal.open);use('close');
  if(pin)g.command('pin',6);
  if(coarse){
    drag(1,85,175,0,route.dragY,route.ticks);
    drag(2,85,175,route.east?38:-38,0,route.strafe);
    if(route.east){
      drag(3,240,140,138,0);
      drag(4,240,140,139,0);
    }else drag(3,380,140,-277,0);
  }else{
    hold('w',route.forward);
    hold(route.east?'d':'a',route.strafe);
    hold(route.east?'ArrowRight':'ArrowLeft',15);
  }
  frame(100);
  const checkPrompt=()=>{
    const target=g.nearby();
    assert.equal(target?.act,route.act);
    if(route.east!=null){
      assert.equal(target.ix,1);
      assert.equal(target.x>g.p.x,route.east);
    }
    assert.match(prompt.innerHTML,new RegExp('data-cmd="use".*'+route.label));
    assert.equal(hint.innerHTML,'');
  };
  checkPrompt();
  if(coarse)drag(5,240,140,148,0);else hold('ArrowRight',8);
  frame(100);
  assert.equal(prompt.innerHTML,'');
  assert.match(hint.innerHTML,pin?/Compass follows your map pin/:route.direction);
  if(coarse)drag(6,388,140,-148,0);else hold('ArrowLeft',8);
  frame(100);checkPrompt();
  use();frame(100);
  assert(modal.open);
  assert.match(modal.innerHTML,route.story);
  use('close');frame(100);
  assert(!modal.open);
  assert.equal(g.floor.pin,pin?6:undefined);
  assert(prompt.innerHTML.includes(route.label));
  assert.doesNotMatch(hint.innerHTML,/dismissGuide/);
  if(coarse)assert.equal(hint.innerHTML,'');
});
