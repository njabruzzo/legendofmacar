'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const rear of [false,true])for(const pin of [false,true])
test('West crystal after Pordum, touch='+coarse+', rear='+rear+', pin='+pin,async()=>{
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
  if(coarse){drag(1,85,175,0,-33.25,32);drag(2,85,175,-38,0,19);drag(3,380,140,-277,0);}
  else{hold('w',28);hold('a',19);hold('ArrowLeft',15);}
  frame(100);
  const stone=()=>{
    assert.equal(g.nearby()?.act,'stone');
    assert.match(prompt.innerHTML,/data-cmd="use".*Sound the stone/);
    assert.equal(hint.innerHTML,'');
  };
  stone();
  if(coarse)drag(4,240,140,148,0);else hold('ArrowRight',8);
  frame(100);
  assert.equal(prompt.innerHTML,'');
  assert.match(hint.innerHTML,pin?/Compass follows your map pin/:/Follow the compass diamond to Fendur/);
  if(coarse)drag(5,388,140,-148,0);else hold('ArrowLeft',8);
  frame(100);stone();
  use();frame(100);
  assert(modal.open);
  assert.match(modal.innerHTML,/Crystal trail.*The answering stone.*The Cave-In.*north exit.*loose earth/);
  use('close');frame(100);
  assert(!modal.open);
  assert.equal(g.floor.pin,pin?6:undefined);
  assert.match(prompt.innerHTML,/Sound the stone/);
  assert.doesNotMatch(hint.innerHTML,/dismissGuide/);
  if(coarse)assert.equal(hint.innerHTML,'');
});
