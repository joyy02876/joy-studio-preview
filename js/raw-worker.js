// Decode camera files in a dedicated worker to keep the editor responsive.
import {LibRaw} from '../vendor/raw/decoder.js';
self.onmessage=async ({data:{buffer,maxEdge=2560}})=>{
  let raw;
  try {
    const wasm=await (await fetch(new URL('../vendor/raw/libraw.wasm',import.meta.url))).arrayBuffer();
    await LibRaw.initialize(wasm);
    raw=new LibRaw(); await raw.waitUntilReady();
    raw.open(buffer); raw.unpack();
    raw.setOutputColor(1);       // sRGB primaries
    raw.setUseCameraWb(1);
    raw.setNoAutoBright(0);  // Fixed LibRaw baseline normalization, computed once per decode.
    raw.setHighlight(2);
    raw.setOutputBps(16);
    raw.setGamma(0,1/2.4); raw.setGamma(1,12.92);
    raw.dcrawProcess();
    const image=raw.dcrawMakeMemImage();
    const sw=image.width,sh=image.height,c=image.colors;
    if(!sw || !sh || image.bits!==16 || c<3 || image.data.length<sw*sh*c*2)
      throw new Error('Unsupported decoded image layout');
    const src=new Uint16Array(image.data.buffer,image.data.byteOffset,Math.floor(image.data.byteLength/2));
    const scale=Math.min(1,Math.max(1,maxEdge)/Math.max(sw,sh));
    const w=Math.max(1,Math.round(sw*scale)),h=Math.max(1,Math.round(sh*scale));
    const out=new Uint8ClampedArray(w*h*4);
    // Average four samples for reduced previews. Dither the 16-bit output once.
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const x0=Math.min(sw-1,Math.floor(x*sw/w)),y0=Math.min(sh-1,Math.floor(y*sh/h));
      const x1=Math.min(sw-1,Math.floor((x+1)*sw/w-0.0001)),y1=Math.min(sh-1,Math.floor((y+1)*sh/h-0.0001));
      const a=(y0*sw+x0)*c,b=(y0*sw+x1)*c,d=(y1*sw+x0)*c,e=(y1*sw+x1)*c;
      const i=(y*w+x)*4;
      let hash=Math.imul(x+1,374761393)^Math.imul(y+1,668265263);
      hash=Math.imul(hash^(hash>>>13),1274126177);
      const noise=((hash^(hash>>>16))>>>0)/4294967296;
      for(let k=0;k<3;k++) out[i+k]=Math.floor((src[a+k]+src[b+k]+src[d+k]+src[e+k])/(4*257)+noise);
      out[i+3]=255;
    }
    self.postMessage({width:w,height:h,sourceWidth:sw,sourceHeight:sh,pixels:out.buffer},[out.buffer]);
  } catch(err) { self.postMessage({error:String(err?.message||err)}); }
  finally { raw?.dispose(); }
};
