// Local theme designer. Prompts are interpreted on-device into accessible palettes.
export const CREATION_KEY='joy.creation.v1';
const styles=[
  [/harry potter|hogwarts|wizard|magic|enchanted/i,'Wizard Library',267,'owl','✦'],
  [/space|galaxy|cosmic|sci.fi|astronaut/i,'Cosmic Studio',248,'star','✧'],
  [/forest|nature|moss|cottage|woodland/i,'Woodland',142,'cat','❧'],
  [/ocean|sea|water|marine|beach/i,'Ocean Studio',193,'cat','≈'],
  [/cyber|neon|futur|gaming/i,'Neon Circuit',315,'cat','◇'],
  [/pink|pastel|kawaii|cute|candy/i,'Pastel Play',330,'cat','♡'],
  [/sunset|sunny|orange|gold|warm/i,'Golden Hour',32,'cat','✺'],
  [/blue|ice|cool/i,'Blue Hour',210,'cat','✧'],
  [/purple|violet|lavender/i,'Lavender Studio',270,'cat','✦'],
];
export function designTheme(prompt,previous={}) {
  const match=styles.find(([re])=>re.test(prompt));
  const hex=prompt.match(/#([0-9a-f]{6})\b/i);
  let hue=match?.[2]??Number(previous.hue??265);
  if(hex) {
    const rgb=[0,2,4].map(i=>parseInt(hex[1].slice(i,i+2),16)/255),max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;
    if(d) hue=((max===rgb[0]?(rgb[1]-rgb[2])/d:max===rgb[1]?(rgb[2]-rgb[0])/d+2:(rgb[0]-rgb[1])/d+4)*60+360)%360;
  }
  const name=match?.[1] || (prompt.trim().slice(0,32)||previous.name||'My Creation');
  return {name,hue,world:match?.[3]==='owl'?'wizard':'custom',accentHue:match?.[3]==='owl'?42:(hue+25)%360,pet:match?.[3]||previous.pet||'cat',symbol:match?.[4]||previous.symbol||'✦',
    dark:/dark|night|midnight/i.test(prompt)?true:/light|bright|daylight/i.test(prompt)?false:!!previous.dark};
}
export function readCreation() {
  try {const c=JSON.parse(localStorage.getItem(CREATION_KEY)||'null');
    if(c && Number.isFinite(c.hue))return {...c,world:c.world||(c.pet==='owl'?'wizard':'custom'),hue:Math.max(0,Math.min(360,c.hue))};
  } catch {}
  return {name:'My Creation',hue:267,accentHue:42,pet:'owl',symbol:'✦',world:'wizard',dark:true};
}
export function saveCreation(c) {try{localStorage.setItem(CREATION_KEY,JSON.stringify(c));}catch{}}
export function applyCreation(c,enabled,mode) {
  const root=document.documentElement;
  for(const k of ['bg','panel','panel-2','line','line-soft','line-strong','fg','dim','dim-2','accent','accent-strong','accent-soft','on-accent','sel-bg','sel-border','sel-fg','hover-border','kbd-bg','code-bg','code-fg','topbar-bg','ws-bg','stage-bg','nav-active-bg','nav-active-fg','home-art'])root.style.removeProperty('--'+k);
  delete root.dataset.world;
  if(!enabled)return;
  root.dataset.world=c.world==='wizard'?'wizard':c.world==='purple'?'purple':'custom';
  const h=c.hue,dark=mode==='dark', col=(s,l)=>'hsl('+h+' '+s+'% '+l+'%)';
  const vars=dark?{bg:col(24,9),panel:col(23,13),'panel-2':col(24,17),line:col(22,24),'line-soft':col(20,19),'line-strong':col(25,32),fg:col(28,94),dim:col(17,70),'dim-2':col(14,60),accent:col(72,72),'accent-strong':col(72,65),'on-accent':col(35,10),'ws-bg':col(25,7),'stage-bg':col(25,7),'sel-fg':col(25,94),'nav-active-fg':col(25,94)}:
  {bg:col(35,96),panel:col(40,99),'panel-2':col(32,92),line:col(25,83),'line-soft':col(26,89),'line-strong':col(27,72),fg:col(32,16),dim:col(16,38),'dim-2':col(15,45),accent:col(65,36),'accent-strong':col(65,29),'on-accent':'#fff','ws-bg':col(30,90),'stage-bg':col(30,90),'sel-fg':col(35,15),'nav-active-fg':col(35,15)};
  Object.assign(vars,{'accent-soft':col(45,dark?23:88),'sel-bg':col(40,dark?23:88),'sel-border':col(45,dark?45:65),'hover-border':col(28,dark?34:72),'kbd-bg':col(25,dark?18:91),'code-bg':col(25,dark?18:91),'code-fg':col(55,dark?78:30),'topbar-bg':vars.panel,'nav-active-bg':col(40,dark?23:88),'home-art':'linear-gradient(145deg,'+col(48,dark?22:93)+','+col(34,dark?10:82)+')'});
  if(Number.isFinite(c.accentHue)) {
    vars.accent='hsl('+c.accentHue+' 72% '+(dark?72:36)+'%)';
    vars['accent-strong']='hsl('+c.accentHue+' 65% '+(dark?65:29)+'%)';
  }
  for(const [k,v] of Object.entries(vars))root.style.setProperty('--'+k,v);
}
export async function designThemeWithAssistant(prompt,previous) {
  const fallback=designTheme(prompt,previous);
  if(fallback.world==='wizard')return {theme:fallback,source:'wizard preset'};
  const model=globalThis.LanguageModel;
  if(!model?.availability || !model?.create)return {theme:fallback,source:'local palette designer'};
  let session;
  try {
    if(await model.availability()!=='available')return {theme:fallback,source:'local palette designer'};
    session=await model.create();
    const result=await session.prompt('Design a photo editor colour palette. Return only JSON with name (max 40 characters), hue (0-360), accentHue (0-360), pet ("cat" or "owl"), dark (boolean). User description: '+prompt.slice(0,500));
    const json=JSON.parse(result.match(/\{[\s\S]*\}/)?.[0]||'{}');
    if(!Number.isFinite(json.hue))throw new Error('Invalid palette');
    return {theme:{...fallback,name:String(json.name||fallback.name).slice(0,40),
      hue:Math.max(0,Math.min(360,json.hue)),accentHue:Math.max(0,Math.min(360,Number(json.accentHue)||json.hue)),
      pet:json.pet==='owl'?'owl':'cat',dark:typeof json.dark==='boolean'?json.dark:fallback.dark},source:'on-device model'};
  } catch {return {theme:fallback,source:'local palette designer'};}
  finally {session?.destroy?.();}
}
