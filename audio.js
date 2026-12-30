/* =====================================================================
   AUDIO — fully procedural, shared buses, one reverb, no per-sound allocation of buffers
   ===================================================================== */
let AC=null;const AM={};let musicMode='title',audioMuted=false,voiceOn=true,nextNote=0,audioTimer=0,noteIdx=0,lastBird=0,lastCricket=0,lastHowl=0,lastOwl=0,lastCrack=0;
const SC={
  'Whispering Forest':{root:146.8,sc:[0,2,3,5,7,9,10],tempo:3.4,type:'triangle',oct:1,pad:[0,7,12]},
  'Forgotten Mountains':{root:110,sc:[0,2,3,5,7,8,10],tempo:4.6,type:'sawtooth',oct:.5,pad:[0,7,15],lp:900},
  'Crystal Lake':{root:174.6,sc:[0,2,4,6,7,9,11],tempo:3.1,type:'sine',oct:2,pad:[0,4,11],bell:1},
  'Floating Islands':{root:261.6,sc:[0,2,4,7,9],tempo:2.2,type:'sine',oct:2,pad:[0,7,16],bell:1},
  'Ancient Desert Kingdom':{root:164.8,sc:[0,1,4,5,7,8,10],tempo:2.4,type:'triangle',oct:1,pad:[0,7,12],pluck:1},
  'Frozen Wasteland':{root:123.5,sc:[0,2,3,5,7,8,10],tempo:4.2,type:'sine',oct:2,pad:[0,7,14],bell:1},
  'Underground City':{root:65.4,sc:[0,3,5,7,10],tempo:1.4,type:'square',oct:.5,pad:[0,7,12],lp:700,pulse:1},
  'Lost Civilization':{root:98,sc:[0,2,3,5,7,8,11],tempo:4,type:'sawtooth',oct:.5,pad:[0,7,12],lp:1100},
  'Ocean Realm':{root:155.6,sc:[0,2,4,5,7,9,10],tempo:3.6,type:'sine',oct:1,pad:[0,7,14]},
  'Final Zone':{root:73.4,sc:[0,2,3,7,10],tempo:4.4,type:'sine',oct:1,pad:[0,7,12,19],lp:1400}
};
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  const g=(v,to)=>{const n=AC.createGain();n.gain.value=v;if(to)n.connect(to);return n;};
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=4;comp.connect(AC.destination);
  AM.master=g(.9,comp);AM.mf=AC.createBiquadFilter();AM.mf.type='lowpass';AM.mf.frequency.value=18000;AM.mf.connect(AM.master);AM.an=AC.createAnalyser();AM.an.fftSize=1024;AM.master.connect(AM.an);AM.music=g(.8,AM.mf);AM.amb=g(1.1,AM.master);AM.sfx=g(.9,AM.master);
  // single reverb, built once
  const len=AC.sampleRate*2.6,buf=AC.createBuffer(2,len,AC.sampleRate);
  for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4);}
  AM.rev=AC.createConvolver();AM.rev.buffer=buf;AM.revOut=g(.5,AM.master);AM.rev.connect(AM.revOut);
  AM.mSend=g(.5,AM.rev);AM.sSend=g(.18,AM.rev);AM.music.connect(AM.mSend);AM.sfx.connect(AM.sSend);AM.amb.connect(AM.sSend);
  // noise
  const nl=AC.sampleRate*3,nb=AC.createBuffer(1,nl,AC.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nl;i++)nd[i]=Math.random()*2-1;AM.nb=nb;
  const pb=AC.createBuffer(1,nl,AC.sampleRate),pd=pb.getChannelData(0);let b0=0,b1=0,b2=0;for(let i=0;i<nl;i++){const w=nd[i];b0=.99765*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.05;pd[i]=(b0+b1+b2+w*.18)*.22;}AM.pb=pb;
  const loopNoise=(buf,type,f,q,to)=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=Math.random()*1.5;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gg=g(0,to);s.connect(fl);fl.connect(gg);s.start();return{f:fl,g:gg};};
  AM.wind=loopNoise(AM.pb,'bandpass',420,.5,AM.amb);AM.rain=loopNoise(AM.nb,'highpass',1800,.3,AM.amb);AM.water=loopNoise(AM.pb,'lowpass',900,.4,AM.amb);
  AM.sand=loopNoise(AM.nb,'bandpass',1100,.8,AM.amb);AM.surf=loopNoise(AM.pb,'lowpass',500,.3,AM.amb);AM.storm=loopNoise(AM.pb,'lowpass',160,.5,AM.amb);
  // cave hum
  AM.hum=g(0,AM.amb);for(const f of[43.6,65.4,98.1]){const o=AC.createOscillator();o.type='sine';o.frequency.value=f;const og=g(f<60?.5:.25,AM.hum);o.connect(og);o.start();}
  AM.pads=[];AM.padG=g(0,AM.music);AM.padF=AC.createBiquadFilter();
  AM.heart=g(0,AM.sfx);
  nextNote=AC.currentTime+1;prepareMusic();
}
function audioMute(m){audioMuted=m;if(AM.master)AM.master.gain.setTargetAtTime(m?0:.9,AC.currentTime,.1);}
const A_ok=()=>AC&&AC.state==='running'&&!audioMuted;
function tone(f,t,dur,type,vol,dest,att=.01,glideTo){
  const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(glideTo)o.frequency.exponentialRampToValueAtTime(glideTo,t+dur);
  gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(vol,t+att);gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(gn);gn.connect(dest);o.start(t);o.stop(t+dur+.05);return gn;
}
function nburst(t,dur,type,f,q,vol,dest,f2){
  const s=AC.createBufferSource();s.buffer=AM.nb;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;
  const gn=AC.createGain();gn.gain.setValueAtTime(vol,t);gn.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(gn);gn.connect(dest);s.start(t,Math.random()*2,dur+.05);
}
/* ---- sfx ---- */
function sfxStep(surf,sprint,crouch){
  if(!A_ok())return;const t=AC.currentTime,v=(crouch?.05:sprint?.16:.1)*(.8+Math.random()*.4);
  switch(surf){
    case'stone':nburst(t,.07,'bandpass',2400+Math.random()*600,1.2,v*1.1,AM.sfx);break;
    case'sand':nburst(t,.14,'lowpass',700+Math.random()*200,.5,v*1.2,AM.sfx);break;
    case'snow':nburst(t,.16,'highpass',1800+Math.random()*500,.6,v*.7,AM.sfx);nburst(t,.1,'lowpass',500,.5,v*.5,AM.sfx);break;
    case'water':nburst(t,.22,'bandpass',900+Math.random()*400,.9,v*1.5,AM.sfx,300);break;
    default:nburst(t,.09,'lowpass',1300+Math.random()*500,.6,v*1.2,AM.sfx);
  }
}
function sfxJump(){if(!A_ok())return;nburst(AC.currentTime,.1,'bandpass',900,.8,.12,AM.sfx);}
function sfxLand(f){if(!A_ok())return;const t=AC.currentTime,v=clamp(f/18,.1,.7);nburst(t,.2,'lowpass',500,.5,v,AM.sfx);tone(70,t,.25,'sine',v*.8,AM.sfx,.005,35);}
function sfxSplash(f=1){if(!A_ok())return;const t=AC.currentTime;nburst(t,.5,'bandpass',1500,.6,.25*f,AM.sfx,300);nburst(t,.25,'highpass',3000,.4,.1*f,AM.sfx);}
function sfxHurt(){if(!A_ok())return;const t=AC.currentTime;tone(180,t,.25,'sawtooth',.14,AM.sfx,.005,70);nburst(t,.12,'lowpass',900,.5,.25,AM.sfx);}
function sfxUI(k=0){if(!A_ok())return;const t=AC.currentTime;tone(k?660:880,t,.12,'sine',.06,AM.sfx);tone(k?990:1320,t+.05,.14,'sine',.04,AM.sfx);}
function sfxChime(){if(!A_ok())return;const t=AC.currentTime,r=[523.3,659.3,784,1046.5,1318.5];r.forEach((f,i)=>{tone(f,t+i*.09,2.4,'sine',.11,AM.music,.01);tone(f*2.01,t+i*.09,1.4,'sine',.03,AM.music,.01);});}
function sfxWhisper(){if(!A_ok())return;const t=AC.currentTime;for(let i=0;i<5;i++)nburst(t+i*.22,.35,'bandpass',2200+Math.random()*1800,6,.06,AM.sfx);}
function sfxGlitch(){if(!A_ok())return;const t=AC.currentTime;for(let i=0;i<7;i++){tone(100+Math.random()*2400,t+i*.04,.05,'square',.05,AM.sfx);}nburst(t,.3,'highpass',2500,1,.1,AM.sfx);}
function sfxThunder(d){if(!A_ok())return;const t=AC.currentTime,v=clamp(1.1-d/400,.18,1);nburst(t,.35,'lowpass',2000,.5,.5*v,AM.sfx);nburst(t+.05,3.6,'lowpass',380,.6,.9*v,AM.sfx,60);nburst(t+.6,2.5,'lowpass',200,.5,.5*v,AM.sfx,40);}
function sfxMeteor(){if(!A_ok())return;const t=AC.currentTime;nburst(t,1.2,'bandpass',3000,1.5,.05,AM.sfx,700);}
function sfxQuack(){if(!A_ok())return;const t=AC.currentTime;tone(620,t,.12,'sawtooth',.1,AM.sfx,.01,420);tone(580,t+.16,.14,'sawtooth',.1,AM.sfx,.01,380);}
function sfxRoar(){if(!A_ok())return;const t=AC.currentTime;tone(70,t,1.5,'sawtooth',.28,AM.sfx,.1,38);tone(52,t,1.7,'square',.18,AM.sfx,.1,30);nburst(t,1.4,'lowpass',500,.8,.5,AM.sfx,90);}
function sfxStomp(d){if(!A_ok())return;const t=AC.currentTime,v=clamp(1-d/60,0,1);if(v<.05)return;tone(55,t,.35,'sine',.5*v,AM.sfx,.003,30);nburst(t,.2,'lowpass',300,.6,.4*v,AM.sfx);}
function sfxDoor(){if(!A_ok())return;const t=AC.currentTime;tone(220,t,1.8,'sine',.12,AM.music,.4,880);tone(330,t,1.8,'sine',.08,AM.music,.4,1320);}
function sfxRadio(){if(!A_ok())return;const t=AC.currentTime;nburst(t,1.4,'bandpass',1800,3,.08,AM.sfx);for(let i=0;i<6;i++)tone(780,t+i*.22,.1,'square',.03,AM.sfx);}
function sfxPhone(){if(!A_ok())return;const t=AC.currentTime;for(let i=0;i<4;i++){tone(440,t+i*.12,.07,'square',.05,AM.sfx);tone(480,t+i*.12,.07,'square',.05,AM.sfx);}}
function sfxDash(){if(!A_ok())return;const t=AC.currentTime;nburst(t,.3,'bandpass',600,1,.3,AM.sfx,3200);}
function sfxPulse(){if(!A_ok())return;const t=AC.currentTime;tone(220,t,1.4,'sine',.22,AM.sfx,.02,880);tone(110,t,1.2,'sine',.25,AM.sfx,.02,55);for(let i=0;i<4;i++)tone(660*(1+i*.5),t+.1+i*.12,1,'sine',.04,AM.sfx);}
function sfxGate(){if(!A_ok())return;const t=AC.currentTime;tone(110,t,4,'sine',.2,AM.music,1.5,440);tone(165,t,4,'sine',.15,AM.music,1.5,660);}
function speak(text){
  if(!voiceOn||audioMuted||!window.speechSynthesis)return;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.pitch=.7;u.rate=.82;u.volume=.8;speechSynthesis.speak(u);}catch(e){}
}
function setMusic(m){musicMode=m;}
/* ---- creature calls ---- */
function birdCall(t,hi){const b=1800+Math.random()*1800*hi,n=2+(Math.random()*3|0);for(let i=0;i<n;i++)tone(b*(1+Math.random()*.25),t+i*.12,.1,'sine',.025+Math.random()*.02,AM.amb,.01,b*1.35);}
function owlHoot(t){tone(320,t,.45,'sine',.07,AM.amb,.06,270);tone(300,t+.6,.7,'sine',.07,AM.amb,.06,240);}
function howl(t){const o=AC.createOscillator(),gn=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();o.type='sine';o.frequency.setValueAtTime(360,t);o.frequency.linearRampToValueAtTime(620,t+1.6);o.frequency.linearRampToValueAtTime(380,t+3.6);l.frequency.value=6;lg.gain.value=9;l.connect(lg);lg.connect(o.frequency);gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(.05,t+1.2);gn.gain.linearRampToValueAtTime(0,t+3.8);o.connect(gn);gn.connect(AM.amb);o.start(t);l.start(t);o.stop(t+4);l.stop(t+4);}
function cricket(t){for(let i=0;i<4;i++)tone(4300,t+i*.07,.035,'square',.006,AM.amb,.003);}
/* ---- per-frame audio ---- */
const AS={water:0,fire:0,wait:0};
function audioTick(dt){
  if(!AC||AC.state!=='running')return;
  const t=AC.currentTime,reg=G.region,ug=P.underground,night=ENV.night,sm=(n,v,tc=.5)=>n.gain.setTargetAtTime(v,t,tc);
  AS.wait-=dt;
  if(AS.wait<=0){AS.wait=.35;
    // water proximity
    let wn=0;const px=P.pos.x,pz=P.pos.z;
    if(!ug){for(let k=0;k<8;k++){const a=k*.785,h=getH(px+Math.cos(a)*9,pz+Math.sin(a)*9);if(h<WL+.4)wn+=.125;}if(P.swim)wn=1;}
    AS.water=wn;
    let fn=0;for(const f of fires){const d=f.pos.distanceTo(P.pos);if(d<22)fn=Math.max(fn,1-d/22);}AS.fire=ug?0:fn;
  }
  const inO=reg==='Ocean Realm';
  sm(AM.wind.g,ug?0:clamp(.03+W.wind*.05+(P.pos.y>120?.08:0)+(reg==='Forgotten Mountains'||reg==='Frozen Wasteland'?.05:0),0,.3),.7);AM.wind.f.frequency.setTargetAtTime(280+W.wind*180+Math.sin(t*.3)*90,t,.5);
  sm(AM.rain.g,ug?0:clamp(W.rain/1.5,0,1)*.12,.8);
  sm(AM.water.g,AS.water*(.14+(inO?.1:0)),.6);AM.water.f.frequency.setTargetAtTime(500+Math.sin(t*.6)*250,t,.5);
  sm(AM.sand.g,ug?0:W.sand*.18,.8);
  sm(AM.surf.g,(inO||reg==='Crystal Lake'&&AS.water>.2)&&!ug?(.08+.05*Math.sin(t*.35))*Math.max(AS.water,.3):0,.8);
  sm(AM.storm.g,ug?0:(W.cur==='storm'?.12:0),1);
  sm(AM.hum,ug?.16:0,1);
  // underwater muffling
  const uw=camera.position.y<WL&&!ug;AM.master.gain.setTargetAtTime(audioMuted?0:uw?.5:.9,t,.2);
  AM.mSend.gain.setTargetAtTime(AM.lite?0:ug?.9:uw?.2:.5,t,1);AM.sSend.gain.setTargetAtTime(AM.lite?0:ug?.5:.18,t,1);
  // pad follows region
  const S=SC[reg]||SC['Whispering Forest'];const pm=musicMode==='world';
  const padRoot=S.root*(night>.5?.5:1);
  AM.mf.frequency.setTargetAtTime(P.underground?2600:20000-ENV.night*14500,t,2);
  // heartbeat when hurt
  if(P.hp<35&&P.hp>0&&G.state==='play'){AS.hb=(AS.hb||0)-dt;if(AS.hb<=0){AS.hb=.5+P.hp/60;tone(60,t,.15,'sine',.4,AM.sfx,.005,40);tone(55,t+.18,.15,'sine',.3,AM.sfx,.005,38);}}
  // critters
  if(!ug&&musicMode==='world'){
    const day=ENV.day>.5&&W.rain<.4,forest=reg==='Whispering Forest'||reg==='Crystal Lake'||reg==='Floating Islands';
    if(day&&forest&&t>lastBird){birdCall(t,reg==='Floating Islands'?1.2:1);lastBird=t+1.2+Math.random()*(reg==='Whispering Forest'?3:6);}
    if(night>.6&&forest&&t>lastCricket){cricket(t);lastCricket=t+.45+Math.random()*.4;}
    if(night>.6&&reg==='Whispering Forest'&&t>lastOwl){owlHoot(t);lastOwl=t+14+Math.random()*24;}
    if(night>.3&&(reg==='Forgotten Mountains'||reg==='Frozen Wasteland')&&t>lastHowl){howl(t);lastHowl=t+25+Math.random()*50;}
    if(AS.fire>.05&&t>lastCrack){nburst(t,.05,'highpass',2600,1,.06*AS.fire,AM.sfx);lastCrack=t+.08+Math.random()*.4;}
    if(inO&&Math.random()<dt*.02&&t>lastBird){tone(300,t,2.6,'sine',.05,AM.amb,.6,160);tone(240,t+.9,2.4,'sine',.05,AM.amb,.6,120);lastBird=t+10;}
  }
  // music scheduler
  musicTick(t);
}

/* =====================================================================
   PRE-RENDERED MUSIC — every track is rendered once offline into a buffer, then played as
   overlapping crossfaded loops. Playback costs almost no CPU, so it can never stutter.
   ===================================================================== */
const MB={},MQ=[],MR={busy:false};
const LOOP=24,XF=3,MRATE=22050;
const TR={
 'Whispering Forest':{root:146.8,sc:[0,2,3,5,7,9,10],prog:[0,5,3,4],lead:'tri',bpm:70,arp:.55,bass:1},
 'Forgotten Mountains':{root:110,sc:[0,2,3,5,7,8,10],prog:[0,5,2,6],lead:'saw',bpm:56,arp:.3,bass:1,dark:1,perc:1},
 'Crystal Lake':{root:174.6,sc:[0,2,4,6,7,9,11],prog:[0,4,5,3],lead:'bell',bpm:60,arp:.6,bass:0},
 'Floating Islands':{root:261.6,sc:[0,2,4,7,9],prog:[0,3,1,4],lead:'bell',bpm:76,arp:.75,bass:0,bright:1},
 'Ancient Desert Kingdom':{root:164.8,sc:[0,1,4,5,7,8,10],prog:[0,1,0,5],lead:'pluck',bpm:84,arp:.65,bass:1,perc:2},
 'Frozen Wasteland':{root:123.5,sc:[0,2,3,5,7,8,10],prog:[0,5,3,6],lead:'bell',bpm:52,arp:.35,bass:0,dark:1},
 'Underground City':{root:65.4,sc:[0,3,5,7,10],prog:[0,0,3,4],lead:'square',bpm:100,arp:.5,bass:1,perc:3,dark:1},
 'Lost Civilization':{root:98,sc:[0,2,3,5,7,8,11],prog:[0,5,6,4],lead:'saw',bpm:58,arp:.3,bass:1,dark:1,perc:1},
 'Ocean Realm':{root:155.6,sc:[0,2,4,5,7,9,10],prog:[0,3,4,0],lead:'sine',bpm:62,arp:.5,bass:1},
 'Final Zone':{root:73.4,sc:[0,2,3,7,10],prog:[0,4,2,5],lead:'bell',bpm:48,arp:.35,bass:1,dark:1,choir:1},
 intro:{root:130.8,sc:[0,2,4,7,9],prog:[0,3,4,3],lead:'bell',bpm:50,arp:.4,bass:0,choir:1},
 title:{root:130.8,sc:[0,2,4,7,9],prog:[0,3,4,3],lead:'bell',bpm:50,arp:.4,bass:0,choir:1},
 escape:{root:196,sc:[0,2,4,7,9],prog:[0,3,4,5],lead:'bell',bpm:112,arp:.95,bass:1,bright:1,perc:2,choir:1},
 control:{root:55,sc:[0,3,5,7,10],prog:[0,0,5,4],lead:'saw',bpm:108,arp:.8,bass:1,dark:1,perc:3},
 destroy:{root:82.4,sc:[0,1,3,6,7],prog:[0,1,0,6],lead:'saw',bpm:70,arp:.5,bass:1,dark:1,noise:1,perc:3},
 remain:{root:174.6,sc:[0,2,4,7,9],prog:[0,4,5,3],lead:'box',bpm:66,arp:.9,bass:0,choir:1}
};
function renderTrack(name){
  const T0=TR[name];if(!T0)return Promise.resolve();
  const T=Object.assign({},T0);T.perc=0;T.noise=0;T.arp=T0.arp*.2;T.dark=0;if(T.lead==='saw'||T.lead==='square')T.lead='sine';
  const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!OC)return Promise.resolve();
  const oc=new OC(1,LOOP*MRATE,MRATE),rnd=rng(name.length*977+name.charCodeAt(0)*31);
  const out=oc.createGain();out.gain.value=.9;
  // baked echo for space
  const dl=oc.createDelay(1.5);dl.delayTime.value=60/T.bpm*.75;const fb=oc.createGain();fb.gain.value=.38;const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;const wet=oc.createGain();wet.gain.value=.42;
  out.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);
  const mix=oc.createGain();out.connect(mix);wet.connect(mix);mix.connect(oc.destination);
  const note=(f,t,dur,type,vol,att=.02,to=out,glide)=>{
    if(t>=LOOP-.05||f>9000)return;dur=Math.min(dur,LOOP-t-.02);
    const o=oc.createOscillator(),g=oc.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(glide)o.frequency.exponentialRampToValueAtTime(glide,t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(to);o.start(t);o.stop(t+dur+.02);
  };
  const nz=(t,dur,type,f,q,vol,f2)=>{
    const len=Math.max(1,(dur+.05)*MRATE|0),b=oc.createBuffer(1,len,MRATE),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=rnd()*2-1;
    const s=oc.createBufferSource();s.buffer=b;const fl=oc.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;const g=oc.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(out);s.start(t);
  };
  const deg=(d,oct=1)=>{const n=T.sc.length,i=((d%n)+n)%n;return T.root*oct*Math.pow(2,(T.sc[i]+12*Math.floor(d/n))/12);};
  const beat=60/T.bpm,chordLen=LOOP/T.prog.length;
  T.prog.forEach((cd,ci)=>{
    const t0=ci*chordLen;
    // pad chord (3 voices, long swell, overlapping into next chord)
    for(const k of[0,2,4]){
      const f=deg(cd+k,T.dark?.5:1);
      for(const det of[-6,6]){
        const o=oc.createOscillator(),g=oc.createGain(),fl=oc.createBiquadFilter();o.type='sine';o.frequency.value=f;o.detune.value=det;fl.type='lowpass';fl.frequency.value=650;
        const v=(T.choir?.03:.024),a=t0+chordLen*.3,end=Math.min(t0+chordLen+chordLen*.35,LOOP);
        g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,a);g.gain.setValueAtTime(v,t0+chordLen*.7);g.gain.linearRampToValueAtTime(ci===T.prog.length-1?0:.0001,end);
        if(ci===0&&t0===0){g.gain.cancelScheduledValues(0);g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(v,chordLen*.45);g.gain.setValueAtTime(v,chordLen*.7);g.gain.linearRampToValueAtTime(.0001,end);}
        o.connect(fl);fl.connect(g);g.connect(out);o.start(t0);o.stop(end+.05);
      }
    }
    if(T.choir){for(const k of[0,4,7]){note(deg(cd+k,2),t0+.3,chordLen*.9,'sine',.03,chordLen*.4);}}
    if(T.bass){const f=deg(cd,T.dark?.25:.5);note(f,t0,chordLen*.95,'sine',.09,1.2);}
    // arpeggio / melody
    let d=cd+((rnd()*3)|0),dir=1;const steps=Math.floor(chordLen/(beat/2));
    for(let i=0;i<steps;i++){
      if(rnd()>T.arp)continue;
      const t=t0+i*beat/2+(T.lead==='pluck'?0:rnd()*.04);d+=dir*(rnd()<.6?1:2);if(rnd()<.25)dir=-dir;if(d>cd+9)dir=-1;if(d<cd-2)dir=1;
      const f=deg(d,T.lead==='saw'||T.dark?2:4);
      switch(T.lead){
        case'bell':note(f,t,3.6,'sine',.028,.01);break;
        case'pluck':note(f,t,.7,'triangle',.06,.003);break;
        case'box':note(f*2,t,2,'sine',.05,.002);note(f*8,t,.2,'sine',.01,.001);break;
        case'square':note(f,t,.28,'square',.025,.004);break;
        case'saw':note(f*.5,t,1.6,'sawtooth',.02,.25);break;
        case'sine':note(f,t,2.4,'sine',.05,.08);break;
        default:note(f,t,1.6,'triangle',.05,.05);
      }
    }
    // percussion
    if(T.perc){
      for(let b=0;b<Math.floor(chordLen/beat);b++){const t=t0+b*beat;
        if(T.perc>=2||b%2===0)note(52,t,.3,'sine',T.perc===3?.28:.15,.003,out,28);
        if(T.perc===3&&b%2===1)nz(t,.08,'highpass',6000,1,.05);
        if(T.perc===2&&b%4===2)nz(t,.12,'bandpass',1800,2,.06);
      }
    }
    if(T.noise&&ci%2===1){nz(t0,chordLen*.8,'bandpass',300,.7,.07,2600);}
  });
  return oc.startRendering().then(b=>{MB[name]=b;}).catch(()=>{});
}
function queueTrack(n,front){if(MB[n]||MQ.includes(n))return;front?MQ.unshift(n):MQ.push(n);pumpRender();}
function pumpRender(){
  if(MR.busy||!MQ.length)return;MR.busy=true;const n=MQ.shift();
  setTimeout(()=>renderTrack(n).then(()=>{MR.busy=false;setTimeout(pumpRender,40);}),20);
}
const MP={cur:null,voices:[],nextAt:0};
function musicTick(t){
  const want=musicMode==='world'?G.region:musicMode;
  if(want!==MP.cur&&TR[want]){
    if(!MB[want]){queueTrack(want,true);return;}
    // fade out old voices
    for(const v of MP.voices){v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(0,t+2.5);try{v.s.stop(t+2.6);}catch(e){}}
    MP.voices=[];MP.cur=want;MP.nextAt=t+.05;
    // preload neighbours in the background
    for(const k in TR)if(!MB[k]&&!['escape','control','destroy','remain'].includes(k))queueTrack(k);
  }
  if(!MP.cur||!MB[MP.cur])return;
  if(t>=MP.nextAt-.5){
    const b=MB[MP.cur],s=AC.createBufferSource(),g=AC.createGain(),st=Math.max(t,MP.nextAt);
    s.buffer=b;s.playbackRate.value=1;g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(1,st+XF);g.gain.setValueAtTime(1,st+LOOP-XF);g.gain.linearRampToValueAtTime(0,st+LOOP);
    s.connect(g);g.connect(AM.music);s.start(st);s.stop(st+LOOP+.1);
    MP.voices.push({s,g});if(MP.voices.length>3)MP.voices.shift();
    MP.nextAt=st+LOOP-XF;
  }
}
function prepareMusic(){for(const n of['title','intro','Whispering Forest','Forgotten Mountains'])queueTrack(n);for(const n of Object.keys(TR))queueTrack(n);}
