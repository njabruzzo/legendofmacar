/* The Lantern Oath. Original score for Book I, written for Web Audio.
 * Six eighth notes to the bar. The bass, harp and horn share a clock so
 * the percussion can enter on the pulse without restarting the melody. */
(function(root){
  'use strict';
  // Bass, fifth, upper voice and melody (MIDI note numbers).
  const bars=[
    [38,45,53, [62,0,65,69,0,0]], [36,43,52, [67,0,0,64,0,60]],
    [34,41,50, [62,0,65,0,0,60]], [33,40,49, [61,0,0,0,57,0]],
    [38,45,53, [62,0,0,69,0,72]], [41,48,57, [77,0,76,72,0,0]],
    [36,43,52, [67,0,64,60,0,64]], [38,45,53, [62,0,0,0,0,0]],
    [31,38,46, [58,0,62,67,0,69]], [34,41,50, [70,0,0,65,0,0]],
    [41,48,57, [69,0,72,0,0,69]], [36,43,52, [67,0,0,64,0,0]],
    [34,41,50, [65,0,0,62,0,60]], [31,38,46, [58,0,55,58,0,62]],
    [33,40,49, [64,0,65,64,0,61]], [38,45,53, [62,0,0,0,0,0]]
  ];
  const pulse=.36;
  function theme(game){
    if(game.s.dead)return 'lost';
    if(game.s.won)return 'rest';
    if(game.s.combat)return game.mobs.some(m=>m.hp>0&&m.mode==='chase'&&(m.boss||m.guard))?'boss':'battle';
    if(game.room.scene==='camp')return 'rest';
    return game.mobs.some(m=>m.hp>0&&Math.hypot(m.x-game.p.x,m.y-game.p.y)<8&&game.world.clear(game.p,m))?'danger':'halls';
  }
  // Scheduling can fail before onended is guaranteed to fire.
  function abortVoice(o,env){
    o.onended=null;
    try{o.stop();}catch{}
    try{o.disconnect();}catch{}
    try{env?.disconnect();}catch{}
  }
  // Retire one-shot voices without disconnecting the shared mix buses.
  function retireVoice(oscillator,envelope,after){
    oscillator.onended=()=>{
      // An interrupted audio graph can reject one disconnect. Still retire
      // the envelope and complete the shared panner's voice accounting.
      try{oscillator.disconnect();}catch{}
      try{envelope.disconnect();}catch{}
      if(after)after();
    };
  }
  function createSynthGraph(ctx,output){
    const nodes=[];
    const own=node=>{nodes.push(node);return node;};
    try{
      const mix=own(ctx.createGain()),rhythm=own(ctx.createGain()),horn=own(ctx.createGain());
      const body=own(ctx.createBiquadFilter());
      body.type='lowpass';body.frequency.value=1850;
      mix.connect(body).connect(output);
      rhythm.connect(mix);horn.connect(mix);
      // Two quiet stone reflections, with no feedback path.
      for(const [lag,level] of [[.36,.17],[.72,.085]]){
        const tap=own(ctx.createDelay(1)),gain=own(ctx.createGain());
        tap.delayTime.value=lag;gain.gain.value=level;
        body.connect(tap).connect(gain).connect(output);
      }
      rhythm.gain.value=0;horn.gain.value=0;
      const wave=coeff=>ctx.createPeriodicWave(new Float32Array(coeff.length),Float32Array.from(coeff));
      const bow=wave([0,1,.37,.21,.18,.07,.045,.021,.012]);
      const harp=wave([0,1,.42,.095,.16,.038,.015]);
      const brass=wave([0,.82,1,.58,.3,.12,.05]);
      return {mix,rhythm,horn,bow,harp,brass};
    }catch(error){
      // A partly constructed fallback graph must not remain connected.
      // The output belongs to the shared mixer, not to this score.
      for(let i=nodes.length-1;i>=0;i--){try{nodes[i].disconnect();}catch{}}
      throw error;
    }
  }
  function synth(ctx,output){
    const {mix,rhythm,horn,bow,harp,brass}=createSynthGraph(ctx,output);
    let next=ctx.currentTime+.04,cursor=0,state='',arrangement='';
    function note(bus,t,key,duration,attack,level,voice,detune=0){
      const o=ctx.createOscillator();
      let env;
      try{
        env=ctx.createGain();
        const f=440*2**((key-69)/12);
        if(voice)o.setPeriodicWave(voice);
        else o.frequency.setValueAtTime(f*2.8,t);
        if(voice)o.frequency.value=f;
        else o.frequency.exponentialRampToValueAtTime(f,t+.09);
        o.detune.value=detune;
        const gain=env.gain;
        gain.setValueAtTime(0,t);gain.linearRampToValueAtTime(level,t+attack);
        if(attack>.09)gain.linearRampToValueAtTime(.7*level,t+duration*.64);
        gain.exponentialRampToValueAtTime(.0001,t+duration);
        retireVoice(o,env);
        o.connect(env).connect(bus);o.start(t);o.stop(t+duration+.01);
      }catch(error){
        abortVoice(o,env);
        throw error;
      }
    }
    function beat(index,t){
      const i=index%6,bar=Math.floor(index/6)%bars.length;
      const [bass,fifth,third,tune]=bars[bar];
      const intense=arrangement==='battle'||arrangement==='boss';
      const answer=Math.floor(index/(6*bars.length))%2;
      // A missing voice should not silence the rest of this beat.
      let failed=false,failure;
      const play=(...args)=>{
        try{note(...args);}
        catch(error){if(!failed){failed=true;failure=error;}}
      };
      if(i===0){
        play(mix,t,bass,2.9,.41,.27,bow,-4);
        play(mix,t+.025,fifth,2.68,.63,.14,bow,5);
        play(mix,t+.08,third,2.5,.54,.09,bow,-6);
        play(horn,t,bass+12,1.94,.17,.24,brass);
      }
      if(tune[i]){
        const lead=tune[i]-(answer?12:0);
        play(mix,t,lead,1.78,.012,.29,harp);
        if(i===0&&answer)play(mix,t+.05,lead+12,1.96,.36,.13,bow,6);
      }
      if(i===1||i===4)play(mix,t,i===1?fifth+12:third+12,1.17,.014,.11,harp,4);
      if(i===0||i===3||i===5||intense&&i===2){
        play(rhythm,t,i===0?35:41,.65,.007,i===0 ? .75 : i===3 ? .46 : .28,null);
      }
      if(intense)play(rhythm,t,[bass,fifth,bass,bass+12,fifth,third][i],.33,.026,.28,bow);
      if(failed)throw failure;
    }
    function update(mode,until=ctx.currentTime+.32){
      const now=ctx.currentTime;
      arrangement=mode;
      let failed=false,failure;
      const attempt=action=>{
        try{action();}
        catch(error){if(!failed){failed=true;failure=error;}}
      };
      if(state!==mode){
        // Retry an incomplete fade next tick, but keep the score clock moving.
        const strong=mode==='boss'||mode==='battle';
        attempt(()=>rhythm.gain.setTargetAtTime(strong?1:mode==='danger' ? .29 : 0,now,strong ? .18 : .83));
        attempt(()=>horn.gain.setTargetAtTime(mode==='boss'?1:strong ? .4 : 0,now,.53));
        attempt(()=>mix.gain.setTargetAtTime(mode==='lost' ? .12 : mode==='rest' ? .72 : 1,now,.55));
        state=failed?'':mode;
      }
      if(next<now)next=now+.025;
      while(next<until){
        // Advance the clock even when a voice fails; later due beats still
        // belong to their original timestamps in this scheduling window.
        const time=next;
        next+=pulse;
        try{beat(cursor++,time);}
        catch(error){if(!failed){failed=true;failure=error;}}
      }
      if(failed)throw failure;
    }
    return {update};
  }
  // The two 64-second arrangements have the same underlying harmony and
  // loop points. Starting both on one clock preserves the downbeat on aggro.
  const levels={
    halls:[1,0],rest:[.72,0],danger:[.82,.29],
    battle:[0,1],boss:[.24,1.14],lost:[.21,0]
  };
  const names=['deep-oath','iron-host'];
  async function readTrack(name){
    if(root.MACAR_TRACKS){
      const data=atob(root.MACAR_TRACKS[name]);
      return Uint8Array.from(data,c=>c.charCodeAt(0)).buffer;
    }
    const response=await fetch('assets/first-person/'+name+'.mp3');
    if(!response.ok)throw Error('Missing score '+name);
    return response.arrayBuffer();
  }
  function scanSamples(data,start,end,audible){
    // A constant DC offset contains no musical signal, even if nonzero.
    const first=data[0];
    for(let i=start;i<end;i++){
      const sample=data[i];
      if(!Number.isFinite(sample))throw Error('Invalid orchestral sample');
      if(!audible&&Math.abs(sample-first)>1e-6)audible=true;
    }
    return audible;
  }
  function create(ctx,output){
    let mode='halls',active='',parts=null,backup=null;
    // The audio clock pauses with the device. Avoid rebuilding at every music tick.
    let retryAt=null,retryDelay=1;
    function startBackup(){
      try{
        backup=synth(ctx,output);
        retryAt=null;
      }catch(error){
        if(retryAt===null)console.warn('Synthesized music unavailable',error);
        retryAt=ctx.currentTime+retryDelay;
        retryDelay=Math.min(30,retryDelay*2);
      }
    }
    function update(next){
      mode=next;
      if(retryAt!==null&&ctx.currentTime>=retryAt)startBackup();
      if(backup){backup.update(next);return;}
      if(!parts||active===next)return;
      const now=ctx.currentTime,targets=levels[next]||levels.halls;
      const speed=!active ? .2 : (next==='battle'||next==='boss') ? .25 : .78;
      // If either ramp fails, even a return to the previous scene needs a fade.
      active='';
      // Bring in the audible arrangement before fading the other to zero.
      // If the incoming ramp fails, keep the existing loop audible until retry.
      const order=targets[0]===0?[1,0]:[0,1];
      for(const i of order)parts[i].gain.setTargetAtTime(1.65*targets[i],now,speed);
      active=next;
    }
    // Leave initial orchestra errors to the staged-source cleanup below.
    // Later device errors must not escape the music timer or mute button.
    let warned=false;
    function refresh(next){
      if(ctx.state==='closed')return;
      try{update(next);}
      catch(error){
        if(!warned)console.warn('Music update unavailable',error);
        warned=true;
      }
    }
    // A device can close this context while a replacement score starts.
    // Retire the old work at each asynchronous boundary.
    const ready=Promise.all(names.map(async name=>{
      const track=await readTrack(name);
      if(ctx.state==='closed')return;
      return ctx.decodeAudioData(track);
    }))
      .then(async buffers=>{
        if(ctx.state==='closed')return false;
        // Remove codec edge discontinuities over four milliseconds. Keep
        // the exact bar length and align both sides to the same sample.
        // Decoders can trim unequal amounts of MP3 padding. Use one loop
        // boundary for both arrangements so repeated crossfades stay in phase.
        const loopEnd=Math.min(64,...buffers.map(buffer=>buffer.duration));
        // A decoder can resolve with an unusable clip. Do not start a silent
        // or truncated loop in place of the fallback score. The arrangements
        // are 64 seconds; allow up to a second for codec padding differences.
        if(!Number.isFinite(loopEnd)||loopEnd<63||buffers.some(buffer=>
          !Number.isFinite(buffer.sampleRate)||buffer.sampleRate<=0||
          !Number.isInteger(buffer.length)||buffer.length<2||
          Math.round(buffer.sampleRate*loopEnd)<2)){
          throw Error('Invalid orchestral loop');
        }
        // Both stereo arrangements total over eleven million samples. Let
        // input and painting run during validation, before scheduling playback.
        let deadline=performance.now()+4;
        for(const buffer of buffers){
          const n=Math.min(buffer.length,Math.round(buffer.sampleRate*loopEnd));
          const length=Math.min(Math.floor(n/2),Math.round(.004*buffer.sampleRate));
          let audible=false;
          for(let ch=0;ch<buffer.numberOfChannels;ch++){
            const data=buffer.getChannelData(ch);
            if(data.length<n||!Number.isFinite(data[0])||!Number.isFinite(data[n-1]))
              throw Error('Invalid orchestral channel');
            // A valid-duration decode can still be silent. Both arrangements
            // must contain signal because either can be soloed by the mix.
            const block=65536;
            for(let i=0;i<n;i+=block){
              if(performance.now()>=deadline){
                if(root.scheduler?.yield)await root.scheduler.yield();
                else await new Promise(resolve=>setTimeout(resolve,0));
                if(ctx.state==='closed')return false;
                deadline=performance.now()+4;
              }
              audible=scanSamples(data,i,Math.min(i+block,n),audible);
            }
            const offset=(data[n-1]-data[0])*.5;
            for(let i=0;i<length;i++){
              const correction=offset*(.5+.5*Math.cos(i*Math.PI/length));
              data[i]+=correction;
              data[n-1-i]-=correction;
            }
          }
          if(!audible)throw Error('Silent orchestral loop');
        }
        const when=ctx.currentTime+.05;
        const staged=[];
        try{
          parts=buffers.map(buffer=>{
            const source=ctx.createBufferSource(),entry={source,node:null};
            staged.push(entry);
            const node=entry.node=ctx.createGain();
            node.gain.value=0;
            source.buffer=buffer;source.loop=true;
            source.loopEnd=loopEnd;
            source.connect(node).connect(output);
            return node;
          });
          for(const {source} of staged)source.start(when);
          update(mode);
          return true;
        }catch(err){
          // A partial start or failed crossfade must not leave an orchestra
          // looping underneath the synthesized fallback.
          for(const {source,node} of staged){
            try{source.stop();}catch{} // A source may not have started.
            try{source.disconnect();}catch{}
            try{node?.disconnect();}catch{}
          }
          parts=null;
          throw err;
        }
      }).catch(err=>{
        if(ctx.state==='closed')return false;
        console.warn('Orchestral tracks unavailable. Using the synthesized score.',err);
        startBackup();
        refresh(mode);
        return false;
      });
    return {update:refresh,ready};
  }
  function scheduleSignal(ctx,out,start,end,configure,after){
    const o=ctx.createOscillator();
    let env;
    try{
      env=ctx.createGain();
      configure(o,env.gain);
      retireVoice(o,env,after);
      o.connect(env).connect(out);
      o.start(start);
      o.stop(end);
    }catch(error){
      abortVoice(o,env);
      throw error;
    }
  }
  // A miner signals through stone with two close taps and a long third.
  // Answer on the harp with a shared D–A figure. The final brother
  // resolves the phrase regardless of the order the player found them.
  function signal(ctx,bus,voice=0,x=0,volume=1,complete=false){
    if(voice){
      const answer=complete?[293.66,440,587.33,880]:[293.66,440,[0,587.33,698.46,349.23,523.25][voice]];
      // Anchor the whole answer to one audio-clock sample, even if node
      // creation crosses a render quantum between notes.
      const when=ctx.currentTime;
      let failure;
      answer.forEach((pitch,i)=>{
        const t=when+.08*i,duration=complete&&i===3?1.55:.76;
        try{
          scheduleSignal(ctx,bus,t,t+duration+.03,(o,gain)=>{
            // A soft triangular string voice gives the reunion answer a warmer
            // overtone than the default sine, without adding voices or changing timing.
            o.type='triangle';
            o.frequency.setValueAtTime(pitch,t);
            gain.setValueAtTime(0,t);
            gain.linearRampToValueAtTime(volume*(i===3?.24:.35),t+.014);
            gain.exponentialRampToValueAtTime(.0001,t+duration);
          });
        }catch(error){
          // Preserve the remaining melody and report the first scheduling error.
          failure??=error;
        }
      });
      if(failure)throw failure;
      return;
    }
    // Stereo is optional: keep the miner's audible navigation cue when
    // a device cannot allocate or connect its panner.
    let pan;
    try{
      pan=ctx.createStereoPanner?.();
      if(pan){pan.pan.value=x;pan.connect(bus);}
    }catch{
      try{pan?.disconnect();}catch{}
      pan=null;
    }
    let pending=0,failure;
    function releasePan(){
      if(pan&&pending===0){try{pan.disconnect();}catch{}}
    }
    function ended(){pending--;releasePan();}
    try{
      const when=ctx.currentTime+.015;
      for(const [i,offset] of [0,.165,.61].entries()){
        const decay=i===2?.68:.26;
        const pitch=147,t=when+offset;
        for(const [ratio,level,length] of [[1,.46,1],[2.73,.19,.32],[5.08,.105,.15]]){
          try{
            scheduleSignal(ctx,pan||bus,t,t+length*decay+.014,(o,gain)=>{
              o.frequency.setValueAtTime(pitch*ratio*1.23,t);
              o.frequency.exponentialRampToValueAtTime(pitch*ratio,t+.024);
              gain.setValueAtTime(0,t);
              gain.linearRampToValueAtTime(level*volume,t+.004);
              gain.exponentialRampToValueAtTime(.0001,t+length*decay);
            },pan?ended:null);
            // Only fully scheduled voices can deliver an ended event.
            if(pan)pending++;
          }catch(error){
            // A lost harmonic must not silence the later navigation taps.
            failure??=error;
          }
        }
      }
    }finally{
      releasePan();
    }
    if(failure)throw failure;
  }
  const api={create,theme,synth,signal};
  if(typeof module==='object')module.exports=api;else root.MacarScore=api;
})(globalThis);
