/* =====================================================================
   ENVIRONMENT: sky, water, clouds, weather, lights, particles
   ===================================================================== */
const sunDir=new V3(0,1,0);
const FOGC=scene.fog.color;
const skyU={uSunDir:{value:sunDir},uTop:{value:new C3()},uHor:{value:new C3()},uSunColor:{value:new C3()},uNight:{value:0},uTime:U.time,uOver:{value:0}};
const ENC='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
let skyMesh,waterMesh,waterU,cloudSprites=[],precip={},aurora,auroraU,meteors=[],bolt,boltT=0,L={};

function buildSky(){
  const mat=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p;gl_Position.z=p.w*0.99999;}`,
    fragmentShader:`uniform vec3 uSunDir,uTop,uHor,uSunColor;uniform float uNight,uTime,uOver;varying vec3 vDir;
    float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){
      vec3 d=normalize(vDir);float h=max(d.y,0.);
      vec3 col=mix(uHor,uTop,pow(h,.5));
      float vis=1.-uOver*.92;
      float sd=max(dot(d,uSunDir),0.);
      col+=uSunColor*(pow(sd,1100.)*8.+pow(sd,28.)*.5+pow(sd,5.)*.14)*vis;
      float md=max(dot(d,-uSunDir),0.);
      col+=vec3(.78,.84,1.)*(smoothstep(.99935,.9996,md)*1.4+pow(md,70.)*.12)*uNight*vis;
      vec3 q=floor(d*230.);float s=hash(q);float tw=.6+.4*sin(uTime*2.+s*40.);
      col+=vec3(step(.9962,s)*tw*uNight*smoothstep(0.,.18,d.y)*vis);
      float band=exp(-pow(dot(d,normalize(vec3(.3,.55,.75))),2.)*16.);
      col+=vec3(.1,.09,.18)*band*uNight*vis*(.4+.6*hash(floor(d*70.)));
      col=mix(uHor*.92,col,smoothstep(-.03,.07,d.y));
      gl_FragColor=vec4(col,1.);${ENC}}`});
  skyMesh=new THREE.Mesh(new THREE.SphereGeometry(1000,32,16),mat);skyMesh.frustumCulled=false;skyMesh.renderOrder=-10;scene.add(skyMesh);
}

function buildWater(){
  const g=new THREE.PlaneGeometry(WS,WS,170,170);g.rotateX(-PI/2);
  const p=g.attributes.position,dp=new Float32Array(p.count);
  for(let i=0;i<p.count;i++)dp[i]=WL-getH(p.getX(i),p.getZ(i));
  g.setAttribute('aDepth',new THREE.BufferAttribute(dp,1));
  waterU={uTime:U.time,uAmp:{value:1},uSunDir:{value:sunDir},uSunColor:skyU.uSunColor,uTop:skyU.uTop,uHor:skyU.uHor,
    uDeep:{value:C(0x08304d)},uShallow:{value:C(0x2fa3b2)},uFogColor:{value:FOGC},uFogD:{value:.001},uSunI:{value:1}};
  const mat=new THREE.ShaderMaterial({uniforms:waterU,transparent:true,depthWrite:false,
    vertexShader:`uniform float uTime,uAmp;attribute float aDepth;varying vec3 vWorld;varying float vDepth,vH;varying vec3 vN;
    void main(){
      vec3 p=position;vec2 xz=p.xz;
      float amp=uAmp*(.3+1.4*smoothstep(430.,760.,xz.y));
      vec2 d1=normalize(vec2(1.,.3)),d2=normalize(vec2(-.4,1.)),d3=normalize(vec2(.7,-.9)),d4=normalize(vec2(-1.,-.5));
      float k1=.045,k2=.075,k3=.12,k4=.2;
      float p1=dot(d1,xz)*k1+uTime*.9,p2=dot(d2,xz)*k2+uTime*1.1,p3=dot(d3,xz)*k3+uTime*1.5,p4=dot(d4,xz)*k4+uTime*2.1;
      float h=(sin(p1)+.6*sin(p2)+.35*sin(p3)+.18*sin(p4))*amp;
      vec2 gr=(k1*cos(p1)*d1+.6*k2*cos(p2)*d2+.35*k3*cos(p3)*d3+.18*k4*cos(p4)*d4)*amp;
      p.y+=h;vN=normalize(vec3(-gr.x,1.,-gr.y));vH=h/(amp*2.+.001);vDepth=aDepth;
      vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uTime,uFogD,uSunI;uniform vec3 uSunDir,uSunColor,uTop,uHor,uDeep,uShallow,uFogColor;
    varying vec3 vWorld;varying float vDepth,vH;varying vec3 vN;
    void main(){
      vec3 V=normalize(cameraPosition-vWorld);
      float dist0=length(vWorld-cameraPosition);float df=1.-smoothstep(120.,650.,dist0);vec3 N=normalize(vN+df*vec3(sin(vWorld.x*.9+uTime*1.3)*.05+sin(vWorld.z*1.7-uTime)*.03,0.,cos(vWorld.z*1.1+uTime*1.1)*.05+cos(vWorld.x*1.9+uTime*.8)*.03));
      float fr=pow(1.-max(dot(N,V),0.),3.);fr=clamp(.03+.97*fr,0.,1.);
      vec3 R=reflect(-V,N);
      vec3 sky=mix(uHor,uTop,clamp(R.y,0.,1.));
      float dp=clamp(vDepth/16.,0.,1.);
      vec3 base=mix(uShallow,uDeep,sqrt(dp));
      vec3 col=mix(base,sky,fr);
      vec3 H=normalize(V+uSunDir);col+=uSunColor*pow(max(dot(N,H),0.),220.)*2.5*uSunI*df;
      float foam=smoothstep(1.5,.1,vDepth)*(.5+.5*sin(vWorld.x*.8+vWorld.z*.7+uTime*1.6))+smoothstep(.6,1.,vH)*.5;
      foam*=df;col=mix(col,vec3(.92,.96,1.)*(.6+.4*uSunI),clamp(foam,0.,1.)*.55);
      float a=mix(.4,.94,smoothstep(0.,12.,vDepth));a=clamp(a+fr*.3+foam*.3,0.,1.);a*=smoothstep(-.3,.5,vDepth);
      float dist=length(vWorld-cameraPosition);float f=1.-exp(-uFogD*uFogD*dist*dist);
      col=mix(col,uFogColor,f);gl_FragColor=vec4(col,a);${ENC}}`});
  waterMesh=new THREE.Mesh(g,mat);waterMesh.position.y=WL;waterMesh.frustumCulled=false;waterMesh.renderOrder=2;world.add(waterMesh);
}

function buildClouds(){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const gr=x.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.45,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=gr;x.fillRect(0,0,128,128);const tex=new THREE.CanvasTexture(c);
  for(let i=0;i<22;i++){
    const cx=rr(-1500,1500),cz=rr(-1500,1500),cy=rr(185,265);
    for(let j=0;j<5;j++){
      const m=new THREE.SpriteMaterial({map:tex,transparent:true,opacity:.5,depthWrite:false,fog:false});
      const s=new THREE.Sprite(m);const sz=rr(110,230);s.scale.set(sz,sz*.5,1);
      s.position.set(cx+rr(-110,110),cy+rr(-12,12),cz+rr(-90,90));world.add(s);cloudSprites.push(s);
    }
  }
}

function buildLighting(){
  L.hemi=new THREE.HemisphereLight(0xaaccff,0x445533,.6);scene.add(L.hemi);
  L.amb=new THREE.AmbientLight(0x8899bb,.05);scene.add(L.amb);
  L.sun=new THREE.DirectionalLight(0xfff0d8,2.2);L.sun.castShadow=true;
  L.sun.shadow.mapSize.set(2048,2048);const sc=L.sun.shadow.camera;sc.left=-120;sc.right=120;sc.top=120;sc.bottom=-120;sc.near=10;sc.far=900;
  L.sun.shadow.bias=-.0006;L.sun.shadow.normalBias=.6;scene.add(L.sun);scene.add(L.sun.target);
  L.moon=new THREE.DirectionalLight(0x8fa6dd,0);scene.add(L.moon);scene.add(L.moon.target);
  L.pool=[];for(let i=0;i<4;i++){const l=new THREE.PointLight(0xffaa55,0,32,2);scene.add(l);L.pool.push(l);}
}

/* GPU-driven precipitation */
function mkPrecipLines(n,box){
  const g=new THREE.BufferGeometry(),off=new Float32Array(n*6),tip=new Float32Array(n*2);
  for(let i=0;i<n;i++){const a=R(),b=R(),c=R();for(let k=0;k<2;k++){off[i*6+k*3]=a;off[i*6+k*3+1]=b;off[i*6+k*3+2]=c;tip[i*2+k]=k;}}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));g.setAttribute('aOff',new THREE.BufferAttribute(off,3));g.setAttribute('aTip',new THREE.BufferAttribute(tip,1));
  const u={uTime:U.time,uCenter:{value:new V3()},uBox:{value:box},uVel:{value:new V3(2,-34,1)},uOpacity:{value:0}};
  const m=new THREE.LineSegments(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,
    vertexShader:`uniform float uTime;uniform vec3 uCenter,uBox,uVel;attribute vec3 aOff;attribute float aTip;varying float vA;
    void main(){vec3 p=aOff*uBox+uVel*uTime;p=mod(p-uCenter+uBox*.5,uBox)+uCenter-uBox*.5;p-=normalize(uVel)*aTip*1.1;vA=1.-aTip*.8;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float uOpacity;varying float vA;void main(){gl_FragColor=vec4(.72,.8,.95,uOpacity*vA*.5);}`}));
  m.frustumCulled=false;m.visible=false;scene.add(m);return{mesh:m,u};
}
function mkPrecipPoints(n,box,vel,size,color,sway,additive){
  const g=new THREE.BufferGeometry(),off=new Float32Array(n*3),sd=new Float32Array(n);
  for(let i=0;i<n;i++){off[i*3]=R();off[i*3+1]=R();off[i*3+2]=R();sd[i]=R();}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aOff',new THREE.BufferAttribute(off,3));g.setAttribute('aSeed',new THREE.BufferAttribute(sd,1));
  const u={uTime:U.time,uCenter:{value:new V3()},uBox:{value:box},uVel:{value:vel},uSize:{value:size},uScale:{value:500},uSway:{value:sway},uColor:{value:color},uOpacity:{value:0},uBlink:{value:additive?1:0}};
  const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
    vertexShader:`uniform float uTime,uSize,uScale,uSway;uniform vec3 uCenter,uBox,uVel;attribute vec3 aOff;attribute float aSeed;varying float vA;varying float vS;
    void main(){vec3 p=aOff*uBox+uVel*uTime;p.x+=sin(uTime*.7+aSeed*40.)*uSway;p.z+=cos(uTime*.5+aSeed*30.)*uSway;p.y+=sin(uTime*.9+aSeed*20.)*uSway*.4;
    p=mod(p-uCenter+uBox*.5,uBox)+uCenter-uBox*.5;vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=clamp(uSize*uScale/(-mv.z),1.,48.);gl_Position=projectionMatrix*mv;vA=smoothstep(.5,3.,-mv.z);vS=aSeed;}`,
    fragmentShader:`uniform vec3 uColor;uniform float uOpacity,uBlink,uTime;varying float vA;varying float vS;
    void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,d);float bl=mix(1.,.45+.55*sin(uTime*3.+vS*50.),uBlink);gl_FragColor=vec4(uColor,a*uOpacity*vA*bl);}`}));
  m.frustumCulled=false;m.visible=false;scene.add(m);return{mesh:m,u};
}
function buildPrecip(){
  precip.rain=mkPrecipLines(5500,new V3(56,36,56));
  precip.snow=mkPrecipPoints(4200,new V3(56,32,56),new V3(1.6,-2.4,.8),.16,new C3(1,1,1),1.2,false);
  precip.sand=mkPrecipPoints(3200,new V3(70,22,70),new V3(34,-.6,11),.1,new C3(.85,.7,.45),.6,false);
  precip.fly=mkPrecipPoints(420,new V3(70,9,70),new V3(0,0,0),.22,new C3(1,.85,.35),2.4,true);
  precip.dust=mkPrecipPoints(500,new V3(50,24,50),new V3(.2,.15,0),.07,new C3(.9,.9,.8),1,true); // floating motes / sun dust
}

function buildAurora(){
  const g=new THREE.PlaneGeometry(2600,420,60,1);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(x*.0028)*260+Math.cos(x*.0011)*180);}
  auroraU={uTime:U.time,uI:{value:0}};
  aurora=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:auroraU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uI;varying vec2 vUv;void main(){float t=uTime*.2;
    float n=sin(vUv.x*22.+t*3.+sin(vUv.x*6.+t))*.5+.5,n2=sin(vUv.x*47.-t*2.4)*.5+.5,n3=sin(vUv.x*9.+t*1.3)*.5+.5;
    float cur=smoothstep(0.,.3,vUv.y)*smoothstep(1.,.35,vUv.y);float ray=pow(n*.55+n2*.25+n3*.2,2.2);
    vec3 col=mix(vec3(.1,1.,.5),vec3(.62,.25,1.),pow(vUv.y,1.3));float a=ray*cur*uI;gl_FragColor=vec4(col*a*1.4,a);}`}));
  aurora.position.set(0,320,-1500);aurora.frustumCulled=false;aurora.visible=false;scene.add(aurora);
}

function buildMeteors(){
  const c=document.createElement('canvas');c.width=128;c.height=8;const x=c.getContext('2d');const gr=x.createLinearGradient(0,0,128,0);
  gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,1)');x.fillStyle=gr;x.fillRect(0,0,128,8);
  const tex=new THREE.CanvasTexture(c);
  for(let i=0;i<8;i++){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}));
    m.visible=false;m.frustumCulled=false;scene.add(m);meteors.push({m,t:0,dur:1,from:new V3(),to:new V3(),on:false});
  }
}
function spawnMeteor(){
  const mt=meteors.find(x=>!x.on);if(!mt)return;
  const a=rr(0,TAU),el=rr(.35,.9),d=1500;
  mt.from.set(Math.cos(a)*Math.cos(el)*d,Math.sin(el)*d,Math.sin(a)*Math.cos(el)*d);
  mt.to.copy(mt.from).add(new V3(rr(-1,1)*500,-rr(250,500),rr(-1,1)*500));
  mt.t=0;mt.dur=rr(.8,1.6);mt.on=true;mt.m.visible=true;
}

function buildBolt(){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(60*3),3));
  bolt=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xcfe0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  bolt.frustumCulled=false;bolt.visible=false;scene.add(bolt);
}
function strikeBolt(x,z){
  const gy=getH(x,z),a=bolt.geometry.attributes.position;let px=x+rr(-60,60),pz=z+rr(-60,60),py=340;
  for(let i=0;i<60;i++){const t=i/59;a.setXYZ(i,lerp(px,x,t)+(i>0&&i<59?rr(-9,9)*(1-t):0),lerp(py,gy,t),lerp(pz,z,t)+(i>0&&i<59?rr(-9,9)*(1-t):0));}
  a.needsUpdate=true;bolt.material.opacity=1;bolt.visible=true;boltT=.28;
  W.flash=1;
  const d=Math.hypot(x-P.pos.x,z-P.pos.z);
  setTimeout(()=>sfxThunder(d),Math.min(d*2.9,5000));
  if(d<7&&!P.underground&&!G.safe)hurt(28,'lightning');
}

/* ------------------------- weather ------------------------- */
const WDEF={
  clear:{fog:.0009,rain:0,snow:0,sand:0,over:.05,wind:1,amp:1},
  cloudy:{fog:.0012,rain:0,snow:0,sand:0,over:.55,wind:1.4,amp:1.2},
  rain:{fog:.0019,rain:1,snow:0,sand:0,over:.78,wind:1.8,amp:1.5},
  storm:{fog:.0024,rain:1.5,snow:0,sand:0,over:.96,wind:3,amp:2.2},
  fog:{fog:.0048,rain:0,snow:0,sand:0,over:.4,wind:.5,amp:.8},
  snow:{fog:.0025,rain:0,snow:1,sand:0,over:.72,wind:1.6,amp:1},
  blizzard:{fog:.006,rain:0,snow:1.8,sand:0,over:.9,wind:3.2,amp:1},
  sand:{fog:.0068,rain:0,snow:0,sand:1,over:.5,wind:3,amp:1}
};
const W={cur:'clear',timer:70,fog:.0009,rain:0,snow:0,sand:0,over:.05,wind:1,amp:1,flash:0,bolt:6,windA:.7};
function pickWeather(reg){
  const r=Math.random();
  switch(reg){
    case'Frozen Wasteland':return r<.3?'clear':r<.6?'snow':r<.88?'blizzard':'fog';
    case'Ancient Desert Kingdom':return r<.6?'clear':r<.85?'sand':'cloudy';
    case'Forgotten Mountains':return r<.3?'clear':r<.5?'cloudy':r<.65?'snow':r<.82?'fog':'storm';
    case'Ocean Realm':return r<.35?'clear':r<.55?'cloudy':r<.75?'rain':'storm';
    case'Final Zone':return r<.5?'clear':r<.8?'snow':'fog';
    default:return r<.4?'clear':r<.58?'cloudy':r<.74?'rain':r<.84?'storm':'fog';
  }
}
function setWeather(n){if(!WDEF[n])return;W.cur=n;G.weather=n;}
function weatherTick(dt,reg){
  W.timer-=dt;
  if(W.timer<=0){setWeather(pickWeather(reg));W.timer=rr(70,170);}
  const d=WDEF[W.cur],k=1-Math.exp(-dt*.45);
  for(const p of['fog','rain','snow','sand','over','wind','amp'])W[p]=lerp(W[p],d[p],k);
  W.flash=Math.max(0,W.flash-dt*3.2);
  if(W.cur==='storm'&&!P.underground){W.bolt-=dt;if(W.bolt<=0){W.bolt=rr(4,14);const near=Math.random()<.2;strikeBolt(P.pos.x+(near?rr(-8,8):rr(-160,160)),P.pos.z+(near?rr(-8,8):rr(-160,160)));}}
  if(boltT>0){boltT-=dt;bolt.material.opacity=clamp(boltT/.28,0,1)*(Math.random()<.5?1:.4);if(boltT<=0)bolt.visible=false;}
  U.wind.value=W.wind;
}

/* ------------------------- sky / light update ------------------------- */
const _c1=new C3(),_c2=new C3(),_c3=new C3();
const SKYC={dT:[.2,.45,.85],dH:[.62,.78,.95],uT:[.22,.26,.5],uH:[1,.52,.28],nT:[.008,.012,.04],nH:[.03,.045,.09]};
const ENV={e:.5,night:0,day:1,dusk:0,under:false};
function updateEnv(dt,camPos){
  const ug=P.underground;
  G.dayTime=(G.dayTime+dt/DAY_LEN)%1;
  const ang=(G.dayTime-.25)*TAU;
  sunDir.set(Math.cos(ang)*.92,Math.sin(ang),.32).normalize();
  const e=sunDir.y;ENV.e=e;
  const dayW=smooth(.08,.4,e),nightW=smooth(-.02,-.25,e),duskW=Math.max(0,1-dayW-nightW);
  ENV.night=nightW;ENV.day=dayW;ENV.dusk=duskW;
  const mixc=(a,b,c,out)=>{for(let i=0;i<3;i++)out[i]=a[i]*dayW+b[i]*duskW+c[i]*nightW;return out;};
  const t=mixc(SKYC.dT,SKYC.uT,SKYC.nT,[0,0,0]),h=mixc(SKYC.dH,SKYC.uH,SKYC.nH,[0,0,0]);
  const over=W.over,fl=W.flash;
  const lum=(c)=>(c[0]*.3+c[1]*.55+c[2]*.15);
  for(let i=0;i<3;i++){t[i]=lerp(t[i],lum(t)*.85+.02,over*.7)+fl*.7;h[i]=lerp(h[i],lum(h)*.9+.02,over*.7)+fl*.6;}
  skyU.uTop.value.setRGB(t[0],t[1],t[2]).convertSRGBToLinear();
  skyU.uHor.value.setRGB(h[0],h[1],h[2]).convertSRGBToLinear();
  skyU.uSunColor.value.setRGB(1,lerp(.5,.93,smooth(0,.35,e)),lerp(.25,.82,smooth(0,.35,e))).convertSRGBToLinear();
  skyU.uNight.value=nightW;skyU.uOver.value=over;
  if(skyMesh){skyMesh.position.copy(camPos);skyMesh.visible=!ug;}
  // fog
  let fd=W.fog;
  const reg=G.region;
  if((reg==='Whispering Forest'||reg==='Crystal Lake')&&dayW<.8&&nightW<.9)fd*=1+duskW*.9;
  fd*=1+(1-dayW)*.15;
  if(ug){scene.fog.color.setRGB(.012,.03,.045);scene.fog.density=.0042;}
  else{FOGC.copy(skyU.uHor.value).multiplyScalar(.96);scene.fog.density=fd;}
  waterU.uFogD.value=scene.fog.density;waterU.uAmp.value=W.amp;waterU.uSunI.value=clamp(e*3,0,1)*(1-over*.7);
  // lights
  if(ug){L.sun.intensity=0;L.moon.intensity=0;L.hemi.intensity=.03;L.amb.intensity=1.5;L.amb.color.setRGB(.15,.4,.55);}
  else{
    const sI=clamp(e*3,0,1)*2.3*(1-over*.7);
    L.sun.intensity=sI;L.sun.color.setRGB(1,lerp(.62,.95,smooth(0,.4,e)),lerp(.4,.86,smooth(0,.4,e)));
    L.moon.intensity=smooth(.05,-.25,e)*.55*(1-over*.4);L.moon.color.setRGB(.55,.65,.95);
    L.hemi.intensity=.18+dayW*.5+duskW*.22+fl*2;
    L.hemi.color.copy(skyU.uTop.value).multiplyScalar(1.2).addScalar(.06);L.hemi.groundColor.setRGB(.08,.12,.07).multiplyScalar(.4+dayW);
    L.amb.intensity=.06+nightW*.06;L.amb.color.setRGB(.25,.3,.5);
  }
  // follow player for shadows
  const sx=Math.round(camPos.x/8)*8,sz=Math.round(camPos.z/8)*8;
  L.sun.target.position.set(sx,P.pos.y*0+getH(sx,sz),sz);
  const sd=e>.02?sunDir:_p.set(-sunDir.x,-sunDir.y,-sunDir.z);
  L.sun.position.copy(L.sun.target.position).addScaledVector(sd,320);
  L.moon.position.copy(L.sun.target.position).addScaledVector(sunDir,-300);L.moon.target.position.copy(L.sun.target.position);
  // clouds
  const cc=_c1.copy(skyU.uHor.value).multiplyScalar(1.5).addScalar(.12*dayW+.02);
  const spd=(3+W.wind*3.5)*dt,wx=Math.cos(W.windA)*spd,wz=Math.sin(W.windA)*spd;
  for(const s of cloudSprites){
    s.position.x+=wx;s.position.z+=wz;
    if(s.position.x>1700)s.position.x-=3400;else if(s.position.x<-1700)s.position.x+=3400;
    if(s.position.z>1700)s.position.z-=3400;else if(s.position.z<-1700)s.position.z+=3400;
    s.material.color.copy(cc).lerp(_c2.setRGB(.22,.23,.26),over*.55);s.material.opacity=.38+over*.4;s.visible=!ug&&!s.userData.skip;
  }
  // precipitation
  const cp=camPos,sc=renderer.domElement.height*.5;
  const inFrozen=reg==='Frozen Wasteland';
  const rainA=ug?0:clamp(W.rain/1.5,0,1)*.9;
  precip.rain.mesh.visible=rainA>.01;precip.rain.u.uOpacity.value=rainA;precip.rain.u.uCenter.value.copy(cp);precip.rain.u.uVel.value.set(Math.cos(W.windA)*W.wind*3,-36,Math.sin(W.windA)*W.wind*3);
  const snowA=ug?0:clamp(W.snow/1.2,0,1)*.9;
  precip.snow.mesh.visible=snowA>.01;precip.snow.u.uOpacity.value=snowA;precip.snow.u.uCenter.value.copy(cp);precip.snow.u.uScale.value=sc;precip.snow.u.uVel.value.set(Math.cos(W.windA)*W.wind*1.4,-2.6,Math.sin(W.windA)*W.wind*1.4);
  const sandA=ug?0:clamp(W.sand,0,1)*.65;
  precip.sand.mesh.visible=sandA>.01;precip.sand.u.uOpacity.value=sandA;precip.sand.u.uCenter.value.copy(cp);precip.sand.u.uScale.value=sc;
  const flyA=ug?0:nightW*(reg==='Whispering Forest'||reg==='Crystal Lake'?1:.35)*(1-over*.6);
  precip.fly.mesh.visible=flyA>.02;precip.fly.u.uOpacity.value=flyA;precip.fly.u.uScale.value=sc;
  precip.fly.u.uCenter.value.set(cp.x,P.pos.y+4,cp.z);
  const dustA=ug?.6:clamp(dayW*(1-over)*.5,0,.5)*(W.cur==='clear'?1:0)+(ug?0:0);
  precip.dust.mesh.visible=dustA>.02;precip.dust.u.uOpacity.value=dustA;precip.dust.u.uScale.value=sc;precip.dust.u.uCenter.value.copy(cp);
  // aurora
  const aI=ug?0:nightW*(inFrozen||reg==='Final Zone'?1:.35)*(1-over*.8)*(G.auroraBoost||1);
  aurora.visible=aI>.02;auroraU.uI.value=aI;aurora.position.x=camPos.x;
  // meteors
  G.meteorT-=dt;
  if(G.meteorT<0){G.meteorT=rr(40,130);G.meteorShower=nightW>.6&&!ug?rr(10,25):0;}
  if(G.meteorShower>0){G.meteorShower-=dt;G.meteorN-=dt;if(G.meteorN<=0){G.meteorN=rr(.25,.9);if(nightW>.4){spawnMeteor();sfxMeteor();discover('meteors','Witnessed a meteor shower');}}}
  for(const mt of meteors){
    if(!mt.on)continue;mt.t+=dt/mt.dur;
    if(mt.t>=1){mt.on=false;mt.m.visible=false;continue;}
    const f=mt.t;mt.m.position.copy(camPos).add(_p.lerpVectors(mt.from,mt.to,f));
    mt.m.lookAt(camera.position);
    const v1=_s.copy(mt.from).applyMatrix4(camera.matrixWorldInverse),v2=_c3.isColor?_p.copy(mt.to).applyMatrix4(camera.matrixWorldInverse):v1;
    const ang2=Math.atan2(v2.y-v1.y,v2.x-v1.x);
    mt.m.scale.set(260,5,1);mt.m.material.opacity=Math.sin(f*PI);
    mt.m.rotateZ(ang2);
  }
}
