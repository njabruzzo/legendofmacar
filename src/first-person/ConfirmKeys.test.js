'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

test('A held Enter cannot activate the next dialog command',async()=>{
  const {elements,listeners}=await bootPlay();
  const key=(key,repeat=false)=>{
    let prevented=false;
    listeners.keydown({key,repeat,preventDefault(){prevented=true;}});
    return prevented;
  };
  key('Escape');
  assert.equal(elements.modal.className,'menu');
  assert.equal(key('Enter',true),true,'Cancel native repeated activation while a panel is open');
  assert.equal(key('Enter'),false,'Fresh Enter remains a native click');
  assert.equal(key('Tab',true),false,'Do not capture native focus navigation');
  assert.equal(key('ArrowDown',true),false,'Do not capture scrolling');
});

for(const [cmd,confirm] of [['reset','fresh'],['load','restore']]){
  test(cmd+' starts on Cancel without disabling the explicit choice',async()=>{
    const data=new Map();
    const {game,elements,listeners}=await bootPlay({localStorage:{
      getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)
    }});
    if(cmd==='load')data.set('legendofmacar.underworld.book1.v2.checkpoint',JSON.stringify(game.s));
    const modal=elements.modal;
    let focused;
    // Resolve the primary action from the actual markup in the headless dialog.
    modal.querySelector=selector=>{
      if(selector!=='.primary:not(:disabled)')return null;
      const primary=modal.innerHTML.match(/class="choice primary" data-cmd="([^"]+)"/);
      if(primary)return {focus(){focused=primary[1];}};
    };
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    click('menu');
    assert.equal(focused,'close','Resume remains the menu default');
    focused=null;
    click(cmd);
    assert.equal(modal.className,cmd);
    assert.match(modal.innerHTML,new RegExp('data-cmd="'+confirm+'"'));
    assert.equal(focused,'close','Never preselect a progress replacement');
    click(focused);
    assert.equal(modal.open,false);
  });
}

test('Holding Dodge into a dialog cannot arm its focused button',async()=>{
  const {listeners}=await bootPlay();
  listeners.keydown({key:'Escape',preventDefault(){}});
  for(const [button,repeat] of [[true,true],[true,false],[false,true]]){
    let prevented=false;
    const target={matches:selector=>button&&selector==='button[data-cmd]'};
    listeners.keydown({key:' ',code:'Space',repeat,target,preventDefault(){prevented=true;}});
    assert.equal(prevented,button&&repeat);
  }
});
