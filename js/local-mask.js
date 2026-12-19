// On-device seeded region selection. The mask is a soft, connected colour region.
export const MASK_SIZE = 96;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
export function selectRegion(rgba, width, height, sx, sy, tolerance = 30) {
  if (width < 2 || height < 2 || rgba.length !== width*height*4) throw new Error('Invalid image');
  const x = clamp(Math.round(sx*(width-1)),0,width-1), y = clamp(Math.round(sy*(height-1)),0,height-1);
  const seed = y*width+x, at = seed*4, rgb = [rgba[at],rgba[at+1],rgba[at+2]];
  const limit = clamp(tolerance,10,150);
  const dist = i => Math.sqrt(((rgba[i*4]-rgb[0])**2 + (rgba[i*4+1]-rgb[1])**2 + (rgba[i*4+2]-rgb[2])**2)/3);
  const seen = new Uint8Array(width*height), queue = new Int32Array(width*height);
  let head=0, tail=0; queue[tail++]=seed; seen[seed]=1;
  const hard = new Uint8Array(width*height);
  while(head<tail) {
    const i=queue[head++], d=dist(i);
    if(d>limit) continue;
    hard[i]=Math.round(255*clamp((limit-d)/(limit*.35),0,1));
    const xx=i%width, yy=Math.floor(i/width);
    for(const j of [xx>0?i-1:-1,xx+1<width?i+1:-1,yy>0?i-width:-1,yy+1<height?i+width:-1]) {
      if(j>=0 && !seen[j]) { seen[j]=1; if(dist(j)<=limit) queue[tail++]=j; }
    }
  }
  // A small box filter softens the boundary without selecting disconnected regions.
  const soft = new Uint8Array(hard.length);
  for(let yy=0;yy<height;yy++) for(let xx=0;xx<width;xx++) {
    let sum=0,n=0;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
      const a=xx+dx,b=yy+dy;
      if(a>=0&&a<width&&b>=0&&b<height) {sum+=hard[b*width+a];n++;}
    }
    soft[yy*width+xx]=Math.round(sum/n);
  }
  return soft;
}
function base64(bytes) {
  let s='';for(const b of bytes)s+=String.fromCharCode(b);
  return btoa(s);
}
export function encodeMask(bytes) {
  if(bytes.length===192*192) {
    const runs=[];
    for(let i=0;i<bytes.length;) {
      let count=1;while(count<255 && i+count<bytes.length && bytes[i+count]===bytes[i])count++;
      runs.push(count,bytes[i]);i+=count;
    }
    if(runs.length+3<bytes.length) return 'r1:'+base64(runs);
  }
  return base64(bytes);
}
export function decodeMask(data) {
  if(data.startsWith('r1:')) {
    const s=atob(data.slice(3));if(s.length%2)throw new Error('Invalid mask');
    const out=new Uint8Array(192*192);let n=0;
    for(let i=0;i<s.length;i+=2) {
      const count=s.charCodeAt(i);if(!count || n+count>out.length)throw new Error('Invalid mask');
      out.fill(s.charCodeAt(i+1),n,n+count);n+=count;
    }
    if(n!==out.length)throw new Error('Invalid mask');
    return out;
  }
  const s=atob(data);return Uint8Array.from(s,c=>c.charCodeAt(0));
}

export function validMask(m) {
  if(!m || typeof m.data!=='string' || m.data.length>90000) return null;
  try { if(![96*96,192*192].includes(decodeMask(m.data).length)) return null; } catch { return null; }
  return { data:m.data, kind:typeof m.kind==='string'?m.kind:'region', orientation:((Math.round(Number(m.orientation)||0)%4)+4)%4,
    exposure:clamp(Number(m.exposure)||0,-2,2),
    contrast:clamp(Number(m.contrast)||0,-100,100), highlights:clamp(Number(m.highlights)||0,-100,100),
    shadows:clamp(Number(m.shadows)||0,-100,100),
    temp:clamp(Number(m.temp)||0,-100,100),tint:clamp(Number(m.tint)||0,-100,100),
    texture:clamp(Number(m.texture)||0,-100,100),clarity:clamp(Number(m.clarity)||0,-100,100),
    dehaze:clamp(Number(m.dehaze)||0,-100,100), saturation:clamp(Number(m.saturation)||0,-100,100),
    invert:!!m.invert, x:clamp(Number(m.x)||0,0,1), y:clamp(Number(m.y)||0,0,1),
    tolerance:clamp(Number(m.tolerance)||30,10,150) };
}
export function maskCanvas(mask, orientation=0, crop={x:0,y:0,w:1,h:1}) {
  const bytes=decodeMask(mask.data), size=Math.round(Math.sqrt(bytes.length));
  const raw=document.createElement('canvas'); raw.width=raw.height=size;
  const ctx=raw.getContext('2d'), im=ctx.createImageData(size,size);
  for(let i=0;i<bytes.length;i++) { im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=255; im.data[i*4+3]=mask.invert?255-bytes[i]:bytes[i]; }
  ctx.putImageData(im,0,0);
  const rotated=document.createElement('canvas'); rotated.width=rotated.height=size;
  const r=rotated.getContext('2d'); r.translate(size/2,size/2);r.rotate((((orientation-mask.orientation)%4+4)%4)*Math.PI/2);r.drawImage(raw,-size/2,-size/2);
  const out=document.createElement('canvas');out.width=out.height=size;
  out.getContext('2d').drawImage(rotated,crop.x*size,crop.y*size,crop.w*size,crop.h*size,0,0,size,size);
  return out;
}

// Estimate a likely foreground seed by comparing interior patches with the border.
export function suggestSeed(rgba, width, height) {
  if (width<3 || height<3 || rgba.length!==width*height*4) return {x:.5,y:.5};
  const border=[0,0,0]; let n=0;
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    if(x>1 && y>1 && x<width-2 && y<height-2) continue;
    const i=(y*width+x)*4; for(let c=0;c<3;c++) border[c]+=rgba[i+c]; n++;
  }
  for(let c=0;c<3;c++) border[c]/=n;
  let best=-Infinity, point={x:.5,y:.5};
  for(let y=2;y<height-2;y+=2) for(let x=2;x<width-2;x+=2) {
    const i=(y*width+x)*4;
    const contrast=Math.hypot(rgba[i]-border[0],rgba[i+1]-border[1],rgba[i+2]-border[2]);
    const center=Math.hypot(x/(width-1)-.5,y/(height-1)-.5);
    const score=contrast*(1-.8*center);
    if(score>best) { best=score; point={x:x/(width-1),y:y/(height-1)}; }
  }
  return point;
}

// Paint a soft brush in image coordinates, accounting for the image aspect ratio.
export function paintMask(data,x,y,radius,aspect=1,erase=false) {
  const bytes=decodeMask(data),n=Math.round(Math.sqrt(bytes.length));
  const sx=aspect>=1?1:aspect,sy=aspect>=1?1/aspect:1;
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const d=Math.hypot((i/(n-1)-x)*sx,(j/(n-1)-y)*sy)/radius;
    if(d>=1) continue;
    const t=clamp((1-d)/0.35,0,1),a=t*t*(3-2*t),k=j*n+i;
    bytes[k]=Math.round(erase?bytes[k]*(1-a):bytes[k]+(255-bytes[k])*a);
  }
  return encodeMask(bytes);
}

// Preserve an existing selection when the image orientation changes.
export function rotateMask(data,turns) {
  let bytes=decodeMask(data),n=Math.round(Math.sqrt(bytes.length));
  const q=((Math.round(turns)%4)+4)%4;
  for(let r=0;r<q;r++) {
    const next=new Uint8Array(bytes.length);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)next[x*n+(n-1-y)]=bytes[y*n+x];
    bytes=next;
  }
  return encodeMask(bytes);
}

export function combineMasks(a,b,operation) {
  const aa=decodeMask(a.data);
  let data=b.data;
  if(a.orientation!==b.orientation) data=rotateMask(data,(a.orientation-b.orientation+4)%4);
  const bb=decodeMask(data),n=Math.round(Math.sqrt(aa.length));
  const m=Math.round(Math.sqrt(bb.length)),out=new Uint8Array(aa.length);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,j=Math.min(m-1,Math.floor(y*m/n))*m+Math.min(m-1,Math.floor(x*m/n));
    const v=a.invert?255-aa[i]:aa[i],w=b.invert?255-bb[j]:bb[j];
    out[i]=operation==='intersect'?Math.round(v*w/255):operation==='subtract'?Math.round(v*(255-w)/255):Math.max(v,w);
  }
  return {...a,data:encodeMask(out),invert:false,kind:operation};
}
