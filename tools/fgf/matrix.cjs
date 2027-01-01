// Validate a complete visible.cjs trial matrix from JSONL without loading the game.
'use strict';
const assert=require('node:assert/strict');
const policies=['full','held','tap','noBlock','noDodge','noCounter','skipBlock','skipDodge'];
const fixtures=['solo','room'], inputs=['keyboard','touch'];

function checkControls(row){
  const {policy,controls,frameMs,end}=row;
  const presses={attack:0,guard:0,dodge:0,forward:0};
  let held=null,last=0;
  for(const {cmd,on,ms} of controls){
    assert(Object.hasOwn(presses,cmd)&&typeof on==='boolean','invalid control');
    assert(Number.isInteger(ms)&&ms>=last&&ms<=end.ms&&ms%frameMs===0,'invalid edge time');
    if(on)assert(ms<end.ms,'press at or after trial end');
    last=ms;
    assert.equal(held,on?null:cmd,'overlapping or unmatched inputs');
    if(on)presses[cmd]++;
    held=on?cmd:null;
  }
  assert.equal(held,null,'unreleased control');
  if(policy==='held'||policy==='tap'){
    const expected=[];
    if(policy==='held')expected.push([0,'attack',true],[end.ms,'attack',false]);
    else for(let ms=0;ms<end.ms;ms+=200)expected.push([ms,'attack',true],[ms,'attack',false]);
    assert.deepEqual(controls.map(({ms,cmd,on})=>[ms,cmd,on]),expected,'wrong attack cadence');
  }
  if(['noBlock','skipBlock'].includes(policy))assert.equal(presses.guard,0,'unexpected guard');
  if(['noDodge','skipDodge'].includes(policy))assert.equal(presses.dodge+presses.forward,0,'unexpected dodge or approach');
  if(policy==='noCounter')assert.equal(presses.attack,0,'unexpected attack');
  return presses;
}

function matrix(seeds){
  assert(seeds.length&&seeds.every(n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff)&&
    new Set(seeds).size===seeds.length,'supply distinct unsigned seeds');
  const missing=new Set(),summary=[];
  for(const seed of seeds)for(const fixture of fixtures)for(const input of inputs)
    for(const policy of policies)missing.add([seed,fixture,input,policy].join('/'));
  let settings;
  function add(row){
    const {sha256,seed,fixture,input,policy,frameMs,end,outcome,combat}=row;
    const key=[seed,fixture,input,policy].join('/');
    assert(seeds.includes(seed)&&fixtures.includes(fixture)&&inputs.includes(input)&&
      policies.includes(policy)&&missing.has(key),'duplicate or unexpected trial '+key);
    assert(typeof sha256==='string'&&/^[a-f0-9]{64}$/.test(sha256)&&[10,20,50].includes(frameMs),'invalid build or step');
    for(const option of ['setup','guardMs','defenseMs','approachMs','clearStopMs','retryCounter',
      'dodgeHint','slamHandoff','secondaryTrace','warnings','extra','viewport','followTarget','sprint'])
      assert(!Object.hasOwn(row,option),'expected standard controls and viewport, found '+option);
    const config={sha256,frameMs,reduced:row.reduced===undefined?false:row.reduced};
    assert.equal(typeof config.reduced,'boolean');
    if(settings)assert.deepEqual(config,settings,'mixed build, step or motion');
    const {ms,hp,foeHp,kills}=end;
    assert(Number.isInteger(ms)&&ms>0&&ms<=30000&&ms%frameMs===0&&
      Number.isFinite(hp)&&Number.isFinite(foeHp)&&Number.isInteger(kills)&&kills>=0,'invalid end state');
    const otherKills=kills-Number(foeHp===0);
    assert(foeHp>=0&&(otherKills===0||(fixture==='room'&&otherKills===1)),
      'kill count inconsistent with fixture');
    const expected=hp<=0?'death':foeHp<=0?'kill':kills>0?'other-kill':'timeout';
    assert.equal(outcome,expected,'outcome mismatch '+key);
    if(outcome==='timeout')assert.equal(ms,30000,'early timeout');
    assert(Array.isArray(row.controls)&&Array.isArray(combat),'missing trace');
    const presses=checkControls(row);
    const dodges=row.controls.filter(c=>c.on&&c.cmd==='dodge');
    const attack=row.controls.find(c=>c.on&&c.cmd==='attack');
    let last=0,swings=0,evades=0,counterSwings=0;
    for(const event of combat){
      assert(Number.isInteger(event.ms)&&event.ms>=last&&event.ms<=ms&&event.ms%frameMs===0,
        'invalid combat time');
      last=event.ms;
      if(event.kind==='swing'){
        assert(attack&&attack.ms<=last,'swing without attack');
        assert.equal(typeof event.counter,'boolean','invalid counter flag');
        swings++;
        if(event.counter&&event.aim==='target')counterSwings++;
      }
      if(event.kind==='evade'){
        assert(dodges[evades]?.ms<=last,'evade without dodge');
        evades++;
      }
    }
    settings??=config;
    missing.delete(key);
    summary.push({seed,fixture,input,policy,outcome,ms,hp,presses,swings,evades,counterSwings});
  }
  function finish(){
    assert(!missing.size,'missing trial '+missing.values().next().value);
    const totals={};
    for(const policy of policies)totals[policy]={kill:0,death:0,timeout:0,'other-kill':0};
    for(const row of summary)totals[row.policy][row.outcome]++;
    return {...settings,seeds,totals,trials:summary};
  }
  return {add,finish};
}

module.exports={matrix};
if(require.main===module){
  const report=matrix(process.argv.slice(2).map(s=>{
    assert(/^(0|[1-9]\d*)$/.test(s),'expected decimal seeds');
    return Number(s);
  }));
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  lines.on('line',line=>report.add(JSON.parse(line)));
  lines.on('close',()=>console.log(JSON.stringify(report.finish())));
}
