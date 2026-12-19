// Preserve the decoded 16-bit samples through editor crop and rotation operations.
// Canvas remains available for previews and browsers using the 2D fallback.
export function attachPrecision(canvas, pixels) {
  canvas.joyPixels16 = pixels;
  return canvas;
}
export function mapPrecision(source, target, map) {
  const src=source?.joyPixels16;
  if (!src) return target;
  const sw=source.width,sh=source.height,w=target.width,h=target.height;
  const dst=new Uint16Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const [mx,my]=map(x,y);
    const px=Math.max(0,Math.min(sw-1,mx)),py=Math.max(0,Math.min(sh-1,my));
    const x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(sw-1,x0+1),y1=Math.min(sh-1,y0+1);
    const fx=px-x0,fy=py-y0,a=(y0*sw+x0)*4,b=(y0*sw+x1)*4,c=(y1*sw+x0)*4,d=(y1*sw+x1)*4,i=(y*w+x)*4;
    for(let k=0;k<3;k++) dst[i+k]=Math.round((src[a+k]*(1-fx)+src[b+k]*fx)*(1-fy)+(src[c+k]*(1-fx)+src[d+k]*fx)*fy);
    dst[i+3]=65535;
  }
  return attachPrecision(target,dst);
}
// WebGL accepts half-float bit patterns. Round normalized 16-bit values to half floats.
let halfTable;
function table() {
  if(halfTable) return halfTable;
  halfTable=new Uint16Array(65536);
  const f=new Float32Array(1),u=new Uint32Array(f.buffer);
  for(let i=0;i<65536;i++) {
    f[0]=i/65535;
    const bits=u[0],exp=((bits>>>23)&255)-127+15,m=bits&0x7fffff;
    if(exp<=0) halfTable[i]=Math.round(i/65535*16777216);
    else halfTable[i]=(exp<<10)+((m+0x1000)>>>13);
  }
  return halfTable;
}
export function halfTexture(source) {
  const src=source.joyPixels16,w=source.width,h=source.height,lut=table();
  const out=new Uint16Array(src.length);
  for(let y=0;y<h;y++) for(let x=0;x<w*4;x++) out[(h-1-y)*w*4+x]=lut[src[y*w*4+x]];
  return out;
}
