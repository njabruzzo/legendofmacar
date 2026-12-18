'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function fighter(');
const end=source.indexOf('    for(const m of g.corpses',start);
assert(start>=0&&end>start);
const build=new Function('quad','p','renderer',source.slice(start,end)+';return fighter');
let count=0;
for(const soft of [false,true])for(const yaw of [0,.9,Math.PI,4.7])for(const distance of [1.8,3,5]){
  for(const [wind,strike] of [[0,0],[.9,0],[.4,.5],[0,1],[0,.45]]){
    const blade=[];
    const fighter=build((key,a,b,c,d,color)=>{
      if(key==='iron'&&color.join(',')==='1.18,0.69,0.43')blade.push([a,b,c,d]);
    },{x:0,y:-distance},{soft});
    const contact=fighter({art:'giant',key:'firegiant',size:3.1,x:0,y:0,yaw,attack:'Slam'},.18,0,wind,strike);
    assert(contact&&Object.values(contact).every(Number.isFinite),'Actual sword contact required');
    assert.equal(blade.length,6);
    // Opposite steel facets give the four corners of the guard-side blade ring.
    const start=blade[0].slice(0,2).concat(blade[3].slice(0,2));
    const base=[0,1,2].map(k=>start.reduce((sum,p)=>sum+p[k]/4,0));
    const tip=blade[2][2];
    const expected=base.map((v,k)=>v*.43+tip[k]*.57);
    assert(Math.hypot(contact.x-expected[0],contact.y-expected[1],contact.z-expected[2])<1e-10,
      'Contact stays on the sword as the wrist and reach change');
    count++;
  }
}
console.log(count+' giant sword contact poses');
