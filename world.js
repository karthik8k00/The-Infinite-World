/* =====================================================================
   WORLD CONTENT: vegetation, props, ruins, islands, creatures, NPCs
   ===================================================================== */
const INTER=[];            // interactables
const EMIT=[];             // light emitters {pos,color,int,r}
const NOTREE=[];           // exclusion circles
let SP;                    // spawn
const SITE={};             // named placed sites
const treeChunks=[],CH=300,NCH=8;
let grassMesh,grassCenter=new V3(1e9,0,1e9),grassCount=0,rockMesh,shroomMesh;
let emMat,stoneMat,iceMat,emBatchMeshes=[];
const ISL=[];              // floating islands
const UPD=[];              // updrafts
let birdsM,batsM,birdData=[],batData=[];
let creatures=[],guardians=[],npcs=[],fires=[],mono=[],skyWhale,whales=[],doors=[],warden,stalker;

const clearOf=(x,z,r=0)=>{for(const c of NOTREE){if(Math.hypot(x-c[0],z-c[1])<c[2]+r)return false;}return true;};
function site(name,x,z,o){const l=landNear(x,z,o);SITE[name]={x:l.x,z:l.z,h:l.h};return SITE[name];}

/* ---------- vegetation ---------- */
function treeGeos(){
  const T={};
  let b=new Batch();
  b.cyl(.22,.4,3.4,5,0x4a3220,0,1.7,0);
  b.cone(2.1,3.4,6,0x1f4a2a,0,3.9,0).cone(1.65,3,6,0x25552f,0,5.5,0).cone(1.1,2.5,6,0x2c6034,0,7,0);
  T.pine=b.geometry();
  b=new Batch();b.cyl(.22,.4,3.4,5,0x4a3220,0,1.7,0);
  b.cone(2.1,3.4,6,0xe3edf2,0,3.9,0).cone(1.65,3,6,0xd4e2ea,0,5.5,0).cone(1.1,2.5,6,0xf2f8fb,0,7,0);
  T.spine=b.geometry();
  b=new Batch();b.cyl(.3,.52,3.6,6,0x5a3a22,0,1.8,0);
  b.ico(2.3,1,0x3c7a30,0,4.7,0,1,.85,1).ico(1.7,1,0x467f34,1.4,5.3,.6).ico(1.6,1,0x356f2b,-1.3,4.9,-.7).ico(1.2,1,0x4b8838,.2,6.5,-.3);
  T.oak=b.geometry();
  b=new Batch();b.cyl(.16,.34,4.2,5,0x4a3f36,0,2.1,0);
  b.cyl(.06,.12,2.2,4,0x4a3f36,.6,3.4,0,0,0,-.95).cyl(.06,.12,2,4,0x4a3f36,-.5,3.7,.2,0,0,.9).cyl(.05,.1,1.8,4,0x4a3f36,0,3,.6,.9,0,0);
  T.dead=b.geometry();
  b=new Batch();b.cyl(.34,.4,3.2,7,0x4a7a3a,0,1.6,0).cyl(.2,.2,1.1,6,0x4a7a3a,.75,2.1,0).cyl(.18,.18,.8,6,0x4a7a3a,-.7,1.6,0).cyl(.18,.18,.9,6,0x4a7a3a,.35,.8,0,0,0,1.5);
  T.cactus=b.geometry();
  return T;
}
function buildVegetation(){
  const T=treeGeos();
  const mats={};
  for(const k in T){mats[k]=new THREE.MeshLambertMaterial({vertexColors:true});addWind(mats[k],.032);}
  const buckets=new Map();
  let placed=0;
  const col=new C3();
  for(let a=0;a<42000&&placed<3400;a++){
    const x=(R()*2-1)*1100,z=(R()*2-1)*1100,h=getH(x,z);
    if(h<2.7)continue;
    const sl=slopeAt(x,z);if(sl>.85)continue;
    const reg=regionAt(x,z,0,false);let type=null,prob=0;
    switch(reg){
      case'Whispering Forest':prob=.95*smooth(520,300,Math.hypot(x,z))+.12;type=R()<.62?'oak':'pine';break;
      case'Crystal Lake':prob=.4;type=R()<.7?'oak':'pine';break;
      case'Forgotten Mountains':prob=h<115?.45:0;type='pine';break;
      case'Frozen Wasteland':prob=.2;type=R()<.75?'spine':'dead';break;
      case'Ancient Desert Kingdom':prob=.04;type=R()<.6?'cactus':'dead';break;
      case'Lost Civilization':prob=.07;type='dead';break;
      case'Ocean Realm':prob=.3;type='dead';break;
      case'Final Zone':prob=.03;type='dead';break;
    }
    if(R()>prob||!clearOf(x,z,2))continue;
    const sc=rr(.8,1.55)*(type==='cactus'?.9:1),ry=R()*TAU;
    const cx=clamp(((x+HALF)/CH)|0,0,NCH-1),cz=clamp(((z+HALF)/CH)|0,0,NCH-1),key=cx*NCH+cz;
    let bk=buckets.get(key);if(!bk){bk={cx,cz,t:{}};buckets.set(key,bk);}
    (bk.t[type]=bk.t[type]||[]).push(x,h-.15,z,sc,ry);
    if(type!=='cactus')addCol(x,z,.38*sc);else addCol(x,z,.5*sc);
    placed++;
  }
  const m4=new THREE.Matrix4();
  buckets.forEach(bk=>{
    const grp=new THREE.Group(),meshes=[];
    for(const type in bk.t){
      const arr=bk.t[type],n=arr.length/5,im=new THREE.InstancedMesh(T[type],mats[type],n);
      for(let i=0;i<n;i++){
        m4.compose(_p.set(arr[i*5],arr[i*5+1],arr[i*5+2]),_q.setFromEuler(_e.set((R()-.5)*.08,arr[i*5+4],(R()-.5)*.08)),_s.setScalar(arr[i*5+3]));
        im.setMatrixAt(i,m4);
        const j=rr(.8,1.15);col.setRGB(j,j*rr(.92,1.08),j*rr(.9,1.05));im.setColorAt(i,col);
      }
      im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;
      im.frustumCulled=false;im.castShadow=true;im.receiveShadow=false;grp.add(im);meshes.push(im);
    }
    world.add(grp);
    treeChunks.push({grp,meshes,cx:-HALF+(bk.cx+.5)*CH,cz:-HALF+(bk.cz+.5)*CH,sph:new THREE.Sphere(new V3(-HALF+(bk.cx+.5)*CH,40,-HALF+(bk.cz+.5)*CH),255)});
  });
  buildGrass();buildRocks();buildShrooms();
}
function buildGrass(){
  const b=new Batch();
  const cols=[0x2d5a1c,0x4c8a2e,0x6ab040];
  for(let i=0;i<6;i++){
    const a=i/6*PI+rr(-.2,.2),w=.09,hh=rr(.6,1.05),ox=rr(-.18,.18),oz=rr(-.18,.18),lean=rr(-.2,.2);
    const g=new THREE.BufferGeometry();
    const ca=Math.cos(a),sa=Math.sin(a);
    const v=[-w,0,0, w,0,0, lean,hh,0];
    const p=[];for(let k=0;k<3;k++){const x=v[k*3],y=v[k*3+1];p.push(x*ca+ox,y,x*sa+oz);}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
    const c0=C(cols[0]),c1=C(cols[2]);
    g.setAttribute('color',new THREE.Float32BufferAttribute([c0.r,c0.g,c0.b,c0.r,c0.g,c0.b,c1.r,c1.g,c1.b],3));
    b.p.push(g);
  }
  const geo=b.geometry();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});addWind(mat,.5);
  grassMesh=new THREE.InstancedMesh(geo,mat,7000);grassMesh.frustumCulled=false;grassMesh.count=0;grassMesh.receiveShadow=false;
  grassMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const c=new Float32Array(7000*3);grassMesh.instanceColor=new THREE.InstancedBufferAttribute(c,3);grassMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  world.add(grassMesh);
}
function hash2(x,z){let h=(x*374761393+z*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;}
function updateGrass(px,pz,radius){
  if(!Q.grass){grassMesh.count=0;return;}
  if(Math.hypot(px-grassCenter.x,pz-grassCenter.z)<5&&grassMesh.userData.r===radius)return;
  grassCenter.set(px,0,pz);grassMesh.userData.r=radius;
  const s=1.25,arr=grassMesh.instanceMatrix.array,carr=grassMesh.instanceColor.array;
  const i0=Math.floor((px-radius)/s),i1=Math.floor((px+radius)/s),j0=Math.floor((pz-radius)/s),j1=Math.floor((pz+radius)/s);
  let n=0;const r2=radius*radius;
  for(let i=i0;i<=i1&&n<7000;i++)for(let j=j0;j<=j1&&n<7000;j++){
    const hx=hash2(i,j),hz=hash2(j+77,i-31);
    const x=(i+hx)*s,z=(j+hz)*s,dx=x-px,dz=z-pz,d2=dx*dx+dz*dz;if(d2>r2)continue;
    const h=getH(x,z);if(h<3||h>60)continue;
    const reg=regionAt(x,z,0,false);
    if(reg==='Ancient Desert Kingdom'||reg==='Frozen Wasteland'||reg==='Ocean Realm'||reg==='Final Zone')continue;
    if(slopeAt(x,z)>.75)continue;
    const dens=reg==='Whispering Forest'||reg==='Crystal Lake'?.85:.5;
    if(hash2(i+9,j+5)>dens)continue;
    const d=Math.sqrt(d2),f=1-smooth(radius*.6,radius,d);
    const sc=(.8+hash2(i*3,j*7)*.9)*f,an=hash2(i,j*3)*TAU,cs=Math.cos(an)*sc,sn=Math.sin(an)*sc,o=n*16;
    arr[o]=cs;arr[o+1]=0;arr[o+2]=-sn;arr[o+3]=0;arr[o+4]=0;arr[o+5]=sc;arr[o+6]=0;arr[o+7]=0;arr[o+8]=sn;arr[o+9]=0;arr[o+10]=cs;arr[o+11]=0;arr[o+12]=x;arr[o+13]=h;arr[o+14]=z;arr[o+15]=1;
    const v=.75+hash2(i*5,j*11)*.5;carr[n*3]=v;carr[n*3+1]=v;carr[n*3+2]=v*.85;
    n++;
  }
  grassMesh.count=n;grassMesh.instanceMatrix.needsUpdate=true;grassMesh.instanceColor.needsUpdate=true;
}
function buildRocks(){
  const g=new THREE.IcosahedronGeometry(1,0);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){p.setXYZ(i,p.getX(i)*(1+(Math.sin(i*12.9)*.25)),p.getY(i)*.7,p.getZ(i)*(1+Math.cos(i*7.1)*.25));}
  g.computeVertexNormals();
  const N=520,im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:C(0x7b766e),roughness:.95,flatShading:true}),N);
  const m4=new THREE.Matrix4(),col=new C3();let n=0;
  for(let a=0;a<6000&&n<N;a++){
    const x=(R()*2-1)*1100,z=(R()*2-1)*1100,h=getH(x,z);if(h<2||!clearOf(x,z,2))continue;
    const reg=regionAt(x,z,0,false);const prob=reg==='Forgotten Mountains'?.5:reg==='Ancient Desert Kingdom'?.12:reg==='Frozen Wasteland'?.25:.1;
    if(R()>prob)continue;
    const sc=rr(.6,3.2)*(reg==='Forgotten Mountains'?1.6:1);
    m4.compose(_p.set(x,h+sc*.15,z),_q.setFromEuler(_e.set(R()*.5,R()*TAU,R()*.5)),_s.set(sc,sc,sc));im.setMatrixAt(n,m4);
    const v=rr(.75,1.15);const sn=reg==='Frozen Wasteland';col.setRGB(sn?v*1.3:v,sn?v*1.35:v,sn?v*1.45:v);im.setColorAt(n,col);
    if(sc>1.8)addCol(x,z,sc*.8);n++;
  }
  im.count=n;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;world.add(im);rockMesh=im;
}
function buildShrooms(){
  const b=new Batch();b.cyl(.04,.06,.35,5,0xd8d0c0,0,.17,0).cone(.2,.22,7,0xffffff,0,.42,0);
  const g=b.geometry();
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,toneMapped:false});
  const N=260,im=new THREE.InstancedMesh(g,mat,N),m4=new THREE.Matrix4(),col=new C3();let n=0;
  const cs=[0x38e8ff,0xb06bff,0x50ffa8];
  for(let a=0;a<4000&&n<N;a++){
    const x=rr(-420,420),z=rr(-420,420),h=getH(x,z);
    if(h<3||regionAt(x,z,0,false)!=='Whispering Forest'||R()>.7)continue;
    const sc=rr(.8,2.2);m4.compose(_p.set(x,h,z),_q.setFromEuler(_e.set(0,R()*TAU,0)),_s.setScalar(sc));im.setMatrixAt(n,m4);
    col.set(pick(cs)).convertSRGBToLinear();im.setColorAt(n,col);n++;
  }
  im.count=n;im.frustumCulled=false;im.visible=false;world.add(im);shroomMesh=im;
}
function updateVegCulling(px,pz,dist,shadowDist,cam){
  const fr=updateVegCulling.fr||(updateVegCulling.fr=new THREE.Frustum()),pm=updateVegCulling.pm||(updateVegCulling.pm=new THREE.Matrix4());
  pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
  for(const c of treeChunks){
    const d=Math.hypot(c.cx-px,c.cz-pz);
    const vis=d<dist+200&&fr.intersectsSphere(c.sph);
    c.grp.visible=vis;
    const cast=d<shadowDist+150;
    for(const m of c.meshes)m.castShadow=cast;
  }
}

/* ---------- static props ---------- */
function buildMaterials(){
  stoneMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:.02});
  iceMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.15,transparent:true,opacity:.88});
  emMat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
}
const B={}; // batches per region
function bt(n){return B[n]||(B[n]=new Batch());}
function pillar(b,x,z,h,r,col=0x8a8274,broken=false){const y=getH(x,z);const hh=broken?h*rr(.4,.8):h;b.cyl(r*.88,r,hh,8,col,x,y+hh/2-.3,z);b.cyl(r*1.15,r*1.15,.35,8,col,x,y+hh-.1,z);addCol(x,z,r);}
function archway(b,x,z,ry,col=0x857d70){
  const c=Math.cos(ry),s=Math.sin(ry),y=getH(x,z);
  pillar(b,x+c*4,z-s*4,9,.9,col);pillar(b,x-c*4,z+s*4,9,.9,col);
  b.box(10,1.3,1.6,col,x,y+9.2,z,ry);
}
function statue(b,x,z,ry,col=0x7c8578){
  const y=getH(x,z);b.box(1.6,.8,1.6,col,x,y+.3,z,ry).cyl(.45,.6,2.4,7,col,x,y+2,z).sph(.38,7,col,x,y+3.5,z).box(.25,1.5,.3,col,x+.55,y+2.4,z,ry,0,.4).box(.25,1.5,.3,col,x-.55,y+2.4,z,ry,0,-.4);
  addCol(x,z,.9);
}
function monolith(b,e,x,z,h,ry,glow=0x4f7bff){
  const y=getH(x,z);b.box(2.2,h,1.1,0x3a3d46,x,y+h/2,z,ry);
  const c=Math.cos(ry),s=Math.sin(ry);
  for(let i=0;i<5;i++){const yy=y+h*.25+i*h*.13;e.box(.9-i*.08,.12,.05,glow,x+s*.6,yy,z+c*.6,ry);e.box(.9-i*.08,.12,.05,glow,x-s*.6,yy,z-c*.6,ry);}
  addCol(x,z,1.4);
}
function pyramid(b,x,z,s,col=0xc9a45a){const y=getH(x,z)-1;for(let i=0;i<7;i++){const w=s*(1-i/7);b.box(w,s*.14,w,i%2?col:0xb8964d,x,y+s*.07+i*s*.14,z,0);}addCol(x,z,s*.5);}
function obelisk(b,x,z,h,col=0x8a6a40){const y=getH(x,z);b.cyl(.55,1.3,h,4,col,x,y+h/2,z,0,PI/4).cone(.55,1.4,4,col,x,y+h+.5,z,0,PI/4);addCol(x,z,1.1);}
function campfire(x,z,name){
  const y=getH(x,z);const b=bt('fire');
  for(let i=0;i<6;i++){const a=i/6*TAU;b.cyl(.1,.12,1.1,5,0x3a2616,x+Math.cos(a)*.5,y+.35,z+Math.sin(a)*.5,Math.sin(a)*.9,0,-Math.cos(a)*.9);}
  for(let i=0;i<8;i++){const a=i/8*TAU;b.ico(.2,0,0x6b665f,x+Math.cos(a)*1.1,y+.1,z+Math.sin(a)*1.1);}
  const flame=new THREE.Mesh(new THREE.ConeGeometry(.55,1.5,7),new THREE.MeshBasicMaterial({color:0xff8a2a,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  flame.position.set(x,y+.9,z);world.add(flame);
  const f2=new THREE.Mesh(new THREE.ConeGeometry(.3,1,6),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  f2.position.set(x,y.valueOf()+.7,z);world.add(f2);
  const fire={pos:new V3(x,y+1,z),flame,f2,name};fires.push(fire);EMIT.push({pos:fire.pos,color:0xff8a3a,int:2.2,r:30,flick:true});addCol(x,z,1.2);
  return fire;
}
function buildProps(){
  buildMaterials();
  const stone=bt('stone'),em=bt('em'),ice=bt('ice'),desert=bt('desert'),lost=bt('lost'),forest=bt('forest');
  // --- stone circle (forest)
  const SC=site('circle',90,60,{maxS:.3});
  for(let i=0;i<12;i++){const a=i/12*TAU,x=SC.x+Math.cos(a)*15,z=SC.z+Math.sin(a)*15,y=getH(x,z),h=rr(4,7);forest.box(1.6,h,1,0x7d786c,x,y+h/2-.3,z,a+PI/2,rr(-.06,.06),rr(-.06,.06));addCol(x,z,1);}
  forest.box(3,.8,3,0x6a665c,SC.x,getH(SC.x,SC.z)+.1,SC.z);NOTREE.push([SC.x,SC.z,24]);
  // --- statue grove
  const SG=site('statues',-70,-140,{maxS:.3});
  for(let i=0;i<8;i++){const a=i/8*TAU,x=SG.x+Math.cos(a)*16,z=SG.z+Math.sin(a)*16;statue(forest,x,z,-a+PI/2);}
  NOTREE.push([SG.x,SG.z,26]);
  // --- forest ruins & arches
  for(let i=0;i<5;i++){const l=landNear(rr(-300,300),rr(-250,300),{maxS:.3});if(!clearOf(l.x,l.z,6)||Math.hypot(l.x-LAKE.x,l.z-LAKE.z)<200)continue;
    archway(forest,l.x,l.z,R()*PI);for(let k=0;k<4;k++)pillar(forest,l.x+rr(-9,9),l.z+rr(-9,9),6,.8,0x7d786c,true);NOTREE.push([l.x,l.z,14]);}
  // --- rune monoliths scattered
  const mp=[[-260,60],[210,-210],[300,250],[-420,-130],[100,-450],[-560,420],[530,-30],[-80,540],[120,-880],[-300,-700]];
  for(const [x,z] of mp){const l=landNear(x,z,{maxS:.3});monolith(stone,em,l.x,l.z,rr(8,15),R()*TAU);NOTREE.push([l.x,l.z,6]);mono.push({x:l.x,z:l.z});}
  // --- desert: pyramids, obelisks, buried heads
  const pyr=[[520,-60,54],[610,70,70],[700,-120,46]];
  for(const [x,z,s] of pyr){const l=landNear(x,z,{maxS:.25,minH:5});pyramid(desert,l.x,l.z,s);NOTREE.push([l.x,l.z,s]);}
  for(let i=0;i<9;i++){const l=landNear(rr(420,900),rr(-250,430),{maxS:.3});obelisk(desert,l.x,l.z,rr(9,17));NOTREE.push([l.x,l.z,4]);}
  for(let i=0;i<10;i++){const l=landNear(rr(420,900),rr(-250,430),{maxS:.3});const y=l.h;desert.sph(rr(2,4),7,0xb59658,l.x,y,l.z,1,.8,1);}
  // --- lost civilization
  const lc=site('lost',LOST.x,LOST.z,{maxS:.3,minH:10});
  const ob=getH(lc.x,lc.z);lost.cyl(1.5,3,46,6,0x4a4d58,lc.x,ob+23,lc.z).cone(1.5,6,6,0x4a4d58,lc.x,ob+49,lc.z);addCol(lc.x,lc.z,3.2);
  em.cyl(.25,.25,40,4,0x72a8ff,lc.x+1.5,ob+22,lc.z).cyl(.25,.25,40,4,0x72a8ff,lc.x-1.5,ob+22,lc.z);
  for(let i=0;i<22;i++){const a=R()*TAU,d=rr(28,130),x=lc.x+Math.cos(a)*d,z=lc.z+Math.sin(a)*d,h=rr(6,24);
    if(R()<.6){lost.box(rr(5,9),h,rr(5,9),0x5b5d68,x,getH(x,z)+h/2-.4,z,R()*TAU);addCol(x,z,4);}else pillar(lost,x,z,rr(8,16),1.1,0x696b76,R()<.5);}
  for(let i=0;i<6;i++){const a=i/6*TAU,x=lc.x+Math.cos(a)*45,z=lc.z+Math.sin(a)*45;archway(lost,x,z,a);}
  NOTREE.push([lc.x,lc.z,150]);
  // --- frozen wasteland: ice spires
  for(let i=0;i<50;i++){const x=rr(-900,900),z=rr(-1050,-500),h=getH(x,z);if(h<5||!clearOf(x,z,3)||Math.hypot(x-FINAL.x,z-FINAL.z)<110)continue;const s=rr(3,12);ice.cone(s*.35,s*2.4,5,0xbfe3f5,x,h+s*1.1,z,rr(-.1,.1),R()*TAU,rr(-.1,.1));if(s>7)addCol(x,z,s*.3);}
  // --- fires / camps
  const fps=[[50,-60,'Tamsin'],[-420,70,'Kael'],[-60,-640,'Yuki'],[300,-960,'frozen'],[-400,-830,'frozen'],[470,200,'Imra'],[200,-140,'camp']];
  for(const [x,z,n] of fps){const l=landNear(x,z,{maxS:.25,minH:5});campfire(l.x,l.z,n);NOTREE.push([l.x,l.z,8]);}
  // --- ocean: shipwreck on islet
  const iw=landNear(-120,800,{minH:3,maxS:.6});
  {const b=bt('stone');const y=iw.h;b.box(3,2.5,14,0x4a3a2a,iw.x+6,y+.5,iw.z,.3,0,.15).box(.3,11,.3,0x3a2e22,iw.x+6,y+6,iw.z,0,0,.1).box(.2,.2,6,0x3a2e22,iw.x+6,y+9,iw.z,0);}
  emBatchMeshes.push(em);
  // emit meshes
  for(const k in B){
    if(k==='em'||k==='fire'&&false)continue;
    const mat=k==='ice'?iceMat:stoneMat;const m=B[k].mesh(mat,k!=='ice');if(m){m.matrixAutoUpdate=false;world.add(m);}
  }
  const emm=em.mesh(emMat,false);if(emm){world.add(emm);emBatchMeshes[0]=emm;}
}

/* ---------- caves, journals, shafts, doors, gate, eggs, floating monoliths ---------- */
const CAVES=[];
function buildCaves(){
  const spots=[[-180,150],[240,-140],[60,-230]];
  spots.forEach((s,i)=>{
    const l=landNear(s[0],s[1],{maxS:.35,minH:8});const y=l.h;
    const b=new Batch();const a0=R()*TAU;
    // rock mound with opening
    for(let k=0;k<16;k++){const a=a0+(k/16)*TAU*.82+.25,x=l.x+Math.cos(a)*5.5,z=l.z+Math.sin(a)*5.5;b.ico(rr(2.2,3.2),1,0x6d6a64,x,y+rr(1.5,2.4),z,1,rr(.9,1.4),1);}
    for(let k=0;k<7;k++)b.ico(rr(2.5,3.8),1,0x676460,l.x+rr(-3,3),y+rr(3.8,5.2),l.z+rr(-3,3));
    const mesh=b.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));world.add(mesh);
    // dark interior
    const dark=new THREE.Mesh(new THREE.CircleGeometry(5,16),new THREE.MeshBasicMaterial({color:0x020406}));dark.rotation.x=-PI/2;dark.position.set(l.x,y+.15,l.z);world.add(dark);
    const open={x:l.x+Math.cos(a0+TAU*.91)*5.5,z:l.z+Math.sin(a0+TAU*.91)*5.5};
    CAVES.push({x:l.x,z:l.z,y,open});
    EMIT.push({pos:new V3(l.x,y+2,l.z),color:0x4a8bff,int:1.6,r:26,cave:true});
    NOTREE.push([l.x,l.z,12]);
    for(let k=0;k<16;k++){const a=a0+(k/16)*TAU*.82+.25;addCol(l.x+Math.cos(a)*5.5,l.z+Math.sin(a)*5.5,2);}
    SITE['cave'+i]={x:l.x,z:l.z,h:y};
    INTER.push({pos:new V3(open.x,y+1,open.z),r:7,auto:true,once:'cave'+i,discover:['cave'+i,'Found a hidden cave']});
  });
}
const JOURNALS=[
 ["A tattered journal","Day 3. The trees here whisper if you stand very still. I tried answering them. They answered back, in my mother's voice."],
 ["A water-stained diary","They say the blue crystals are memories. I touched one and remembered a birthday I never had. Is it still mine if I borrowed it?"],
 ["Surveyor's notebook","Measured the horizon again: 1,200 m east, 1,200 m west. North and south too. This world has edges. Somebody drew them."],
 ["A child's drawing book","A drawing of a house by the sea, a woman in a garden, and a tall figure in the clouds with the words: 'the Keeper will come'."]
];
function buildJournals(){
  const spots=[[30,140],[-120,-60],[170,40],[-60,230]];
  const b=new Batch();
  spots.forEach((s,i)=>{
    const l=landNear(s[0],s[1],{maxS:.3});const y=l.h;
    b.box(.7,.12,.5,0x6b3a22,l.x,y+.9,l.z,rr(0,3)).box(.62,.08,.44,0xe8dcc0,l.x,y+.98,l.z,rr(0,3)); // book
    b.cyl(.12,.15,.9,5,0x5a4a3a,l.x,y+.45,l.z);                                             // lectern
    INTER.push({pos:new V3(l.x,y+.9,l.z),r:3,label:()=>'Read '+JOURNALS[i][0].toLowerCase(),use:()=>{dlg(JOURNALS[i][0],[JOURNALS[i][1]]);discover('journal'+i,'Read: '+JOURNALS[i][0]);}});
    NOTREE.push([l.x,l.z,3]);
  });
  const m=b.mesh(stoneMat);world.add(m);
}
function buildShafts(){
  const spots=[{n:'shaft1',x:-560,z:170},{n:'shaft2',x:340,z:-330}];
  const bb=new Batch(),eb=new Batch();
  for(const s of spots){
    const l=landNear(s.x,s.z,{maxS:.3,minH:10});s.x=l.x;s.z=l.z;s.y=l.h;SITE[s.n]={x:l.x,z:l.z,h:l.h};
    for(let k=0;k<10;k++){const a=k/10*TAU;bb.box(2.2,1.6,1.2,0x55585f,l.x+Math.cos(a)*4.2,l.h+.6,l.z+Math.sin(a)*4.2,-a+PI/2);}
    bb.cyl(4.6,4.6,.3,16,0x2a2c33,l.x,l.h+.05,l.z);
    eb.cyl(3.2,3.2,.1,20,0x38e8ff,l.x,l.h+.28,l.z);
    NOTREE.push([l.x,l.z,10]);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,60,12,1,true),new THREE.MeshBasicMaterial({color:0x38e8ff,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    beam.position.set(l.x,l.h+30,l.z);world.add(beam);
    EMIT.push({pos:new V3(l.x,l.h+2,l.z),color:0x38e8ff,int:1.8,r:28});
    INTER.push({pos:new V3(l.x,l.h+.5,l.z),r:5,label:()=>'Descend into the shaft',use:()=>enterUnderground(s)});
    for(let k=0;k<10;k++){const a=k/10*TAU;addCol(l.x+Math.cos(a)*4.2,l.z+Math.sin(a)*4.2,.9);}
  }
  world.add(bb.mesh(stoneMat));world.add(eb.mesh(emMat,false));
}
let gateMat,gateMesh,gatePos;
function buildGate(){
  const l=landNear(FINAL.x,FINAL.z,{minH:30,maxS:.2});gatePos=new V3(l.x,l.h,l.z);SITE.gate={x:l.x,z:l.z,h:l.h};
  const b=new Batch(),eb=new Batch();
  for(let i=0;i<14;i++){const a=i/14*PI,x=l.x+Math.cos(a)*26,y=l.h+Math.sin(a)*26;b.box(3.6,6,3.6,0x2c2f3a,x,y+3,l.z,0,0,a-PI/2);eb.box(.5,5,.5,0x72a8ff,x,y+3,l.z+1.9,0,0,a-PI/2);}
  b.box(6,34,6,0x24262f,l.x-27,l.h+17,l.z).box(6,34,6,0x24262f,l.x+27,l.h+17,l.z);
  for(let i=0;i<6;i++){const a=i/6*TAU,x=l.x+Math.cos(a)*60,z=l.z+Math.sin(a)*60;pillar(b,x,z,16,1.6,0x3a3d48);eb.cyl(.2,.2,14,4,0x72a8ff,x,getH(x,z)+8,z);}
  addCol(l.x-27,l.z,3.4);addCol(l.x+27,l.z,3.4);
  world.add(b.mesh(stoneMat));world.add(eb.mesh(emMat,false));
  gateMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false,uniforms:{uTime:U.time,uOn:{value:0}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uOn;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p),a=atan(p.y,p.x);float s=sin(a*6.+r*26.-uTime*2.)*.5+.5;float f=smoothstep(.5,.2,r);vec3 c=mix(vec3(.15,.3,1.),vec3(.8,.4,1.),s);gl_FragColor=vec4(c*f*(.35+s*.65)*(.25+uOn*1.1),f*(.35+uOn*.65));}`});
  gateMesh=new THREE.Mesh(new THREE.PlaneGeometry(52,52),gateMat);gateMesh.position.set(l.x,l.h+26,l.z);world.add(gateMesh);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(3,10,1400,16,1,true),new THREE.MeshBasicMaterial({color:0x7aa8ff,transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false}));
  beam.position.set(l.x,l.h+700,l.z);world.add(beam);
  INTER.push({pos:new V3(l.x,l.h+1,l.z+3),r:16,label:()=>G.fragments.length>=GATE_NEED?'Step into the Gate':'The Gate is sealed',use:()=>tryGate()});
  NOTREE.push([l.x,l.z,80]);
}

/* ---------- floating islands ---------- */
function buildIslands(){
  const defs=[[-120,-420,250,34],[260,-320,215,30],[-250,260,280,40],[480,-120,200,26],[60,-720,300,24],[-470,-40,235,32],[-30,640,260,28]];
  const wfTex=(()=>{const c=document.createElement('canvas');c.width=32;c.height=128;const x=c.getContext('2d');for(let i=0;i<40;i++){x.fillStyle=`rgba(255,255,255,${rr(.25,.8)})`;x.fillRect(rr(0,30),rr(0,128),rr(1,3),rr(8,28));}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,3);return t;})();
  defs.forEach((d,i)=>{
    const [x,z,y,r]=d,topH=10+i%3*2;
    const g=new THREE.Group(),b=new Batch();
    b.add(new THREE.CylinderGeometry(r,r*.82,topH,18),0x4c8a35,MX(0,0,0));
    b.cyl(r*.99,r*.99,.8,18,0x5da342,0,topH/2-.3,0);
    b.cone(r*.8,r*1.5,10,0x6a5a48,0,-topH/2-r*.75,0,PI);
    for(let k=0;k<7;k++){const a=R()*TAU,dd=rr(r*.2,r*.85);b.cone(rr(1.5,2.4),rr(5,8),6,0x2c6034,Math.cos(a)*dd,topH/2+3.5,Math.sin(a)*dd);b.cyl(.25,.35,2,5,0x4a3220,Math.cos(a)*dd,topH/2+1,Math.sin(a)*dd);}
    if(i%2===0||i===6){ // temple
      for(let k=0;k<8;k++){const a=k/8*TAU;b.cyl(.7,.8,8,8,0xcfc8b6,Math.cos(a)*9,topH/2+4,Math.sin(a)*9);}
      b.box(24,.8,24,0xb8b09e,0,topH/2+8.3,0).box(14,.6,14,0xa9a290,0,topH/2+.4,0);
      b.cyl(1,1.4,3,6,0xcfc8b6,0,topH/2+2,0);
    }
    const mesh=b.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}));g.add(mesh);
    const wf=new THREE.Mesh(new THREE.PlaneGeometry(4,90),new THREE.MeshBasicMaterial({map:wfTex,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,color:0xbfe6ff}));
    wf.position.set(r*.9,-topH/2-42,0);wf.rotation.y=PI/2;g.add(wf);
    g.position.set(x,y,z);world.add(g);
    const isl={g,x,z,baseY:y,r,topH,top:y+topH/2,ph:R()*TAU,wf:wfTex,rot:0};ISL.push(isl);
    // updraft
    const gh=Math.max(getH(x-r*1.3,z),WL);const ux=x-r*1.25,uz=z;
    UPD.push({x:ux,z:uz,r:9,y0:getH(ux,uz),y1:y+topH/2+12});
    const dh=y+topH/2-getH(ux,uz);
    const col=mkPrecipPoints(380,new V3(16,dh,16),new V3(0,16,0),.45,new C3(.6,.9,1),3,true);
    col.mesh.visible=true;col.u.uOpacity.value=.8;col.u.uCenter.value.set(ux,getH(ux,uz)+dh/2,uz);col.u.uScale.value=500;col.mesh.userData.upd=true;UPD[UPD.length-1].pts=col;
    NOTREE.push([ux,uz,8]);
  });
}
function islandTop(x,z,feet){
  for(const s of ISL){
    const d=Math.hypot(x-s.g.position.x,z-s.g.position.z);
    if(d<s.r*.97&&feet>s.g.position.y+s.topH/2-1.6)return s.g.position.y+s.topH/2;
  }
  return-1e9;
}

/* ---------- NPCs ---------- */
const NPCDEF=[
 {n:'Old Tamsin',site:[50,-60],col:0x7a5a8a,lines:["You walk like someone who has forgotten the way home.","Don't be afraid of that. Everyone here arrives empty.","The blue crystals — people say they're lamps lit by the dead. Gather them. Remember something.","At night, listen for the whispers. They only hurt if you refuse to answer."]},
 {n:'Dr. Okoro',site:[-150,-130],col:0x4a7a8a,lines:["Careful by the water. This place renders reflections from memory, not physics.","I measured the horizon. Exactly 1,200 metres away in every direction. A world with edges, friend.","Whoever built this left doors that only appear at night. Look for frames of pale light.","If you ever see a gate of light — you'll know. It won't open for empty hands."]},
 {n:'Kael',site:[-420,70],col:0x8a6a4a,lines:["Cold bites hardest at night. Stay near fires. Always.","I climbed those cliffs for three days. Stamina is a promise your body can break.","There's a shaft in the rocks to the west. Something down there hums. I never went.","If the ground trembles, run. Stone guardians don't forgive trespass."]},
 {n:'Archivist Bell',site:[360,-300],col:0x5a6a9a,lines:["Another Keeper? We thought the lights were gone.","The old machines below still talk to one another. They're lonely too.","Read the terminals. They're the Architects' diaries.","The guardians walk when you steal from their halls. Walk faster."]},
 {n:'Imra of the Dunes',site:[470,200],col:0xb89050,lines:["The sand remembers every footstep. Even yours.","Past the dunes there's a telephone that rings at dusk. Nobody answers. I dare you.","Those pyramids? Memory-vaults, shaped like mountains so nobody would suspect.","In a sandstorm, crouch and wait. The desert is just clearing its throat."]},
 {n:'Marrow',site:[-30,520],col:0x4a8a8a,lines:["The sea here is bigger than the land. They made it that way on purpose.","Something huge swims out there. I wave. It never waves back. Rude.","Swim out to the islets, if you've the stamina. Rest on the rocks. Don't look down at night.","Gliding? Find the pillars of rising air near the floating isles. Jump in and hold Space."]},
 {n:'Cartographer Yuki',site:[-60,-640],col:0x9ab0c8,lines:["No map will ever help you here. I tried. The ice rewrites itself.","Watch the sky at night. The aurora is the lattice's heartbeat made visible.","North of here, the world ends. Not in cliffs. In a light.","The Gate wants thirty memories at least. Fifty, if you want the quiet ending."]},
 {n:'The Hollow One',site:[120,170],col:0x111118,night:true,lines:["...You can see me. How curious.","I am what's left when a memory is copied too many times.","Beware the Gate. It opens only to those who know who they are.","Find all fifty. Then come back to me. I will have something to show you."]}
];
function buildNPCs(){
  for(const d of NPCDEF){
    const l=landNear(d.site[0],d.site[1],{maxS:.3,minH:3.5});
    const b=new Batch(),col=d.col;
    b.cone(.75,2.1,9,col,0,1.05,0).sph(.34,8,0xe0c9b0,0,2.3,0).cone(.42,.7,8,col,0,2.45,0,-.2).cyl(.07,.09,2.6,5,0x5a4228,.7,1.3,.1);
    if(d.night){b.cone(.9,3.2,9,0x050508,0,1.6,0);b.sph(.1,5,0xffffff,-.14,2.35,.3).sph(.1,5,0xffffff,.14,2.35,.3);}
    const m=b.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));
    if(d.night){m.scale.setScalar(1.35);}
    m.position.set(l.x,l.h,l.z);world.add(m);
    const npc={d,m,pos:m.position,talked:0,base:new V3(l.x,l.h,l.z),idx:npcs.length};npcs.push(npc);
    INTER.push({pos:m.position,r:4.2,y:3,label:()=>'Speak with '+d.n,active:()=>m.visible,use:()=>{dlg(d.n,d.lines);npc.talked++;discover('npc_'+d.n,'Met '+d.n);}});
    NOTREE.push([l.x,l.z,4]);
  }
}

/* ---------- creatures ---------- */
function buildCreatures(){
  // deer
  {
    const b=new Batch();const c=0x8a6a48;
    b.sph(.55,8,c,0,1.25,0,1.7,.8,.75).cyl(.08,.07,1.1,5,c,.6,.55,.22).cyl(.08,.07,1.1,5,c,.6,.55,-.22).cyl(.08,.07,1.1,5,c,-.6,.55,.22).cyl(.08,.07,1.1,5,c,-.6,.55,-.22)
     .cyl(.12,.2,.9,6,c,1.05,1.75,0,0,0,-.5).sph(.22,6,c,1.4,2.15,0,1.4,1,.9).cyl(.025,.03,.7,4,0xd8c9a8,1.35,2.6,.12,0,0,-.3).cyl(.025,.03,.7,4,0xd8c9a8,1.35,2.6,-.12,0,0,-.3);
    const geo=b.geometry(),mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
    for(let i=0;i<7;i++){const l=landNear(rr(-350,350),rr(-300,300),{maxS:.3,minH:6});if(regionAt(l.x,l.z,0)!=='Whispering Forest')continue;
      const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.position.set(l.x,l.h,l.z);m.scale.setScalar(rr(.9,1.15));world.add(m);
      creatures.push({m,kind:'deer',home:new V3(l.x,0,l.z),tx:l.x,tz:l.z,wait:rr(0,4),sp:0,yaw:R()*TAU,flee:0});}
  }
  // rabbits
  {
    const b=new Batch();const c=0xb8a898;
    b.sph(.22,7,c,0,.25,0,1.3,1,.9).sph(.13,6,c,.28,.38,0).cyl(.03,.04,.3,4,c,.3,.62,.05).cyl(.03,.04,.3,4,c,.3,.62,-.05).sph(.07,5,0xffffff,-.28,.25,0);
    const geo=b.geometry(),mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
    for(let i=0;i<14;i++){const l=landNear(rr(-400,400),rr(-300,300),{maxS:.3,minH:6});const r=regionAt(l.x,l.z,0);if(r!=='Whispering Forest'&&r!=='Crystal Lake')continue;
      const m=new THREE.Mesh(geo,mat);m.position.set(l.x,l.h,l.z);m.scale.setScalar(1.6);world.add(m);
      creatures.push({m,kind:'rabbit',home:new V3(l.x,0,l.z),tx:l.x,tz:l.z,wait:rr(0,3),sp:0,yaw:R()*TAU,flee:0,hop:R()*5});}
  }
  // spirit stags (night only, forest)
  {
    const b=new Batch();const c=0xbfe8ff;
    b.sph(.6,8,c,0,1.4,0,1.8,.85,.8).cyl(.09,.07,1.3,5,c,.65,.6,.25).cyl(.09,.07,1.3,5,c,.65,.6,-.25).cyl(.09,.07,1.3,5,c,-.65,.6,.25).cyl(.09,.07,1.3,5,c,-.65,.6,-.25)
     .cyl(.14,.22,1,6,c,1.15,1.95,0,0,0,-.5).sph(.25,6,c,1.55,2.4,0,1.4,1,.9);
    for(let k=0;k<3;k++)b.cyl(.03,.04,.9,4,c,1.5-k*.1,2.9+k*.12,.15,0,0,-.4).cyl(.03,.04,.9,4,c,1.5-k*.1,2.9+k*.12,-.15,0,0,-.4);
    const m=new THREE.Mesh(b.geometry(),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
    const l=landNear(-100,120,{maxS:.3,minH:6});m.position.set(l.x,l.h,l.z);m.scale.setScalar(1.2);m.visible=false;world.add(m);
    creatures.push({m,kind:'spirit',night:true,home:new V3(l.x,0,l.z),tx:l.x,tz:l.z,wait:2,sp:0,yaw:0,flee:0});
  }
  // birds & bats (instanced, GPU flap)
  function flyMesh(color,n,wingSpan,body){
    const pos=[],nor=[];const tri=(a,b,c)=>{pos.push(...a,...b,...c);nor.push(0,1,0,0,1,0,0,1,0);};
    tri([.5*body,0,0],[-.4*body,.12*body,.22*body],[-.4*body,.12*body,-.22*body]);
    tri([.1,0,.05],[-.3,0,wingSpan],[-.55,0,.1]);tri([.1,0,-.05],[-.55,0,-.1],[-.3,0,-wingSpan]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    const ph=new Float32Array(n);for(let i=0;i<n;i++)ph[i]=R()*TAU;g.setAttribute('aPh',new THREE.InstancedBufferAttribute(ph,1));
    const mat=new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide});
    mat.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;sh.vertexShader='uniform float uTime;attribute float aPh;\n'+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position);transformed.y+=sin(uTime*9.+aPh)*abs(position.z)*.9;');};
    const im=new THREE.InstancedMesh(g,mat,n);im.frustumCulled=false;im.visible=false;world.add(im);return im;
  }
  birdsM=flyMesh(0x2a3550,46,1.1,1);batsM=flyMesh(0x120d1a,34,.8,.8);
  const mk=(n,arr,minAlt)=>{for(let i=0;i<n;i++){const cx=rr(-700,700),cz=rr(-700,700);arr.push({cx,cz,r:rr(30,120),a:R()*TAU,sp:rr(.12,.35)*(R()<.5?-1:1),alt:rr(minAlt,minAlt+35),ph:R()*TAU});}};
  mk(46,birdData,26);mk(34,batData,12);
  // whales in the ocean
  for(let i=0;i<3;i++){
    const b=new Batch();const c=0x2c3e52;
    b.sph(3,10,c,0,0,0,3.4,1,1.1).cone(.8,5,6,c,-10.5,0,0,0,0,PI/2).box(.4,.2,6,c,-12.5,0,0,0).box(.2,.1,3,c,2,-.8,2.6,0,0,.5).box(.2,.1,3,c,2,-.8,-2.6,0,0,-.5);
    const m=new THREE.Mesh(b.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}));m.position.set(rr(-500,500),WL-1.2,rr(640,930));m.scale.setScalar(rr(1,1.6));world.add(m);
    whales.push({m,a:R()*TAU,cx:m.position.x,cz:m.position.z,r:rr(70,200),sp:rr(.04,.08),ph:R()*TAU});
  }
  // sky whale
  {
    const b=new Batch();const c=0x6a86b8;
    b.sph(10,12,c,0,0,0,3.4,1,1).cone(2.5,16,6,c,-36,0,0,0,0,PI/2).box(1.2,.4,18,c,-42,0,0,0).box(.4,.2,10,c,4,-3,10,0,0,.5).box(.4,.2,10,c,4,-3,-10,0,0,-.5);
    for(let i=0;i<12;i++)b.sph(.8,5,0xe6f6ff,rr(-20,22),rr(-5,-9),rr(-6,6));
    skyWhale=new THREE.Mesh(b.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,emissive:0x1a2a44,emissiveIntensity:.5}));
    skyWhale.position.set(0,300,0);world.add(skyWhale);
  }
}

/* ---------- guardians & Warden ---------- */
function golemGeo(){
  const b=new Batch(),c=0x6f7468;
  b.box(2.4,2.8,1.6,c,0,3,0).box(1.3,1.2,1.3,c,0,5.2,0).box(.9,2.8,.9,c,-1.9,3.2,0).box(.9,2.8,.9,c,1.9,3.2,0).box(1,2.2,1,c,-.7,1,0).box(1,2.2,1,c,.7,1,0);
  b.box(.3,.2,.1,0xff5533,-.3,5.3,.7).box(.3,.2,.1,0xff5533,.3,5.3,.7);
  b.ico(.5,0,0x5a7a50,-.9,4.5,.3,1,.6,1).ico(.4,0,0x5a7a50,1.1,3.9,.2,1,.5,1);
  return b.geometry();
}
function buildGuardians(){
  const geo=golemGeo(),mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
  const lc=SITE.lost;
  const spots=[[lc.x-30,lc.z+20],[lc.x+40,lc.z-30],[lc.x+5,lc.z-60],[SITE.circle.x+30,SITE.circle.z+20]];
  spots.forEach((s,i)=>{
    const l=landNear(s[0],s[1],{maxS:.3,minH:5});
    const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.position.set(l.x,l.h,l.z);m.scale.setScalar(i===3?.9:1);world.add(m);
    guardians.push({m,home:new V3(l.x,l.h,l.z),awake:0,cd:0,boss:false,sp:4.6,yaw:R()*TAU});
  });
  // The Warden (boss) near the Final Gate
  const g=SITE.gate;const l=landNear(g.x+20,g.z+50,{maxS:.3,minH:20});
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,emissive:0x330a05,emissiveIntensity:.8}));m.scale.setScalar(3);m.castShadow=true;m.position.set(l.x,l.h,l.z);world.add(m);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),new THREE.MeshBasicMaterial({color:0xff3322,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));ring.rotation.x=-PI/2;ring.visible=false;world.add(ring);
  warden={m,home:new V3(l.x,l.h,l.z),awake:0,cd:0,boss:true,sp:6,yaw:0,ring,slam:0,slamPos:new V3()};guardians.push(warden);
}

/* ---------- doors, floating monoliths, eggs ---------- */
function buildMystery(){
  // invisible doors (night frames)
  const da=landNear(-200,100,{maxS:.2}),db=landNear(560,-130,{maxS:.2,minH:6});
  const dm=new THREE.MeshBasicMaterial({color:0x9ab8ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  for(const [d,o] of [[da,db],[db,da]]){
    const b=new Batch();b.box(.3,5.4,.3,0xffffff,-1.6,2.7,0).box(.3,5.4,.3,0xffffff,1.6,2.7,0).box(3.5,.3,.3,0xffffff,0,5.4,0);
    const m=new THREE.Mesh(b.geometry(),dm);m.position.set(d.x,d.h,d.z);m.rotation.y=R()*TAU;world.add(m);
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(3,5.2),new THREE.MeshBasicMaterial({color:0x9ab8ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));plane.position.y=2.7;m.add(plane);
    doors.push({m,plane,x:d.x,z:d.z,to:o,cd:0});
    NOTREE.push([d.x,d.z,5]);
  }
  if(doors.length>=2){doors[0].to=doors[1];doors[1].to=doors[0];}
  // floating monoliths
  const mpos=[[150,220],[520,160],[-120,800]];
  mpos.forEach((p,i)=>{
    const l=landNear(p[0],p[1],{maxS:.4,minH:3});
    const b=new Batch();b.box(3,13,1.4,0x14151c,0,0,0);
    const m=new THREE.Mesh(b.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.7}));
    m.position.set(l.x,l.h+14,l.z);world.add(m);
    const halo=new THREE.Mesh(new THREE.TorusGeometry(5,.05,6,40),new THREE.MeshBasicMaterial({color:0x7aa8ff,toneMapped:false,transparent:true,opacity:.6}));halo.position.copy(m.position);halo.rotation.x=PI/2;world.add(halo);
    mono.push({x:l.x,z:l.z,float:m,halo,idx:i});
    INTER.push({pos:m.position,r:9,y:20,auto:true,once:'floatmono'+i,discover:['floatmono'+i,'Found a floating monolith'],fx:()=>glitch(1.4,'WHO ARE YOU')});
  });
  // easter eggs
  // duck on the lake
  {
    const b=new Batch();b.sph(.3,8,0xffd23a,0,.2,0,1.2,.9,.9).sph(.18,7,0xffd23a,.3,.5,0).cone(.08,.2,5,0xff8a1a,.5,.5,0,0,0,-PI/2);
    const m=new THREE.Mesh(b.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5}));m.position.set(LAKE.x+25,WL+.1,LAKE.z-10);world.add(m);
    EGG.duck=m;INTER.push({pos:m.position,r:4,label:()=>'Pick up the rubber duck',active:()=>!G.eggs.has('duck'),use:()=>{G.eggs.add('duck');m.visible=false;sfxQuack();dlg('Rubber duck',['Squeak.','Some things survive any apocalypse.']);discover('egg_duck','Found a very important duck');}});
  }
  // cake on island
  {
    const isl=ISL[4];const b=new Batch();b.cyl(.6,.6,.35,12,0xf5e0c0,0,.2,0).cyl(.58,.58,.15,12,0xff7aa8,0,.45,0).sph(.08,5,0xff3355,0,.58,0);
    const m=new THREE.Mesh(b.geometry(),new THREE.MeshStandardMaterial({vertexColors:true}));m.position.set(isl.x+4,isl.top,isl.z-3);isl.g.add(m);m.position.set(4,isl.topH/2,-3);
    INTER.push({get pos(){return isl.g.localToWorld(new V3(4,isl.topH/2+.3,-3));},r:4,y:4,label:()=>'Eat the cake',active:()=>!G.eggs.has('cake'),use:()=>{G.eggs.add('cake');m.visible=false;dlg('A small cake',['The cake is a lie.','...It was delicious, though.']);discover('egg_cake','Found a suspicious cake');}});
  }
  // phone booth in the desert
  {
    const l=landNear(560,250,{maxS:.2,minH:6});const b=new Batch(),c=0xc02a22;
    b.box(1.4,.2,1.4,c,0,.1,0).box(.1,2.6,1.4,c,.7,1.3,0).box(.1,2.6,1.4,c,-.7,1.3,0).box(1.4,2.6,.1,c,0,1.3,-.7).box(1.5,.2,1.5,c,0,2.7,0).box(.3,.4,.1,0x222222,0,1.5,-.6);
    const m=new THREE.Mesh(b.geometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));m.position.set(l.x,l.h,l.z);world.add(m);
    SITE.phone=l;EGG.phone=m;addCol(l.x,l.z,1.1);NOTREE.push([l.x,l.z,4]);
    INTER.push({pos:new V3(l.x,l.h+1.3,l.z),r:3.2,label:()=>'Answer the telephone',active:()=>!G.eggs.has('phone'),use:()=>{G.eggs.add('phone');dlg('The telephone',['*click*  "...Hello? Ren? Is that you?"','"It\'s me. I just wanted to hear your voice one more time."','*the line goes quiet*']);discover('egg_phone','Answered the desert telephone');}});
  }
}
const EGG={};
