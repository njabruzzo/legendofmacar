'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const entry=fs.readFileSync(path.resolve(__dirname,'../../first-person.html'),'utf8');
const inline=entry.match(/<script>([\s\S]*?)<\/script>/);

function start(){
  assert(inline&&inline.index<entry.indexOf('<script src='),'Recovery loads before external scripts');
  const status={},heading={},retry={hidden:true,focus(){this.focused=true;},addEventListener(name,fn){this[name]=fn;}};
  const screen={querySelector:q=>q==='h1'?heading:status};
  let timer,error,reloads=0;
  const window={
    addEventListener(name,fn,capture){assert.equal(name,'error');assert(capture);error=fn;},
    removeEventListener(name,fn,capture){assert.equal(name,'error');assert.equal(fn,error);assert(capture);error=null;}
  };
  vm.runInNewContext(inline[1],{
    window,document:{getElementById:id=>id==='loading'?screen:retry},
    location:{reload(){reloads++;}},
    setTimeout(fn,ms){assert.equal(ms,15000);timer=fn;return 7;},
    clearTimeout(id){assert.equal(id,7);timer=null;}
  });
  return {startup:window.MacarStartup,status,retry,heading,wait:()=>timer?.(),
    fail:tagName=>error?.({target:{tagName}}),reloads:()=>reloads};
}

test('A missing startup script offers one deliberate retry without starting a partial game',()=>{
  const h=start();
  h.fail('SCRIPT');
  h.wait();
  assert(h.startup.failed);
  assert.match(h.status.textContent,/game file/);
  assert(h.retry.focused&&!h.retry.hidden);
  assert.equal(h.reloads(),0);
  h.retry.click();
  assert.equal(h.reloads(),1);
});

test('Waiting does not abort a slow start or steal focus',()=>{
  const h=start();
  h.wait();
  assert(!h.startup.failed&&!h.retry.hidden&&!h.retry.focused);
  assert.match(h.status.textContent,/Still loading/);
  assert.equal(h.reloads(),0);
  h.startup.finish();
  h.fail('SCRIPT');
  assert(!h.startup.failed);
});

test('Completed startup removes the timer and error listener',()=>{
  const h=start();
  h.startup.finish();
  h.wait();
  h.fail('SCRIPT');
  assert(h.retry.hidden&&!h.startup.failed);
});

test('A queued retry cannot interrupt a slow start that finished successfully',()=>{
  const h=start();
  h.wait();
  const activate=h.retry.click;
  h.startup.finish();
  activate();
  assert.equal(h.reloads(),0);
  assert(h.retry.hidden);
});

test('Reload remains available during a slow start',()=>{
  const h=start();
  h.wait();
  h.retry.click();
  assert.equal(h.reloads(),1);
});
