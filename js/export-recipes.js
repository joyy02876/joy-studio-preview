// Export recipes are local preferences. Dimensions preserve the image aspect ratio.
export const BUILTIN_RECIPES = [
  {id:'full',name:'Full resolution',format:'jpeg',quality:92,maxSize:0,suffix:'_joy'},
  {id:'gallery',name:'Client gallery',format:'jpeg',quality:90,maxSize:3000,suffix:'_gallery'},
  {id:'social',name:'Social media',format:'jpeg',quality:85,maxSize:2048,suffix:'_social'},
  {id:'original',name:'Original RAW',format:'raw',quality:92,maxSize:0,suffix:'_joy'},
];
export function cleanRecipe(r) {
  return {id:String(r.id||''),name:String(r.name||'Recipe').trim().slice(0,48)||'Recipe',
    format:['jpeg','png','png16','raw','both'].includes(r.format)?r.format:'jpeg',
    quality:Math.max(10,Math.min(100,Math.round(Number(r.quality)||92))),
    maxSize:Math.max(0,Math.min(12000,Math.round(Number(r.maxSize)||0))),
    suffix:String(r.suffix??'_joy').replace(/[\\/:*?"<>|]/g,'-').slice(0,24)};
}
export function exportDimensions(w,h,maxSize) {
  const scale=maxSize>0?Math.min(1,maxSize/Math.max(w,h)):1;
  return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))];
}
