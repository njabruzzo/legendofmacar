'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [rear,yaw,pitch,steps,expected,reachable] of [
  [false,.115,.05344,0,'orbo',false],
  [false,-.43,.075,0,'pordoom',true],
  [true,.39,-.21,5,'talpor',false]
]){
  test('Opening framed aim identifies '+expected+' without extending reach',()=>{
    const g=fresh();
    g.openingView=true;g.behindMacar=rear;
    for(let i=0;i<steps;i++)g.tick(1/60,{forward:1});
    g.face(yaw,pitch);
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
    restored.openingView=true;restored.behindMacar=rear;
    // Pace is transient; use the fresh pose for the moving rear case.
    for(const game of steps?[g]:[g,restored]){
      let distant;
      const item=game.nearby(body=>{distant=body;});
      assert.equal((item||distant)?.act,expected);
      assert.equal(!!item,reachable);
      const before=game.allies;
      game.command('use');
      assert.equal(game.allies,before+(reachable?1:0));
      if(reachable)assert(game.s.party[item.origin].up);
    }
  });
}
