'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function opening(coarse=true){
  const {game:g,elements,frame,listeners}=await boot({coarse,audio:{innerWidth:540,innerHeight:280}});
  function aim(act){
    const body=g.items.find(item=>item.act===act);
    Object.assign(g.p,{x:body.x,y:body.y+1.2,yaw:0});
    frame(100);
    assert.equal(g.nearby()?.act,act);
    const html=elements.prompt.innerHTML;
    assert.match(html,/data-cmd="use"/);
    assert.ok(html.includes('aria-label="'+body.label+'"'),body.label);
    return html;
  }
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  return {g,elements,frame,aim,click};
}

for(const [act,name] of [['pordoom','Pordum'],['orbo','Orbo'],['fendur','Fendur'],['talpor','Talpor']]){
  test('Opening touch prompt keeps the objective and names '+name,async()=>{
    const {g,aim}=await opening(),html=aim(act);
    assert.ok(html.includes('aria-label="Awaken '+name+'’s spirit"'));
    assert.match(html,/aria-description="[^"]*any brother in reach/);
    const progress=g.objective()[2];
    assert.equal(progress,'0 / 4');
    assert.ok(html.includes('class="kin-brief">Blue lights · '+progress+'<'));
  });
}

test('Desktop and touch with an unspent talent keep the ordinary prompt',async()=>{
  for(const coarse of [false,true]){
    const {g,elements,aim}=await opening(coarse);
    if(coarse)g.s.lv++;
    assert.doesNotMatch(aim('orbo'),/kin-brief/);
    if(coarse)assert.match(elements.quest.innerHTML,/Tap to train/);
  }
});

test('After the first awakening the objective returns beside the next prompt',async()=>{
  const {g,elements,frame,aim,click}=await opening();
  aim('pordoom');
  click('use');
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  assert.equal(g.allies,1);
  assert.ok(elements.modal.open);
  click('close');
  assert.doesNotMatch(aim('orbo'),/kin-brief/);
  assert.match(elements.quest.innerHTML,/1 \/ 4/);
});
