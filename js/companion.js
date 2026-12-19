const KEY='joy.companion.v1';
// Original, compact side-view artwork. Separate legs and tail animate while walking.
const cat=`<svg viewBox="0 0 96 56" aria-hidden="true">
 <defs><linearGradient id="cat-fur" x2=".2" y2="1"><stop stop-color="#e8bf8b"/><stop offset=".52" stop-color="#bd8052"/><stop offset="1" stop-color="#81543b"/></linearGradient></defs>
 <ellipse cx="47" cy="51" rx="35" ry="3" fill="#392a2550"/>
 <path class="cat-tail" d="M24 29C8 32 5 21 9 11Q12 5 16 9" fill="none" stroke="#976142" stroke-width="7" stroke-linecap="round"/>
 <g fill="#80543e"><path class="leg-back" d="M29 34l-3 12 5 4h8q2-3-3-4l3-12Z"/><path class="leg-front" d="M59 33l-1 12 5 5h8q2-3-4-5l2-14Z"/></g>
 <path d="M19 29Q21 19 35 19Q45 18 56 21L65 20Q70 15 76 17Q87 19 88 29L91 33Q87 37 79 38L68 36Q59 42 46 40L33 38Q21 39 19 29Z" fill="url(#cat-fur)" stroke="#80553e" stroke-width="1.5"/>
 <g fill="#af7450" stroke="#80553e" stroke-width="1"><path class="leg-front" d="M66 34l-2 11 5 5h9q1-3-5-5l2-12Z"/><path class="leg-back" d="M28 33q-2 7 1 12l-2 5h10q3-3-3-5l6-11Z"/></g>
 <path d="m68 22-1-13 10 9m2 0 7-9 1 16" fill="#c78e62" stroke="#80553e" stroke-width="1.5" stroke-linejoin="round"/>
 <path d="m70 18-1-5 5 5m8 0 3-5v8" fill="#da9a89"/>
 <path d="M75 29q5 3 11 1l4 3q-4 5-11 4l-5-3Z" fill="#e5c29b"/>
 <path class="cat-eye" d="M80 25q3-3 5 0-2 3-5 0" fill="#36342a"/><path d="m87 30 4 1-3 2Z" fill="#764a46"/>
 <g fill="none" stroke="#845638" stroke-width="1.8" opacity=".75"><path d="m33 21 3 8m4-9 4 8m5-6 3 7m7-7 2 6M22 27l6 5"/></g>
 <g stroke="#f0d5b5" stroke-width=".9" stroke-linecap="round"><path d="m85 33 9-2m-9 4 10 2m-12-2 7 5"/></g>
 </svg>`;
const owl=`<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#ad90d0" stroke="#63477d" stroke-width="2" d="M12 22 8 5l15 9q9-5 18 0L56 5l-4 18q9 14-1 29Q42 62 32 61 15 59 10 46 4 33 12 22Z"/><path fill="#e7d5e9" d="M15 26q7-14 17-2 10-13 18 2 4 12-7 18l-11 8-11-8q-11-6-6-18Z"/><g class="pet-eyes" fill="#413052"><circle cx="23" cy="30" r="5"/><circle cx="41" cy="30" r="5"/></g><path fill="#dfaa53" d="m28 35 4 7 4-7Z"/></svg>`;
const dog=`<svg viewBox="0 0 96 56" aria-hidden="true">
 <ellipse cx="46" cy="51" rx="34" ry="3" fill="#392a2550"/>
 <path d="M24 29Q9 29 7 15" fill="none" stroke="#916044" stroke-width="7" stroke-linecap="round"/>
 <g fill="#82543e"><path d="M27 33l-3 14 5 3h9l-4-5 5-12Z"/><path d="M58 33l-2 13 5 4h9l-5-5 3-12Z"/></g>
 <path d="M19 30q2-12 17-12l23 3q4-12 15-12 13 0 16 14l4 6q-2 8-13 9l-14-2q-16 8-35 2-12 0-13-8Z" fill="#c48e60" stroke="#80543e" stroke-width="1.5"/>
 <path d="M31 33l-3 13 5 4h9l-5-5 6-12m19 0-2 13 5 4h10l-6-5 4-12" fill="#af7450" stroke="#80543e" stroke-width="1"/>
 <path d="M70 13q-13-3-13 10 0 13 8 14 8-2 9-18Z" fill="#87543c" stroke="#704631" stroke-width="1.5"/>
 <path d="M78 25q8-2 13 3l3 3q-5 6-14 5l-4-4Z" fill="#e1b78c"/>
 <circle cx="81" cy="21" r="2.5" fill="#34261f"/><path d="m90 26 5 2-4 3Z" fill="#403029"/>
 <path d="M65 34q5 4 11 2" fill="none" stroke="#718b99" stroke-width="3"/>
 </svg>`;
export function initCompanion({getTheme}) {
  let prefs={enabled:true,quiet:false,pet:'theme'};
  try{prefs={...prefs,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}};
  const root=document.createElement('aside');root.className='companion';root.setAttribute('aria-label','Editing companion');
  root.innerHTML='<div class="pet-letter" role="status" aria-live="polite" hidden><button class="pet-dismiss" aria-label="Dismiss message">×</button><p></p></div><button class="pet-body" aria-label="Companion, drag to move"><span class="pet-art"></span><span class="pet-sleep">z z</span></button>';
  document.body.append(root);
  const body=root.querySelector('.pet-body'),letter=root.querySelector('.pet-letter'),text=letter.querySelector('p');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let x=Math.max(4,innerWidth-64),y=Math.max(4,innerHeight-62),tx=x,ty=y;
  let last=Date.now(),lastMessage=0,hideTimer,drag=null,moved=false,edits=0,pause=0,next=0,prev=0,frame=0,face=1;
  const bound=()=>{x=Math.max(2,Math.min(innerWidth-46,x));y=Math.max(2,Math.min(innerHeight-34,y));};
  const place=()=>{bound();root.style.left=x+'px';root.style.top=y+'px';root.classList.toggle('letter-below',y<150);root.classList.toggle('letter-left',x<250);};
  const message=(s,force=false)=>{
    if(!prefs.enabled||prefs.quiet||(!force && Date.now()-lastMessage<90000))return;
    lastMessage=Date.now();text.textContent=s;letter.hidden=false;clearTimeout(hideTimer);hideTimer=setTimeout(()=>letter.hidden=true,12000);
  };
  const pet=()=>prefs.pet==='theme'?(getTheme().pet||'cat'):prefs.pet;
  const update=()=>{
    const type=pet();root.hidden=!prefs.enabled;
    root.querySelector('.pet-art').innerHTML=type==='owl'?owl:type==='dog'?dog:cat;
    root.dataset.magic=String(type==='owl');
    if(!prefs.enabled||prefs.quiet)letter.hidden=true;
    if(prefs.enabled && !motion.matches && !frame)frame=requestAnimationFrame(animate);
    if((!prefs.enabled||motion.matches) && frame){cancelAnimationFrame(frame);frame=0;}
  };
  const animate=t=>{
    frame=prefs.enabled&&!motion.matches?requestAnimationFrame(animate):0;
    const dt=Math.min(.05,(t-prev)/1000||0);prev=t;
    if(!prefs.enabled||motion.matches||drag)return;
    if(t<pause) {root.classList.add('sleeping');root.classList.remove('walking');return;}
    root.classList.remove('sleeping');
    if(t>next || Math.hypot(tx-x,ty-y)<3) {
      tx=12+Math.random()*Math.max(1,innerWidth-64);ty=45+Math.random()*Math.max(1,innerHeight-90);
      next=t+120000;
      if(Math.random()<.18){pause=t+8000+Math.random()*10000;return;}
    }
    const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
    if(d>1){const step=Math.min(d,dt*20);x+=dx/d*step;y+=dy/d*step;if(Math.abs(dx)>2)face=dx>0?1:-1;
      root.classList.add('walking');root.style.setProperty('--pet-face',face);place();}
  };
  root.querySelector('.pet-dismiss').onclick=()=>letter.hidden=true;
  body.onclick=()=>{if(moved){moved=false;return;}last=Date.now();pause=performance.now()+9000;
    message(pet()==='owl'?'A letter from your owl ✦ Keep creating.':'Hello! Your editing buddy is here.',true);};
  body.onkeydown=e=>{
    const delta={ArrowLeft:[-30,0],ArrowRight:[30,0],ArrowUp:[0,-30],ArrowDown:[0,30]}[e.key];
    if(!delta)return;e.preventDefault();x+=delta[0];y+=delta[1];place();next=0;pause=performance.now()+5000;
  };
  body.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,startX:x,startY:y};moved=false;body.setPointerCapture(e.pointerId);};
  body.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)<4&&!moved)return;
    moved=true;x=drag.startX+dx;y=drag.startY+dy;place();};
  body.onpointerup=body.onpointercancel=()=>{if(moved){tx=x;ty=y;next=0;pause=performance.now()+5000;}drag=null;};
  addEventListener('resize',()=>{place();next=0;});
  motion.addEventListener?.('change',update);
  update();place();
  return {update,message,activity:()=>{last=Date.now();if(++edits%3===0)message(pet()==='owl'?'A letter from your owl ✦ Lovely progress. Keep editing!':'Nice work! Your edits are coming along.');},
    preferences:()=>({...prefs}),configure:p=>{prefs={...prefs,...p};save();update();}};
}
