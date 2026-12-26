/* Ordinary orc slam presentation. Reads the existing wind and recovery
 * clocks and only offsets joints. Damage timing, AI and the shared rig
 * stay in Figures.js. Load after Figures when integrating.
 */
(function(root){
  'use strict';
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=t=>{const q=clamp(t);return q*q*(3-2*q)};
  function weights(m,quiet){
    const still=quiet||m.fallenAt!=null||m.risingAt!=null;
    const wind=!still&&m.wind>0?clamp(1-m.wind/(m.duration||.58)):0;
    const recovery=!still&&m.recovery>0?clamp(m.recovery/.46):0;
    const spent=1-recovery;
    const load=smooth(wind/.54),release=smooth((wind-.67)/.33);
    const w=load*(1-release);
    const stopped=m.outcome==='parry'||m.outcome==='block'||m.outcome==='ward';
    const c=release+(stopped?smooth(1-spent/.48):smooth(recovery/.84));
    const plant=smooth((wind-.51)/.42)+smooth(recovery/.8);
    return {still,wind,recovery,spent,w,c,plant,stopped};
  }
  function ordinarySlam(m){
    // Leaders reuse the orc sculpt. Only the ordinary orc key takes this study.
    return m&&m.key==='orc'&&m.art==='orc'&&m.attack==='Slam'&&m.fallenAt==null&&m.risingAt==null;
  }
  function apply(config,m,time,quiet){
    if(!config||config.orcMelee||!ordinarySlam(m)||quiet)return config;
    const {w,c,plant,recovery,spent,stopped}=weights(m,quiet);
    if(!(w||c||plant))return config;
    const joints=config.joints;
    // Coil the chest and cock the cleaver through the recognition hold.
    joints[1][0]+=.07*w;
    joints[1][2]-=.04*w;
    joints[5][0]+=.22*w;
    joints[5][2]+=.08*w;
    joints[2][0]+=.16*w;
    joints[2][1]+=.1*w;
    joints[6][0]+=.14*w;
    joints[6][2]-=.06*w;
    // Drive the same contact event with a clearer committed chop.
    joints[1][0]-=.03*c;
    joints[5][0]+=.03*c;
    joints[2][0]-=.02*c;
    // Keep the edge from dropping through recovery, then settle the stance.
    const recoverHold=!stopped&&recovery?smooth(recovery/.22)*smooth(spent/.18):0;
    joints[5][0]+=.16*recoverHold;
    joints[2][0]+=.08*recoverHold;
    joints[6][0]+=.06*recoverHold;
    config.orcMelee=true;
    return config;
  }
  function pose(m,time,quiet,heroWeapon){
    const figures=root.MacarFigures;
    if(!figures||typeof figures.pose!=='function')throw Error('OrcMeleePose needs Figures');
    return apply(figures.pose(m,time,quiet,heroWeapon),m,time,quiet);
  }
  root.OrcMeleePose={apply,pose,weights,ordinarySlam};
})(globalThis);
