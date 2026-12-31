'use strict';
/** Bad benchmark options must fail before Chrome or a server starts. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const tool=path.join(__dirname,'../../tools/frame-bench.js');
const {parse}=require(tool);

const usual=parse([]);
assert.equal(usual.frames,240);assert.equal(usual.repeat,3);
assert.equal(usual.root,path.join(__dirname,'../..'));
const chosen=parse(['--frames','20','--repeat','1','--scene','fight','--device','phone']);
assert.deepEqual([chosen.frames,chosen.repeat,chosen.scene,chosen.device],[20,1,'fight','phone']);

for(const name of ['frames','repeat'])for(const value of ['Infinity','-Infinity','NaN','0','-1','20.5','1e400','9007199254740993','many'])
  assert.throws(()=>parse(['--'+name,value]),/whole number/,name+' accepted '+value);
for(const name of ['scene','device'])for(const value of ['constructor','toString','__proto__','nowhere'])
  assert.throws(()=>parse(['--'+name,value]),/Unknown/,name+' accepted '+value);
for(const args of [['--frame','60'],['--constructor','1'],['fight'],['--frames'],['--frames','--repeat']])
  assert.throws(()=>parse(args),/Unknown option|needs a value/,args.join(' '));

// The command itself must stop too, without looking for a browser.
const run=spawnSync(process.execPath,[tool,'--frames','Infinity'],{encoding:'utf8',timeout:10000,
  env:{...process.env,PUPPETEER_CORE:'/no/such/module',CHROME:'/no/such/browser'}});
assert.equal(run.status,1);assert.match(run.stderr,/--frames must be a whole number/);
console.log('Frame benchmark options · invalid values stop before launch');
