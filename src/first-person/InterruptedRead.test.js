'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2',safe=id+'.safe',cp=id+'.checkpoint';

async function launch(data,fail){
  const localStorage={
    getItem(key){
      if(key===fail){fail=null;throw Error('Temporary read failure');}
      return data.get(key)??null;
    },
    // Storage accepts writes even immediately after a failed read.
    setItem(key,value){data.set(key,value);}
  };
  const h=await bootPlay({localStorage});
  h.click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  h.hide=()=>{
    h.document.hidden=true;h.listeners.visibilitychange();h.listeners.blur();h.listeners.pagehide();
    h.document.hidden=false;h.listeners.visibilitychange();
  };
  return h;
}
async function saves(){
  const data=new Map(),h=await launch(data);
  h.frame(3000);
  h.click('use'); // Raise Pordum, before the animation completes.
  assert.equal(h.game.allies,1);
  h.click('menu');h.click('save');
  return data;
}

test('A failed primary read cannot turn a temporary fallback into a permanent rewind',async()=>{
  const data=await saves(),original=new Map(data);
  const h=await launch(data,id);
  assert.equal(h.game.allies,0,'Older fallback is playable');
  h.hide();h.click('close');h.click('use');h.frame(3000);
  assert.deepEqual(data,original,'Blur, hiding, page exit, commands and periodic saves preserve every slot');
  h.click('menu');
  assert.match(h.elements.modal.innerHTML,/Autosave is paused/);
  h.click('load');h.click('restore');h.hide();
  assert.equal(h.game.allies,1);
  assert.deepEqual(data,original,'Loading a checkpoint does not clear the lock');
  const reload=await launch(data);
  assert.equal(reload.game.allies,1);
  assert.ok(reload.game.canChooseRing);
  reload.click('journal');reload.click('close');reload.frame(3000);
  assert.equal(JSON.parse(data.get(safe)).xp,reload.game.s.xp,'Normal saving resumes on a clean reload');
});

test('Only a confirmed new expedition replaces the protected autosaves',async()=>{
  const data=await saves(),original=new Map(data);
  const h=await launch(data,id);
  h.click('menu');h.click('reset');h.click('close');h.hide();
  assert.deepEqual(data,original);
  h.click('reset');h.click('fresh');
  assert.equal(h.game.allies,0);
  for(const slot of [id,safe])assert.equal(JSON.parse(data.get(slot)).xp,h.game.s.xp);
  h.click('use');h.frame(3000);
  for(const slot of [id,safe])assert.equal(JSON.parse(data.get(slot)).xp,h.game.s.xp);
  assert.equal(data.get(cp),original.get(cp));
});

test('An unread fallback cannot be shadowed by a new primary',async()=>{
  for(const slot of [safe,cp]){
    const data=await saves();data.delete(id);
    if(slot===cp)data.delete(safe);
    const original=new Map(data),h=await launch(data,slot);
    h.frame(3000);h.hide();
    assert.deepEqual(data,original);
    assert.match(h.elements.notice.innerHTML,/Autosave is paused/);
  }
});

test('An unread optional backup or checkpoint is protected independently',async()=>{
  const data=await saves(),original=new Map(data);
  const backup=await launch(data,safe);
  backup.frame(3000);
  assert.equal(data.get(safe),original.get(safe));
  const h=await launch(data,cp);
  h.click('menu');
  assert.match(h.elements.modal.innerHTML,/data-cmd="save"[^>]*disabled/);
  h.game.s.bag.gp+=10;
  h.click('save'); // Stale button activation must also be rejected.
  assert.equal(data.get(cp),original.get(cp));
  assert.match(h.elements.notice.innerHTML,/not saved/i);
  h.click('menu');h.click('save');
  assert.equal(JSON.parse(data.get(cp)).bag.gp,h.game.s.bag.gp,'An explicit save works after a successful reread');
  assert.match(h.elements.notice.innerHTML,/Checkpoint saved/);
});

test('An unread pre-fight save cannot replace a legacy retry with a new expedition',async()=>{
  const data=await saves(),h=await launch(data);
  h.frame(3000);
  h.game.s.party[0].hp=1;h.game.timers.poison=.01;
  h.frame();
  assert.equal(h.elements.modal.className,'dead');
  const death=JSON.parse(data.get(id));delete death._retry;
  data.set(id,JSON.stringify(death));
  const original=new Map(data);
  const blocked=await launch(data,safe);
  assert.match(blocked.elements.modal.innerHTML,/Reload to retry/);
  blocked.hide();blocked.click('retry');blocked.frame(3000);
  assert.ok(blocked.game.s.dead,'A stale retry click cannot silently restart');
  assert.deepEqual(data,original);
  const retry=await launch(data);
  retry.click('retry');
  assert.equal(retry.game.allies,1);
  assert.ok(!retry.game.s.dead);
  assert.equal(data.get(cp),original.get(cp));
});

test('A rejected manual write can be retried without discarding the session',async()=>{
  const data=await saves(),original=data.get(cp);
  const h=await launch(data);
  h.game.s.bag.gp+=11;
  const write=data.set.bind(data);
  data.set=(key,value)=>{
    if(key===cp)throw Error('Temporary quota error');
    return write(key,value);
  };
  h.click('menu');h.click('save');
  assert.equal(data.get(cp),original);
  assert.match(h.elements.notice.innerHTML,/not saved/i);
  data.set=write;
  h.click('menu');
  assert.doesNotMatch(h.elements.modal.innerHTML,/data-cmd="save"[^>]*disabled/);
  h.click('save');
  assert.match(h.elements.notice.innerHTML,/Checkpoint saved/);
  assert.equal(JSON.parse(data.get(cp)).bag.gp,h.game.s.bag.gp);
});

for(const slot of [id,safe])test('A failed automatic write still permits a manual checkpoint after recovery of '+slot,async()=>{
  const data=await saves(),h=await launch(data);
  const write=data.set.bind(data);
  let failures=0;
  data.set=(key,value)=>{
    if(key===slot){failures++;throw Error('Temporary quota error');}
    return write(key,value);
  };
  h.game.s.bag.gp++; // Force a changed snapshot before simulating quota failure.
  h.frame(3000);
  assert.ok(failures>0,'Expected an automatic write to '+slot);
  data.set=write;
  h.game.s.bag.gp+=17;
  h.click('menu');
  assert.doesNotMatch(h.elements.modal.innerHTML,/data-cmd="save"[^>]*disabled/);
  h.click('save');
  assert.match(h.elements.notice.innerHTML,/Checkpoint saved/);
  assert.equal(JSON.parse(data.get(cp)).bag.gp,h.game.s.bag.gp);
});

test('An unread unrelated backup cannot freeze a fight with broken embedded history',async()=>{
  const data=await saves(),backup=data.get(safe);
  const state=JSON.parse(data.get(id));
  state.combat={round:3};
  state._retry={kind:'beforeFight',state:null};
  data.set(id,JSON.stringify(state));
  const h=await launch(data,safe);
  h.game.s.bag.gp+=13;
  h.click('menu');h.click('save');
  h.hide();
  for(const slot of [id,cp]){
    const saved=JSON.parse(data.get(slot));
    assert.equal(saved.bag.gp,h.game.s.bag.gp);
    assert.equal(saved._retry.kind,'checkpoint');
    assert.equal(saved._retry.state.bag.gp,state.bag.gp);
  }
  assert.equal(data.get(safe),backup);
});
