/* ---------- extras: sky rings + guiding wisp ---------- */
const RINGS=[];let wisp=null,ringHud=null,wispTrail=[];
function buildExtras(){
  const gm=new THREE.TorusGeometry(3.4,.22,8,28);
  const n=ISL.length;
  ISL.forEach((is,k)=>{
    for(let j=0;j<2;j++){
      const a=k*1.7+j*PI,rr=is.r*(j?.55:.25);
      const x=is.x+Math.cos(a)*rr,z=is.z+Math.sin(a)*rr,y=is.top+(j?17:9);
      const m=new THREE.Mesh(gm,new THREE.MeshBasicMaterial({color:j?0xffd36b:0x7fe9ff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
      m.position.set(x,y,z);m.rotation.y=a;scene.add(m);RINGS.push({m,x,y,z,got:false,ph:Math.random()*6});
    }
  });
  // wisp
  const g=new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:0xcff6ff,fog:false})));
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x8fe3ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9,fog:false}));sp.scale.set(1.8,1.8,1);g.add(sp);
  g.position.set(SP.x,SP.h+2,SP.z);scene.add(g);wisp={g,sp,p:new THREE.Vector3(SP.x,SP.h+2,SP.z),a:0};
  ringHud=document.createElement('div');ringHud.id='ringHud';document.body.appendChild(ringHud);
  G.rings=0;
}
function softTex(){if(softTex.t)return softTex.t;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return softTex.t=new THREE.CanvasTexture(c);}
function updateExtras(dt,t){
  if(!wisp)return;
  const px=P.pos.x,py=P.pos.y,pz=P.pos.z,ug=P.underground;
  // rings
  let nearest=1e9;
  for(const r of RINGS){
    r.m.visible=!ug&&!r.got;if(!r.m.visible)continue;
    const dx=r.x-px,dy=r.y-(py+1),dz=r.z-pz,d2=dx*dx+dy*dy+dz*dz;
    r.m.rotation.z+=dt*.8;const s=1+Math.sin(t*2+r.ph)*.06;r.m.scale.setScalar(s);
    if(d2<nearest)nearest=d2;
    if(d2<20){r.got=true;r.m.visible=false;G.rings++;P.st=Math.min(100,P.st+30);sfxChime();toast('◈ Sky ring  '+G.rings+' / '+RINGS.length);
      if(G.rings===RINGS.length){P.skyBoost=true;discover('skyrings','Skyrunner — every ring caught');toast('Skyrunner! Your glide is faster now','disc');}
      else if(G.rings===1)discover('ring1','Found a ring of light in the sky');}
  }
  if(ringHud){const near=!ug&&nearest<150*150&&G.rings<RINGS.length;ringHud.textContent=near?'◈ Sky rings '+G.rings+'/'+RINGS.length:'';ringHud.className=near&&G.state==='play'?'show':'';}
  // wisp: hover near player; drift toward nearest uncollected memory when one is within reach
  let tgt=null,best=250*250;
  if(G.state==='play'){for(const f of FRAG){if(f.got||f.ug!==ug)continue;const dx=f.x-px,dz=f.z-pz,d=dx*dx+dz*dz;if(d<best){best=d;tgt=f;}}}
  wisp.a+=dt*1.6;
  let gx,gy,gz;
  if(tgt&&best>14*14){const dx=tgt.x-px,dz=tgt.z-pz,l=Math.hypot(dx,dz)||1;const k=Math.min(7,l*.5);gx=px+dx/l*k;gz=pz+dz/l*k;gy=py+2.3+Math.sin(wisp.a)*.4;}
  else{gx=px+Math.cos(wisp.a*.7)*1.8;gz=pz+Math.sin(wisp.a*.7)*1.8;gy=py+2.2+Math.sin(wisp.a*1.3)*.35;}
  const k=1-Math.exp(-dt*2.6);wisp.p.x+=(gx-wisp.p.x)*k;wisp.p.y+=(gy-wisp.p.y)*k;wisp.p.z+=(gz-wisp.p.z)*k;
  wisp.g.position.copy(wisp.p);
  wisp.g.visible=!freecam.on&&(G.state==='play'||G.state==='dialog')&&!P.fp;
  wisp.sp.material.opacity=.7+Math.sin(t*5)*.2+(tgt&&best>14*14?.2:0);
  wisp.sp.material.color.setHex(tgt&&best>14*14?0xffe9a0:0x8fe3ff);
}
