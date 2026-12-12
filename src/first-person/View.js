/* Hand-painted perspective planes. Each view uses the player's heading,
 * the aperture to the next chamber, and a separate near encounter plane. */
(function (root) {
  'use strict';
  const $=id=>document.getElementById(id);
  const atlas = new Map();
  const sheets = {
    kin:['macar pordoom fendur orbo talpor noz',[0,512,1024,1536],[0,501,1024]],
    hands:['torch maul',[0,720,1440],[0,720]],
    foes:['rat goblin spider thin guardian goblinKing spiderQueen orc matron',[0,411,834,1254],[0,384,804,1254]],
    depths:['ember stone eye dragon king hound ogre duergar giant',[0,412,831,1254],[0,401,788,1254]],
    objects:['rubble chest altar door lever lift anvil throne toy',[0,426,838,1254],[0,379,793,1254]],
    denizens:['wolf pixie beetle centipede kobold shaman seer salamander elf hulk wraith skeleton',[0,360,723,1086,1448],[0,353,708,1086]],
    relics:['hammer shield potion pack search camp map book tooth holyAnvil crown ruby ale bolts crystal coins',[0,200,400,600,800],[0,200,397,590,800]],
    halls:['collapse chapel ruby bridge'],paths:['wall lift stair camp'],wild:['warren web hold palace'],deep:['forge crystal vault throne'],mine:['mine']
  };
  const faces=[[143,9,245],[655,19,250],[1142,0,271],[140,508,251],[638,506,239],[1153,522,265]];
  const sprites=new Map();
  const scene=$('scene'),actors=$('subjects'),dust=$('embers');
  let w,h,scale,targets=[],frames=[],reduced=false;
  function prepare(){
    for(const [key,[names,xs,ys]] of Object.entries(sheets)){
      const image=$('sheet-'+key);
      const width=image.naturalWidth||image.width, height=image.naturalHeight||image.height;
      const x=xs||(key==='mine'?[0,width]:[0,width/2,width]);
      const y=ys||(key==='mine'?[0,height]:[0,469,height]);
      const n=x.length-1;
      names.split(' ').forEach((name,i)=>{
        const col=i%n,row=Math.floor(i/n),inset=xs?0:4;
        const box=[image,x[col]+inset,y[row]+inset,x[col+1]-x[col]-inset*2,y[row+1]-y[row]-inset*2];
        atlas.set((xs?'':'room-')+name,box);
      });
    }
    faces.forEach(([x,y,d],i)=>atlas.set('face'+i,[$('sheet-kin'),x,y,d,d]));
    for(const key of ['torch','maul']){
      const canvas=$(key);canvas.width=canvas.height=720;
      canvas.getContext('2d').drawImage(...atlas.get(key),0,0,720,720);
    }
    frames=Array.from({length:74},()=>({x:Math.random(),speed:Math.random()*.85+.25,t:Math.random()*8,r:.3+Math.random()*1.4}));
    resize(); requestAnimationFrame(sparks);
  }
  function picture(key,cl=''){
    if(!sprites.has(key)){
      const cv=document.createElement('canvas'),box=atlas.get(key);
      if(!box)throw Error('No art for '+key);
      cv.width=box[3];cv.height=box[4];
      cv.getContext('2d').drawImage(...box,0,0,cv.width,cv.height);
      sprites.set(key,cv.toDataURL('image/webp',.92));
    }
    return '<img class="sprite '+cl+'" src="'+sprites.get(key)+'" alt="" draggable="false">';
  }
  function resize(){
    w=$('game').clientWidth;h=$('game').clientHeight;
    scale=Math.min(devicePixelRatio||1,2,2500/w);
    for(const c of [scene,actors,dust]){
      c.width=w*scale;c.height=h*scale;
      const g=c.getContext('2d');g.scale(scale,scale);
      g.imageSmoothingQuality='high';
    }
  }
  function sparks(t){
    requestAnimationFrame(sparks);
    if(reduced || document.hidden || t-(sparks.prev||0)<38)return;
    sparks.prev=t;
    const g=dust.getContext('2d');
    g.clearRect(0,0,w,h);
    for(const f of frames){
      const progress=((t*.00015*f.speed+f.t)%1);
      const x=(f.x*w)+Math.sin(t*.001+f.t)*13,y=h*(.985-progress*.96);
      g.globalAlpha=Math.sin(progress*Math.PI)*(.6+Math.sin(t*.003+f.x*74)*.28);
      g.fillStyle=f.t<1.6?'#a5f9ff':'#ffbe50';
      g.beginPath();g.arc(x,y,f.r,0,2*Math.PI);g.fill();
    }
    g.globalAlpha=1;
  }
  function backdrop(key,mirror,off){
    const box=atlas.get('room-'+key),g=scene.getContext('2d');
    const z=Math.max(w/box[3],h/box[4]);
    const width=box[3]*z,height=box[4]*z;
    g.save();
    if(mirror){g.translate(w,0);g.scale(-1,1);}
    g.drawImage(...box,(w-width)*.5+off*(w-width)*.11,(h-height)*.55,width,height);
    g.restore();
  }
  function glow(g,x,y,r,color){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,'transparent');
    g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function draw(g,key,x,foot,size,ghost=false,selected=false){
    const box=atlas.get(key);
    if(!box)throw Error('Unpainted subject '+key);
    const width=size*box[3]/box[4],y=foot-size;
    g.save();
    g.translate(x,foot);
    g.scale(1,.21);
    glow(g,0,0,width*.63,'rgba(4,2,5,.96)');glow(g,0,0,width*.44,'rgba(4,2,5,.96)');
    g.restore();
    g.save();
    if(ghost){
      glow(g,x,y+size*.52,size*.74,'rgba(0,237,255,.44)');
      g.shadowColor='#77f8fc';g.shadowBlur=13*scale;
    } else {
      g.shadowColor=selected?'#ffae44':'#0f0b0a';g.shadowBlur=(selected?14:6)*scale;
    }
    g.drawImage(...box,x-width*.5,y,width,size);
    g.restore();
    return {x:x-width/2,y,w:width,h:size};
  }
  function view(game){
    const {s,room,next}=game;
    const combat=s.combat, current=game.active();
    const first=s.n===1&&s.ix===0&&s.dir===0&&!s.party[1].up;
    const forward=!combat&&!current&&next;
    const focus=forward?next:room;
    const hostile=!!combat||forward&&game.hostile(next);
    const key=hostile?null:game.active(focus);
    const sprite=MacarFirst.actions[key]?.[0];
    let bg=room.scene;
    if(!combat&&!current){
      if(!next)bg='wall';
      else if(!first)bg=next.scene;
    }
    if(key==='lift'||key==='return'&&room.ix===0)bg='lift';
    if(key==='smash')bg='throne';
    if(s.won)bg='mine';
    return {focus,hostile,key,sprite,bg,first,forward};
  }
  function render(game,quiet){
    reduced=quiet;
    const {s,room}=game,combat=s.combat;
    const info=view(game);
    const {focus,hostile,key,sprite:art,bg,first,forward}=info;
    const g=actors.getContext('2d');
    g.clearRect(0,0,w,h);targets=[];
    if(quiet)dust.getContext('2d').clearRect(0,0,w,h);
    backdrop(bg,s.dir===3||s.dir===2,s.dir===1?1:s.dir===3?-1:0);
    if(s.won)return;
    const portrait=w<=h;
    const foot=(portrait ? .665 : .745)*h;
    if(hostile){
      const pack=combat?game.enemies:focus.foes.map(k=>game.monster(k));
      const n=Math.min(3,pack.length);
      const span=Math.min(w*(portrait ? .88 : .61),h*1.14);
      const size=Math.min(h*(portrait ? .286 : combat ? .45 : .29),span/(n*.84));
      const order=n===3?[1,2,0]:n===2?[1,0]:[0];
      for(const i of order){
        const e=pack[i],chosen=combat&&combat.target===i;
        let pos=n===3?[0,-1,1][i]:n===2?(i===0?-.55:.55):0;
        const x=w/2+pos*size*.84;
        const z=(n===3&&i!==0?.79:1)*(e.key==='rat'?.69:1);
        const y=foot-(n===3&&i!==0?.047*h:0)-(combat?0:h*.062);
        targets[i]=draw(g,e.art,x,y,size*z,false,chosen&&n>1);
      }
    } else if(art){
      const spirit=Chambers.kin.some(r=>r.key===art);
      const small=['hammer','anvil','crystal','crown','toy','pixie'].includes(art);
      let size=Math.min(w*.68,h*(first ? .405 : forward ? .242 : small ? .28 : .434));
      const depth=foot-(forward&&!first?.07*h:0);
      if(key==='door')size*=1.18;
      if(portrait)size=Math.min(size,h*.293);
      if(spirit){
        draw(g,'rubble',w*.5,depth,size*1.06);
        draw(g,art,w*.5,depth-size*.035,size,true);
        glow(g,w*.5,depth-size*.075,size*.265,'rgba(95,241,255,.55)');
      }else {
        if(small)glow(g,w/2,depth-size*.5,size*.72,'rgba(255,211,99,.52)');
        draw(g,art,w/2,depth,size,false,key==='smash');
      }
      if(key==='smash'){
        for(let i=0;i<7;i++){
          const d=Math.min(w*.077,h*.061),x=w*.5+(i-3)*d*1.16;
          if(i<s.smashes)g.globalAlpha=.18;
          g.drawImage(...atlas.get('tooth'),x-d*.5,depth-size-d*1.4,d,d);
          g.globalAlpha=1;
        }
      }
    }
  }
  function pick(x,y){
    return targets.findIndex(r=>r&&x>r.x&&x<r.x+r.w&&y>r.y&&y<r.y+r.h);
  }
  function animate(fx,quiet){
    if(quiet)return;
    const anim=(key,frames,time)=>$(key).animate(frames,{duration:time,easing:'ease-out'});
    if(fx.step!=null||fx.turn){
      const dir=fx.turn?-Math.sign(fx.turn):0;
      for(const key of ['scene','subjects'])anim(key,[{opacity:.48,transform:'translateX('+(-dir*8)+'%) scale(1.13)'},{opacity:1,transform:'none'}],285);
      for(const key of ['torch','maul'])anim(key,[{translate:'0 0'},{translate:'0 3.5%'},{translate:'0 0'}],300);
    }
    if(fx.swing)anim('maul',[{transform:'rotate(0deg)'},{transform:'rotate(14deg)'},{transform:'rotate(-48deg) translateX(-13%)'},{transform:'rotate(0deg)'}],355);
    if(fx.hit||fx.magic)anim('subjects',[{filter:'brightness(2.7)'},{filter:'brightness(1)'}],425);
    if(fx.hurt||fx.bump)anim('world',[{translate:'0 0'},{translate:'-5px 3px'},{translate:'4px -2px'},{translate:'0 0'}],245);
    if(fx.magic||fx.heal||fx.hurt||fx.loot){
      const col=fx.magic?'#45ddff':fx.heal?'#56dfa3':fx.hurt?'#da2525':'#f9b352';
      anim('veil',[{boxShadow:'inset 0 0 13vmin '+col},{boxShadow:'inset 0 0 0 transparent'}],510);
    }
  }
  root.MacarView={prepare,resize,render,picture,pick,view,animate};
})(globalThis);
