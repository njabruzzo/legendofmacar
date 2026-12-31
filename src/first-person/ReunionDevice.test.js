'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const state of ['suspended','interrupted','muted','running'])test(
  'Delayed brother reply with device '+state,async()=>{
    const replies=[];
    let device;
    const node=()=>({connect(to){return to;},disconnect(){},start(){},stop(){}});
    const param=()=>({setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
    class AudioContext{
      constructor(){device=this;this.state='running';this.currentTime=7;this.sampleRate=1000;}
      resume(){this.state='running';}
      createBuffer(){return {getChannelData:()=>new Float32Array(2000)};}
      createBufferSource(){return node();}
      createBiquadFilter(){return {...node(),frequency:param()};}
      createGain(){return {...node(),gain:param()};}
      createOscillator(){return {...node(),frequency:param()};}
      decodeAudioData(){return new Promise(()=>{});}
    }
    const h=await boot({audio:{
      AudioContext,atob,MACAR_TRACKS:{'deep-oath':'AA==','iron-host':'AA=='},
      // The harness has a private window. Observe its real signal dispatch
      // when Play installs the music timer, before the first reply.
      setInterval(){
        const score=this.MacarScore,signal=score.signal;
        score.signal=function(ctx,bus,brother,x,volume,complete){
          if(brother)replies.push([brother,complete,ctx.state]);
          return signal(ctx,bus,brother,x,volume,complete);
        };
      }
    }});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const g=h.game;
    for(const [i,key] of ['pordoom','fendur','orbo','talpor'].entries()){
      const item=g.items.find(a=>a.act===key);
      Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
      h.frame(20);
      click('use');
      assert.equal(g.allies,i+1);
      for(let j=0;j<66;j++)h.frame(20);
      assert.ok(Math.abs(g.time-g.revivals[0].risingAt-1.32)<1e-8);
      if(i===0){
        if(state==='muted')click('sound');
        else device.state=state;
      }
      for(let j=0;j<4;j++)h.frame(20);
      assert.equal(h.elements.modal.className,'speech');
      assert.ok(h.elements.modal.open);
      if(i===0){
        assert.equal(replies.length,state==='running'?1:0,'No stale answer on a frozen or muted device');
        if(state==='muted')click('sound');
      }
      click('close');
      assert.equal(device.state,'running');
    }
    const expected=[[2,false,'running'],[3,false,'running'],[4,true,'running']];
    if(state==='running')expected.unshift([1,false,'running']);
    assert.deepEqual(replies,expected,'Only fresh replies, including one final reunion');
  });
