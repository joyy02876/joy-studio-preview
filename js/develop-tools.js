const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function rgbHsl(r,g,b) {
  r/=255;g/=255;b/=255;
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,l=(hi+lo)/2;
  if(d<1e-6)return [0,0,l];
  const h=hi===r?(g-b)/d+(g<b?6:0):hi===g?(b-r)/d+2:(r-g)/d+4;
  return [h/6,d/(1-Math.abs(2*l-1)),l];
}
export function pointWeight(h,s,l,ph,ps,pl,range) {
  const dh=Math.min(Math.abs(h-ph),1-Math.abs(h-ph));
  const dist=Math.hypot(dh*2*Math.max(.2,Math.min(s,ps)),(s-ps)*.35,(l-pl)*.55);
  const t=clamp(1-dist/Math.max(.015,range*.55),0,1);
  return t*t*(3-2*t);
}
export function gradientMask(kind,x,y,size=192) {
  const out=new Uint8Array(size*size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const px=i/(size-1),py=j/(size-1);
    let t=kind==='radial'?1-Math.hypot(px-x,py-y)/.38:(py-y)/.45+.5;
    t=clamp(t,0,1);out[j*size+i]=Math.round(255*t*t*(3-2*t));
  }
  return out;
}
// Estimate convergence from near-vertical edges. Returns null when evidence is weak.
export function estimateVertical(image) {
  const n=256,c=document.createElement('canvas');c.width=c.height=n;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,n,n);
  const data=ctx.getImageData(0,0,n,n).data,gray=new Float32Array(n*n);
  for(let i=0;i<gray.length;i++)gray[i]=.2126*data[i*4]+.7152*data[i*4+1]+.0722*data[i*4+2];
  let num=0,den=0,count=0;
  for(let y=3;y<n-3;y+=2)for(let x=3;x<n-3;x+=2){
    const i=y*n+x,gx=gray[i+1]-gray[i-1],gy=gray[i+n]-gray[i-n];
    if(Math.abs(gx)<24 || Math.abs(gy)>Math.abs(gx)*.65)continue;
    const pos=(x-n/2)/n;if(Math.abs(pos)<.12)continue;
    const slope=-gy/gx,weight=Math.min(100,Math.abs(gx));
    num+=weight*pos*slope;den+=weight*pos*pos;count++;
  }
  return count<45||den<10?null:clamp(Math.round(-num/den/1.6*100),-75,75);
}

// Estimate noise from the least textured patches in a small preview.
export function estimateNoise(data,w,h) {
  const samples=[];
  for(let y=2;y<h-2;y+=3)for(let x=2;x<w-2;x+=3){
    const i=(y*w+x)*4,j=i+4,k=i+w*4;
    const a=[0,1,2].map(c=>Math.abs(data[i+c]-(data[j+c]+data[k+c])/2));
    const l=.2126*a[0]+.7152*a[1]+.0722*a[2];
    const chroma=(Math.abs(a[0]-a[1])+Math.abs(a[2]-a[1]))/2;
    samples.push([l,chroma]);
  }
  if(!samples.length)return {luma:0,color:0};
  samples.sort((a,b)=>a[0]-b[0]);
  const flat=samples.slice(0,Math.max(1,Math.floor(samples.length*.25)));
  const l=flat.reduce((s,v)=>s+v[0],0)/flat.length,c=flat.reduce((s,v)=>s+v[1],0)/flat.length;
  return {luma:Math.round(clamp(l*5,0,75)),color:Math.round(clamp(c*7,0,85))};
}
