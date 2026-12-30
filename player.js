/* =====================================================================
   PLAYER, INPUT, CREATURES, INTERACTION
   ===================================================================== */
const K={};const freecam={on:false,mode:'photo',pos:new V3(),yaw:0,pitch:0,fov:70,filter:0};
const FILTERS=['none','sepia(.7) contrast(1.1)','grayscale(1) contrast(1.25)','saturate(1.6) contrast(1.05)','hue-rotate(-25deg) saturate(1.3)'];
let avatar,glider;
const firedOnce=new Set();
let pulseRing;
let rig,PS={},blob;
function buildAvatar(){
  pulseRing=new THREE.Mesh(new THREE.RingGeometry(.92,1,48),new THREE.MeshBasicMaterial({color:0x9fe0ff,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));pulseRing.rotation.x=-PI/2;pulseRing.visible=false;scene.add(pulseRing);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
  const part=(fn)=>{const b=new Batch();fn(b);const m=new THREE.Mesh(b.geometry(),mat);m.castShadow=true;return m;};
  const grp=(x,y,z,parent)=>{const g=new THREE.Group();g.position.set(x,y,z);parent&&parent.add(g);return g;};
  const SK=0xe6bf9a,TUN=0x2f5a8a,PANT=0x2a2d3a,BOOT=0x4a3322,CLK=0x7a2e3a,SCARF=0xd8a23a,HOOD=0x244a6a;
  const root=new THREE.Group(),pivot=grp(0,.95,0,root),torso=grp(0,.05,0,pivot);
  pivot.add(part(b=>{b.box(.44,.2,.26,PANT,0,0,0);}));
  torso.add(part(b=>{b.box(.5,.56,.28,TUN,0,.3,0).box(.52,.07,.3,BOOT,0,.04,0).box(.1,.1,.02,SCARF,0,.04,-.15);}));
  torso.add(part(b=>{b.box(.34,.4,.16,0x6a4a2a,0,.28,.22).box(.38,.12,.2,0x4e3520,0,.52,.22).cyl(.07,.07,.4,8,0x8a7a55,0,.62,.22,0,0,1.5708).box(.12,.12,.04,0x3a2a1a,.14,.1,-.15);}));
  const cloak=grp(0,.56,.32,torso);cloak.add(part(b=>{b.box(.52,.78,.04,CLK,0,-.39,0);b.box(.5,.1,.06,CLK,0,-.02,-.02);}));
  const neck=grp(0,.58,0,torso);neck.add(part(b=>{b.box(.38,.1,.36,SCARF,0,0,0).box(.1,.5,.06,SCARF,.12,-.2,.2);}));
  const head=grp(0,.6,0,torso);head.add(part(b=>{b.sph(.19,10,SK,0,.2,0).sph(.2,8,0x3a2a1c,0,.25,.06,1,.8,1).cone(.24,.28,9,HOOD,0,.4,.02).box(.04,.04,.03,0xc99a78,0,.17,-.19).box(.05,.05,.02,0x16181f,-.07,.22,-.18).box(.05,.05,.02,0x16181f,.07,.22,-.18);}));
  const mkArm=(sx)=>{const sh=grp(sx*.33,.5,0,torso);sh.add(part(b=>{b.box(.13,.34,.13,TUN,0,-.17,0).sph(.08,6,TUN,0,0,0);}));const el2=grp(0,-.34,0,sh);el2.add(part(b=>{b.box(.11,.3,.11,SK,0,-.15,0).sph(.075,6,SK,0,-.32,0).box(.115,.1,.115,TUN,0,-.04,0);}));return{sh,el:el2};};
  const aL=mkArm(-1),aR=mkArm(1);
  const mkLeg=(sx)=>{const hp=grp(sx*.13,-.05,0,pivot);hp.add(part(b=>{b.box(.17,.46,.18,PANT,0,-.23,0);}));const kn=grp(0,-.46,0,hp);kn.add(part(b=>{b.box(.15,.4,.16,PANT,0,-.2,0).box(.17,.12,.27,BOOT,0,-.43,-.04).box(.165,.14,.17,BOOT,0,-.34,0);}));return{hp,kn};};
  const lL=mkLeg(-1),lR=mkLeg(1);
  const g=new Batch();g.box(5,.05,1.7,0xe8dcc0,0,0,.2).box(5.2,.08,.1,0x7a3b2a,0,.02,-.6).box(.08,.7,.08,0x7a3b2a,0,-.3,0);
  const glider=new THREE.Mesh(g.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9}));glider.visible=false;glider.position.set(0,2.05,0);root.add(glider);
  root.scale.setScalar(.92);root.visible=false;scene.add(root);
  const bc=document.createElement('canvas');bc.width=bc.height=64;const bx=bc.getContext('2d'),bg=bx.createRadialGradient(32,32,0,32,32,32);bg.addColorStop(0,'rgba(0,0,0,.55)');bg.addColorStop(1,'rgba(0,0,0,0)');bx.fillStyle=bg;bx.fillRect(0,0,64,64);
  blob=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(bc),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,fog:false}));blob.rotation.x=-PI/2;blob.renderOrder=3;blob.visible=false;scene.add(blob);
  avatar=root;rig={root,pivot,torso,head,cloak,neck,aL,aR,lL,lR,glider,ph:0,ph2:0,sp:0};
  PS={bank:0,pitch:0,lean:0,hipY:0,tL:0,tR:0,kL:0,kR:0,aL:0,aR:0,azL:-.1,azR:.1,eL:.15,eR:.15,headX:0,headY:0,cloak:.1,twist:0};
}
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function animAvatar(dt,t){
  const R_=rig,hs=P.speed,og=P.onGround,vy=P.vel.y,spr=hs>8.2;
  // body facing: toward travel direction, camera yaw when idle in first person / climbing
  let want=P.bodyYaw;
  if(P.fp||P.climb)want=P.yaw;else if(hs>.7||P.glide){want=Math.atan2(-P.vel.x,-P.vel.z);}
  P.bodyYaw+=wrapA(want-P.bodyYaw)*(1-Math.exp(-dt*(P.glide?5:13)));
  R_.ph+=dt*hs*1.5;R_.ph2+=dt*(P.climb?4.5:0);R_.sp+=dt*(2.2+Math.min(hs,6)*1.1);
  const s=Math.sin(R_.ph),c=Math.cos(R_.ph);
  const T={bank:0,pitch:0,lean:0,hipY:0,tL:0,tR:0,kL:.04,kR:.04,aL:0,aR:0,azL:-.09,azR:.09,eL:.14,eR:.14,headX:clamp(P.pitch*.55,-.6,.6),headY:clamp(wrapA(P.yaw-P.bodyYaw)*.75,-.95,.95)+Math.sin(t*.5)*.05,cloak:.08,twist:0};
  // lean into slopes and into turns
  if(og&&!P.underground&&!P.swim&&!P.climb){const fx=-Math.sin(P.bodyYaw),fz=-Math.cos(P.bodyYaw),px=P.pos.x,pz=P.pos.z;T.lean-=clamp(Math.atan((getH(px+fx*.7,pz+fz*.7)-getH(px-fx*.7,pz-fz*.7))/1.4),-.55,.55)*.55;}
  const tr=wrapA(P.bodyYaw-(R_.pby===undefined?P.bodyYaw:R_.pby))/Math.max(dt,.001);R_.pby=P.bodyYaw;T.bank=clamp(tr*.05*Math.min(hs,8)/6,-.3,.3);
  P.landT=Math.max(0,P.landT-dt);P.interT=Math.max(0,P.interT-dt);P.djT=Math.max(0,P.djT-dt);
  const wA=clamp(hs/6.4,0,1.45),amp=.55*wA;
  if(P.swim){
    const mv=clamp(hs/3,0,1);T.pitch=-.35-.95*mv;
    T.aL=R_.sp;T.aR=R_.sp+PI;T.eL=T.eR=.3;T.tL=Math.sin(R_.sp*2)*.35*mv;T.tR=-T.tL;T.kL=T.kR=.15+.15*mv;T.headX=.5*mv;T.cloak=-.5;
    if(mv<.1){T.aL=Math.sin(t*1.8)*.5;T.aR=-Math.sin(t*1.8)*.5;T.azL=-.7;T.azR=.7;}
  }else if(P.climb){
    const cs=Math.sin(R_.ph2),cc=Math.cos(R_.ph2);T.lean=-.1;
    T.aL=2.6+cs*.55;T.aR=2.6-cs*.55;T.tL=.6+cc*.4;T.tR=.6-cc*.4;T.kL=.7+.5*Math.max(0,cs);T.kR=.7+.5*Math.max(0,-cs);T.headX=.3;T.azL=-.2;T.azR=.2;T.eL=T.eR=.3;
  }else if(P.glide){
    T.pitch=-.5;T.tL=-.25;T.tR=-.2;T.kL=.15;T.kR=.2;T.aL=T.aR=2.75;T.azL=-.18;T.azR=.18;T.headX=.5;T.cloak=-.7;T.eL=T.eR=.1;
  }else if(P.dashT>0){
    T.pitch=-.75;T.tL=1.15;T.tR=-.9;T.kL=.4;T.kR=1.2;T.aL=T.aR=-1.3;T.cloak=-.9;T.headX=.5;
  }else if(!og){
    if(vy>.5){T.tL=.75;T.tR=-.15;T.kL=.95;T.kR=.5;T.aL=2.3;T.aR=2.1;T.azL=-.28;T.azR=.28;T.lean=-.08;T.cloak=-.3;T.headX=.2;}
    else{T.tL=.35;T.tR=-.25;T.kL=.3;T.kR=.55;T.aL=T.aR=.55;T.azL=-1.0;T.azR=1.0;T.cloak=-.55;T.eL=T.eR=.4;}
  }else if(P.crouch){
    T.hipY=-.36;T.tL=T.tR=1.0;T.kL=T.kR=1.5;T.lean=-.38;T.headX=.35;T.aL=T.aR=.5;T.eL=T.eR=.6;
    if(hs>.5){T.tL+=s*.3;T.tR-=s*.3;T.aL=-s*.3+.4;T.aR=s*.3+.4;}
  }else if(hs>.4){
    {const sg=c>=0?1:-1;if(R_.psg&&sg!==R_.psg)sfxStep(surfaceAt(),spr,false);R_.psg=sg;}
    T.tL=s*amp*1.15;T.tR=-T.tL;T.kL=.04+Math.max(0,c)*amp*1.35;T.kR=.04+Math.max(0,-c)*amp*1.35;
    T.aL=-s*amp*.95;T.aR=s*amp*.95;T.eL=T.eR=.18+wA*.55;T.lean=-Math.min(hs,11)/11*.32;T.hipY=-Math.abs(c)*.05*wA;T.twist=s*.14*wA;T.headX=-T.lean*.6;
    T.cloak=-(.1+clamp(hs/10,0,1)*.5)+Math.sin(t*9+R_.ph)*.04*wA;T.azL=-.09-.12*wA;T.azR=.09+.12*wA;
  }else{
    T.aL=Math.sin(t*1.3)*.04;T.aR=-Math.sin(t*1.3)*.04;T.cloak=.1+Math.sin(t*1.1)*.03;T.bank=Math.sin(t*.45)*.03;T.twist=Math.sin(t*.45)*.04;
  }
  if(og&&P.landT>0){const k=P.landT/.3;T.hipY-=.28*k;T.kL+=.9*k;T.kR+=.9*k;T.tL+=.55*k;T.tR+=.55*k;T.lean-=.2*k;}
  if(P.interT>0){const k=Math.sin(PI*(1-P.interT/.8));T.aR=T.aR*(1-k)+1.55*k;T.eR=T.eR*(1-k)+.35*k;T.azR*=(1-k);T.headX+=.18*k;T.lean-=.08*k;}
  const k1=1-Math.exp(-dt*16),k2=1-Math.exp(-dt*9);
  for(const key in T)PS[key]+=(T[key]-PS[key])*(key==='pitch'?k2:k1);
  const spin=P.djT>0?-(1-P.djT/.55)*TAU:0;
  R_.pivot.rotation.x=PS.pitch+spin;R_.pivot.position.y=.95+PS.hipY;R_.pivot.rotation.y=PS.twist*.4;R_.pivot.rotation.z=PS.bank;
  R_.torso.rotation.x=PS.lean;R_.torso.rotation.y=-PS.twist;
  R_.head.rotation.x=PS.headX;R_.head.rotation.y=PS.headY;
  R_.cloak.rotation.x=PS.cloak;R_.neck.rotation.x=PS.cloak*.3;
  R_.lL.hp.rotation.x=PS.tL;R_.lR.hp.rotation.x=PS.tR;R_.lL.kn.rotation.x=-PS.kL;R_.lR.kn.rotation.x=-PS.kR;
  R_.aL.sh.rotation.set(PS.aL,0,PS.azL);R_.aR.sh.rotation.set(PS.aR,0,PS.azR);R_.aL.el.rotation.x=PS.eL;R_.aR.el.rotation.x=PS.eR;
  R_.torso.scale.y=1+Math.sin(t*1.7)*.012;
  R_.glider.visible=P.glide;R_.glider.rotation.set(.12,0,Math.sin(t*1.5)*.05);
  const prone=P.swim?clamp(hs/3,0,1)*.55:0;
  R_.root.position.set(P.pos.x,P.pos.y+prone,P.pos.z);R_.root.rotation.y=P.bodyYaw;
  const gy=groundAt(P.pos.x,P.pos.z,P.pos.y+.5),hh=Math.max(0,P.pos.y-gy);
  blob.visible=!P.swim&&hh<14;blob.position.set(P.pos.x,gy+.05,P.pos.z);blob.scale.setScalar(Math.max(.4,1-hh*.06));blob.material.opacity=clamp(1-hh*.07,.15,1)*(Q.shadow?.45:1);
  P.stepSync=true;
}
function groundAt(x,z,feet){if(P.underground)return UG_Y;const h=getH(x,z),i=islandTop(x,z,feet);return i>h?i:h;}
function surfaceAt(){
  if(P.underground)return'stone';const x=P.pos.x,z=P.pos.z,h=getH(x,z),r=G.region;
  if(h<WL+.5)return'water';if(r==='Ancient Desert Kingdom')return'sand';if(r==='Frozen Wasteland'||h>120)return'snow';
  if(r==='Lost Civilization'||r==='Final Zone'||r==='Forgotten Mountains'&&h>60||P.pos.y>150)return'stone';return'grass';
}
function updatePlayer(dt){
  const ug=P.underground,pos=P.pos,vel=P.vel;
  P.yaw-=((K.ArrowLeft?-1:0)+(K.ArrowRight?1:0))*2.4*dt;P.pitch=clamp(P.pitch+((K.ArrowUp?1:0)-(K.ArrowDown?1:0))*1.8*dt,-1.55,1.55);
  const f=(K.KeyW?1:0)-(K.KeyS?1:0),sd=(K.KeyD?1:0)-(K.KeyA?1:0),mv=f!==0||sd!==0;
  P.crouch=!!(K.KeyC||K.ControlLeft)&&!P.swim&&P.onGround;
  const wantSprint=!!(K.ShiftLeft||K.ShiftRight)&&mv&&P.st>2&&!P.crouch;
  const reg=G.region;
  // swimming
  const gh0=groundAt(pos.x,pos.z,pos.y);
  const deep=!ug&&gh0<WL-1.15&&pos.y<WL-.15;
  if(deep&&!P.swim){P.swim=true;sfxSplash(clamp(-vel.y/10,.4,1.4));P.vel.y*=.2;discover('swim','Swam in open water');}
  if(P.swim&&(!deep&&pos.y>=gh0-.2&&gh0>WL-1.0||gh0>WL-.6&&pos.y>WL-1.2))P.swim=false;
  let speed=P.crouch?2.6:K.AltLeft?3.4:6.4;
  if(wantSprint)speed=10;
  if(P.swim)speed=wantSprint?5.8:3.5;
  if(P.ride&&(P.swim||ug||P.climb))P.ride=false;
  if(P.ride)speed=wantSprint?38:23;
  if(W.sand>.5)speed*=.8;
  if(!ug&&P.onGround&&!P.swim){const sl=slopeAt(pos.x,pos.z);speed*=1-clamp((sl-.35)/.7,0,1)*.4;if(gh0<WL-.3)speed*=.78;}
  const cs=Math.cos(P.yaw),sn=Math.sin(P.yaw);
  // desired horizontal direction (camera-relative)
  let dx=(-sn)*f+cs*sd,dz=(-cs)*f+(-sn)*sd;const dl=Math.hypot(dx,dz);if(dl>0){dx/=dl;dz/=dl;}
  // glide
  const inAir=!P.onGround&&!P.swim&&!P.climb;
  const wasGlide=P.glide;
  const spEdge=K.Space&&!P.spPrev;P.spPrev=K.Space;
  P.dashCd=Math.max(0,(P.dashCd||0)-dt);P.pulseCd=Math.max(0,(P.pulseCd||0)-dt);
  if(P.onGround||P.swim||P.climb)P.dj=false;
  if(spEdge&&inAir&&!P.dj&&G.fragments.length>=14&&P.st>8){vel.y=7.6;P.dj=true;P.djT=.55;P.st-=10;P.noGlide=G.time+.35;sfxJump();sfxDash();discover('djump','Leapt twice');}
  P.glide=inAir&&K.Space&&vel.y<1&&P.st>1&&!ug&&G.time>(P.noGlide||0);
  if(P.glide&&!wasGlide){discover('glide','Took flight with the glider');sfxJump();}
  let tx=dx*speed,tz=dz*speed;
  if(P.glide){const gv=P.skyBoost?19:14;tx=-sn*gv+dx*3;tz=-cs*gv+dz*3;}
  if(P.dashT>0){P.dashT-=dt;tx=P.dashDir[0]*26;tz=P.dashDir[1]*26;vel.y=Math.max(vel.y,0);}
  const acc=P.onGround?(mv?10:14):P.glide?1.6:P.swim?5:2.6;const k=P.dashT>0?1:Math.min(1,acc*dt);
  vel.x+=(tx-vel.x)*k;vel.z+=(tz-vel.z)*k;
  // vertical
  if(P.swim){
    P.onGround=false;
    let ty=(WL-1.2-pos.y)*2.4;if(K.Space)ty=3;else if(K.KeyC||K.ControlLeft){ty=-3.4;}
    vel.y+=(ty-vel.y)*Math.min(1,5*dt);
  }else if(P.climb){vel.y=0;}
  else{
    vel.y-=(P.glide?4:22)*dt;if(P.glide&&vel.y<-2.2)vel.y=-2.2;
    if(K.Space&&P.onGround&&P.st>6&&!P.jumpHeld){vel.y=7.6;P.onGround=false;P.st-=7;sfxJump();P.jumpHeld=true;}
  }
  if(!K.Space)P.jumpHeld=false;
  // updrafts
  for(const u of UPD){const dx2=pos.x-u.x,dz2=pos.z-u.z;if(dx2*dx2+dz2*dz2<u.r*u.r&&pos.y>u.y0-2&&pos.y<u.y1){vel.y=Math.min(vel.y+46*dt,11);if(!P.onGround)discover('updraft','Rode a column of rising air');}}
  // horizontal move with terrain blocking / climbing
  let nx=pos.x+vel.x*dt,nz=pos.z+vel.z*dt;
  const feet=pos.y,gh=groundAt(nx,nz,feet);
  const rise=gh-feet;
  if(!ug&&rise>.75&&!P.swim){
    if(f>0&&P.st>0&&rise<70&&!P.glide){P.climb=true;}
    else{nx=pos.x;nz=pos.z;vel.x*=.2;vel.z*=.2;if(P.climb&&!(f>0))P.climb=false;}
  }
  if(P.climb){
    if(f<=0||P.st<=0){P.climb=false;}
    else{
      P.st=Math.max(0,P.st-9*dt);pos.y+=3.1*dt;vel.x*=.3;vel.z*=.3;
      if(gh-pos.y>1.0){nx=pos.x+(nx-pos.x)*.0;nz=pos.z+(nz-pos.z)*.0;nx=pos.x-sn*0.4*dt*0;nz=pos.z;nx=pos.x;nz=pos.z;
        // creep toward wall so we get over the lip
        pos.x+=-sn*.6*dt;pos.z+=-cs*.6*dt;nx=pos.x;nz=pos.z;
      }
      else{P.climb=false;}
      if(Math.random()<dt*2)discover('climb','Scaled a cliff face');
    }
  }
  pos.x=nx;pos.z=nz;
  pos.y+=vel.y*dt;
  pushOut(pos,ug);
  if(ug){const r=Math.hypot(pos.x,pos.z);if(r>UG_R-3){pos.x*=(UG_R-3)/r;pos.z*=(UG_R-3)/r;}}
  else{pos.x=clamp(pos.x,-1190,1190);pos.z=clamp(pos.z,-1190,1190);}
  // ground collision
  const g2=groundAt(pos.x,pos.z,pos.y+.6);
  const wasAir=!P.onGround;
  if(pos.y<=g2+.02&&!P.climb||pos.y<g2){
    if(!P.swim||g2>pos.y){
      if(wasAir&&!P.swim){
        const drop=P.fallY-g2;
        if(drop>1.2)sfxLand(drop);if(drop>2.5){P.landT=.3;P.kick=clamp(drop/16,0,.45);}
        if(drop>14&&g2>WL-2&&!P.ride){hurt((drop-14)*2.4,'fall');}
        else if(drop>3&&g2<=WL-2)sfxSplash(.8);
        if(drop>6)discover('fall','Survived a long fall');
      }
      pos.y=g2;vel.y=Math.max(vel.y,0)>0?vel.y:0;P.onGround=true;
    }
  }else if(!P.swim){P.onGround=pos.y<=g2+.06;if(!P.onGround&&!wasAir)P.fallY=pos.y;}
  if(P.onGround)P.fallY=pos.y;else P.fallY=Math.max(P.fallY,pos.y);
  if(P.swim){P.onGround=false;if(pos.y<g2)pos.y=g2;P.fallY=pos.y;}
  P.dive=P.swim&&pos.y+P.eye<WL;
  // stamina
  const moving=Math.hypot(vel.x,vel.z)>1;
  if(wantSprint&&moving&&!P.ride&&(P.onGround||P.swim)){P.st-=15*dt;P.stDelay=.9;}
  if(P.glide){P.st-=4*dt;P.stDelay=.6;}
  if(P.climb)P.stDelay=.6;
  P.stDelay=Math.max(0,(P.stDelay||0)-dt);
  if(P.stDelay<=0&&!P.climb&&!P.glide){let rg=22;if(reg==='Ancient Desert Kingdom'&&ENV.day>.6&&W.sand<.3)rg*=.5;if(P.crouch)rg*=1.3;P.st=Math.min(100,P.st+rg*dt);}
  P.st=clamp(P.st,0,100);
  // oxygen
  if(P.dive){P.oxy-=7*dt;if(P.oxy<=0){P.oxy=0;P.drownT=(P.drownT||0)+dt;if(P.drownT>1){P.drownT=0;hurt(10,'drown');}}}else P.oxy=Math.min(100,P.oxy+45*dt);
  // cold
  let nearFire=0;for(const fr of fires){const d=fr.pos.distanceTo(pos);if(d<12){nearFire=1;if(d<5&&G.state==='play'&&P.checkpoint.distanceTo(fr.pos)>6){P.checkpoint.set(fr.pos.x+2,fr.pos.y,fr.pos.z+2);toast('Rest by the fire — checkpoint saved');discover('fire','Warmed yourself by a fire');}}}
  const coldZone=!ug&&(reg==='Frozen Wasteland'||(reg==='Forgotten Mountains'&&pos.y>80)||reg==='Final Zone')&&!P.swim;
  let cr=0;if(coldZone){cr=3+ENV.night*3+(W.cur==='blizzard'?5:0)+(W.cur==='snow'?1.5:0);}
  if(P.swim&&reg!=='Ocean Realm'&&reg!=='Crystal Lake')cr+=.5;
  if(nearFire)cr=-14;else if(!coldZone)cr=Math.min(cr,-4);
  P.cold=clamp(P.cold+cr*dt,0,100);
  if(P.cold>=100){P.coldT=(P.coldT||0)+dt;if(P.coldT>1.2){P.coldT=0;hurt(5,'cold');}}
  // heal
  if(G.time-P.lastHurt>8&&P.st>20&&P.hp<100&&P.cold<60)P.hp=Math.min(100,P.hp+(nearFire?5:1.6)*dt);
  // footsteps
  const hs=Math.hypot(vel.x,vel.z);
  if(P.onGround&&hs>1.2&&!P.stepSync){P.stepT+=hs*dt;P.bob+=hs*dt*1.5;const th=wantSprint?3.4:P.crouch?2:2.5;if(P.stepT>th){P.stepT=0;sfxStep(surfaceAt(),wantSprint,P.crouch);}}
  else if(P.swim&&hs>1){P.stepT+=hs*dt;if(P.stepT>3){P.stepT=0;sfxStep('water',false,true);}}
  P.speed=hs;
}
const _m4=new THREE.Matrix4(),_qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_ea=new THREE.Euler(0,0,0,'YXZ'),_up=new V3(0,1,0),_t1=new V3(),_t2=new V3(),_t3=new V3();
function updateCamera(dt,t){
  P.eye+=((P.crouch?1.0:P.swim?.85:1.7)-P.eye)*(1-Math.exp(-dt*10));
  const bobY=P.onGround&&P.speed>1.2?Math.sin(P.bob*2)*.045*Math.min(1,P.speed/6):0;
  P.kick*=Math.exp(-dt*7);const ex=P.pos.x,ey=P.pos.y+P.eye+bobY-P.kick,ez=P.pos.z;
  P.camBlend+=((P.fp?0:1)-P.camBlend)*(1-Math.exp(-dt*5));
  if(Math.abs((P.fp?0:1)-P.camBlend)<.002)P.camBlend=P.fp?0:1;
  const b=P.camBlend*P.camBlend*(3-2*P.camBlend);
  // first-person pose
  _ea.set(P.pitch,P.yaw,P.glide?Math.sin(t*1.5)*.03:0,'YXZ');_qa.setFromEuler(_ea);
  _t1.set(ex,ey,ez);
  if(b>.002){
    // third-person orbit: free 360° around the character, pulled in by terrain
    const ty=P.pos.y+(P.crouch?1.1:1.55);P.tY+=(ty-P.tY)*(1-Math.exp(-dt*12));if(Math.abs(P.tY-ty)>3)P.tY=ty;
    const cp=Math.cos(P.pitch),sp=Math.sin(P.pitch),sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
    _t3.set(ex,P.tY,ez);
    const dist=P.camDist;let ok=dist;
    for(let i=1;i<=12;i++){const f=i/12*dist;const px=ex+sy*cp*f,py=P.tY-sp*f,pz=ez+cy*cp*f;const gh=P.underground?UG_Y:Math.max(getH(px,pz),WL-.4,islandTop(px,pz,py+2));if(py<gh+.35||(!P.underground&&f>1.6&&py-gh<9&&colNear(px,pz,py-gh>2.4?1.9:.35))){ok=Math.max(.9,f-dist/12);break;}}
    P.camD=ok<P.camD?ok:P.camD+(ok-P.camD)*(1-Math.exp(-dt*3));
    _t2.set(ex+sy*cp*P.camD,P.tY-sp*P.camD,ez+cy*cp*P.camD);
    const gy=P.underground?UG_Y:Math.max(getH(_t2.x,_t2.z),WL-.4);if(_t2.y<gy+.3)_t2.y=gy+.3;
    _m4.lookAt(_t2,_t3,_up);_qb.setFromRotationMatrix(_m4);
    camera.position.lerpVectors(_t1,_t2,b);_qa.slerp(_qb,b);
  }else camera.position.copy(_t1);
  camera.quaternion.copy(_qa);
  avatar.visible=b>.25&&P.camD>1.1;P.stepSync=false;if(blob)blob.visible=false;
  if(avatar.visible){animAvatar(dt,t);rideVisual(dt);}
  const targetFov=70+(P.speed>8?5:0)+(P.glide?8:0)+(P.dashT>0?10:0);camera.fov+=(targetFov-camera.fov)*(1-Math.exp(-dt*4));camera.updateProjectionMatrix();
}
function tryDash(){
  if(G.fragments.length<6||P.dashCd>0||P.st<25||G.state!=='play'||P.swim||P.climb)return;
  const f=(K.KeyW?1:0)-(K.KeyS?1:0),sd=(K.KeyD?1:0)-(K.KeyA?1:0),cs=Math.cos(P.yaw),sn=Math.sin(P.yaw);
  let dx=-sn*f+cs*sd,dz=-cs*f-sn*sd;if(!f&&!sd){dx=-sn;dz=-cs;}const l=Math.hypot(dx,dz)||1;
  P.dashDir=[dx/l,dz/l];P.dashT=.22;P.dashCd=1.4;P.st-=25;P.stDelay=1;sfxDash();discover('dash','Dashed');
  const sp=el('speedfx');sp.style.opacity=.9;setTimeout(()=>sp.style.opacity=0,260);
}
function tryPulse(){
  if(G.fragments.length<22||G.state!=='play'||G.paused)return;
  if(P.pulseCd>0){toast('Pulse recharging… '+Math.ceil(P.pulseCd)+'s');return;}
  P.pulseCd=14;P.pulseT=1.2;pulseRing.position.copy(P.pos);pulseRing.position.y+=.5;pulseRing.visible=true;sfxPulse();discover('pulse','Sent out a memory pulse');
  for(const g of guardians){if(g.hp!==undefined&&g.hp<=0)continue;if(g.m.position.distanceTo(P.pos)<60){g.stun=g.boss?3:6;g.awake=0;}}
  let best=null,bd=1e9;for(const f of FRAG){if(f.got||f.ug!==P.underground)continue;const d=Math.hypot(f.x-P.pos.x,f.z-P.pos.z);if(d<bd){bd=d;best=f;}}
  if(best){const ang=((Math.atan2(best.x-P.pos.x,-(best.z-P.pos.z))*180/PI)+360)%360;const dirs=['north','north-east','east','south-east','south','south-west','west','north-west'];
    setTimeout(()=>subtitle('A memory hums '+Math.round(bd)+' metres to the '+dirs[Math.round(ang/45)%8]+'…',5000),500);}
  else subtitle('This place is quiet. Nothing here is left to remember.',4000);
}
/* ---------- interaction ---------- */
let curInter=null;
function updateInteract(){
  let best=null,bd=1e9;
  const ug=P.underground,px=P.pos.x,py=P.pos.y,pz=P.pos.z;
  for(const it of INTER){
    if(!!it.ug!==ug)continue;
    if(it.active&&!it.active())continue;
    const p=it.pos,dx=p.x-px,dz=p.z-pz,d2=dx*dx+dz*dz;
    if(d2>it.r*it.r)continue;
    if(Math.abs(p.y-py-1)>(it.y||4.5))continue;
    if(it.auto){
      if(!firedOnce.has(it.once)){firedOnce.add(it.once);if(it.discover)discover(it.discover[0],it.discover[1]);if(it.fx)it.fx();}
      continue;
    }
    if(d2<bd){bd=d2;best=it;}
  }
  curInter=best;
  const pr=el('prompt');
  if(best&&G.state==='play'){pr.textContent='[E]  '+best.label();pr.className='show';}else pr.className='';
}
/* ---------- creatures ---------- */
const _cv=new THREE.Matrix4();
function updateCreatures(dt,t){
  const px=P.pos.x,pz=P.pos.z,ug=P.underground,night=ENV.night;
  for(const c of creatures){
    const m=c.m,dx=m.position.x-px,dz=m.position.z-pz,d=Math.hypot(dx,dz);
    if(ug||d>280||(c.night&&night<.5)){m.visible=false;continue;}
    m.visible=true;
    const fleeR=c.kind==='deer'?15:c.kind==='rabbit'?9:22;
    if(d<fleeR&&!G.safe){c.flee=2.5;c.tx=m.position.x+dx/d*30;c.tz=m.position.z+dz/d*30;c.wait=0;}
    if(c.kind==='spirit'&&d<24)discover('spirit','Glimpsed a spirit stag at night');
    if(c.kind==='deer'&&d<20)discover('deer','Spotted wildlife');
    c.flee=Math.max(0,c.flee-dt);
    const tdx=c.tx-m.position.x,tdz=c.tz-m.position.z,td=Math.hypot(tdx,tdz);
    if(td<1.2||c.wait>0){c.wait-=dt;c.sp*=.9;if(td<1.2&&c.wait<=0){c.wait=rr(2,7);const a=R()*TAU,r=rr(5,28);c.tx=c.home.x+Math.cos(a)*r;c.tz=c.home.z+Math.sin(a)*r;}}
    else{
      const base=c.kind==='deer'?1.7:c.kind==='rabbit'?2.2:1.2,tgt=c.flee>0?(c.kind==='deer'?9:c.kind==='rabbit'?7:6):base;
      c.sp+=(tgt-c.sp)*Math.min(1,4*dt);
      const want=Math.atan2(-tdx,-tdz)+(c.kind==='spirit'?0:0);let dy=want-c.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));c.yaw+=dy*Math.min(1,6*dt);
      // model faces +x, so rotate by yaw offset
      const nx=m.position.x+Math.sin(c.yaw)*-c.sp*dt,nz=m.position.z+Math.cos(c.yaw)*-c.sp*dt;
      const nh=getH(nx,nz);if(nh>WL+.4&&slopeAt(nx,nz)<.7){m.position.x=nx;m.position.z=nz;}else{c.tx=c.home.x;c.tz=c.home.z;}
    }
    const h=getH(m.position.x,m.position.z);
    let y=h;if(c.kind==='rabbit'&&c.sp>.5){c.hop+=dt*(c.flee>0?14:7);y+=Math.abs(Math.sin(c.hop))*.28;}
    if(c.kind==='spirit')y+=.4+Math.sin(t*1.3)*.15;
    m.position.y=y;m.rotation.y=c.yaw+PI/2;
  }
  // birds / bats
  const day=ENV.day>.35&&!ug,nt=night>.45&&!ug;
  birdsM.visible=day&&W.rain<.8;batsM.visible=nt&&(G.region==='Forgotten Mountains'||G.region==='Underground City'||G.region==='Whispering Forest');
  if(birdsM.visible)animFly(birdsM,birdData,dt,t);
  if(batsM.visible)animFly(batsM,batData,dt,t);
  if(!ug){
    for(const w of whales){w.a+=w.sp*dt;const x=w.cx+Math.cos(w.a)*w.r,z=w.cz+Math.sin(w.a)*w.r;w.m.position.set(x,WL-1.5+Math.sin(t*.4+w.ph)*1.1,z);w.m.rotation.y=-w.a-PI/2*0+PI;if(Math.hypot(x-px,z-pz)<80)discover('whale','Saw a whale in the ocean');}
    const sa=t*.012;skyWhale.position.set(Math.cos(sa)*650,310+Math.sin(t*.1)*14,Math.sin(sa)*650-200);skyWhale.rotation.y=-sa-PI/2+PI;
    if(Math.hypot(skyWhale.position.x-px,skyWhale.position.z-pz)<260)discover('skywhale','Glimpsed a whale in the sky');
  }
}
function animFly(im,data,dt,t){
  for(let i=0;i<data.length;i++){
    const d=data[i];d.a+=d.sp*dt;const x=d.cx+Math.cos(d.a)*d.r,z=d.cz+Math.sin(d.a)*d.r;
    const y=Math.max(getH(x,z),WL)+d.alt+Math.sin(t*.5+d.ph)*3;
    const vx=-Math.sin(d.a)*Math.sign(d.sp),vz=Math.cos(d.a)*Math.sign(d.sp);
    _cv.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(Math.sin(t+d.ph)*.15*Math.sign(d.sp),Math.atan2(-vz,vx),0)),_s.set(1,1,1));im.setMatrixAt(i,_cv);
  }
  im.instanceMatrix.needsUpdate=true;
}
function updateNPCs(dt,t){
  const ug=P.underground;
  for(const n of npcs){
    const m=n.m;if(ug){m.visible=false;continue;}
    m.visible=n.d.night?ENV.night>.5:true;if(!m.visible)continue;
    const dx=P.pos.x-m.position.x,dz=P.pos.z-m.position.z,d=Math.hypot(dx,dz);
    if(d<14){const want=Math.atan2(dx,dz);let a=want-m.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));m.rotation.y+=a*Math.min(1,3*dt);}
    m.position.y=n.base.y+Math.sin(t*1.2+n.idx)*.02+(n.d.night?.4+Math.sin(t*.8)*.2:0);
    if(n.d.night){m.position.x=n.base.x+Math.sin(t*.1)*3;}
  }
}
function updateGuardians(dt,t){
  if(P.underground)return;
  for(const g of guardians){
    const m=g.m,dx=P.pos.x-m.position.x,dz=P.pos.z-m.position.z,d=Math.hypot(dx,dz);
    if(g.stun>0){g.stun-=dt;m.position.y=getH(m.position.x,m.position.z);continue;}
    if(g.boss){
      if(g.hp===undefined)g.hp=5;
      g.passive=g.hp<=0||G.fragments.length>=GATE_NEED;
      if(g.passive){g.awake=0;m.scale.y=THREE.MathUtils.lerp(m.scale.y,2.2,dt);g.ring.visible=false;m.rotation.x=lerp(m.rotation.x,.0,dt);continue;}
      m.scale.y=3;
    }
    const trigger=g.boss?80:26;
    if(g.awake===0&&d<trigger&&!G.safe){g.awake=1;sfxRoar();discover(g.boss?'warden':'golem',g.boss?'Faced the Warden':'Awoke a stone guardian');}
    else if(g.awake&&(d>trigger*2.6||G.safe)){g.awake=0;}
    g.cd-=dt;
    if(g.awake){
      const want=Math.atan2(dx,dz);let a=want-m.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));m.rotation.y+=a*Math.min(1,3*dt);
      if(d>3.4){const sp=g.sp*(g.boss?1:1);const nx=m.position.x+dx/d*sp*dt,nz=m.position.z+dz/d*sp*dt;if(getH(nx,nz)>WL+.3){m.position.x=nx;m.position.z=nz;}
        g.step=(g.step||0)-dt;if(g.step<=0){g.step=.65;sfxStomp(d);}}
      else if(g.cd<=0){hurt(g.boss?38:22,'guardian');g.cd=1.8;}
      if(g.boss){
        g.slam-=dt;
        if(g.slam<=0&&d<34){g.slam=5.5;g.slamPos.copy(P.pos);g.slamT=1.3;g.ring.visible=true;g.ring.position.set(P.pos.x,getH(P.pos.x,P.pos.z)+.2,P.pos.z);g.ring.scale.setScalar(7);g.ring.material.opacity=.8;}
        if(g.slamT>0){g.slamT-=dt;g.ring.material.opacity=.4+Math.sin(t*20)*.3;if(g.slamT<=0){g.ring.visible=false;sfxStomp(0);if(Math.hypot(P.pos.x-g.slamPos.x,P.pos.z-g.slamPos.z)<7&&P.onGround)hurt(34,'guardian');}}
      }
    }else if(g.awake===0){
      const hx=g.home.x-m.position.x,hz=g.home.z-m.position.z,hd=Math.hypot(hx,hz);
      if(hd>1){m.position.x+=hx/hd*3*dt;m.position.z+=hz/hd*3*dt;}
    }
    m.position.y=getH(m.position.x,m.position.z);
  }
}
function updateMisc(dt,t){
  if(P.pulseT>0){P.pulseT-=dt;const k=1-P.pulseT/1.2;pulseRing.scale.setScalar(2+k*70);pulseRing.material.opacity=.8*(1-k);if(P.pulseT<=0)pulseRing.visible=false;}
  // fires
  for(const f of fires){
    const d=f.pos.distanceTo(camera.position);const vis=d<160&&!P.underground;f.flame.visible=f.f2.visible=vis;if(!vis)continue;
    const s=1+Math.sin(t*14+f.pos.x)*.12+Math.sin(t*23)*.08;f.flame.scale.set(s,1+Math.sin(t*11)*.18,s);f.f2.scale.set(s,1+Math.sin(t*17)*.2,s);
  }
  // mushrooms glow at night
  shroomMesh.visible=ENV.night>.3&&!P.underground;shroomMesh.material.opacity=clamp(ENV.night*1.2,0,1);
  // islands
  for(const s of ISL){s.g.position.y=s.baseY+Math.sin(t*.25+s.ph)*.5;s.g.rotation.y=Math.sin(t*.05+s.ph)*.02;s.wf.offset.y-=dt*.7;}
  for(const u of UPD){if(u.pts)u.pts.u.uScale.value=renderer.domElement.height*.5;}
  // floating monoliths
  for(const m of mono){if(m.float){m.float.position.y+=Math.sin(t*.5+m.idx)*.004;m.float.rotation.y=t*.15+m.idx;m.halo.rotation.z=t*.4;m.halo.position.copy(m.float.position);}}
  // invisible doors
  for(const d of doors){
    const o=clamp((ENV.night-.45)*2,0,1)*.7;d.m.material.opacity=o;d.plane.material.opacity=o*.35;d.m.visible=o>.01;
    d.cd-=dt;
    if(o>.35&&d.cd<=0&&!P.underground&&Math.hypot(P.pos.x-d.x,P.pos.z-d.z)<1.8&&Math.abs(P.pos.y-getH(d.x,d.z))<3){
      d.cd=6;d.to.cd=6;sfxDoor();discover('door','Walked through an invisible door');
      fadeTo(()=>{const ry=d.to.m?d.to.m.rotation.y:0;P.pos.set(d.to.x+Math.sin(ry)*3,getH(d.to.x,d.to.z)+.1,d.to.z+Math.cos(ry)*3);P.vel.set(0,0,0);});
    }
  }
  // underground anim
  if(P.underground)for(const a of ugAnim)a(t);
  // random glitches as the player learns the truth
  G.glitchT-=dt;if(G.glitchT<=0&&G.state==='play'){G.glitchT=rr(45,120)/(1+G.fragments.length/25);if(G.fragments.length>=8)glitch(.45);}
  // gate shimmer
  if(gateMat)gateMat.uniforms.uOn.value=lerp(gateMat.uniforms.uOn.value,G.fragments.length>=GATE_NEED?1:0,dt);
}
let lightTick=0;
function updateLights(t){
  if((lightTick++)%4)return;
  const ug=P.underground,pp=P.pos,best=[null,null,null,null],bd=[1e9,1e9,1e9,1e9];
  for(const e of EMIT){
    if(e.int<=0||!!e.ug!==ug)continue;
    const d=e.pos.distanceToSquared(pp);if(d>e.r*e.r*3.2)continue;
    for(let i=0;i<4;i++){if(d<bd[i]){for(let j=3;j>i;j--){bd[j]=bd[j-1];best[j]=best[j-1];}bd[i]=d;best[i]=e;break;}}
  }
  for(let i=0;i<4;i++){
    const l=L.pool[i],e=best[i];
    if(!e){l.intensity=0;continue;}
    l.position.copy(e.pos);l.color.setHex(e.color);l.distance=e.r;l.intensity=e.int*(e.flick?.8+Math.sin(t*13+i)*.15+Math.random()*.15:1)*(e.cave?.7:1)*(ug?2.2:1+ENV.night*1.2);
  }
}
/* ---------- region tracking ---------- */
let regT=0;
function updateRegion(dt){
  regT-=dt;if(regT>0)return;regT=.4;
  const r=regionAt(P.pos.x,P.pos.z,P.pos.y,P.underground);
  if(r!==G.region){
    G.region=r;const t=el('region');t.textContent=r.toUpperCase();t.className='show';clearTimeout(t._t);t._t=setTimeout(()=>t.className='',4200);
    if(!G.visited.has(r)){G.visited.add(r);discover('reg_'+r,'Entered the '+r);}
    if(!P.underground&&!freecam.on&&r!=='Final Zone'&&W.timer>25)W.timer=Math.min(W.timer,22);
  }
}
/* ---------- input ---------- */
let dragLook=false;
function setupInput(){
  setTimeout(()=>{try{setupTouch();}catch(e){console.error(e);}},0);
  document.addEventListener('pointerlockerror',()=>{Q.noLock=true;toast('Hold the left mouse button and drag to look around');});
  addEventListener('mouseup',()=>{dragLook=false;canvas.style.cursor='default';});
  const rs=()=>{if(AC&&AC.state==='suspended')AC.resume();};addEventListener('pointerdown',rs);addEventListener('keydown',rs);
  addEventListener('keydown',e=>{
    if(e.code==='Tab'||e.code==='Space'&&G.state!=='play'||e.code==='ArrowUp'||e.code==='ArrowDown')e.preventDefault();
    if(e.repeat&&e.code!=='Space')return;K[e.code]=true;
    const st=G.state;
    if(st==='title')return;
    if(st==='intro'||st==='wake'){if(e.code==='Space'||e.code==='Enter'||e.code==='Escape'){if(typeof INTRO!=='undefined'&&INTRO&&INTRO.t>2)INTRO.skip=true;}return;}
    if(st==='cine'||st==='choice'){if((e.code==='Space'||e.code==='Enter')&&st==='cine')skipWait();return;}
    if(st==='dialog'){if(e.code==='KeyE'||e.code==='Enter'||e.code==='Space')dlgNext();return;}
    if(st==='ended'||st==='dead')return;
    switch(e.code){
      case'KeyQ':tryDash();break;
      case'KeyR':tryPulse();break;
      case'KeyE':if(!G.paused&&curInter&&!freecam.on){P.interT=.8;sfxUI();curInter.use();}break;
      case'KeyF':if(G.state==='play'&&!freecam.on)toggleRide();break;
      case'KeyV':if(!freecam.on){P.fp=!P.fp;toast(P.fp?'First person':'Third person');}break;
      case'KeyJ':case'Tab':toggleJournal();break;
      case'KeyH':toggleHelp();break;
      case'KeyP':toggleFree('photo');break;
      case'KeyB':toggleFree('drone');break;
      case'KeyM':audioMute(!audioMuted);toast(audioMuted?'Sound off':'Sound on');break;
      case'KeyF':if(freecam.on&&freecam.mode==='photo'){freecam.filter=(freecam.filter+1)%FILTERS.length;canvas.style.filter=FILTERS[freecam.filter];}break;
      case'Enter':if(freecam.on&&freecam.mode==='photo')snapshot();break;
      case'Escape':if(freecam.on)toggleFree(freecam.mode);else if(G.paused||el('journal').classList.contains('show')||el('help').classList.contains('show'))closePanels();else setPause(true);break;
    }
  });
  addEventListener('keyup',e=>{K[e.code]=false;});
  addEventListener('blur',()=>{for(const k in K)K[k]=false;});
  addEventListener('mousemove',e=>{
    const locked=document.pointerLockElement===canvas;
    if(!locked&&!(dragLook&&(e.buttons&1)))return;
    if(Math.abs(e.movementX)>220||Math.abs(e.movementY)>220)return;
    const sens=.0022,mx=e.movementX*sens,my=e.movementY*sens;
    if(freecam.on){freecam.yaw-=mx;freecam.pitch=clamp(freecam.pitch-my,-1.55,1.55);}
    else if(G.state==='play'&&!G.paused){P.yaw-=mx;P.pitch=clamp(P.pitch-my,-1.55,1.55);}
  });
  canvas.addEventListener('mousedown',e=>{
    if(G.state==='intro'&&INTRO&&INTRO.t>2){INTRO.skip=true;return;}
    if(G.state==='cine'){skipWait();return;}
    if(G.state==='dialog'){dlgNext();return;}
    if(typeof IS_TOUCH!=='undefined'&&IS_TOUCH)return;
    if((G.state==='play'||freecam.on)&&!G.paused&&document.pointerLockElement!==canvas){dragLook=true;canvas.style.cursor='grabbing';try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(err){}if(!Q.hinted){Q.hinted=true;setTimeout(()=>{if(document.pointerLockElement!==canvas)toast('Hold the left mouse button and drag to look around');},500);}}
    else if(freecam.on&&freecam.mode==='photo'&&e.button===0&&document.pointerLockElement===canvas){}
  });
  el('dlg').addEventListener('mousedown',dlgNext);
  addEventListener('wheel',e=>{if(!freecam.on&&G.state==='play'&&!P.fp)P.camDist=clamp(P.camDist+e.deltaY*.004,2.2,9);if(freecam.on){freecam.fov=clamp(freecam.fov+e.deltaY*.03,20,100);camera.fov=freecam.fov;camera.updateProjectionMatrix();}},{passive:true});
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement!==canvas&&G.state==='play'&&!G.paused&&!freecam.on&&!el('journal').classList.contains('show')&&!el('help').classList.contains('show'))setPause(true);
  });
  // touch fallback look
  let tid=null,lx=0,ly=0;
  canvas.addEventListener('touchstart',e=>{const t=e.changedTouches[0];tid=t.identifier;lx=t.clientX;ly=t.clientY;},{passive:true});
  canvas.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===tid){P.yaw-=(t.clientX-lx)*.005;P.pitch=clamp(P.pitch-(t.clientY-ly)*.005,-1.5,1.5);lx=t.clientX;ly=t.clientY;}},{passive:true});
}
function setPause(v){G.paused=v;el('pause').classList.toggle('show',v);if(v&&document.pointerLockElement)document.exitPointerLock();if(!v)lockPointer();}
function closePanels(){el('journal').classList.remove('show');el('help').classList.remove('show');if(G.paused)setPause(false);else lockPointer();}
function toggleJournal(){const j=el('journal');if(j.classList.contains('show')){closePanels();return;}buildJournalUI();j.classList.add('show');document.exitPointerLock&&document.exitPointerLock();sfxUI();}
function toggleHelp(){const h=el('help');if(h.classList.contains('show')){closePanels();return;}h.classList.add('show');document.exitPointerLock&&document.exitPointerLock();sfxUI();}
function toggleFree(mode){
  if(freecam.on){freecam.on=false;canvas.style.filter='none';el('hud').classList.remove('hidden');el('photoHint').className='';camera.fov=70;camera.updateProjectionMatrix();toast(mode==='photo'?'Photo mode off':'Drone returned');return;}
  freecam.on=true;freecam.mode=mode;freecam.pos.copy(camera.position);freecam.yaw=P.yaw;freecam.pitch=P.pitch;freecam.fov=mode==='drone'?85:70;camera.fov=freecam.fov;camera.updateProjectionMatrix();
  if(mode==='photo')el('hud').classList.add('hidden');
  const h=el('photoHint');h.innerHTML=mode==='photo'?'PHOTO MODE &nbsp;•&nbsp; WASD move &nbsp;•&nbsp; Space/C up/down &nbsp;•&nbsp; Shift fast &nbsp;•&nbsp; Wheel zoom &nbsp;•&nbsp; F filter &nbsp;•&nbsp; Enter capture &nbsp;•&nbsp; P exit':'DRONE CAMERA &nbsp;•&nbsp; WASD fly &nbsp;•&nbsp; Space/C up/down &nbsp;•&nbsp; Shift fast &nbsp;•&nbsp; B return';h.className='show';
  discover(mode==='photo'?'photo':'drone',mode==='photo'?'Used photo mode':'Flew the drone camera');
  lockPointer();
}
function updateFree(dt){
  freecam.yaw-=((K.ArrowLeft?-1:0)+(K.ArrowRight?1:0))*2.2*dt;freecam.pitch=clamp(freecam.pitch+((K.ArrowUp?1:0)-(K.ArrowDown?1:0))*1.6*dt,-1.55,1.55);
  const sp=(K.ShiftLeft?55:freecam.mode==='drone'?16:14),f=(K.KeyW?1:0)-(K.KeyS?1:0),s=(K.KeyD?1:0)-(K.KeyA?1:0),u=(K.Space?1:0)-((K.KeyC||K.ControlLeft)?1:0);
  const cy=Math.cos(freecam.yaw),sy=Math.sin(freecam.yaw),cp=Math.cos(freecam.pitch),sp2=Math.sin(freecam.pitch);
  freecam.pos.x+=(-sy*cp*f+cy*s)*sp*dt;freecam.pos.z+=(-cy*cp*f-sy*s)*sp*dt;freecam.pos.y+=(sp2*f+u)*sp*dt;
  if(!P.underground)freecam.pos.y=Math.max(freecam.pos.y,Math.max(getH(freecam.pos.x,freecam.pos.z),WL)+.5);
  camera.position.copy(freecam.pos);camera.rotation.order='YXZ';camera.rotation.set(freecam.pitch,freecam.yaw,freecam.mode==='drone'?Math.sin(performance.now()*.001)*.01:0);
  avatar.visible=true;animAvatar(dt,G.time);rideVisual(dt);
}
function snapshot(){
  renderer.render(scene,camera);
  canvas.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='infinite-world-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('Photo saved');},'image/png');
  const fl=el('shutter');fl.style.opacity=1;setTimeout(()=>fl.style.opacity=0,120);
}
/* ---------- journal UI ---------- */
let jtab='mem';
function buildJournalUI(){
  const body=el('jBody');body.innerHTML='';
  document.querySelectorAll('#jTabs button').forEach(b=>{b.classList.toggle('on',b.dataset.t===jtab);b.onclick=()=>{jtab=b.dataset.t;buildJournalUI();sfxUI();};});
  if(jtab==='mem'){
    const g=G.fragments.slice().sort((a,b)=>a-b);
    const head=document.createElement('div');head.className='jhead';head.textContent=g.length+' of 50 memories recovered'+(g.length>=GATE_NEED?' — the Gate is awake':'');body.appendChild(head);
    const wrap=document.createElement('div');wrap.className='jgrid';
    for(let i=0;i<50;i++){const d=document.createElement('div');d.className='jcard'+(G.fragments.includes(i)?'':' lock');
      if(G.fragments.includes(i)){d.innerHTML='<b></b><i></i><p></p>';d.children[0].textContent=FR[i][1];d.children[1].textContent=FR[i][0];d.children[2].textContent=FR[i][3];d.style.borderColor='#'+REGCOL[FR[i][0]].toString(16).padStart(6,'0')+'88';}
      else d.innerHTML='<b>? ? ?</b><i>'+FR[i][0]+'</i><p>Not yet remembered.</p>';
      wrap.appendChild(d);}
    body.appendChild(wrap);
  }else if(jtab==='disc'){
    const head=document.createElement('div');head.className='jhead';head.textContent=G.disc.size+' discoveries';body.appendChild(head);
    const list=[...G.disc].filter(k=>!k.startsWith('frag'));const wrap=document.createElement('div');wrap.className='jlist';
    const names=JSON.parse(localStorage.getItem('tiw_names')||'{}');
    for(const k of DISC_LOG)wrap.insertAdjacentHTML('beforeend','<div class="jrow">◈ '+k.replace(/</g,'&lt;')+'</div>');
    body.appendChild(wrap);
  }else if(jtab==='how'){body.innerHTML=(window.HOWTO_TOUCH?'<div style="line-height:1.9">'+window.HOWTO_TOUCH+'</div>':HOWTO_HTML);}
}
const DISC_LOG=[];
(function(){const o=discover;window.discover=function(id,label){if(G.disc.has(id))return;DISC_LOG.push(label);o(id,label);};})();
const HOWTO_HTML=`
<div class="how">
<h3>You have no map. You have no quest. Only a sentence: <em>FIND THE END OF THE WORLD.</em></h3>
<div class="two"><div>
<h4>Move</h4><p><kbd>W A S D</kbd> move &nbsp; <kbd>Mouse</kbd> look 360° (or hold the left button and drag, or use the <kbd>arrow keys</kbd>)<br><kbd>Mouse wheel</kbd> zoom the camera (third person)<br><kbd>Shift</kbd> sprint (uses stamina) &nbsp; <kbd>Alt</kbd> slow walk &nbsp; <kbd>C</kbd> crouch<br><kbd>Space</kbd> jump &nbsp; hold <kbd>Space</kbd> in the air to <b>glide</b><br>Walk into a cliff and keep holding <kbd>W</kbd> to <b>climb</b><br>Water deep enough to swim: <kbd>Space</kbd> rise, <kbd>C</kbd> dive</p>
<h4>Interact</h4><p><kbd>E</kbd> talk, read, descend, pick up &nbsp; <kbd>V</kbd> first / third person<br><kbd>J</kbd> or <kbd>Tab</kbd> journal &nbsp; <kbd>H</kbd> this help &nbsp; <kbd>Esc</kbd> pause<br><kbd>P</kbd> photo mode &nbsp; <kbd>B</kbd> drone camera &nbsp; <kbd>M</kbd> mute</p></div>
<div><h4>Survive</h4><p>Falling far hurts. Deep water drains your breath. Ice and blizzards chill you — stand near a <b>campfire</b> to warm up and save your respawn point. Stone guardians wake when you approach: <b>run</b>. Lightning strikes in storms; avoid open ground and tall places.</p>
<h4>Hoverbike</h4><p>Press <b>F</b> to ride a hoverbike: much faster travel, Shift to boost, no fall damage. Press F again to dismount.</p><h4>Discover</h4><p>Glowing crystals are <b>memory fragments</b> (50 total, five per region). Collect <b>30</b> and a Gate awakens in the far <b>north</b>. Talk to everyone. Read journals and terminals. Look for caves, radios, a telephone, monoliths, doors that appear at night, impossible buildings.<br>Updrafts near floating islands will carry you up.</p>
<h4>Abilities (unlocked by memories)</h4><p><kbd>Q</kbd> Dash — 6 memories &nbsp; Tap <kbd>Space</kbd> again in the air: double jump — 14 memories<br><kbd>R</kbd> Memory pulse — 22 memories: stuns nearby guardians and whispers the direction of the nearest memory</p><h4>Tips</h4><p>The aurora brightens toward the Gate. Night shows what day hides. The compass always points true north.</p></div></div></div>`;

/* ---------- hoverbike ---------- */
let bike=null;
function toggleRide(){
  if(P.ride){P.ride=false;toast('Dismounted');return;}
  if(P.swim||P.underground||P.climb){toast('Cannot ride here');return;}
  P.ride=true;sfxDash();toast('Hoverbike on — Shift to boost, F to dismount');discover('ride','Rode the hoverbike');
}
function rideVisual(dt){
  if(!bike){
    bike=new THREE.Group();
    const bm=new THREE.MeshStandardMaterial({color:0x1d2a44,metalness:.6,roughness:.35,emissive:0x0a1a33});
    const gl=new THREE.MeshBasicMaterial({color:0x7fe9ff,fog:false});
    const body=new THREE.Mesh(new THREE.BoxGeometry(.5,.28,1.9),bm);body.position.y=.35;bike.add(body);
    const nose=new THREE.Mesh(new THREE.BoxGeometry(.4,.22,.7),bm);nose.position.set(0,.4,.95);nose.rotation.x=-.25;bike.add(nose);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.05,6,16),gl);ring.rotation.x=PI/2;ring.position.set(0,.12,.55);bike.add(ring);
    const ring2=ring.clone();ring2.position.z=-.55;bike.add(ring2);
    const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x7fe9ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7,fog:false}));gs.scale.set(2.4,1,1);gs.position.y=.05;bike.add(gs);
    bike.userData.rings=[ring,ring2];avatar.add(bike);
  }
  bike.visible=!!P.ride;
  if(!P.ride)return;
  bike.userData.rings.forEach(r=>r.rotation.z+=dt*6);
  // seated pose
  rig.pivot.position.y=.28;rig.pivot.rotation.x=.18+clamp(P.speed/40,0,1)*.2;
  rig.lL.hp.rotation.x=-1.25;rig.lR.hp.rotation.x=-1.25;rig.lL.kn.rotation.x=1.35;rig.lR.kn.rotation.x=1.35;
  rig.aL.sh.rotation.x=-1.0;rig.aR.sh.rotation.x=-1.0;rig.aL.el.rotation.x=-.3;rig.aR.el.rotation.x=-.3;
  bike.position.y=Math.sin(G.time*3)*.04;
}
