'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A changing warning keeps keyboard focus on Track for the same enemy',async()=>{
  const {game:g,frame,elements,document,listeners}=await boot();
  const panel=elements.focus;
  let button,markup;
  Object.defineProperty(panel,'innerHTML',{
    get(){return markup;},
    set(value){
      if(button&&document.activeElement===button)document.activeElement=null;
      markup=value;
      button=value.includes('data-cmd="lock"')?{
        dataset:{cmd:'lock'},focus(){document.activeElement=this;}
      }:null;
    }
  });
  panel.querySelector=()=>button;
  g.mobs=[];g.spawn(0,['firegiant'],false);
  const foe=g.mobs[0];
  Object.assign(foe,{x:g.p.x,y:g.p.y-1.8,yaw:Math.PI,mode:'chase',cd:0});
  g.s.combat={round:0};
  frame(70);frame(70);
  button.focus();
  const before=markup;
  frame(70);
  assert.notEqual(markup,before);
  assert.equal(document.activeElement,button);
  listeners.keydown({key:'z',preventDefault(){}});
  assert.equal(g.locked,foe);
  assert.equal(document.activeElement,button);
  const other={dataset:{cmd:'menu'}};
  document.activeElement=other;
  frame(70);
  assert.equal(document.activeElement,other);
});
