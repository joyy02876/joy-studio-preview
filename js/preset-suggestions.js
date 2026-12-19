// Rank available looks against simple measurements of the current preview.
export function suggestPresets(rgba, presets, limit=3) {
  let sum=0, sum2=0, sat=0, n=0;
  for(let i=0;i+3<rgba.length;i+=4) {
    const r=rgba[i]/255,g=rgba[i+1]/255,b=rgba[i+2]/255;
    const l=.2126*r+.7152*g+.0722*b;
    sum+=l;sum2+=l*l;sat+=Math.max(r,g,b)-Math.min(r,g,b);n++;
  }
  if(!n) return [];
  const mean=sum/n, contrast=Math.sqrt(Math.max(0,sum2/n-mean*mean)), color=sat/n;
  return presets.map(p=>{
    const a=p.adj||{}, reasons=[]; let score=0;
    if(mean<.42) {score+=(Number(a.shadows)||0)*.05; if(a.shadows>0) reasons.push('Lifts darker areas');}
    if(mean>.65) {score-= (Number(a.highlights)||0)*.05; if(a.highlights<0) reasons.push('Softens highlights');}
    if(contrast<.18) {score+=(Number(a.contrast)||0)*.05; if(a.contrast>0) reasons.push('Adds tonal separation');}
    if(contrast>.27) {score-=(Number(a.contrast)||0)*.04; if(a.contrast<0) reasons.push('Softens contrast');}
    if(color>.3) {score-=Math.max(0,Number(a.saturation)||0)*.03; if(a.saturation<0) {score+=1;reasons.push('Restrains strong colour');}}
    if(!reasons.length) reasons.push('Creative look');
    return {id:p.id,name:p.name,score,reasons};
  }).sort((a,b)=>b.score-a.score || a.name.localeCompare(b.name)).slice(0,limit);
}
