/* ---------- mobile / touch controls ---------- */
const IS_TOUCH=(()=>{try{return ('ontouchstart' in window)||(navigator.maxTouchPoints>0)||matchMedia('(pointer:coarse)').matches;}catch(e){return false;}})();
function setupTouch(){
  if(!IS_TOUCH)return;
  document.body.classList.add('touch');Q.noLock=true;Q.hinted=true;
  const fire=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true}));
  const root=document.createElement('div');root.id='tc';
  root.innerHTML=`<div id="tcStick"><div id="tcKnob"></div></div>
  <div id="tcBtns">
   <button data-k="Space" data-hold="1" class="big" style="right:18px;bottom:30px">JUMP</button>
   <button data-k="KeyE" style="right:112px;bottom:52px">E</button>
   <button data-k="Sprint" data-tog="1" style="right:18px;bottom:128px">RUN</button>
   <button data-k="KeyC" data-tog="1" style="right:112px;bottom:124px">DUCK</button>
   <button data-k="KeyF" class="sm" style="right:144px;bottom:206px">RIDE</button>
   <button data-k="KeyQ" class="sm" style="right:16px;bottom:206px">DASH</button>
   <button data-k="KeyR" class="sm" style="right:80px;bottom:206px">PULSE</button>
  </div>
  <div id="tcTop"><button data-k="KeyV">VIEW</button><button data-k="KeyJ">JOURNAL</button><button data-k="Escape">II</button></div>`;
  document.body.appendChild(root);
  const rot=document.createElement('div');rot.id='rotHint';rot.innerHTML='<div>↻<br>Rotate your phone sideways<br>for the best experience</div>';document.body.appendChild(rot);
  // stick
  const stick=root.querySelector('#tcStick'),knob=root.querySelector('#tcKnob');let sid=null,sc=null;
  const setDir=(x,y)=>{const m=Math.hypot(x,y),d=.28;
    const set=(c,v)=>{if(!!K[c]!==v){K[c]=v;}};
    set('KeyW',y<-d&&m>d);set('KeyS',y>d&&m>d);set('KeyA',x<-d&&m>d);set('KeyD',x>d&&m>d);
    const run=m>1.0;set('ShiftLeft',run||!!K.__runTog);};
  const stickMove=t=>{let dx=t.clientX-sc.x,dy=t.clientY-sc.y;const R=52,m=Math.hypot(dx,dy);const k=m>R*1.25?R*1.25/m:1;dx*=k;dy*=k;
    knob.style.transform=`translate(${dx}px,${dy}px)`;setDir(dx/R,dy/R);};
  const stickEnd=()=>{sid=null;knob.style.transform='';for(const c of['KeyW','KeyA','KeyS','KeyD'])K[c]=false;K.ShiftLeft=!!K.__runTog;};
  // look + tap on world
  let lid=null,lx=0,ly=0,ltap=0,lmoved=0;
  const onWorldStart=t=>{lid=t.identifier;lx=t.clientX;ly=t.clientY;lmoved=0;ltap=performance.now();};
  addEventListener('touchstart',e=>{
    const tg=e.target;const onUI=tg.closest&&tg.closest('button,select,input,.panel,#menu,#pause,#dlg');
    for(const t of e.changedTouches){
      const st=G.state;
      if(st==='title')continue;
      if(tg.closest&&tg.closest('#tcBtns,#tcTop'))continue;
      if(tg.closest&&tg.closest('#tcStick')){if(sid===null&&st==='play'&&!G.paused){sid=t.identifier;const r=stick.getBoundingClientRect();sc={x:r.left+r.width/2,y:r.top+r.height/2};stickMove(t);e.preventDefault();}continue;}
      if(onUI)continue;
      e.preventDefault();
      if(st==='intro'){if(INTRO&&INTRO.t>2)INTRO.skip=true;continue;}
      if(st==='wake'){K.KeyW=true;setTimeout(()=>{K.KeyW=false;},60);continue;}
      if(st==='cine'){skipWait();continue;}
      if(st==='dialog'){dlgNext();continue;}
      if((st==='play'||freecam.on)&&!G.paused&&lid===null)onWorldStart(t);
    }
  },{passive:false});
  addEventListener('touchmove',e=>{
    for(const t of e.changedTouches){
      if(t.identifier===sid){stickMove(t);e.preventDefault();}
      else if(t.identifier===lid){
        const dx=t.clientX-lx,dy=t.clientY-ly;lx=t.clientX;ly=t.clientY;lmoved+=Math.abs(dx)+Math.abs(dy);
        const s=.0052;
        if(freecam.on){freecam.yaw-=dx*s;freecam.pitch=clamp(freecam.pitch-dy*s,-1.55,1.55);}
        else if(G.state==='play'&&!G.paused){P.yaw-=dx*s;P.pitch=clamp(P.pitch-dy*s,-1.55,1.55);}
        e.preventDefault();
      }
    }
  },{passive:false});
  const end=e=>{for(const t of e.changedTouches){if(t.identifier===sid)stickEnd();if(t.identifier===lid){lid=null;}}};
  addEventListener('touchend',end);addEventListener('touchcancel',end);
  // buttons
  root.querySelectorAll('button').forEach(b=>{
    const k=b.dataset.k;
    const down=e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');
      if(k==='Sprint'){K.__runTog=!K.__runTog;K.ShiftLeft=K.__runTog;b.classList.toggle('lit',K.__runTog);b.classList.remove('on');return;}
      if(b.dataset.tog){const v=!K[k];if(v)fire('keydown',k);else fire('keyup',k);b.classList.toggle('lit',v);b.classList.remove('on');return;}
      fire('keydown',k);};
    const up=e=>{e.preventDefault();b.classList.remove('on');if(b.dataset.hold)fire('keyup',k);else if(!b.dataset.tog&&k!=='Sprint')setTimeout(()=>fire('keyup',k),40);};
    b.addEventListener('touchstart',down,{passive:false});b.addEventListener('touchend',up,{passive:false});b.addEventListener('touchcancel',up,{passive:false});
  });
  // mobile-friendly texts
  const T='<b style="letter-spacing:.3em;font-size:11px;color:#9fd6ff">HOW TO PLAY</b><br>Left thumb: <b>joystick</b> to move (push far to run) &nbsp; Right side: <b>drag</b> to look all around<br><b>JUMP</b> jump, hold in air to glide &nbsp; <b>E</b> talk / read / pick up &nbsp; <b>RUN</b> toggle sprint &nbsp; <b>DUCK</b> crouch<br><b>VIEW</b> first / third person &nbsp; <b>JOURNAL</b> memories &nbsp; <b>II</b> pause &amp; settings<br><i>Goal: find the end of the world. Collect glowing memories.</i>';
  const mc=document.querySelector('#menu .glass');if(mc)mc.innerHTML=T;
  const ih=el('introHow');if(ih)ih.innerHTML=T;
  const ch=el('ctrlHint');if(ch)ch.textContent='Joystick move · drag to look · JUMP · E interact';
  window.HOWTO_TOUCH=T;
  // fullscreen on begin
  el('btnBegin').addEventListener('click',()=>{try{const d=document.documentElement;(d.requestFullscreen||d.webkitRequestFullscreen||function(){}).call(d);}catch(e){}try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{});}catch(e){}});
  addEventListener('contextmenu',e=>e.preventDefault());
  // lighter default quality on phones
  Q.mobile=true;
}
function touchUpdate(){
  if(!IS_TOUCH)return;
  const on=(G.state==='play'||freecam.on)&&!G.paused&&!el('journal').classList.contains('show')&&!el('help').classList.contains('show');
  document.body.classList.toggle('tplay',on);
}
