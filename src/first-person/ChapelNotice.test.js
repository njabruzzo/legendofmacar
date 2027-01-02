'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const start=source.indexOf('  let parryNotice=null,guardNotice=null,');
const end=source.indexOf('  function countdown(',start);
assert.ok(start>=0&&end>start);
const el={hidden:true,innerHTML:'',className:''};
let timer;
const api=new Function('$','useReasons','opening','attr','svg','coarse','kin','clearTimeout','setTimeout',
  'let g,noticeTimer,showingSettingsWarning;'+source.slice(start,end)+
  ';return {notify,settleChapelNotice:typeof settleChapelNotice==="function"?settleChapelNotice:()=>{},setGame:value=>g=value};')(
  ()=>el,new Map(),'opening',String,()=>'',false,[{},{},{},{power:'ward'}],
  ()=>{timer=undefined;},fn=>{timer=fn;return 1;});
let checks=0;
for(const [message,credit] of [['Sweep defended · Read the blade','caughtSweep'],
  ['Heavy dodged · Read the blade','evadedSlam'],['Guard open · Counter now','counterWindow']])
for(const failure of ['retreat','credit','death','removed','replace','newNotice','timeout'])
for(const combined of [false,true]){
  const target={hp:10,mode:'chase',caughtSweep:false,evadedSlam:false,counterWindow:0};
  target[credit]=credit==='counterWindow'?.4:true;
  const g={mobs:[target],s:{combat:true}};
  api.setGame(g);
  const suffix=combined?' · −2 HP':'';
  api.notify(message+suffix,{chapelAdvice:{target,message}});
  const initial=el.innerHTML;
  api.settleChapelNotice();
  assert.equal(el.innerHTML,initial);
  if(failure==='retreat'){target.mode='return';target[credit]=false;}
  if(failure==='credit')target[credit]=false;
  if(failure==='death')target.hp=0;
  if(failure==='removed')g.mobs=[];
  if(failure==='replace')api.setGame({mobs:[target],s:{combat:true}});
  if(failure==='newNotice'){api.notify('Guard broken');target.mode='return';}
  if(failure==='timeout'){timer();target.mode='return';}
  api.settleChapelNotice();
  if(failure==='newNotice')assert.equal(el.innerHTML,'<span>Guard broken</span>');
  else if(failure==='timeout'){assert.equal(el.innerHTML,initial);assert.equal(el.hidden,true);}
  else assert.equal(el.innerHTML,'<span>'+(failure==='credit'&&credit==='counterWindow'?'Skeleton recovers':'Defense sequence reset · Read the blade')+suffix+'</span>');
  checks+=failure==='timeout'?3:2;
}
assert.ok(source.includes('    settleChapelNotice();\n    // Retire only'));
const world=fs.readFileSync(require.resolve('./Underworld'),'utf8');
assert.ok(world.includes('this.fx.chapelAdvice={target:m,message:this.message}'));
console.log('Chapel notice lifecycle: '+checks+' assertions passed');
