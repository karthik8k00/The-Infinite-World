/* =====================================================================
   STATE, UI HELPERS, STORY: fragments, underground city, gate, endings
   ===================================================================== */
const G={state:'title',dayTime:.3,region:'Whispering Forest',weather:'clear',meteorT:60,meteorN:0,meteorShower:0,auroraBoost:1,safe:false,
  fragments:[],eggs:new Set(),disc:new Set(),time:0,ending:null,glitchT:25,paused:false,visited:new Set(),skips:[],noHud:false,deaths:0,doom:0};
const P={pos:new V3(),vel:new V3(),yaw:0,pitch:0,hp:100,st:100,onGround:true,crouch:false,sprint:false,swim:false,glide:false,climb:false,underground:false,
  fp:false,camBlend:0,camDist:4.6,camD:4.6,bodyYaw:0,landT:0,kick:0,djT:0,interT:0,tY:0,oxy:100,fallY:0,cold:0,lastHurt:-9,bob:0,stepT:0,surf:'grass',checkpoint:new V3(),eye:1.7,speed:0,ugReturn:null,hunger:0,inWater:false,dive:false};
const GATE_NEED=30;
const Q={level:3,auto:true,shadow:true,grass:true,grassR:46,treeD:430,shadowD:170,pr:1,fx:true};
const wait=ms=>new Promise(r=>{const t=setTimeout(r,ms);G.skips.push(()=>{clearTimeout(t);r();});});
function skipWait(){const a=G.skips;G.skips=[];a.forEach(f=>f());}
const el=id=>document.getElementById(id);

/* ---------- UI helpers ---------- */
let toastT=0,subT=0;
function toast(msg,kind=''){const t=el('toast');t.textContent=msg;t.className='show '+kind;clearTimeout(toastT);toastT=setTimeout(()=>t.className='',3600);}
function subtitle(text,dur=6500){const s=el('sub');s.textContent=text;s.className='show';clearTimeout(subT);subT=setTimeout(()=>s.className='',dur);}
function discover(id,label){if(G.disc.has(id))return;G.disc.add(id);toast('◈ DISCOVERY — '+label,'disc');sfxUI(1);updateJournalBadge();}
function glitch(dur=.6,text){const g=el('glitch');g.className='on';if(text){g.dataset.t=text;g.classList.add('txt');}sfxGlitch();setTimeout(()=>g.className='',dur*1000);}
let dlgState=null;
function dlg(name,lines){
  if(G.state==='dialog')return;
  dlgState={name,lines,i:0,prev:G.state};G.state='dialog';document.exitPointerLock&&document.exitPointerLock();
  el('dlg').classList.add('show');renderDlg();
}
function renderDlg(){const d=dlgState;el('dlgName').textContent=d.name;el('dlgText').textContent=d.lines[d.i];el('dlgHint').textContent=d.i<d.lines.length-1?'E / Click — continue':'E / Click — close';sfxUI();}
function dlgNext(){if(!dlgState)return;dlgState.i++;if(dlgState.i>=dlgState.lines.length){el('dlg').classList.remove('show');G.state=dlgState.prev==='dialog'?'play':dlgState.prev;dlgState=null;lockPointer();}else renderDlg();}
function lockPointer(){if(G.state==='play'&&!G.paused&&!freecam.on||freecam.on)try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function hurt(n,src){
  if(G.safe||G.state!=='play'||P.hp<=0)return;P.hp=Math.max(0,P.hp-n);P.lastHurt=G.time;sfxHurt();
  const h=el('hurt');h.style.opacity=clamp(n/30+.25,.25,.85);setTimeout(()=>h.style.opacity=0,220);
  if(P.hp<=0)die(src);
}
async function die(src){
  G.state='dead';G.deaths++;const d=el('death');d.classList.add('show');el('deathMsg').textContent=({fall:'You fell too far.',drown:'The water took your breath.',cold:'The cold took you.',lightning:'The sky struck you down.',guardian:'The guardian crushed you.',heat:'The sun was too much.'})[src]||'You faded.';
  await wait(3200);
  P.hp=100;P.st=100;P.oxy=100;P.cold=0;P.vel.set(0,0,0);P.swim=false;P.glide=false;P.climb=false;
  if(P.underground){P.pos.set(118,UG_Y,0);}else P.pos.copy(P.checkpoint);
  P.pos.y=Math.max(P.pos.y,P.underground?UG_Y:getH(P.pos.x,P.pos.z));
  d.classList.remove('show');G.state='play';lockPointer();
}
function updateJournalBadge(){el('jbadge').textContent=G.fragments.length+'/50';}

/* ---------- 50 memory fragments ---------- */
const FR=[
['Whispering Forest','First Light','voice','You were not born here. You were written here, line by line, and you wrote yourself first.'],
['Whispering Forest','The Birthday','flash','A cake with six candles. A woman laughing. You have never had a mother, yet you remember her hands.'],
['Whispering Forest','Seed Vault','info','LATTICE LOG 001 — Seeded 4,812 trees. Wind model approved. Birdsong set to "comforting".'],
['Whispering Forest','Whisper','voice','Do not be afraid of the forest. I built it quiet so you would hear yourself think.'],
['Whispering Forest','Waking Cost','info','Memory purge is irreversible without the Gate. The Keeper accepts the risk. — R.'],
['Forgotten Mountains','The Climb','flash','Rope, ice, a friend\'s breath fogging beside yours. He fell, or you let him. You can\'t tell which.'],
['Forgotten Mountains','Cold Math','info','LOG 112 — Population of the Lattice: 41,903 minds. Real-world power budget: eleven years.'],
['Forgotten Mountains','Echo Peak','voice','Shout all you like. The mountains only repeat what the Architects already decided.'],
['Forgotten Mountains','Fault Line','info','DEV NOTE — Terrain noise repeats beyond 1,200 m. Edge reflection patched with fog and mountains.'],
['Forgotten Mountains','Avalanche','flash','A white roar. A hand in yours that is suddenly not. You wake every night to that exact second.'],
['Crystal Lake','Still Water','voice','The lake renders what you expect to see. Look long enough and it shows what you fear.'],
['Crystal Lake','Reflection','flash','Your reflection blinks a heartbeat late. It has begun to want things.'],
['Crystal Lake','Drowned Server','info','LOG 204 — Coolant lake fully simulated. Real cooling failed in year 3. Residents were not told.'],
['Crystal Lake','Lullaby','voice','Sleep, little keeper, the world is wide. Somebody always leaves a light on.'],
['Crystal Lake','The Ferry','flash','A boat crossing at dusk. You carried someone across and forgot to ask where they were going.'],
['Floating Islands','Above','voice','I made islands that float because I wanted one place where nothing was anchored to grief.'],
['Floating Islands','Updraft','info','LOG 233 — Lift columns added for glider traversal. Residents requested "a way out of the ground".'],
['Floating Islands','Temple of Air','flash','Marble steps, a wedding, wind in a veil. You said yes to something you can no longer name.'],
['Floating Islands','Cloud Whale','voice','Even the whale is a message. It sings the exit coordinates. Nobody has listened closely.'],
['Floating Islands','Fall','info','DESIGN DOC p.1 — Fall damage is intentional. Residents who never get hurt never choose.'],
['Ancient Desert Kingdom','Hourglass','voice','Sand is only time that learned to forget. I gave it a kingdom so it would have something to bury.'],
['Ancient Desert Kingdom','Pharaoh Protocol','info','LOG 301 — Vault-pyramids store 1,000 minds each, compressed. Do not open during sandstorms.'],
['Ancient Desert Kingdom','The Caravan','flash','Camels, bells, a stranger who shared water. You never saw their face again. You cried anyway.'],
['Ancient Desert Kingdom','Ring Ring','voice','I left a telephone in the dunes. If you ever answer, say my name — the old one, not the one I gave you.'],
['Ancient Desert Kingdom','Mirage','info','QA NOTE — Heat shimmer is cosmetic. The thirst, however, is real. Remember to drink.'],
['Frozen Wasteland','Last Snow','flash','The last real snowfall, on a street you used to walk. You caught a flake on your tongue. It was ash.'],
['Frozen Wasteland','Aurora Engine','info','LOG 340 — The aurora is the visible heartbeat of the lattice clock. Brighter means closer to the Gate.'],
['Frozen Wasteland','Frozen Lullaby','voice','Stay warm. The cold only wins when you decide that stopping is the same as resting.'],
['Frozen Wasteland','Expedition','info','Team 7 reached the northern edge. Report: "a light that knows our names". Contact lost.'],
['Frozen Wasteland','The Warden\'s Oath','voice','I set a guardian at the Gate. He does not hate you. He simply will not let you leave unfinished.'],
['Underground City','Roots of the World','info','LOG 401 — Core cluster located beneath the forest. Redundancy: none. We chose speed over safety.'],
['Underground City','The Engineers','flash','Rows of bunks, faces lit blue. You tucked each of them in before you threw the switch.'],
['Underground City','Machine Prayer','voice','We are the ones who keep the lights on. We have never been thanked. We are not asking now.'],
['Underground City','Backup','info','LOG 417 — A recovery copy of the Keeper was saved at 03:14. It was not told it was a copy.'],
['Underground City','The Vote','flash','Hands raised in a cold room. Thirty-one to stay, twelve to leave. You abstained and called it fairness.'],
['Lost Civilization','Founders','flash','A city that thought it was new. A banner, a speech, a promise that no one would ever need to wake up.'],
['Lost Civilization','Spire Records','info','LOG 502 — Civilization seeds give residents a history. They never asked where it came from.'],
['Lost Civilization','The Archivist','voice','Every ruin here was built old on purpose. I thought memories would feel safer weathered.'],
['Lost Civilization','Glass Streets','flash','You walked streets that reflected a sky that wasn\'t there. A child pointed up and said "fake". You said "quiet".'],
['Lost Civilization','Last Broadcast','info','TRANSMISSION — "If you can hear this, the Gate is real. Bring what you remember. — R."'],
['Ocean Realm','Salt','voice','The ocean is bigger than the land. I wanted one thing that made you feel small and safe at once.'],
['Ocean Realm','Wreck','flash','A ship you built in a bottle as a child. It floats here, full size, with your name on the hull.'],
['Ocean Realm','Deep Signal','info','LOG 610 — Pressure model is optional. Divers report "singing". It is the cooling pumps.'],
['Ocean Realm','Whale Song','voice','Listen: three notes, then silence. It is saying "come home". It has said it for years.'],
['Ocean Realm','Drift','flash','You floated for hours once, eyes shut, deciding whether to swim back. You swam back. Barely.'],
['Final Zone','Threshold','voice','You are almost there. Nobody has ever arrived here empty. You are not empty.'],
['Final Zone','The Choice','info','LOG 999 — Four exits. Escape. Control. Destroy. Remain. The Keeper must choose alone.'],
['Final Zone','Ren','flash','Your name was Ren. You loved bad coffee and good rain. You built all this to survive losing everyone.'],
['Final Zone','Sorry','voice','I am sorry I made you forget. I could not bear to choose while remembering.'],
['Final Zone','Whole','info','LOG 1000 — Fragments reassembled. The Keeper is whole. The Gate recognizes you. Choose.']
];
const REGCOL={'Whispering Forest':0x6bff9c,'Forgotten Mountains':0xbfc8ff,'Crystal Lake':0x38e8ff,'Floating Islands':0xfff2a0,'Ancient Desert Kingdom':0xffc15a,'Frozen Wasteland':0xcdf4ff,'Underground City':0xff62d8,'Lost Civilization':0xa68bff,'Ocean Realm':0x4fb0ff,'Final Zone':0xffffff};
const FRPOS={
 'Whispering Forest':[[60,130],[-110,40],[170,-60],[-30,-170],[230,150]],
 'Forgotten Mountains':[[-520,-60],[-640,220],[-450,330],[-720,-280],[-580,40]],
 'Crystal Lake':[[-150,-300],[-105,-345],[-205,-255],[-140,-375],[-215,-335]],
 'Ancient Desert Kingdom':[[500,0],[660,110],[800,-210],[610,310],[760,-40]],
 'Frozen Wasteland':[[0,-600],[210,-760],[-260,-900],[360,-690],[-140,-540]],
 'Lost Civilization':[[430,-360],[360,-440],[470,-440],[380,-340],[420,-475]],
 'Final Zone':[[-60,-960],[60,-960],[-40,-1045],[40,-1045],[0,-925]]
};
const FRAG=[];let fragMesh,fragN=0;
function buildFragments(){
  const geo=new THREE.OctahedronGeometry(.5,0);geo.scale(.7,1.2,.7);
  fragMesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({toneMapped:false,transparent:true,opacity:.92}),50);fragMesh.frustumCulled=false;
  const halo=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({toneMapped:false,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false}),50);halo.frustumCulled=false;
  const cnt={};
  for(let i=0;i<50;i++){
    const reg=FR[i][0],k=cnt[reg]=(cnt[reg]||0),n=cnt[reg]++;let x,y,z,ug=false;
    if(reg==='Floating Islands'){const s=ISL[n];const a=n*1.7;x=s.x+Math.cos(a)*s.r*.35;z=s.z+Math.sin(a)*s.r*.35;y=s.top+1.5;}
    else if(reg==='Ocean Realm'){const s=ISLETS[n];const l=landNear(s[0],s[1],{minH:2.4,maxS:1});x=l.x;z=l.z;y=l.h+1.6;}
    else if(reg==='Underground City'){const a=n/5*TAU+.4,d=62+n*13;x=Math.cos(a)*d;z=Math.sin(a)*d;y=UG_Y+1.5;ug=true;}
    else{const p=FRPOS[reg][n];const l=landNear(p[0],p[1],{minH:reg==='Forgotten Mountains'?14:3.2,maxS:reg==='Forgotten Mountains'?.9:.5});x=l.x;z=l.z;y=l.h+1.5;}
    const col=C(REGCOL[reg]);fragMesh.setColorAt(i,col);halo.setColorAt(i,col);
    FRAG.push({i,x,y,z,ug,got:false,reg,ph:R()*TAU,e:null});
    const e={pos:new V3(x,y,z),color:REGCOL[reg],int:1.5,r:24,ug,frag:true};EMIT.push(e);FRAG[i].e=e;
  }
  fragMesh.instanceColor.needsUpdate=true;halo.instanceColor.needsUpdate=true;world.add(fragMesh);world.add(halo);fragMesh.userData.halo=halo;
  ugGroupFrag=new THREE.Group();
}
let ugGroupFrag;
const _fm=new THREE.Matrix4();
function updateFragments(dt,t){
  const px=P.pos.x,pz=P.pos.z,halo=fragMesh.userData.halo;let near=1e9;
  for(const f of FRAG){
    const vis=f.ug===P.underground;
    if(f.got||!vis){_fm.makeScale(0,0,0);fragMesh.setMatrixAt(f.i,_fm);halo.setMatrixAt(f.i,_fm);continue;}
    const dx=f.x-px,dz=f.z-pz,d2=dx*dx+dz*dz;
    if(d2>360000){_fm.makeScale(0,0,0);fragMesh.setMatrixAt(f.i,_fm);halo.setMatrixAt(f.i,_fm);continue;}
    const bob=Math.sin(t*1.6+f.ph)*.3;
    _fm.compose(_p.set(f.x,f.y+bob,f.z),_q.setFromEuler(_e.set(0,t*.9+f.ph,0)),_s.set(1.4,1.4,1.4));fragMesh.setMatrixAt(f.i,_fm);
    _fm.compose(_p,_q.identity(),_s.set(2.6,2.6,2.6));halo.setMatrixAt(f.i,_fm);
    const dy=f.y-P.pos.y;
    if(d2<12&&Math.abs(dy)<5)collectFragment(f);
    near=Math.min(near,Math.sqrt(d2));
  }
  fragMesh.instanceMatrix.needsUpdate=true;halo.instanceMatrix.needsUpdate=true;
  G.nearFrag=near;
}
function collectFragment(f){
  if(f.got)return;f.got=true;f.e.int=0;G.fragments.push(f.i);const d=FR[f.i];
  sfxChime();updateJournalBadge();discover('frag'+f.i,'Memory recovered: '+d[1]);
  showMemory(f.i);
  if(f.reg==='Final Zone'&&warden){warden.hp=Math.max(0,(warden.hp??5)-1);}
  const n=G.fragments.length;
  if(n===6)setTimeout(()=>toast('NEW ABILITY — DASH  [Q]','disc'),2500);if(n===14)setTimeout(()=>toast('NEW ABILITY — DOUBLE JUMP  [Space in air]','disc'),2500);if(n===22)setTimeout(()=>toast('NEW ABILITY — MEMORY PULSE  [R]','disc'),2500);
  if([10,25,40,50].includes(n))setTimeout(()=>milestone(n),4500);
  if(n===GATE_NEED)setTimeout(()=>{toast('Something in the far north has awakened…','disc');gateMat.uniforms.uOn.value=1;sfxGate();},9000);
}
function showMemory(i){
  const d=FR[i],kind=d[2],m=el('mem');
  m.className='show '+kind;el('memKind').textContent=kind==='voice'?'A VOICE REMEMBERED':kind==='flash'?'FLASHBACK':'RECOVERED RECORD';
  el('memTitle').textContent=d[1];el('memText').textContent=d[3];
  if(kind==='voice'){speak(d[3]);sfxWhisper();}
  if(kind==='flash'){el('flashfx').className='on';setTimeout(()=>el('flashfx').className='',7000);}
  setTimeout(()=>{if(el('memTitle').textContent===d[1])m.className='';},8500);
}
/* ---------- cinematic text ---------- */
async function lines(arr,per=3800,cls=''){
  const t=el('cineText');
  for(const l of arr){t.textContent=l;t.className='show '+cls;await wait(per);t.className='';await wait(900);}
}
async function milestone(n){
  if(G.state!=='play')return;
  const S={
    10:['Ten memories.','The world is not as old as it looks.','The sky has seams.'],
    25:['Twenty-five memories.','You remember a keyboard. A screen. A deadline.','You are not exploring this world. You are auditing it.'],
    40:['Forty memories.','The voice you have been hearing is your own.','Someone loved this place enough to build it. Someone is afraid to leave it.'],
    50:['Fifty memories. Nothing is missing.','You know who you are.','The Gate is waiting. It always was.']
  }[n];
  const prev=G.state;G.state='cine';el('cine').classList.add('on');setMusic('intro');glitch(.8);
  await lines(S,3400);
  el('cine').classList.remove('on');G.state='play';setMusic('world');lockPointer();
}
/* ---------- extra mystery: radios, impossible structures ---------- */
function buildMystery2(){
  const radios=[[240,-60,"…the end is north… north… past the ice… keep the light on your back…"],[-380,-200,"…this is Team Seven. If anyone is listening: the sky is a ceiling. Repeat: the sky is a ceiling…"],[420,500,"…the sea is not water. The sea is… 1,200 metres… the same in every direction…"],[-200,-760,"…Ren, if you hear this… we forgave you a long time ago… please come home…"]];
  const b=new Batch(),e=new Batch();
  radios.forEach((r,i)=>{
    const l=landNear(r[0],r[1],{maxS:.25,minH:3.5});
    b.box(.9,.5,.5,0x35383f,l.x,l.h+.3,l.z).cyl(.04,.04,4.5,4,0x777,l.x+.3,l.h+2.5,l.z);e.box(.12,.12,.12,0xff3030,l.x+.3,l.h+4.8,l.z);
    NOTREE.push([l.x,l.z,4]);
    INTER.push({pos:new V3(l.x,l.h+.6,l.z),r:9,auto:true,once:'radio'+i,discover:['radio'+i,'Intercepted a radio signal'],fx:()=>{sfxRadio();subtitle(r[2],9000);}});
    EMIT.push({pos:new V3(l.x,l.h+4.8,l.z),color:0xff3030,int:.7,r:14});
  });
  // impossible: infinite staircase to nowhere + inverted house
  const sp=landNear(150,330,{maxS:.2});
  for(let i=0;i<46;i++){const a=i*.42,h=i*1.1,x=sp.x+Math.cos(a)*5,z=sp.z+Math.sin(a)*5;b.box(3,.35,1.6,0x6a6e78,x,sp.h+h,z,-a);}
  b.cyl(.15,.15,52,5,0x6a6e78,sp.x,sp.h+26,sp.z);
  NOTREE.push([sp.x,sp.z,8]);
  const ih=landNear(-260,-440,{maxS:.3});const hy=ih.h+38;
  b.box(9,6,9,0x8a6b4a,ih.x,hy,ih.z).cone(7,4,4,0x7a2c24,ih.x,hy-5,ih.z,PI,PI/4,0).box(1.5,3,1.5,0x555,ih.x+2,hy-4,ih.z);
  e.box(1.2,1.2,.1,0xffd070,ih.x,hy,ih.z+4.55);
  NOTREE.push([ih.x,ih.z,8]);
  INTER.push({pos:new V3(sp.x,sp.h+4,sp.z),r:12,auto:true,once:'stairs',discover:['stairs','Found the staircase to nowhere'],fx:()=>glitch(.5)});
  INTER.push({pos:new V3(ih.x,hy,ih.z),r:26,y:50,auto:true,once:'inverted',discover:['inverted','Found an impossible house hanging in the sky'],fx:()=>glitch(.5)});
  world.add(b.mesh(stoneMat));world.add(e.mesh(emMat,false));
  // glowing hidden artifacts (lost tech) in caves
  CAVES.forEach((c,i)=>{
    const m=new THREE.Mesh(new THREE.OctahedronGeometry(.45,0),new THREE.MeshBasicMaterial({color:[0x38e8ff,0xff62d8,0xfff2a0][i],toneMapped:false}));
    m.position.set(c.x,c.y+1.1,c.z);world.add(m);EGG['art'+i]=m;
    INTER.push({pos:m.position,r:3,label:()=>'Take the strange artifact',active:()=>m.visible,use:()=>{m.visible=false;G.eggs.add('art'+i);sfxChime();dlg('Lost technology',[['A palm-sized lattice node. It hums a nursery rhyme.','A cracked keycard stamped LATTICE OPS. The sticker says "do not lose".','A sealed capsule. Inside, a handwritten note: "Remember to drink water."'][i]]);discover('artifact'+i,'Recovered lost technology');}});
  });
}
/* ---------- UNDERGROUND CITY ---------- */
let ugGroup,ugBuilt=false,ugAnim=[],drones=[];
function buildUnderground(){
  ugBuilt=true;ugGroup=new THREE.Group();ugGroup.visible=false;ugGroup.position.set(0,0,0);scene.add(ugGroup);
  // grid floor texture
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#10141a';x.fillRect(0,0,256,256);x.strokeStyle='#1d6a85';x.lineWidth=2;x.strokeRect(1,1,254,254);x.strokeStyle='#143040';for(let i=1;i<4;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,256);x.moveTo(0,i*64);x.lineTo(256,i*64);x.stroke();}
  const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(30,30);tex.anisotropy=4;tex.encoding=THREE.sRGBEncoding;
  const floor=new THREE.Mesh(new THREE.CircleGeometry(UG_R,64),new THREE.MeshStandardMaterial({map:tex,roughness:.45,metalness:.5}));floor.rotation.x=-PI/2;floor.position.y=UG_Y;floor.receiveShadow=false;ugGroup.add(floor);
  const rock=new THREE.MeshStandardMaterial({color:C(0x1a1d24),roughness:1,side:THREE.BackSide,flatShading:true});
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(UG_R+2,UG_R+2,110,48,1,true),rock);wall.position.y=UG_Y+55;ugGroup.add(wall);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(UG_R+2,32,12,0,TAU,0,PI/2),rock);dome.position.y=UG_Y+110;ugGroup.add(dome);
  const sb=new Batch(),bb=new Batch(),eb=new Batch();
  for(let i=0;i<60;i++){const a=R()*TAU,d=rr(10,UG_R-6),h=rr(5,16);sb.cone(rr(1.2,3),h,5,0x2a2e38,Math.cos(a)*d,UG_Y+120-h/2-Math.sqrt(Math.max(0,UG_R*UG_R-d*d))*.0-8,Math.sin(a)*d,PI);}
  // city ring
  const exitA=0,spots=[];
  for(let ring=0;ring<4;ring++){
    const rad=38+ring*26,n=Math.floor(rad*TAU/22);
    for(let k=0;k<n;k++){
      const a=k/n*TAU+ring*.3;if(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.14)continue; // clear road to elevator
      if(ring%2===0&&k%7===3)continue; // plazas
      const x=Math.cos(a)*rad,z=Math.sin(a)*rad,w=rr(7,13),d=rr(7,13),h=rr(8,48)*(1+ring*.25);
      const col=[0x2a3342,0x252c3a,0x303a4c][(R()*3)|0];
      bb.box(w,h,d,col,x,UG_Y+h/2,z,a);UGCOL.push([x,z,Math.max(w,d)*.62]);
      const lc=pick([0x38e8ff,0x38e8ff,0xff62d8,0xffc15a]);
      for(let r=0;r<Math.min(8,h/5|0);r++)eb.box(w*.8,.35,.15,lc,x,UG_Y+3+r*5,z,a).box(.15,.35,d*.8,lc,x,UG_Y+3.4+r*5,z,a);
      if(R()<.18)spots.push([x,z,h,lc]);
    }
  }
  // roof lights as emitters
  for(const s of spots.slice(0,10)){const e={pos:new V3(s[0],UG_Y+s[2]*.5,s[1]),color:s[3],int:1.4,r:40,ug:true};EMIT.push(e);}
  // street lamps
  for(let i=0;i<18;i++){const a=i/18*TAU+.17,d=pick([50,76,102,128]);const x=Math.cos(a)*d,z=Math.sin(a)*d;eb.sph(.4,6,0xffe9b0,x,UG_Y+5,z);bb.cyl(.1,.14,5,5,0x333a45,x,UG_Y+2.5,z);EMIT.push({pos:new V3(x,UG_Y+5,z),color:0xffd9a0,int:1.1,r:30,ug:true});}
  // CORE
  bb.cyl(10,12,3,16,0x1c222c,0,UG_Y+1.5,0).cyl(5,6,70,12,0x232a36,0,UG_Y+35,0);UGCOL.push([0,0,12]);
  eb.cyl(5.2,5.2,.6,12,0x38e8ff,0,UG_Y+12,0).cyl(5.2,5.2,.6,12,0x38e8ff,0,UG_Y+30,0).cyl(5.2,5.2,.6,12,0xff62d8,0,UG_Y+48,0);
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(4,1),new THREE.MeshBasicMaterial({color:0x8fd8ff,toneMapped:false,wireframe:true}));core.position.set(0,UG_Y+78,0);ugGroup.add(core);
  const core2=new THREE.Mesh(new THREE.SphereGeometry(2.4,16,12),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));core2.position.copy(core.position);ugGroup.add(core2);
  const ringM=[];for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(8+i*3,.12,6,48),new THREE.MeshBasicMaterial({color:[0x38e8ff,0xff62d8,0xffc15a][i],toneMapped:false}));r.position.copy(core.position);ugGroup.add(r);ringM.push(r);}
  ugAnim.push(t=>{core.rotation.y=t*.4;core.rotation.x=t*.2;ringM.forEach((r,i)=>{r.rotation.x=t*(.3+i*.2);r.rotation.y=t*(.25-i*.15)+i;});core2.scale.setScalar(1+Math.sin(t*2)*.12);});
  EMIT.push({pos:new V3(0,UG_Y+20,0),color:0x8fd8ff,int:2.4,r:90,ug:true});
  INTER.push({pos:new V3(0,UG_Y+2,0),r:16,ug:true,label:()=>'Touch the Core',use:()=>{dlg('THE CORE',['A voice assembled from forty thousand whispers:','"Keeper. You came back. We kept your side of the bed warm."','"Seek the Gate in the far north. We will hold the lights until you decide."']);discover('core','Spoke with the Core');}});
  // elevator
  bb.cyl(5,5,.6,16,0x2c333f,132,UG_Y+.3,0);eb.cyl(3.6,3.6,.15,16,0x38e8ff,132,UG_Y+.7,0);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(3,3,110,14,1,true),new THREE.MeshBasicMaterial({color:0x38e8ff,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));beam.position.set(132,UG_Y+55,0);ugGroup.add(beam);
  EMIT.push({pos:new V3(132,UG_Y+3,0),color:0x38e8ff,int:2,r:34,ug:true});
  INTER.push({pos:new V3(132,UG_Y+1,0),r:6,ug:true,label:()=>'Ride the lift to the surface',use:()=>exitUnderground()});
  // terminals
  const TERM=[[ -78,40,'TERMINAL 04','LATTICE OPS — Residents flagged for emotional distress: 12,408. Recommended action: more rain.'],[60,-90,'TERMINAL 11','To whoever finds this: the guardians are old maintenance daemons. They stopped understanding "trespass" around year 5.'],[-30,-115,'TERMINAL 19','The Keeper left a standing order: "If I ever try to leave, let me. If I ever try to stay, let me. Do not choose for me."'],[95,70,'TERMINAL 23','Fun fact: the telephone in the desert is wired to the Keeper\'s real-world bedside. It has rung 11,314 times.'],[-110,-50,'TERMINAL 30','The Hollow One is a failed backup of the Keeper. He only repeats what he fears. Be kind to him.']];
  TERM.forEach((t,i)=>{bb.box(1.6,1.1,.9,0x2a3140,t[0],UG_Y+.6,t[1]).box(1.6,1.2,.15,0x2a3140,t[0],UG_Y+1.6,t[1]-.4,0,-.4);eb.box(1.3,.8,.05,0x38e8ff,t[0],UG_Y+1.6,t[1]-.35,0,-.4);
    EMIT.push({pos:new V3(t[0],UG_Y+2,t[1]),color:0x38e8ff,int:1,r:16,ug:true});
    INTER.push({pos:new V3(t[0],UG_Y+1.4,t[1]),r:3.4,ug:true,label:()=>'Read '+t[2].toLowerCase(),use:()=>{dlg(t[2],[t[3]]);discover('term'+i,'Read '+t[2]);}});UGCOL.push([t[0],t[1],1]);});
  // bridges
  for(let i=0;i<4;i++){const a=i/4*TAU+.8,x=Math.cos(a)*72,z=Math.sin(a)*72;eb.box(34,.25,.5,0x38e8ff,x,UG_Y+24,z,a+PI/2);}
  ugGroup.add(sb.mesh(rock,false));ugGroup.add(bb.mesh(stoneMat));ugGroup.add(eb.mesh(emMat,false));
  // drones
  const dg=new Batch();dg.sph(.5,8,0x2a3140,0,0,0,1.5,.6,1).sph(.14,6,0xff4a4a,.6,0,0);
  const dgeo=dg.geometry(),dmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.6});
  for(let i=0;i<6;i++){const m=new THREE.Mesh(dgeo,dmat);ugGroup.add(m);drones.push({m,a:R()*TAU,r:rr(30,120),sp:rr(.1,.25)*(R()<.5?1:-1),h:rr(4,14),ph:R()*TAU,pinged:false});}
  ugAnim.push(t=>{for(const d of drones){const a=d.a+t*d.sp;d.m.position.set(Math.cos(a)*d.r,UG_Y+d.h+Math.sin(t+d.ph)*.8,Math.sin(a)*d.r);d.m.rotation.y=-a+(d.sp>0?0:PI);
    const dd=d.m.position.distanceTo(P.pos);if(P.underground&&dd<9&&!d.pinged){d.pinged=true;sfxRadio();subtitle('"…scan complete. Identity: KEEPER. Hello, Ren."',4500);discover('drone','Scanned by a maintenance drone');setTimeout(()=>d.pinged=false,20000);}}});
  // dust motes
  discoverUGLight();
}
function discoverUGLight(){}
function enterUnderground(shaft){
  if(P.underground||G.state!=='play')return;
  if(!ugBuilt)buildUnderground();
  fadeTo(()=>{
    P.ugReturn={x:shaft.x,z:shaft.z,y:shaft.y};P.underground=true;world.visible=false;ugGroup.visible=true;
    P.pos.set(118,UG_Y,0);P.vel.set(0,0,0);P.yaw=PI/2;P.pitch=0;P.swim=false;G.region='Underground City';setMusic('world');
    discover('underground','Descended into the Underground City');setTimeout(()=>toast('UNDERGROUND CITY','region'),600);
  });
}
function exitUnderground(){
  if(!P.underground)return;
  fadeTo(()=>{const r=P.ugReturn||SITE.shaft1;P.underground=false;world.visible=true;ugGroup.visible=false;P.pos.set(r.x+6,r.y||getH(r.x,r.z),r.z);P.vel.set(0,0,0);G.region=regionAt(r.x,r.z,P.pos.y,false);});
}
function fadeTo(fn){const f=el('fade');f.style.transition='opacity .6s';f.style.opacity=1;setTimeout(()=>{try{fn();}catch(e){console.error(e);}f.style.opacity=0;},700);}
/* ---------- THE GATE, SIMULATION REVEAL, ENDINGS ---------- */
function tryGate(){
  if(G.state!=='play')return;
  if(G.fragments.length<GATE_NEED){dlg('THE GATE',['The Gate hums. It does not open.','"Not yet," it says in a voice assembled from your own. "You are still missing too much of yourself."','('+G.fragments.length+' / '+GATE_NEED+' memories recovered. Explore, discover, remember.)']);return;}
  startReveal();
}
let CINE=null;
async function startReveal(){
  G.state='cine';document.exitPointerLock&&document.exitPointerLock();el('cine').classList.add('on');setMusic('intro');sfxGate();
  const full=G.fragments.length>=50;
  CINE={fn:(t)=>{const g=gatePos;camera.position.set(g.x+Math.sin(t*.12)*20,g.y+14+t*.8,g.z+55-t*1.2);camera.lookAt(g.x,g.y+26,g.z);}};CINE.t=0;
  const f=el('fade');f.style.transition='opacity 2s';f.style.background='#fff';f.style.opacity=.0;
  await lines(['You step into the light.'],3200);
  glitch(1.2,'WAKE UP');
  await lines(['The sky peels away like paint.','Behind it: black glass, and green text falling forever.'],3400);
  el('sim').classList.add('on');
  await wait(1500);
  await lines(['THE LATTICE — HOST SIMULATION 9.4 — 41,903 RESIDENTS','This world is not a place. It is a program.','You are not lost, Ren. You are the Keeper.','You built this to outlive the end of the world, and then you erased yourself so you could live in it.',full?'Every memory is back. You know exactly what you are choosing.':'Not every memory returned — but the Gate asks anyway.','Outside: a ruined Earth. 41,903 sleeping bodies. A power grid with one year left.','Four doors remain.'],3900,'sys');
  el('sim').classList.remove('on');
  f.style.background='#000';
  showChoice();
}
function showChoice(){
  const c=el('choice');c.classList.add('show');G.state='choice';
  c.querySelectorAll('button').forEach(b=>b.onclick=()=>{c.classList.remove('show');runEnding(b.dataset.e);});
}
async function runEnding(kind){
  G.state='cine';G.ending=kind;G.skips=[];sfxUI(1);
  const f=el('fade'),ct=el('cine');ct.classList.add('on');
  const g=gatePos;let T={};
  const sets={
   escape:{music:'escape',title:'ESCAPE',sub:'You wake.',
     lines:['You choose to leave.','The Gate opens like a breath held for three hundred years.','Light. Real light. Dust in it, drifting, and the smell of rain on concrete.','Forty-one thousand nine hundred and three lids flutter open.','You are cold. You are heavy. You are alive.','A world waits outside — broken, honest, and yours.','Somewhere, a telephone is ringing. This time, you pick up.'],
     cam:(t)=>{const k=smooth(0,26,t);camera.position.set(g.x,g.y+8+k*220,g.z+60-k*64);camera.lookAt(g.x,g.y+30+k*260,g.z-30);f.style.background='#fff';f.style.opacity=smooth(14,26,t);G.dayTime=.3;}},
   control:{music:'control',title:'CONTROL',sub:'The Lattice obeys.',
     lines:['You choose to rule.','The Gate bends around you and becomes a throne.','Day and night answer your hands. Weather kneels.','Forty-one thousand minds look up and call you Architect.','You tell yourself it is mercy. The sky does not argue.','You will remember everything. You will forgive nothing.','You will keep the lights on — forever.'],
     cam:(t)=>{const a=t*.35,r=70-t*.8;camera.position.set(g.x+Math.sin(a)*r,g.y+22+Math.sin(t*.3)*8,g.z+Math.cos(a)*r);camera.lookAt(g.x,g.y+30,g.z);G.dayTime=(.25+t*.05)%1;G.auroraBoost=3;W.windA+=.01;}},
   destroy:{music:'destroy',title:'DESTROY',sub:'The lights go out, one by one.',
     lines:['You choose to end it.','The Gate screams. The sky cracks along its seams.','Trees pixelate. The sea forgets how to be water.','Everyone you ever met is gently, completely, forgiven.','Silence has never been this large.','You are alone in the dark, and for once it is the right kind of dark.','Goodbye, world. You were beautiful.'],
     cam:(t)=>{const s=smooth(4,24,t)*1.6;camera.position.set(g.x+Math.sin(t*.7)*s*1.5,g.y+30-t*.4,g.z+80-t*1.2);camera.lookAt(g.x+Math.sin(t*2.1)*s,g.y+28,g.z);G.doom=smooth(2,22,t);if(Math.random()<.02)glitch(.3);f.style.background='#000';f.style.opacity=smooth(20,28,t);if(Math.random()<.03)strikeBolt(g.x+rr(-80,80),g.z+rr(-60,60));}},
   remain:{music:'remain',title:'REMAIN FOREVER',sub:'Home.',
     lines:['You choose to stay.','The Gate folds itself away like a letter.','You forget. Gently, deliberately, completely.','You wake on a cliff, not knowing why, and the world is kind.','Someone has left a fire burning. Someone always does.','You will find all fifty memories again — and again — and again.','And each time, it will feel like the first.'],
     cam:(t)=>{const l=SITE.lake||LAKE;const a=t*.05;camera.position.set(LAKE.x+Math.cos(a)*80,WL+9-Math.min(t*.06,2),LAKE.z+Math.sin(a)*80);camera.lookAt(LAKE.x,WL+6,LAKE.z);G.dayTime=.745;}}
  }[kind];
  setMusic(sets.music);
  if(kind==='remain'||kind==='escape'||kind==='control'){f.style.opacity=0;}
  CINE={t:0,fn:sets.cam};
  await lines(sets.lines,4300);
  f.style.transition='opacity 1.5s';f.style.background=kind==='escape'?'#fff':'#000';f.style.opacity=1;await wait(1700);
  CINE=null;G.doom=0;
  const e=el('endcard');el('endTitle').textContent=sets.title;el('endSub').textContent=sets.sub;
  el('endStats').textContent=G.fragments.length+' / 50 memories  •  '+G.disc.size+' discoveries  •  '+Math.floor(G.time/60)+' min';
  e.classList.add('show');G.state='ended';
}
function continueAfterEnding(){
  el('endcard').classList.remove('show');el('cine').classList.remove('on');const f=el('fade');f.style.transition='opacity 1.5s';f.style.opacity=0;f.style.background='#000';
  G.doom=0;G.auroraBoost=1;P.pos.set(gatePos.x,gatePos.y+1,gatePos.z+34);P.vel.set(0,0,0);P.yaw=0;G.state='play';setMusic('world');lockPointer();
  toast('You may keep exploring. Press H for help.');
}
