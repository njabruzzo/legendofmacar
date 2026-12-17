'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2',options=id+'.options',checkpoint=id+'.checkpoint';

async function open(data,reject=()=>false){
  const h=await bootPlay({localStorage:{
    getItem:key=>data.get(key)??null,
    setItem(key,value){
      if(reject(key))throw Error('Temporary refusal');
      data.set(key,value);
    }
  }});
  const click=cmd=>h.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd}})}});
  const key=key=>h.listeners.keydown({key,preventDefault(){}});
  key('Escape');
  return {...h,modal:h.elements.modal,click,key};
}

test('Mute and channel levels survive dismissal, a reload and unmuting from the mixer',async()=>{
  const levels={music:0,ambience:34,effects:96};
  const data=new Map([[options,JSON.stringify({levels,sound:true})]]);
  const h=await open(data);
  h.click('sound');h.click('close');h.key('Escape');
  assert.match(h.modal.innerHTML,/data-cmd="sound"[^>]*aria-label="Sound off"/);
  const reload=await open(data);
  assert.match(reload.modal.innerHTML,/data-cmd="sound"[^>]*aria-label="Sound off"/);
  reload.key('v');reload.click('close');
  assert.deepEqual(JSON.parse(data.get(options)).levels,levels);
  const again=await open(data);
  assert.match(again.modal.innerHTML,/data-cmd="sound"[^>]*aria-label="Sound on"/);
  for(const [name,value] of Object.entries(levels))
    assert.match(again.modal.innerHTML,new RegExp('data-level="'+name+'"[^>]*value="'+value+'"'));
});

test('A failed mute write gives feedback and leaves checkpoints usable',async()=>{
  const original=JSON.stringify({sound:true});
  const data=new Map([[options,original]]);
  let refuse=true;
  const h=await open(data,key=>key===options&&refuse);
  const status={textContent:''};
  h.modal.querySelector=selector=>selector==='[data-settings-status]'?status:null;
  h.click('sound');
  assert.match(status.textContent,/Settings not saved/);
  assert.equal(data.get(options),original);
  h.click('close');h.frame(3000);h.key('Escape');
  assert.match(h.modal.innerHTML,/role="status"[^>]*>Settings not saved/);
  assert.match(h.modal.innerHTML,/aria-label="Sound off"/);
  assert.doesNotMatch(h.modal.innerHTML,/data-cmd="save"[^>]*disabled/);
  h.click('save');
  assert.equal(JSON.parse(data.get(checkpoint)).xp,h.game.s.xp);
  refuse=false;
  h.key('Escape');h.key('v');
  assert.equal(status.textContent,'');
  h.key('v');h.click('close');
  const reload=await open(data);
  assert.match(reload.modal.innerHTML,/aria-label="Sound off"/);
  assert.doesNotMatch(reload.modal.innerHTML,/Settings not saved/);
});

test('Retry dismisses only the temporary settings warning',async()=>{
  let refuse=true;
  const h=await open(new Map(),key=>key===options&&refuse);
  h.click('close');h.key('v');
  const notice=h.elements.notice;
  assert.match(notice.innerHTML,/Settings not saved/);
  assert.equal(notice.hidden,false);
  refuse=false;h.key('v');
  assert.equal(notice.hidden,true);
  refuse=true;h.key('v');
  h.key('x');
  assert.doesNotMatch(notice.innerHTML,/Settings not saved/);
  refuse=false;h.key('v');
  assert.equal(notice.hidden,false,'Leave unrelated gameplay guidance visible');
});
