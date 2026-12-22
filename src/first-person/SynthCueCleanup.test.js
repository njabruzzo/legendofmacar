'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
function verify(assert,source){
  const extract=name=>{
    const a=source.indexOf("  function "+name+"(");
    assert(a>=0);
    const b=source.indexOf("\n  function ",a+5);
    assert(b>a);
    return source.slice(a,b);
  };
  function scenario(fault){
    const oscs=[],gains=[],errors=[],events=[];
    let note=0,failed=false;
    function trip(stage){
      if(note===2&&stage===fault&&!failed){failed=true;throw Error(stage);}
    }
    function node(kind){
      return {disconnects:0,connect(target){trip(kind+"Connect");return target;},disconnect(){this.disconnects++;}};
    }
    const sound={state:"running",currentTime:5,createOscillator(){
      note++;trip("createOscillator");
      const osc=Object.assign(node("osc"),{frequency:{},starts:[],stops:[],start(t){trip("start");this.starts.push(t);},stop(t){trip("stop");this.stops.push(t);}});
      oscs.push(osc);return osc;
    },createGain(){
      trip("createGain");
      const gain=Object.assign(node("gain"),{gain:{setValueAtTime(){trip("envelope");},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}});
      gains.push(gain);return gain;
    }};
    const play=new Function("document","opts","sound","master","buses","resumeAudio","droppedCue",
      extract("releaseCue")+"\n"+extract("play")+"\nreturn play;")({hidden:false},{sound:true},sound,{}, {effects:{}},()=>events.push("resume"),error=>errors.push(error.message));
    play([220,330,440]);
    assert(oscs[0].disconnects===0,"first note stays connected");
    assert(gains[0].disconnects===0,"first gain stays connected");
    assert(oscs[0].starts[0]===5,"first note timing");
    if(fault){
      assert(errors.length===1&&errors[0]===fault,"report original fault once");
      assert(note===2,"do not schedule further notes");
      if(fault!=="createOscillator"){
        assert(oscs[1].disconnects===1,"failed oscillator released: "+fault);
        assert(oscs[1].onended===null,"failed callback detached: "+fault);
        assert(oscs[1].stops.length===1,"failed oscillator stop attempted: "+fault);
      }
      if(gains.length===2)assert(gains[1].disconnects===1,"failed gain released: "+fault);
    }else{
      assert(errors.length===0&&oscs.length===3&&gains.length===3,"all notes scheduled");
      for(let i=0;i<3;i++){
        assert(oscs[i].starts[0]===5+i*.08,"unchanged onset");
        assert(oscs[i].frequency.value===[220,330,440][i],"unchanged frequency");
        assert(oscs[i].stops[0]===5+i*.08+.18+.05,"unchanged ending");
      }
    }
    for(let i=0;i<(fault?1:3);i++){
      oscs[i].onended();
      assert(oscs[i].disconnects===1&&gains[i].disconnects===1,"finished note released");
    }
  }
  for(const fault of [null,"createOscillator","createGain","envelope","oscConnect","gainConnect","start","stop"])scenario(fault);
}
verify(assert,fs.readFileSync(path.join(__dirname,'Play.js'),'utf8'));
console.log('Synth cue cleanup passed');
