'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

const entry='https://example.org/game/first-person.html?room=West+Rats&tag=one&tag=two#map';
function browser(software,href=entry){
  const writes=[],navigations=[],edits=[];
  const localStorage={
    getItem:key=>key.endsWith('.options')?JSON.stringify({software}):null,
    setItem:key=>writes.push(key)
  };
  const location={
    href,search:new URL(href).search,
    reload:()=>navigations.push('reload'),
    replace:url=>navigations.push(String(url))
  };
  const state={step:7};
  const history={state,replaceState(value,title,url){
    edits.push({value,url:String(url)});
    location.href=String(url);
    location.search=new URL(url).search;
  }};
  return {options:{localStorage,audio:{URL,location,history}},writes,navigations,edits,state};
}

async function checkRestore(env,active,preferred){
  const h=await boot(env.options);
  const calls=[];
  h.view.prepare=software=>calls.push(software);
  h.elements.scene.events.webglcontextlost({preventDefault(){}});
  h.elements.scene.events.webglcontextrestored();
  assert.deepEqual(calls,[active]);
  assert(h.elements.modal.innerHTML.includes('Graphics after reload · '+(preferred?'Software':'Auto')));
  assert(!env.writes.some(key=>key.endsWith('.options')));
  assert.deepEqual(env.navigations,[]);
}

for(const preferred of [false,true]){
  const mode=preferred?'auto':'software';
  test('First draw failure offers a deliberate one-time switch to '+mode,async()=>{
    const start=browser(preferred);
    const failed=await boot({...start.options,firstDrawError:Error('No first frame')});
    const button=failed.elements['retry-software'];
    assert.equal(button.hidden,false);
    assert.equal(button.textContent,preferred?'Try automatic graphics':'Try software graphics');
    assert.deepEqual(start.navigations,[]);
    assert.deepEqual(start.edits,[]);
    button.events.click();
    failed.listeners.blur();
    failed.listeners.pagehide({persisted:false});
    assert.deepEqual(start.writes,[]);
    const url=new URL(entry);
    url.searchParams.set('graphicsOnce',mode);
    assert.deepEqual(start.navigations,[url.href]);

    const retry=browser(preferred,url.href);
    await checkRestore(retry,!preferred,preferred);
    assert.deepEqual(retry.edits,[{value:retry.state,url:entry}]);
    const next=browser(preferred,retry.options.audio.location.href);
    await checkRestore(next,preferred,preferred);
    assert.deepEqual(next.edits,[]);
  });

  test('Unknown graphicsOnce leaves the URL and '+(preferred?'Software':'Auto')+' preference intact',async()=>{
    const env=browser(preferred,entry.replace('#map','&graphicsOnce=invalid#map'));
    await checkRestore(env,preferred,preferred);
    assert.deepEqual(env.edits,[]);
  });
}

test('A failed software retry offers Auto even when the original preference was Auto',async()=>{
  const env=browser(false,entry.replace('#map','&graphicsOnce=software#map'));
  const failed=await boot({...env.options,firstDrawError:Error('Software failed')});
  const button=failed.elements['retry-software'];
  assert.equal(button.textContent,'Try automatic graphics');
  assert.deepEqual(env.navigations,[]);
  button.events.click();
  assert.deepEqual(env.navigations,[entry.replace('#map','&graphicsOnce=auto#map')]);
  assert.deepEqual(env.writes,[]);
});

test('A file viewer that blocks history edits can still start in Software',async()=>{
  const env=browser(false,'file:///game/Macar-Underworld.html?graphicsOnce=software');
  env.options.audio.history.replaceState=()=>{throw Error('History blocked');};
  await checkRestore(env,true,false);
});
