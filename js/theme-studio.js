export const CREATION_KEY='joy.creation.v1';
const hues={red:0,orange:28,amber:40,gold:43,yellow:55,lime:90,green:135,teal:175,cyan:190,blue:215,indigo:245,purple:270,violet:275,lavender:265,pink:330,rose:345,brown:28,gray:0,grey:0,neutral:0};
const finishes=['clean','soft','bold','ornate'];
function hexHue(hex) {
  const rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;
  if(!d)return 0;
  return ((max===rgb[0]?(rgb[1]-rgb[2])/d:max===rgb[1]?(rgb[2]-rgb[0])/d+2:(rgb[0]-rgb[1])/d+4)*60+360)%360;
}
export function designTheme(prompt,previous={}) {
  const text=String(prompt||'').trim().toLowerCase();
  if(!text)return {...previous};
  const words=text.match(/[a-z]+/g)||[],colors=words.filter(w=>Object.hasOwn(hues,w));
  const hex=text.match(/#([0-9a-f]{6})\b/i);
  let hash=0;for(const ch of text)hash=(hash*31+ch.charCodeAt(0))>>>0;
  const hue=hex?hexHue(hex[1]):colors.length?hues[colors[0]]:hash%360;
  const accentHue=colors.length>1?hues[colors[1]]:(hue+25)%360;
  const finish=/ornate|decorative|vintage|classic|elegant/.test(text)?'ornate':
    /bold|bright|sharp|angular/.test(text)?'bold':/soft|rounded|gentle|pastel|cozy/.test(text)?'soft':'clean';
  return {...previous,name:'Your Own Creation',world:'custom',hue,accentHue,finish,
    neutral:/\b(gray|grey|neutral|monochrome)\b/.test(text),
    pet:/\bowl\b/.test(text)?'owl':/\bdog\b/.test(text)?'dog':/\bcat\b/.test(text)?'cat':previous.pet||'cat',
    dark:/\b(dark|night|midnight)\b/.test(text)?true:/\b(light|daylight)\b/.test(text)?false:!!previous.dark};
}
export function readCreation() {
  try {
    const c=JSON.parse(localStorage.getItem(CREATION_KEY)||'null');
    if(c && Number.isFinite(c.hue))return {...c,hue:Math.max(0,Math.min(360,c.hue)),
      world:c.world||(c.pet==='owl'?'wizard':'custom'),finish:finishes.includes(c.finish)?c.finish:'clean'};
  } catch {}
  return {name:'Your Own Creation',hue:267,accentHue:280,pet:'cat',world:'custom',finish:'soft',dark:true};
}
export function saveCreation(c) {try{localStorage.setItem(CREATION_KEY,JSON.stringify(c));}catch{}}
export function applyCreation(c,enabled,mode) {
  const root=document.documentElement;
  for(const k of ['bg','panel','panel-2','line','line-soft','line-strong','fg','dim','dim-2','accent','accent-strong','accent-soft','on-accent','sel-bg','sel-border','sel-fg','hover-border','kbd-bg','code-bg','code-fg','topbar-bg','ws-bg','stage-bg','nav-active-bg','nav-active-fg','home-art'])root.style.removeProperty('--'+k);
  delete root.dataset.world;delete root.dataset.finish;
  if(!enabled)return;
  root.dataset.world=c.world==='wizard'?'wizard':c.world==='purple'?'purple':'custom';
  root.dataset.finish=finishes.includes(c.finish)?c.finish:'clean';
  const h=c.hue,dark=mode==='dark',col=(s,l)=>'hsl('+h+' '+(c.neutral?s*.08:s)+'% '+l+'%)';
  const vars=dark?{bg:col(24,9),panel:col(23,13),'panel-2':col(24,17),line:col(22,24),'line-soft':col(20,19),'line-strong':col(25,32),fg:col(28,94),dim:col(17,70),'dim-2':col(14,60),accent:col(72,72),'accent-strong':col(72,65),'on-accent':col(35,10),'ws-bg':col(25,7),'stage-bg':col(25,7),'sel-fg':col(25,94),'nav-active-fg':col(25,94)}:
  {bg:col(35,96),panel:col(40,99),'panel-2':col(32,92),line:col(25,83),'line-soft':col(26,89),'line-strong':col(27,72),fg:col(32,16),dim:col(16,38),'dim-2':col(15,45),accent:col(65,36),'accent-strong':col(65,29),'on-accent':'#fff','ws-bg':col(30,90),'stage-bg':col(30,90),'sel-fg':col(35,15),'nav-active-fg':col(35,15)};
  Object.assign(vars,{'accent-soft':col(45,dark?23:88),'sel-bg':col(40,dark?23:88),'sel-border':col(45,dark?45:65),'hover-border':col(28,dark?34:72),'kbd-bg':col(25,dark?18:91),'code-bg':col(25,dark?18:91),'code-fg':col(55,dark?78:30),'topbar-bg':vars.panel,'nav-active-bg':col(40,dark?23:88),'home-art':'linear-gradient(145deg,'+col(48,dark?22:93)+','+col(34,dark?10:82)+')'});
  if(Number.isFinite(c.accentHue)&&!c.neutral) {
    vars.accent='hsl('+c.accentHue+' 72% '+(dark?72:36)+'%)';
    vars['accent-strong']='hsl('+c.accentHue+' 65% '+(dark?65:29)+'%)';
  }
  for(const [k,v] of Object.entries(vars))root.style.setProperty('--'+k,v);
}
export async function designThemeWithAssistant(prompt,previous) {
  const fallback=designTheme(prompt,previous),model=globalThis.LanguageModel;
  if(!model?.availability||!model?.create)return {theme:fallback,source:'local designer'};
  let session;
  try {
    if(await model.availability()!=='available')return {theme:fallback,source:'local designer'};
    session=await model.create();
    const result=await session.prompt('Return JSON for a photo editor appearance. Use hue and accentHue (0-360), finish (clean, soft, bold, ornate), dark (boolean), neutral (boolean), pet (cat, owl or dog). Description: '+String(prompt).slice(0,500));
    const j=JSON.parse(result.match(/\{[\s\S]*\}/)?.[0]||'{}');
    if(!Number.isFinite(j.hue))throw new Error('Invalid palette');
    return {theme:{...fallback,hue:Math.max(0,Math.min(360,j.hue)),
      accentHue:Number.isFinite(j.accentHue)?Math.max(0,Math.min(360,j.accentHue)):fallback.accentHue,
      finish:finishes.includes(j.finish)?j.finish:fallback.finish,
      dark:typeof j.dark==='boolean'?j.dark:fallback.dark,neutral:typeof j.neutral==='boolean'?j.neutral:fallback.neutral,
      pet:['cat','owl','dog'].includes(j.pet)?j.pet:fallback.pet},source:'on-device model'};
  } catch {return {theme:fallback,source:'local designer'};}
  finally {session?.destroy?.();}
}
