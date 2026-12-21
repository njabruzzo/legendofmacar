'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm}=require('./Maul');

// From impact through early recovery the rear sleeve must read as two
// segments even when the arm is projected onto a narrow portrait screen.
for(const sway of [-1,0,1])for(const walk of [-1,1])for(let ms=0;ms<=150;ms++){
  const elapsed=timing.contact+ms/1000;
  const hand=pose({remaining:timing.duration-elapsed,sway,walk,time:elapsed}).grips[1];
  const {elbow}=forearm(hand,false);
  const lower=Math.atan2(elbow.y-hand.y,elbow.x-hand.x);
  const upper=Math.atan2(1080-elbow.y,1240-elbow.x);
  assert(upper-lower>Math.PI/9,'Rear elbow straightens below 20 degrees at '+ms+' ms after contact');
}
