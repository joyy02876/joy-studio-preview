// Estimate lateral chromatic aberration from neutral, high-contrast edges.
// Coefficients are radial channel shifts relative to the green channel.
export const CA_SCALE=.012;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function estimateCA(data,w,h) {
  if(w<16||h<16||data.length!==w*h*4)return null;
  const sample=(x,y,c)=>{
    x=clamp(x,0,w-1);y=clamp(y,0,h-1);
    const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),a=x-x0,b=y-y0;
    return (data[(y0*w+x0)*4+c]*(1-a)+data[(y0*w+x1)*4+c]*a)*(1-b)
      +(data[(y1*w+x0)*4+c]*(1-a)+data[(y1*w+x1)*4+c]*a)*b;
  };
  const edges=[];
  for(let y=3;y<h-3;y+=2)for(let x=3;x<w-3;x+=2) {
    const dx=x-(w-1)/2,dy=y-(h-1)/2,r=Math.hypot(dx/w,dy/h);
    if(r<.24)continue;
    const m=[0,1,2].map(c=>sample(x,y,c));
    if(Math.max(...m)-Math.min(...m)>55)continue;
    const gx=sample(x+1,y,1)-sample(x-1,y,1),gy=sample(x,y+1,1)-sample(x,y-1,1);
    if(Math.hypot(gx,gy)<24)continue;
    const radial=Math.abs(gx*dx/w+gy*dy/h);
    if(radial<8)continue;
    edges.push([x,y,dx,dy]);
  }
  if(edges.length<32)return null;
  const solve=c=>{
    const cost=k=>{
      let sum=0;
      for(const [x,y,dx,dy] of edges) {
        const v=sample(x-dx*k,y-dy*k,c),g=sample(x,y,1);
        // Robust loss limits the influence of coloured edges.
        const d=Math.abs(v-g);sum+=d<18?d*d:36*d-324;
      }
      return sum/edges.length;
    };
    const zero=cost(0);let best=0,score=zero;
    for(let v=-100;v<=100;v+=5){const s=cost(v/100*CA_SCALE);if(s<score){score=s;best=v;}}
    return {value:score<zero*.96?best:0,improvement:zero?1-score/zero:0};
  };
  const red=solve(0),blue=solve(2);
  return {ca:red.value,caBlue:blue.value,edges:edges.length,confidence:Math.max(red.improvement,blue.improvement)};
}
export function sharpeningMask(data,w,h,radius=1.25,amount=1) {
  const out=new Uint8ClampedArray(data.length),lum=new Float32Array(w*h);
  for(let i=0;i<lum.length;i++)lum[i]=(.2126*data[i*4]+.7152*data[i*4+1]+.0722*data[i*4+2])/255;
  const sample=(x,y)=>{
    x=clamp(x,0,w-1);y=clamp(y,0,h-1);
    const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),a=x-x0,b=y-y0;
    return (lum[y0*w+x0]*(1-a)+lum[y0*w+x1]*a)*(1-b)+(lum[y1*w+x0]*(1-a)+lum[y1*w+x1]*a)*b;
  };
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let blur=0;
    for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++)blur+=sample(x+k*radius/2,y+j*radius/2);
    const t=clamp((Math.abs(lum[y*w+x]-blur/25)-.02)/.16,0,1),edge=t*t*(3-2*t);
    const m=Math.round(255*((1-amount)+amount*edge)),i=(y*w+x)*4;
    out[i]=out[i+1]=out[i+2]=m;out[i+3]=255;
  }
  return out;
}
