// Drive Play's actual keyboard listeners through the Rune abilities dialog.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..','..',file),'utf8');
const listeners={},elements={};
const getElementById=id=>elements[id]??={
  addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
  style:{removeProperty(){}},showModal(){this.open=true;},close(){this.open=false;}
};
const ctx=vm.createContext({
  console,document:{getElementById,addEventListener(name,fn){listeners[name]=fn;}},
  addEventListener(){},matchMedia:()=>({matches:false}),setTimeout(){},clearTimeout(){},
  localStorage:{getItem(){return null;},setItem(){}}, requestAnimationFrame(){},
  MACAR_BOOK:JSON.parse(read('src/campaign/maps/campaign-levels.json')),
  MacarView:{picture:()=>'',prepare(){},render(){}}
});
ctx.window=ctx;
const run=file=>vm.runInContext(read(file),ctx,{filename:file});
for(const [,file] of read('first-person.html').matchAll(/<script src="(src\/[^"]+\.js)"/g)){
  run(file);
  if(file.endsWith('/Underworld.js'))break;
}
const commands=[];
let game;
ctx.MacarWorld.Expedition=class extends ctx.MacarWorld.Expedition{
  constructor(...args){super(...args);game=this;}
  command(...args){commands.push(args);}
};
run('src/first-person/Play.js');
setImmediate(()=>{
  assert.ok(elements.loading.hidden,'game booted');
  const press=(key,extra={})=>listeners.keydown({key,code:key==='r'?'KeyR':'Digit'+key,preventDefault(){},...extra});
  const modal=elements.modal;
  game.s.party.forEach(p=>{p.up=true;p.hp=p.max;});
  game.s.focus=3;
  press('3');
  assert.ok(modal.open);
  press('3',{repeat:true});
  assert.ok(modal.open);
  assert.deepEqual(commands,[]);
  press('3');
  assert.deepEqual(commands,[['power',2]],'3 selects Fendur’s Deadeye, even when 3 opened the dialog');
  assert.equal(modal.open,false);
  press('r');
  assert.match(modal.innerHTML,/<kbd>3<\/kbd>.*Fendur · Deadeye/);
  press('r');
  assert.equal(modal.open,false);
  assert.equal(commands.length,1);
  for(const digit of ['1','2','4','5']){
    press('r');press(digit);
    assert.deepEqual(commands.at(-1),['power',Number(digit)-1]);
    assert.equal(modal.open,false);
  }
  game.s.party[2].up=false;
  game.s.party[1].hp=0;
  press('r');press('3');press('2');
  assert.ok(modal.open,'hidden and disabled abilities leave the picker open');
  assert.equal(commands.length,5);
  press('r');
  game.s.focus=0;
  press('r');press('1');
  assert.ok(modal.open,'no runes available');
  assert.equal(commands.length,5);
  console.log('Rune shortcuts passed');
});
