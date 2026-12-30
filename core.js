/*GLOBAL_ERR*/window.addEventListener('error',e=>{try{const f=document.getElementById('fade');if(f&&G&&G.state!=='title')f.style.opacity=0;}catch(_){}});
'use strict';
/* =====================================================================
   THE INFINITE WORLD  -  core: math, noise, terrain data, helpers
   ===================================================================== */
const V3=THREE.Vector3,C3=THREE.Color,PI=Math.PI,TAU=Math.PI*2;
const WS=2400,HALF=1200,NSEG=256,NV=257,CELL=WS/NSEG,WL=0.8;
const LAKE={x:-150,z:-300},LOST={x:400,z:-400},FINAL={x:0,z:-1000};
const UG_Y=-420,UG_R=150,DAY_LEN=720;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function rng(s){let a=s>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const R=rng(90210);
const rr=(a,b)=>a+(b-a)*R();
const pick=a=>a[(R()*a.length)|0];
function C(h){return new C3(h).convertSRGBToLinear();}

function mkNoise(seed){
  const r=rng(seed),a=new Uint8Array(256);for(let i=0;i<256;i++)a[i]=i;
  for(let i=255;i>0;i--){const j=(r()*(i+1))|0;const t=a[i];a[i]=a[j];a[j]=t;}
  const p=new Uint8Array(512);for(let i=0;i<512;i++)p[i]=a[i&255];
  const fade=t=>t*t*t*(t*(t*6-15)+10);
  const grad=(h,x,y)=>{h&=3;const u=h<2?x:y,v=h<2?y:x;return((h&1)?-u:u)+((h&2)?-v:v);};
  return(x,y)=>{
    const X=Math.floor(x),Y=Math.floor(y),xi=X&255,yi=Y&255;x-=X;y-=Y;
    const u=fade(x),v=fade(y),A=p[xi]+yi,B=p[xi+1]+yi;
    return lerp(lerp(grad(p[A],x,y),grad(p[B],x-1,y),u),lerp(grad(p[A+1],x,y-1),grad(p[B+1],x-1,y-1),u),v);
  };
}
const N1=mkNoise(11),N2=mkNoise(23),N3=mkNoise(37);
function fbm(n,x,y,o){let v=0,a=.5,f=1,m=0;for(let i=0;i<o;i++){v+=a*n(x*f,y*f);m+=a;f*=2.03;a*=.5;}return v/m;}
function ridged(n,x,y,o){let v=0,a=.5,f=1,m=0;for(let i=0;i<o;i++){const s=1-Math.abs(n(x*f,y*f));v+=a*s*s;m+=a;f*=2.05;a*=.5;}return v/m;}

const ISLETS=[[-120,800,38,50],[220,880,32,52],[-400,650,26,48],[430,740,34,50],[10,980,46,54]];

function rawH(x,z){
  const r=Math.hypot(x,z);
  const base=fbm(N1,x*.0021,z*.0021,5)*38;
  let h=14+base*.7;
  h=lerp(h,16+base*.32,smooth(520,280,r));
  h+=smooth(-250,-520,x)*(25+ridged(N2,x*.0032,z*.0032,5)*150);
  const dunes=Math.sin(x*.02+Math.sin(z*.011)*3)*6+Math.sin(z*.017+x*.004)*4;
  h=lerp(h,20+dunes+base*.2,smooth(330,480,x));
  h=lerp(h,22+base*.8+ridged(N3,x*.004,z*.004,4)*35,smooth(-430,-560,z));
  h-=smooth(500,720,z)*(h+38);
  for(const s of ISLETS){const d=Math.hypot(x-s[0],z-s[1]);h+=s[3]*smooth(s[2],s[2]*.25,d);}
  h-=smooth(170,60,Math.hypot(x-LAKE.x,z-LAKE.z))*34;
  h=lerp(h,34,smooth(220,120,Math.hypot(x-LOST.x,z-LOST.z)));
  h=lerp(h,42,smooth(170,90,Math.hypot(x-FINAL.x,z-FINAL.z)));
  const e=Math.max(Math.abs(x),Math.abs(z));h+=smooth(1020,1190,e)*90;
  return h;
}

const HG=new Float32Array(NV*NV);
function genHeights(){for(let iz=0;iz<NV;iz++){const z=-HALF+iz*CELL;for(let ix=0;ix<NV;ix++)HG[iz*NV+ix]=rawH(-HALF+ix*CELL,z);}}
function getH(x,z){
  let fx=(x+HALF)/CELL,fz=(z+HALF)/CELL;
  if(fx<0)fx=0;else if(fx>NSEG-.001)fx=NSEG-.001;
  if(fz<0)fz=0;else if(fz>NSEG-.001)fz=NSEG-.001;
  const ix=fx|0,iz=fz|0,tx=fx-ix,tz=fz-iz,i=iz*NV+ix;
  return(HG[i]*(1-tx)+HG[i+1]*tx)*(1-tz)+(HG[i+NV]*(1-tx)+HG[i+NV+1]*tx)*tz;
}
function slopeAt(x,z){const dx=(getH(x+2,z)-getH(x-2,z))/4,dz=(getH(x,z+2)-getH(x,z-2))/4;return Math.hypot(dx,dz);}

function regionAt(x,z,y,ug){
  if(ug)return'Underground City';
  if(Math.hypot(x-FINAL.x,z-FINAL.z)<150)return'Final Zone';
  if(y>150)return'Floating Islands';
  if(z>520)return'Ocean Realm';
  if(Math.hypot(x-LOST.x,z-LOST.z)<190)return'Lost Civilization';
  if(Math.hypot(x-LAKE.x,z-LAKE.z)<200)return'Crystal Lake';
  if(z<-450)return'Frozen Wasteland';
  if(x>360)return'Ancient Desert Kingdom';
  if(x<-300)return'Forgotten Mountains';
  return'Whispering Forest';
}

/* find a good standing spot near a nominal position */
function landNear(x,z,o={}){
  const minH=o.minH??3.2,maxS=o.maxS??.5;
  for(let r=0;r<260;r+=6){
    const n=r===0?1:Math.ceil(r/4);
    for(let k=0;k<n;k++){
      const a=(k/n)*TAU+r*.37,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
      if(Math.abs(px)>1080||Math.abs(pz)>1080)continue;
      const h=getH(px,pz);
      if(h>=minH&&slopeAt(px,pz)<=maxS)return{x:px,z:pz,h};
    }
  }
  return{x,z,h:getH(x,z)};
}

/* ---------- renderer / scene ---------- */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x9ab8d0,.0009);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.15,3400);
const world=new THREE.Group();scene.add(world);
const U={time:{value:0},wind:{value:1}};

/* ---------- geometry helpers ---------- */
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V3(),_s=new V3();
function MX(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){_e.set(rx,ry,rz);_q.setFromEuler(_e);_p.set(x,y,z);_s.set(sx,sy,sz);return new THREE.Matrix4().compose(_p,_q,_s);}
function geoPart(geo,col,m){
  const g=geo.index?geo.toNonIndexed():geo.clone();
  if(m)g.applyMatrix4(m);
  const n=g.attributes.position.count,c=new Float32Array(n*3),cc=col.isColor?col:C(col);
  for(let i=0;i<n;i++){c[i*3]=cc.r;c[i*3+1]=cc.g;c[i*3+2]=cc.b;}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('uv');
  return g;
}
function mergeParts(parts){
  let t=0;for(const p of parts)t+=p.attributes.position.count;
  const pos=new Float32Array(t*3),nor=new Float32Array(t*3),col=new Float32Array(t*3);let o=0;
  for(const p of parts){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);col.set(p.attributes.color.array,o*3);o+=p.attributes.position.count;p.dispose();}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  return g;
}
class Batch{
  constructor(){this.p=[];}
  add(geo,col,m){this.p.push(geoPart(geo,col,m));return this;}
  box(w,h,d,col,x,y,z,ry=0,rx=0,rz=0){return this.add(new THREE.BoxGeometry(w,h,d),col,MX(x,y,z,rx,ry,rz));}
  cyl(rt,rb,h,seg,col,x,y,z,rx=0,ry=0,rz=0){return this.add(new THREE.CylinderGeometry(rt,rb,h,seg),col,MX(x,y,z,rx,ry,rz));}
  cone(r,h,seg,col,x,y,z,rx=0,ry=0,rz=0){return this.add(new THREE.ConeGeometry(r,h,seg),col,MX(x,y,z,rx,ry,rz));}
  sph(r,seg,col,x,y,z,sx=1,sy=1,sz=1){return this.add(new THREE.SphereGeometry(r,seg,Math.max(4,seg-2)),col,MX(x,y,z,0,0,0,sx,sy,sz));}
  ico(r,det,col,x,y,z,sx=1,sy=1,sz=1,ry=0){return this.add(new THREE.IcosahedronGeometry(r,det),col,MX(x,y,z,0,ry,0,sx,sy,sz));}
  geometry(){const g=mergeParts(this.p);g.computeBoundingSphere();this.p=[];return g;}
  mesh(mat,cast=true){if(!this.p.length)return null;const m=new THREE.Mesh(this.geometry(),mat);m.castShadow=cast;m.receiveShadow=true;return m;}
}
function addWind(mat,k){
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uTime=U.time;sh.uniforms.uWind=U.wind;
    sh.vertexShader='uniform float uTime;uniform float uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=vec3(position);
      float ph=0.0;
      #ifdef USE_INSTANCING
      ph=instanceMatrix[3].x*0.07+instanceMatrix[3].z*0.05;
      #endif
      float sw=max(position.y,0.0)*${k.toFixed(4)};
      transformed.x+=sin(uTime*1.6+ph)*sw*uWind;
      transformed.z+=cos(uTime*1.3+ph*1.4)*sw*uWind*.8;`);
  };
}

/* ---------- colliders (spatial hash) ---------- */
const COLG=new Map(),UGCOL=[];
function addCol(x,z,r){const k=(((x+HALF)/24)|0)*1000+(((z+HALF)/24)|0);let a=COLG.get(k);if(!a){a=[];COLG.set(k,a);}a.push(x,z,r);}
function pushOut(p,ug){
  if(ug){for(const c of UGCOL){const dx=p.x-c[0],dz=p.z-c[1],rr_=c[2]+.45,d2=dx*dx+dz*dz;if(d2<rr_*rr_&&d2>1e-6){const d=Math.sqrt(d2),k=(rr_-d)/d;p.x+=dx*k;p.z+=dz*k;}}return;}
  const cx=((p.x+HALF)/24)|0,cz=((p.z+HALF)/24)|0;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const a=COLG.get((cx+i)*1000+(cz+j));if(!a)continue;
    for(let k=0;k<a.length;k+=3){const dx=p.x-a[k],dz=p.z-a[k+1],rr_=a[k+2]+.45,d2=dx*dx+dz*dz;if(d2<rr_*rr_&&d2>1e-6){const d=Math.sqrt(d2),f=(rr_-d)/d;p.x+=dx*f;p.z+=dz*f;}}
  }
}

function colNear(x,z,ex){
  const cx=((x+HALF)/24)|0,cz=((z+HALF)/24)|0;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=COLG.get((cx+i)*1000+(cz+j));if(!a)continue;
    for(let k=0;k<a.length;k+=3){const r=a[k+2]<1.6?a[k+2]+ex:a[k+2]+.5,dx=x-a[k],dz=z-a[k+1];if(dx*dx+dz*dz<r*r)return true;}}
  return false;
}
/* ---------- terrain mesh ---------- */
function terrColor(x,z,h,sl,out,o){
  const n=fbm(N3,x*.015,z*.015,3)*.5+.5,n2=N2(x*.07,z*.07)*.5+.5;
  let r=.2+.06*n,g=.4+.1*n,b=.15+.03*n;
  const mix=(tr,tg,tb,w)=>{r=lerp(r,tr,w);g=lerp(g,tg,w);b=lerp(b,tb,w);};
  mix(.12,.29,.12,smooth(480,250,Math.hypot(x,z))*.65);
  mix(.78,.66,.4,smooth(330,470,x)*.95);
  mix(.44,.41,.38,smooth(-300,-520,x)*.8);
  mix(.32,.31,.29,smooth(300,160,Math.hypot(x-LOST.x,z-LOST.z))*.7);
  mix(.9,.93,.98,smooth(-440,-560,z));
  mix(.45,.4,.36,smooth(.55,1.0,sl)*(1-smooth(-440,-560,z)*.7));
  mix(.92,.94,.98,smooth(80,110,h)*(1-smooth(.5,1.1,sl)*.8));
  mix(.76,.69,.5,smooth(3.4,1.2,h)*.9);
  mix(.36,.33,.27,smooth(.8,-3,h)*.9);
  const v=.88+.2*n2;r*=v;g*=v;b*=v;
  out[o]=r*r;out[o+1]=g*g;out[o+2]=b*b;
}
function detailTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),id=x.createImageData(128,128);
  for(let i=0;i<128*128;i++){const v=205+((Math.random()*50)|0);id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=v;id.data[i*4+3]=255;}
  x.putImageData(id,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
function buildTerrainMesh(){
  const nv=NV*NV,pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),uv=new Float32Array(nv*2);
  for(let iz=0;iz<NV;iz++)for(let ix=0;ix<NV;ix++){
    const i=iz*NV+ix,x=-HALF+ix*CELL,z=-HALF+iz*CELL,h=HG[i];
    pos[i*3]=x;pos[i*3+1]=h;pos[i*3+2]=z;
    const hl=HG[iz*NV+Math.max(ix-1,0)],hr=HG[iz*NV+Math.min(ix+1,NSEG)],hu=HG[Math.max(iz-1,0)*NV+ix],hd=HG[Math.min(iz+1,NSEG)*NV+ix];
    const nx=(hl-hr)/(2*CELL),nz=(hu-hd)/(2*CELL),nl=Math.hypot(nx,1,nz);
    nor[i*3]=nx/nl;nor[i*3+1]=1/nl;nor[i*3+2]=nz/nl;
    terrColor(x,z,h,Math.hypot(nx,nz),col,i*3);
    uv[i*2]=x/16;uv[i*2+1]=z/16;
  }
  const posA=new THREE.BufferAttribute(pos,3),norA=new THREE.BufferAttribute(nor,3),colA=new THREE.BufferAttribute(col,3),uvA=new THREE.BufferAttribute(uv,2);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,map:detailTexture()});
  const grp=new THREE.Group(),CN=8,CS=NSEG/CN;
  for(let cz=0;cz<CN;cz++)for(let cx=0;cx<CN;cx++){
    const idx=new Uint32Array(CS*CS*6);let k=0,mn=1e9,mx=-1e9;
    for(let iz=cz*CS;iz<(cz+1)*CS;iz++)for(let ix=cx*CS;ix<(cx+1)*CS;ix++){const a=iz*NV+ix,b=a+1,c=a+NV,d=c+1;idx[k++]=a;idx[k++]=c;idx[k++]=b;idx[k++]=b;idx[k++]=c;idx[k++]=d;mn=Math.min(mn,HG[a]);mx=Math.max(mx,HG[a]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',posA);g.setAttribute('normal',norA);g.setAttribute('color',colA);g.setAttribute('uv',uvA);g.setIndex(new THREE.BufferAttribute(idx,1));
    const x0=-HALF+cx*CS*CELL,z0=-HALF+cz*CS*CELL,w=CS*CELL;
    g.boundingSphere=new THREE.Sphere(new V3(x0+w/2,(mn+mx)/2,z0+w/2),Math.hypot(w/2,w/2,(mx-mn)/2+2));
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;grp.add(m);
  }
  return grp;
}

/* find a cliff-top to wake up on */
function findSpawn(){
  let best=null,bs=-1;
  for(let a=0;a<2500;a++){
    const rd=R()*330,th=R()*TAU,x=Math.cos(th)*rd,z=Math.sin(th)*rd,h=getH(x,z);
    if(h<22||h>75||slopeAt(x,z)>.4)continue;
    let mn=1e9,mi=0;
    for(let k=0;k<8;k++){const t2=k*.785,hh=getH(x+Math.cos(t2)*16,z+Math.sin(t2)*16);if(hh<mn){mn=hh;mi=t2;}}
    const drop=h-mn;
    if(drop>bs){bs=drop;best={x,z,h,dirx:Math.cos(mi),dirz:Math.sin(mi)};}
  }
  if(!best){const l=landNear(40,40);best={x:l.x,z:l.z,h:l.h,dirx:0,dirz:-1};}
  best.yaw=Math.atan2(-best.dirx,-best.dirz);
  return best;
}
