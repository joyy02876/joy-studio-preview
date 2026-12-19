const KEY='joy.companion.v1';
const owl=`<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#9273ca" stroke="#49356b" stroke-width="3" d="M19 34 12 10 34 21 Q50 14 67 21 L88 10 81 35 Q94 48 82 73 Q70 91 50 91 Q26 91 17 71 Q7 49 19 34Z"/><path fill="#e7d9fa" d="M24 42 Q31 22 49 39 Q68 20 79 42 Q82 62 66 69 L50 78 34 69 Q18 61 24 42Z"/><g class="pet-eyes" fill="#30223e"><circle cx="35" cy="47" r="7"/><circle cx="65" cy="47" r="7"/></g><path fill="#e7ac49" d="m44 53 6 9 6-9Z"/><path d="m35 76 4 4 4-4m14 0 4 4 4-4" fill="none" stroke="#6b5098" stroke-width="3"/></svg>`;
const cat=`<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#edb884" stroke="#8d5941" stroke-width="3" d="M19 39 19 12 40 27 Q50 23 61 27 L82 12 81 40 Q94 53 82 74 Q69 89 49 89 Q26 89 17 72 Q8 55 19 39Z"/><path fill="#e89589" d="m24 22 3 16 10-8Zm51 0-3 16-10-8Z"/><g class="pet-eyes" fill="#43302c"><ellipse cx="34" cy="49" rx="5" ry="7"/><ellipse cx="66" cy="49" rx="5" ry="7"/></g><path fill="#a75c60" d="m44 58 6 6 6-6Z"/><path d="M50 64q-4 8-11 3m11-3q4 8 11 3M24 59l-13-3m14 9-13 3m64-9 13-3m-13 9 13 3" fill="none" stroke="#8d5941" stroke-width="2"/></svg>`;
export function initCompanion({getTheme}) {
  let prefs={enabled:true,quiet:false};
  try {prefs={...prefs,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}};
  const root=document.createElement('aside');root.className='companion';root.setAttribute('aria-label','Editing companion');
  root.innerHTML='<div class="pet-letter" role="status" aria-live="polite" hidden><button class="pet-dismiss" aria-label="Dismiss message">×</button><p></p></div><button class="pet-body" aria-label="Companion"><span class="pet-art"></span><span class="pet-sleep">z z</span></button>';
  document.body.append(root);
  const body=root.querySelector('.pet-body'),letter=root.querySelector('.pet-letter'),text=letter.querySelector('p');
  let last=Date.now(),lastMessage=0,hideTimer,drag=null,moved=false,edits=0;
  const message=(s,force=false)=>{
    if(!prefs.enabled||prefs.quiet||(!force && Date.now()-lastMessage<90000))return;
    lastMessage=Date.now();text.textContent=s;letter.hidden=false;clearTimeout(hideTimer);hideTimer=setTimeout(()=>letter.hidden=true,12000);
  };
  const update=()=>{
    const theme=getTheme();root.hidden=!prefs.enabled;
    root.querySelector('.pet-art').innerHTML=theme.pet==='owl'?owl:cat;
    root.dataset.magic=String(theme.pet==='owl');
    if(!prefs.enabled||prefs.quiet)letter.hidden=true;
  };
  root.querySelector('.pet-dismiss').onclick=()=>letter.hidden=true;
  body.onclick=()=>{if(moved){moved=false;return;}last=Date.now();root.classList.remove('sleeping');message(getTheme().pet==='owl'?'A note from your owl ✦ Keep creating.':'Hello! Your editing buddy is here.',true);};
  body.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,left:root.getBoundingClientRect().left,top:root.getBoundingClientRect().top};moved=false;body.setPointerCapture(e.pointerId);};
  body.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)<5&&!moved)return;moved=true;root.classList.add('dragged');
    root.style.left=Math.max(0,Math.min(innerWidth-root.offsetWidth,drag.left+dx))+'px';root.style.top=Math.max(0,Math.min(innerHeight-root.offsetHeight,drag.top+dy))+'px';root.style.right='auto';root.style.bottom='auto';};
  body.onpointerup=body.onpointercancel=()=>drag=null;
  setInterval(()=>{root.classList.toggle('sleeping',Date.now()-last>45000);},5000);
  update();
  return {update,message,activity:()=>{last=Date.now();root.classList.remove('sleeping');if(++edits%3===0)message(getTheme().pet==='owl'?'A letter from your owl ✦ Lovely progress. Keep editing!':'Nice work! Your edits are coming along.');},
    preferences:()=>({...prefs}),configure:p=>{prefs={...prefs,...p};save();update();}};
}
