'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const rear of [false,true])for(const pin of [false,true])
test('Cave-In dig during directions, touch='+coarse+', rear='+rear+', pin='+pin,async()=>{
  const {game:g,frame,listeners:l,elements:{hint,prompt,modal,notice}}=await boot({coarse,audio:{innerWidth:460,innerHeight:250}});
  const key=(key,down=true)=>l[down?'keydown':'keyup']({key,preventDefault(){}});
  const use=(cmd='use')=>coarse?l.click({target:{closest:()=>({dataset:{cmd}})},detail:1}):key('e');
  const pad=(type,clientY,timeStamp)=>l[type]({type,pointerId:4,pointerType:'touch',button:0,timeStamp,clientX:72,clientY,target:{closest:()=>null}});
  if(rear)key('o');
  frame(50);use();
  for(let i=0;i<50&&!modal.open;i++)frame(50);
  assert(modal.open);use('close');
  if(pin)g.command('pin',6);
  if(coarse){pad('pointerdown',180,0);pad('pointermove',147,20);}else key('w');
  for(let n=0;n<65&&g.p.y>48.1;n++)frame(100);
  if(coarse)pad('pointerup',147,6000);else key('w',false);
  const site=g.items.find(o=>o.act==='dig'),{gp,ironstone}=g.s.bag;
  assert.equal(g.s.ix,site.ix);
  assert.match(hint.innerHTML,/dismissGuide/);
  const yaw=Math.atan2(site.x-g.p.x,g.p.y-site.y);
  for(let i=1;i<=3;i++){
    g.p.yaw=yaw;frame(100);
    assert(prompt.innerHTML.includes('dig '+i+' of 3'));
    assert.equal(hint.innerHTML,'');
    use();frame(100);
    assert.equal(g.floor.dig,i);
    assert.equal(g.s.bag.gp,gp+(i===3?6:0));
    assert.equal(g.s.bag.ironstone,ironstone+(i===3?1:0));
    assert.match(notice.innerHTML,[null,/Loose stones shift/,/A buried chest/,/Buried cache · 6 gold and 1 ironstone/][i]);
    assert.equal(notice.className,coarse?'dig-report':'');
    if(i<3){g.p.yaw=0;frame(100);assert.match(hint.innerHTML,/dismissGuide/);}
  }
  assert(!g.items.some(o=>o.act==='dig'));
  assert.equal(prompt.innerHTML,'');
  assert.match(hint.innerHTML,/dismissGuide/);
  assert.equal(g.floor.pin,pin?6:undefined);
  g.command('use');frame(100);
  assert.equal(g.s.bag.gp,gp+6);
  assert.equal(g.s.bag.ironstone,ironstone+1);
});
