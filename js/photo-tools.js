// Small, deterministic image analysis tools. Input pixels are sRGB RGBA.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function colorStats(data) {
  let n=0,r=0,g=0,b=0,l=0,l2=0,s=0;
  for(let i=0;i<data.length;i+=4) {
    if(data[i+3]<128)continue;
    const R=data[i]/255,G=data[i+1]/255,B=data[i+2]/255;
    const y=.2126*R+.7152*G+.0722*B,hi=Math.max(R,G,B),lo=Math.min(R,G,B);
    n++;r+=R;g+=G;b+=B;l+=y;l2+=y*y;s+=hi>0?(hi-lo)/hi:0;
  }
  if(!n)return null;
  const mean=l/n;
  return {r:r/n,g:g/n,b:b/n,l:mean,spread:Math.sqrt(Math.max(0,l2/n-mean*mean)),sat:s/n};
}
export function matchAdjustments(source,reference) {
  if(!source||!reference)return null;
  const rb=x=>(x.r-x.b)/Math.max(.08,x.r+x.b);
  const gm=x=>(x.g-(x.r+x.b)/2)/Math.max(.08,(x.r+x.b)/2);
  return {
    temp:Math.round(clamp((rb(reference)-rb(source))/.35*100,-35,35)),
    tint:Math.round(clamp((gm(source)-gm(reference))/.18*100,-35,35)),
    exposure:Math.round(clamp(Math.log2(Math.max(.03,reference.l)/Math.max(.03,source.l)),-1,1)*100)/100,
    contrast:Math.round(clamp((reference.spread-source.spread)*180,-25,25)),
    vibrance:Math.round(clamp((reference.sat-source.sat)*100,-30,30))
  };
}
export function luminanceMask(data,range) {
  const out=new Uint8Array(data.length/4);
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  for(let i=0;i<out.length;i++){
    const k=i*4,y=(.2126*data[k]+.7152*data[k+1]+.0722*data[k+2])/255;
    const v=range==='shadows'?1-smooth((y-.15)/.45):
      range==='highlights'?smooth((y-.4)/.45):
      smooth((y-.12)/.3)*(1-smooth((y-.58)/.3));
    out[i]=Math.round(255*v);
  }
  return out;
}
export function clippingPixels(data) {
  const out=new Uint8ClampedArray(data.length);
  for(let i=0;i<data.length;i+=4) {
    if(Math.max(data[i],data[i+1],data[i+2])>=250)out.set([255,55,55,180],i);
    else if(Math.max(data[i],data[i+1],data[i+2])<=5)out.set([55,120,255,180],i);
  }
  return out;
}
export function hueBand(r,g,b) {
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
  if(hi===0||d/hi<.08||d<4)return null;
  let h=hi===r?60*((g-b)/d):hi===g?60*((b-r)/d+2):60*((r-g)/d+4);
  h=(h+360)%360;
  const bands={red:0,orange:30,yellow:52,green:120,aqua:180,blue:215,purple:265,magenta:320};
  return Object.entries(bands).reduce((best,p)=>Math.min(Math.abs(p[1]-h),360-Math.abs(p[1]-h))<Math.min(Math.abs(best[1]-h),360-Math.abs(best[1]-h))?p:best)[0];
}
