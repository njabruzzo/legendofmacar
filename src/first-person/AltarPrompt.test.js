'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');

for(const [hammer,anvil,label,route,coarse=false] of [
  [false,false,'Altar · Need both relics','Take the lift to floors 8 and 9 for both relics'],
  [true,false,'Altar · Need Holy Anvil','Take the lift to floor 9 for the Holy Anvil'],
  [false,true,'Altar · Need Holy Hammer','Take the lift to floor 8 for the Holy Hammer'],
  [true,true,'Prepare the altar',null],
  [true,true,'Prepare the altar',null,true]
]){
  test('Floor X altar prompt and Use: '+label+', touch='+coarse,async()=>{
    const {game:g,listeners,frame,elements}=await bootPlay({coarse});
    function face(act){
      const item=g.items.find(o=>o.act===act);
      assert.ok(item,act);
      g.s.ix=item.ix;
      Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
      assert.equal(g.nearby(),item);
    }
    function checkPrompt(text){
      const html=elements.prompt.innerHTML;
      assert.ok(html.includes('aria-label="'+text+'"'),html);
      assert.ok(html.includes('</kbd>'+text+'</button>'),html);
    }
    const use=()=>listeners.keydown({key:'e',preventDefault(){}});
    for(let n=1;n<=10;n++){
      for(const m of g.mobs)m.hp=0;
      g.cleanup();
      if(n===8&&hammer){face('hammer');use();}
      if(n===9&&anvil){face('anvil');use();}
      if(n<10){g.floor.lever=true;g.command('travel',n+1);}
    }
    face('ritual');
    frame();frame(150);
    checkPrompt(label);
    use();
    if(route){
      assert.ok(!g.s.flags.set);
      assert.ok(elements.notice.innerHTML.includes(route),elements.notice.innerHTML);
      checkPrompt(label);
    }else{
      assert.equal(g.s.flags.set,true);
      if(coarse){
        // The toolbar's Strike is an ordinary attack, even at the altar.
        assert.match(elements.actions.innerHTML,/data-cmd="attack"[^]*?Strike/);
        assert.match(elements.prompt.innerHTML,/data-cmd="use"[^>]*aria-label="Smash tooth with the Holy Hammer"/);
        assert.match(elements.prompt.innerHTML,/<\/kbd>Smash tooth<\/button>/);
        listeners.click({detail:1,target:{closest:()=>({dataset:{cmd:'use'},isConnected:true})}});
        assert.equal(g.s.smashes,1);
        assert.equal(g.altarTeeth,6);
      }else checkPrompt('Strike with the Holy Hammer');
    }
  });
}
