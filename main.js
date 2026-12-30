/* =====================================================================
   MAIN: build sequence, intro, quality, loop
   ===================================================================== */
let glare,frameN=0,INTRO=null,lastT=0,perfAcc=0,perfN=0,perfT=0,fpsShow=false,wakeT=0,builtOK=false;
const compassCv=()=>el('compass'),cctx=null;
const QN=['Lowest','Low','Medium','High'];
function applyQuality(l){
  Q.level=l;
  const S=[{pr:.5,sh:false,ms:512,gr:0,td:130,sd:0,cl:3},{pr:.75,sh:false,ms:512,gr:0,td:200,sd:0,cl:2},{pr:1,sh:true,ms:1024,gr:24,td:290,sd:60,cl:1},{pr:Math.min(devicePixelRatio||1,1.25),sh:true,ms:2048,gr:38,td:370,sd:100,cl:1}][l];
  Q.shadow=S.sh;Q.grass=S.gr>0;Q.grassR=S.gr;Q.treeD=S.td;Q.shadowD=S.sd;
  renderer.setPixelRatio(S.pr);renderer.setSize(innerWidth,innerHeight,false);
  if(L.sun){const was=L.sun.castShadow;L.sun.castShadow=S.sh;if(L.sun.shadow.mapSize.x!==S.ms){L.sun.shadow.mapSize.set(S.ms,S.ms);if(L.sun.shadow.map){L.sun.shadow.map.dispose();L.sun.shadow.map=null;}}
    if(was!==S.sh)scene.traverse(o=>{if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.needsUpdate=true);else o.material.needsUpdate=true;}});}
  cloudSprites.forEach((c,i)=>{c.userData.skip=(i%S.cl)!==0;});
  AM.lite=l<=1;
  grassCenter.set(1e9,0,1e9);
  const n=el('qName');if(n)n.textContent=Q.auto?'Auto ('+QN[l]+')':QN[l];
}
function isSoftwareGL(){try{const gl=renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');const r=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'';return /swiftshader|llvmpipe|software|basic render/i.test(r);}catch(e){return false;}}
let bad=0;
function perfSample(dt){
  perfAcc+=dt;perfN++;perfT+=dt;
  if(fpsShow&&perfN>=20){el('fps').textContent=Math.round(perfN/perfAcc)+' fps';}
  if(perfT>2){const avg=perfAcc/perfN;perfAcc=0;perfN=0;perfT=0;
    if(Q.auto&&G.state!=='title'&&!G.paused&&document.visibilityState==='visible'){
      if(avg>.021&&Q.level>0){if(++bad>=1){bad=0;applyQuality(Q.level-1);}Q.up=0;}
      else{bad=0;if(avg<.0125&&Q.level<3&&!Q.soft&&++Q.up>=5){Q.up=0;applyQuality(Q.level+1);}else if(avg>=.0125)Q.up=0;}
    }}
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);}
/* ---------- distant mountain ring so the world edge fades into the haze ---------- */
function buildEdgeRing(){
  const SZ=6400,N=128,g=new THREE.PlaneGeometry(SZ,SZ,N,N);g.rotateX(-PI/2);
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),ax=Math.abs(x),az=Math.abs(z),e=Math.max(ax,az);let h;
    if(e<1199.5)h=-400;
    else{const d=e-1200,edge=getH(x,z);h=edge+smooth(0,650,d)*(180+ridged(N2,x*.0026,z*.0026,4)*170)+fbm(N3,x*.01,z*.01,3)*14*smooth(0,300,d);}
    p.setY(i,h);
    const sn=smooth(150,260,h),r=lerp(.26,.88,sn),gg=lerp(.31,.91,sn),b=lerp(.33,.96,sn);col[i*3]=r;col[i*3+1]=gg;col[i*3+2]=b;
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));m.frustumCulled=false;return m;
}
/* ---------- build ---------- */
const STEPS=[
 ['Shaping the land…',()=>{genHeights();const m=buildTerrainMesh();world.add(m);world.add(buildEdgeRing());SP=findSpawn();NOTREE.push([SP.x,SP.z,12]);}],
 ['Painting the sky…',()=>{buildSky();buildWater();buildClouds();buildLighting();buildPrecip();buildAurora();buildMeteors();buildBolt();}],
 ['Raising ruins…',()=>{buildProps();buildCaves();buildJournals();buildShafts();buildGate();}],
 ['Lifting the islands…',()=>{buildIslands();}],
 ['Planting forests…',()=>{buildVegetation();}],
 ['Waking the inhabitants…',()=>{buildNPCs();buildCreatures();buildGuardians();buildMystery();buildMystery2();buildFragments();buildAvatar();updateJournalBadge();}],
 ['Compiling shaders…',()=>{buildUnderground();ugGroup.visible=false;const vis=[];for(const k in precip){vis.push([precip[k].mesh,precip[k].mesh.visible]);precip[k].mesh.visible=true;}vis.push([aurora,aurora.visible],[bolt,bolt.visible]);aurora.visible=true;bolt.visible=true;shroomMesh.visible=true;try{renderer.compile(scene,camera);}catch(e){}for(const [o,v] of vis)o.visible=v;shroomMesh.visible=false;}],
 ['Finishing touches…',()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,245,220,1)');g.addColorStop(.15,'rgba(255,230,180,.55)');g.addColorStop(1,'rgba(255,200,120,0)');x.fillStyle=g;x.fillRect(0,0,128,128);glare=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));glare.scale.set(420,420,1);glare.renderOrder=5;scene.add(glare);}],
 ['Sky rings…',()=>{buildExtras();}],
 ['Tuning the world…',()=>{Q.soft=isSoftwareGL();applyQuality(Q.soft?0:(IS_TOUCH?1:2));P.pos.set(SP.x,SP.h,SP.z);P.yaw=SP.yaw;P.checkpoint.set(SP.x,SP.h,SP.z);G.region=regionAt(SP.x,SP.z,SP.h,false);updateGrass(SP.x,SP.z,Q.grassR);}]
];
function boot(){
  setupInput();addEventListener('resize',resize);
  const bar=el('loadBar'),msg=el('loadMsg');let i=0;
  (function step(){
    if(i>=STEPS.length){builtOK=true;el('loading').style.display='none';el('menu').style.display='flex';requestAnimationFrame(frame);return;}
    msg.textContent=STEPS[i][0];bar.style.width=(i/STEPS.length*100)+'%';
    setTimeout(()=>{try{STEPS[i][1]();}catch(e){console.error(e);msg.textContent='Error: '+e.message;el('errbox').textContent=e.stack;return;}i++;step();},30);
  })();
  el('btnBegin').onclick=()=>{initAudio();startGame();};
  el('btnHow').onclick=()=>{el('help').classList.add('show');};
  el('helpClose').onclick=()=>closePanels2();
  el('jClose').onclick=()=>closePanels();
  el('qSel').onchange=e=>{const v=e.target.value;if(v==='auto'){Q.auto=true;applyQuality(Q.level);}else{Q.auto=false;applyQuality(+v);}};
  el('pResume').onclick=()=>setPause(false);
  el('pHow').onclick=()=>toggleHelp();
  el('pQ').onclick=()=>{if(Q.auto){Q.auto=false;applyQuality(3);}else if(Q.level>0)applyQuality(Q.level-1);else{Q.auto=true;applyQuality(2);}};
  el('pVoice').onclick=e=>{voiceOn=!voiceOn;e.target.textContent='Memory voice: '+(voiceOn?'on':'off');};
  el('pSound').onclick=e=>{audioMute(!audioMuted);e.target.textContent='Sound: '+(audioMuted?'off':'on');};
  el('pFps').onclick=e=>{fpsShow=!fpsShow;el('fps').style.display=fpsShow?'block':'none';e.target.textContent='FPS counter: '+(fpsShow?'on':'off');};
  el('pRestart').onclick=()=>location.reload();
  el('btnContinue').onclick=continueAfterEnding;
  el('btnRestart').onclick=()=>location.reload();
}
function closePanels2(){el('help').classList.remove('show');if(G.paused)return;if(G.state==='play')lockPointer();}
/* ---------- intro ---------- */
function hmax(x,z,r){let m=getH(x,z);for(let k=0;k<8;k++){const a=k*.785;m=Math.max(m,getH(x+Math.cos(a)*r,z+Math.sin(a)*r));}return Math.max(m,WL);}
function buildIntroCurve(){
  const S=SP,d=new V3(S.dirx,0,S.dirz),i2=ISL[2];
  // free waypoints [x,z,minimum clearance,fixed y or 0]
  const W=[[-700,100,75,0],[-520,250,75,0],[i2.x-85,i2.z+20,0,i2.top+34],[-110,150,60,0]];
  const pts=[];
  W.forEach(w=>pts.push(new V3(w[0],w[3]||Math.max(hmax(w[0],w[1],45)+w[2],240),w[1])));
  const nFree=pts.length;
  for(let i=0;i<=8;i++){const s=i/8,dd=230*Math.pow(1-s,1.15),x=S.x-d.x*dd,z=S.z-d.z*dd;
    let y=getH(x,z)+1.7+44*Math.pow(1-s,2.2);if(i<8)y=Math.max(y,hmax(x,z,12)+3+30*Math.pow(1-s,2));
    pts.push(new V3(x,y,z));}
  let cv;
  for(let it=0;it<14;it++){
    cv=new THREE.CatmullRomCurve3(pts,false,'centripetal');
    let worst=1e9,wi=0;const N=500;
    for(let k=0;k<=N;k++){const u=k/N;if(u>.985)break;const p=cv.getPoint(u),c=p.y-hmax(p.x,p.z,22)-(u>.85?0:0);const need=u>.8?4:24;if(c-need<worst){worst=c-need;wi=u;}}
    if(worst>=0)break;
    const f=wi*(pts.length-1),i0=Math.floor(f);
    for(const i of[i0,i0+1]){if(i>=pts.length-1)continue;pts[i].y+=-worst+8;}
  }
  return cv;
}
function startGame(){
  el('menu').style.display='none';setMusic('intro');
  const cv=buildIntroCurve();cv.arcLengthDivisions=1200;INTRO={t:0,dur:48,curve:cv,text:0};setTimeout(()=>{if(G.state==='intro')el('introHow').className='show';},7500);
  G.state='intro';el('cine').classList.add('on');
  (async()=>{
    await wait(1200);const bm=el('bigMsg');bm.textContent='THE INFINITE WORLD';bm.className='show title';await wait(5200);bm.className='';
    await wait(2500);bm.textContent='';
  })();
  el('skipHint').className='show';
}
async function finishIntro(){
  el('skipHint').className='';G.skips=[];
  P.pos.set(SP.x,SP.h,SP.z);P.yaw=SP.yaw;P.bodyYaw=SP.yaw;P.pitch=1.35;P.eye=.25;P.vel.set(0,0,0);P.onGround=true;P.fp=false;P.camBlend=0;
  G.state='wake';wakeT=0;INTRO=null;el('introHow').className='';
  const ey=el('eyes');ey.className='';void ey.offsetWidth;ey.className='open';const fd=el('fade');fd.style.transition='none';fd.style.opacity=0;
  el('cine').classList.remove('on');
  setMusic('world');
  setTimeout(()=>{const bm=el('bigMsg');bm.textContent='FIND THE END OF THE WORLD';bm.className='show msg';setTimeout(()=>{bm.className='';},6500);},2200);
  setTimeout(()=>{el('ctrlHint').className='show';setTimeout(()=>el('ctrlHint').className='',16000);},4000);
}
/* ---------- compass / HUD ---------- */
function drawCompass(yaw){
  const cv=compassCv(),c=cv.getContext('2d'),w=cv.width,h=cv.height;c.clearRect(0,0,w,h);
  const bearing=((-yaw*180/PI)%360+360)%360,ppd=w/150;
  c.font='600 15px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(let a=-80;a<=80;a+=5){
    const deg=Math.round(bearing/5)*5+a,x=w/2+(deg-bearing)*ppd,dd=((deg%360)+360)%360;
    const edge=1-Math.abs(x-w/2)/(w/2);const al=clamp(edge*1.6,0,1);
    c.fillStyle='rgba(255,255,255,'+al*.55+')';
    const card={0:'N',90:'E',180:'S',270:'W',45:'NE',135:'SE',225:'SW',315:'NW'}[dd];
    if(card){c.fillStyle=(dd===0?'rgba(255,120,110,':'rgba(255,255,255,')+al+')';c.fillText(card,x,h*.55);}
    else if(dd%15===0){c.fillRect(x-.5,h*.35,1,h*.3);}
    else c.fillRect(x-.5,h*.45,1,h*.1);
  }
  c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.moveTo(w/2-5,2);c.lineTo(w/2+5,2);c.lineTo(w/2,9);c.fill();
}
function updateHUD(dt,t){
  touchUpdate();const hud=el('hud');hud.classList.toggle('on',(G.state==='play'||G.state==='dialog'||G.state==='dead'||G.state==='wake')&&!G.paused);
  el('hpBar').style.transform='scaleX('+P.hp/100+')';el('hpBar').style.background=P.hp<30?'linear-gradient(90deg,#ff3b4a,#ff7a6a)':'';
  el('stBar').style.transform='scaleX('+P.st/100+')';el('stBar').classList.toggle('low',P.st<20);
  const ow=el('oxyWrap'),cw=el('coldWrap');
  ow.style.opacity=P.oxy<99?1:0;el('oxyBar').style.transform='scaleX('+P.oxy/100+')';
  cw.style.opacity=P.cold>4?1:0;el('coldBar').style.transform='scaleX('+P.cold/100+')';
  const n=G.fragments.length;el('abil').textContent=n<6?'':'Q DASH'+(n>=14?'  ·  DOUBLE JUMP':'')+(n>=22?'  ·  R PULSE':'');
  el('coldfx').style.opacity=clamp(P.cold/100*.55,0,.55);
  drawCompass(freecam.on?freecam.yaw:P.yaw);
  // time & weather glyph
  const h=((G.dayTime*24+6)%24),hh=Math.floor(h),mm=Math.floor((h%1)*60);
  el('clock').textContent=(hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm+'  ·  '+({clear:'Clear',cloudy:'Cloudy',rain:'Rain',storm:'Thunderstorm',fog:'Fog',snow:'Snow',blizzard:'Blizzard',sand:'Sandstorm'})[W.cur];
  // resonance: warms as an unseen fragment is near
  const nf=G.nearFrag||1e9;el('reson').style.opacity=nf<90?clamp(1-nf/90,.12,1)*(.6+.4*Math.sin(t*(2+(90-nf)/10))):0;
  // underwater & doom
  const uw=!P.underground&&camera.position.y<WL-.05&&getH(camera.position.x,camera.position.z)<WL;
  el('uw').style.opacity=uw?1:0;el('doomfx').style.opacity=clamp(G.doom*.6,0,.6);
}
/* ---------- main loop ---------- */
const _tmpV=new V3();
function frame(now){
  requestAnimationFrame(frame);
  try{frameInner(now);}catch(err){if(!frame.err){frame.err=1;console.error(err);const b=document.getElementById('errbox');if(b)b.textContent+='\n'+err.message;}}
}
function frameInner(now){
  let dt=(now-lastT)/1000;lastT=now;if(!(dt>0))return;if(dt>.05)dt=.05;
  perfSample(dt);
  const t=U.time.value+dt;U.time.value=t;
  const paused=G.paused;const sdt=paused?0:dt;
  if(!paused)G.time+=dt;
  const st=G.state;
  if(st==='title'){
    const a=t*.04;camera.position.set(Math.cos(a)*220,Math.max(getH(Math.cos(a)*220,Math.sin(a)*220),0)+60,Math.sin(a)*220);camera.lookAt(0,20,0);P.pos.set(0,getH(0,0),0);
  }else if(st==='intro'){
    INTRO.t+=Math.min(dt,1/30);
    if(INTRO.skip&&!INTRO.skT)INTRO.skT=INTRO.t+1;
    const u=clamp(INTRO.t/INTRO.dur,0,1),e=u*u*u*(u*(6*u-15)+10)*.5+u*.5;
    const p=INTRO.curve.getPointAt(e),q=INTRO.curve.getPointAt(Math.min(1,e+.035));
    if(!INTRO.look){INTRO.look=q.clone();INTRO.pos=p.clone();INTRO.f=0;}
    INTRO.pos.lerp(p,1-Math.exp(-dt*12));INTRO.look.lerp(q,1-Math.exp(-dt*4));
    camera.position.copy(INTRO.pos);camera.up.set(0,1,0);camera.lookAt(INTRO.look);camera.rotateZ(Math.sin(INTRO.t*.35)*.025);
    const ft=(u>.93||INTRO.skip)?1:0;INTRO.f+=(ft-INTRO.f)*(1-Math.exp(-dt*3));
    const fd=el('fade');fd.style.transition='none';fd.style.opacity=INTRO.f;
    if(INTRO.t>=INTRO.dur||(INTRO.skT&&INTRO.t>=INTRO.skT))finishIntro();
  }else if(st==='wake'){
    wakeT+=dt;const k=smooth(.8,3.4,wakeT);P.pitch=lerp(1.35,0,k);P.eye=lerp(.25,1.7,k);
    camera.position.set(P.pos.x,P.pos.y+P.eye,P.pos.z);camera.rotation.order='YXZ';camera.rotation.set(P.pitch+Math.sin(wakeT*1.3)*.02*(1-k),P.yaw+Math.sin(wakeT*.8)*.05*(1-k),0);
    const wk=K.KeyW||K.KeyA||K.KeyS||K.KeyD||K.ArrowUp||K.ArrowDown||K.ArrowLeft||K.ArrowRight||K.Space;
    if(wakeT>3.6||(wakeT>1.4&&wk)){G.state='play';P.eye=1.7;P.pitch=0;lockPointer();toast('Use W A S D to move');}
  }else{
    if(freecam.on){updateFree(dt);}
    else if(st==='play'&&!paused){updatePlayer(dt);updateCamera(dt,t);}
    else if(st==='play'||st==='dialog'||st==='dead'){updateCamera(dt,t);}
    if((st==='cine'||st==='choice'||st==='ended')&&CINE){CINE.t+=dt;CINE.fn(CINE.t,dt);}
  }
  if(st!=='title'&&st!=='intro'&&builtOK&&!paused){
    updateRegion(dt);
    if(st==='play'||st==='dialog'||st==='dead'||st==='cine'||st==='wake'){
      updateInteract();updateFragments(dt,t);updateCreatures(dt,t);updateNPCs(dt,t);updateGuardians(dt,t);updateMisc(dt,t);updateExtras(dt,t);
    }
  }
  if(st==='play'&&P.hp>0&&!P.underground&&!freecam.on&&!paused){}
  // environment
  if(!paused){
    if(G.state==='play'&&P.underground){}
    weatherTick(dt,G.region);
    updateEnv(dt,camera.position);
  }
  // after-env overrides
  if(!P.underground&&camera.position.y<WL-.05&&getH(camera.position.x,camera.position.z)<WL){scene.fog.color.setRGB(.02,.12,.17);scene.fog.density=.045;}
  if(G.doom>0){FOGC.lerp(_c3.setRGB(.35,.03,.02),G.doom*.7);scene.fog.density*=1+G.doom*2.5;skyU.uTop.value.lerp(_c3.setRGB(.25,0,0),G.doom);skyU.uHor.value.lerp(_c3.setRGB(.6,.05,.02),G.doom);}
  if(glare){const d=_tmpV.set(0,0,-1).applyQuaternion(camera.quaternion).dot(sunDir);glare.position.copy(camera.position).addScaledVector(sunDir,850);glare.material.opacity=P.underground?0:clamp(d*1.6-.2,0,1)*clamp(ENV.e*4,0,1)*(1-W.over)*.28;glare.visible=glare.material.opacity>.01;}
  // culling & grass
  if(!P.underground){
    camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    updateVegCulling(camera.position.x,camera.position.z,Q.treeD,Q.shadowD,camera);
    if(Q.grass&&!paused&&camera.position.y-getH(camera.position.x,camera.position.z)<45)updateGrass(camera.position.x,camera.position.z,Q.grassR);else if(!Q.grass||camera.position.y-getH(camera.position.x,camera.position.z)>=45){grassMesh.count=0;grassCenter.set(1e9,0,1e9);}
    waterMesh&&(waterMesh.position.x=0);
  }
  updateLights(t);
  audioTick(dt);
  if((frameN++)%3===0)updateHUD(dt,t);
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=(frameN%3===0)||st!=='play';
  renderer.render(scene,camera);
}
window.addEventListener('error',e=>{const b=document.getElementById('errbox');if(b)b.textContent+='\n'+e.message+' @'+(e.lineno||'');});
boot();
