'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2',slot=id+'.checkpoint';
const retry=/data-cmd="retryVictory"/;

async function lastTooth(){
  const {game:g}=await boot();
  // Isolate the final strike. Clear encounters and collect the two actual relics.
  for(let n=1;n<=10;n++){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(n>=8){
      const item=g.items.find(o=>o.act===['hammer','anvil','ritual'][n-8]);
      g.s.ix=item.ix;
      if(!g.floor.visited.includes(item.ix))g.floor.visited.push(item.ix);
      Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0,pitch:0});
      assert.equal(g.nearby().act,item.act);
      g.command('use');
    }
    if(n<10){g.floor.lever=true;g.command('travel',n+1);}
  }
  for(let i=0;i<6;i++)g.command('use');
  assert.equal(g.s.smashes,6);
  assert.equal(g.altarTeeth,1);
  return JSON.stringify(g.s);
}

for(const coarse of [false,true])for(const issue of ['quota','conflict','late conflict','unread','blur','blur conflict','post-save conflict']){
  test('Seventh strike protects victory and checkpoint on '+issue+', touch='+coarse,async()=>{
    const initial=await lastTooth(),before=JSON.parse(initial);
    const foreign=JSON.stringify({...before,days:before.days+1});
    const db=new Map([[id,initial],[slot,initial],[id+'.safe',initial]]);
    let denied=true,attempts=0;
    const localStorage={
      getItem(k){
        if(k===id&&issue==='unread')throw Error('Read denied');
        return db.get(k)??null;
      },
      setItem(k,v){
        if(k===id&&JSON.parse(v).won){
          attempts++;
          if(denied)throw Error('Quota exceeded');
        }
        db.set(k,v);
      }
    };
    const {game:g,frame,elements:{modal},listeners}=await boot({coarse,localStorage});
    const click=(cmd,isConnected=true)=>listeners.click({detail:1,
      target:{closest:()=>({dataset:{cmd},isConnected})}});
    frame(100);
    assert.equal(g.nearby().act,'smash');
    if(issue==='conflict'||issue==='unread')db.set(id,foreign);
    const original=db.get(id),backup=db.get(id+'.safe');
    if(coarse)click('use');
    else listeners.keydown({key:'e',preventDefault(){}});
    const check=()=>{
      assert(modal.open);
      assert.equal(modal.className,'won');
      assert(g.s.won);
      assert.equal(g.s.xp,before.xp+10000);
      assert.equal(g.s.smashes,7);
      assert.equal(db.get(slot),initial);
      assert.equal(db.get(id+'.safe'),backup);
    };
    check();
    assert.equal(db.get(id),original);
    assert.match(modal.innerHTML,/Victory not saved/);
    assert.doesNotMatch(modal.innerHTML,/Victory saved/);
    if(issue==='conflict'||issue==='unread'){
      assert.doesNotMatch(modal.innerHTML,retry);
      denied=false;
      click('retryVictory');
      listeners.pagehide({persisted:false});
      check();
      assert.equal(attempts,0);
      assert.equal(db.get(id),foreign);
      return;
    }

    assert.match(modal.innerHTML,retry);
    assert.equal(attempts,1);
    click('retryVictory',false);
    assert.equal(attempts,1);
    if(issue==='blur'||issue==='blur conflict'){
      denied=false;
      const conflict=issue==='blur conflict';
      if(conflict)db.set(id,foreign);
      listeners.blur();
      check();
      assert.doesNotMatch(modal.innerHTML,retry);
      assert.match(modal.innerHTML,conflict?/Victory not saved/:/Victory saved/);
      const saved=db.get(id);
      if(conflict)assert.equal(saved,foreign);
      else{
        const result=JSON.parse(saved);
        assert(result.won);
        assert.equal(result.smashes,7);
        assert.equal(result.xp,before.xp+10000);
      }
      click('retryVictory');
      listeners.pagehide({persisted:true});
      check();
      assert.equal(attempts,conflict?1:2);
      assert.equal(db.get(id),saved);
      return;
    }
    click('load');
    click('retryVictory');
    assert.equal(modal.className,'load');
    assert.equal(attempts,1);
    click('close');
    click('retryVictory');
    check();
    assert.equal(attempts,2);
    assert.match(modal.innerHTML,/Victory not saved/);
    assert.match(modal.innerHTML,retry);
    assert.equal(db.get(id),original);

    denied=false;
    if(issue==='late conflict')db.set(id,foreign);
    click('retryVictory');
    check();
    assert.doesNotMatch(modal.innerHTML,retry);
    click('retryVictory');
    check();
    if(issue==='late conflict'){
      assert.match(modal.innerHTML,/Victory not saved/);
      assert.equal(attempts,2);
      assert.equal(db.get(id),foreign);
    }else{
      assert.match(modal.innerHTML,/Victory saved/);
      assert.doesNotMatch(modal.innerHTML,/Victory not saved/);
      assert.equal(attempts,3);
      if(issue==='post-save conflict'){
        // A later tab can replace even a successfully retried victory.
        assert(JSON.parse(db.get(id)).won);
        db.set(id,foreign);
        listeners.blur();
        check();
        assert.match(modal.innerHTML,/Victory not saved/);
        assert.match(modal.innerHTML,/another tab/i);
        assert.doesNotMatch(modal.innerHTML,/Victory saved|data-cmd="retryVictory"/);
        click('retryVictory');
        listeners.pagehide({persisted:true});
        check();
        assert.equal(attempts,3);
        assert.equal(db.get(id),foreign);
        return;
      }
      const restored=await boot({coarse,localStorage});
      assert.equal(restored.elements.modal.className,'won');
      assert.equal(restored.game.s.xp,before.xp+10000);
      assert.equal(restored.game.s.smashes,7);
      assert.equal(db.get(slot),initial);
    }
  });
}
for(const issue of ['blocked','recovered','conflict','post-save conflict']){
  test('Retry graphics survives a victory save status change on blur · '+issue,async()=>{
    const initial=await lastTooth(),db=new Map([[id,initial],[slot,initial],[id+'.safe',initial]]);
    const foreign=JSON.stringify({...JSON.parse(initial),days:42});
    let denied=issue!=='post-save conflict';
    const {game:g,frame,view,listeners,elements:{modal}}=await boot({
      audio:{console:{error(){}}},
      localStorage:{getItem:k=>db.get(k)??null,setItem(k,v){
        if(k===id&&denied)throw Error('Quota exceeded');
        db.set(k,v);
      }}
    });
    const graphics=/data-cmd="retryGraphics"/;
    const title={focus(){},insertAdjacentHTML(position,html){modal.innerHTML+=html;}};
    modal.querySelector=selector=>selector==='#dialog-title'?title:
      selector==='[data-cmd="retryGraphics"]'&&graphics.test(modal.innerHTML)?{focus(){}}:
      selector==='[data-recovery]'?{remove(){modal.innerHTML=modal.innerHTML.replace(/<small data-recovery>.*?<\/small>/,'');}}:null;
    const click=cmd=>listeners.click({detail:1,target:{closest:()=>({dataset:{cmd}})}});
    frame(100);
    listeners.keydown({key:'e',preventDefault(){}});
    assert(g.s.won&&modal.open);
    assert.equal(retry.test(modal.innerHTML),denied);
    const render=view.render;
    view.render=()=>{throw Error('Graphics unavailable');};
    listeners.resize();
    view.render=render;
    assert.match(modal.innerHTML,graphics);
    const conflict=issue.endsWith('conflict');
    if(conflict)db.set(id,foreign);
    denied=issue==='blocked';
    listeners.blur();
    assert.equal(modal.className,'won');
    assert.equal(retry.test(modal.innerHTML),denied);
    if(conflict)assert.match(modal.innerHTML,/Another tab changed/);
    if(issue==='recovered')assert.match(modal.innerHTML,/Victory saved/);
    click('reset');
    assert.equal(modal.className,'won');
    assert.match(modal.innerHTML,graphics);
    click('retryGraphics');
    assert.doesNotMatch(modal.innerHTML,graphics);
    assert.equal(modal.className,'won');
    assert(g.s.won&&modal.open);
    if(denied){
      denied=false;
      click('retryVictory');
      assert.match(modal.innerHTML,/Victory saved/);
    }
    click('reset');
    assert.equal(modal.className,'reset');
    if(conflict)assert.equal(db.get(id),foreign);
    else assert(JSON.parse(db.get(id)).won);
    assert.equal(db.get(slot),initial);
    assert.equal(db.get(id+'.safe'),initial);
  });
}
