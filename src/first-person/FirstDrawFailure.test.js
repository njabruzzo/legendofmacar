'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

test('A failed first draw reports the view error and leaves browser saves untouched',async()=>{
  const writes=[];
  const {startupFailure,document,listeners}=await boot({
    firstDrawError:new Error('First draw failed'),
    localStorage:{getItem(){return null;},setItem(key){writes.push(key);}}
  });
  assert.equal(startupFailure,'The dungeon view could not start.');
  assert(!document.getElementById('loading').hidden);
  listeners.blur();
  document.hidden=true;
  listeners.visibilitychange();
  listeners.pagehide({persisted:true});
  listeners.pagehide({persisted:false});
  assert.deepEqual(writes,[]);
});
