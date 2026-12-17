'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

test('A duergar’s advice stays in the journal only while the Eye holds the hall',async()=>{
  const {game:g,elements,listeners}=await bootPlay();
  function journal(){
    const key=()=>listeners.keydown({key:'j',preventDefault(){}});
    key();
    const html=elements.modal.innerHTML;
    key();
    return html;
  }
  const advice=/duergar.*hammer.*blink.*runes/i;
  for(let n=2;n<=8;n++){
    g.floor.lever=true;
    g.command('travel',n);
    if(n<8)assert.doesNotMatch(journal(),advice);
  }
  assert.match(journal(),advice);
  g.mobs.find(m=>m.key==='beholder').hp=0;
  g.cleanup();
  assert.equal(g.floor.boss,true);
  assert.doesNotMatch(journal(),advice);
});

test('The gaze pauses rune buttons and shortcuts until the next casting window',async()=>{
  const {game:g,elements,listeners}=await bootPlay();
  const key=key=>listeners.keydown({key,preventDefault(){}});
  const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
  for(let n=2;n<=8;n++){
    g.floor.lever=true;
    g.command('travel',n);
  }
  g.s.party.forEach(p=>{p.up=true;p.hp=p.max;});
  g.chooseRing('macar');
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  Object.assign(g.p,{x:eye.x,y:eye.y+2,yaw:0});
  g.alert(eye.ix);
  assert.ok(g.suppressed);
  const modal=elements.modal,note=/Eye blocks runes.*blink/;
  const buttons=()=>modal.innerHTML.match(/<button[^>]*data-cmd="power"[^>]*>/g);
  const focus=g.s.focus;
  for(const blocked of [true,false]){
    for(const [cmd,arg] of [['pack'],['hero','0'],['hero','3'],['powers']]){
      click(cmd,arg);
      assert.equal(note.test(modal.innerHTML),blocked,cmd);
      if(cmd!=='pack'){
        assert.equal(buttons().length,cmd==='powers'?5:1);
        for(const button of buttons())assert.equal(button.includes(' disabled'),blocked);
      }
      if(blocked&&cmd==='powers'){
        for(const digit of '12345')key(digit);
        assert.ok(modal.open);
        assert.equal(g.s.focus,focus);
      }
      click('close');
    }
    click('journal');
    assert.equal(modal.innerHTML.includes('Inactive inside the gaze'),blocked);
    click('close');
    if(blocked)g.setGaze(eye,false);
  }
  key('r');key('4');
  assert.equal(modal.open,false);
  assert.equal(g.s.focus,focus-1);
});
