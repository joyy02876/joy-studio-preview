// Decode camera files in a dedicated worker to keep the editor responsive.
import {LibRaw} from '../vendor/raw/decoder.js';
self.onmessage=async ({data:{buffer,maxEdge=2560,preserve16=false}})=>{
  let raw;
  try {
    const wasm=await (await fetch(new URL('../vendor/raw/libraw.wasm',import.meta.url))).arrayBuffer();
    await LibRaw.initialize(wasm);
    raw=new LibRaw(); await raw.waitUntilReady();
    raw.open(buffer); raw.unpack();
    raw.setOutputColor(1);       // sRGB primaries
    raw.setUseCameraWb(1);
    raw.setDemosaic(3); // LibRaw high-quality AHD for Bayer sensors.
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
    const high=preserve16?new Uint16Array(w*h*4):null;
    // Area resampling in linear light preserves detail in reduced RAW previews.
    const linear=new Float32Array(65536);
    for(let i=0;i<65536;i++){
      const v=i/65535;linear[i]=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
    }
    const encode=v=>v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const x0=x*sw/w,x1=(x+1)*sw/w,y0=y*sh/h,y1=(y+1)*sh/h;
      let r=0,g=0,b=0,weight=0;
      for(let sy=Math.floor(y0);sy<Math.min(sh,Math.ceil(y1));sy++)
        for(let sx=Math.floor(x0);sx<Math.min(sw,Math.ceil(x1));sx++){
          const a=Math.max(0,Math.min(sx+1,x1)-Math.max(sx,x0))*Math.max(0,Math.min(sy+1,y1)-Math.max(sy,y0));
          const j=(sy*sw+sx)*c;weight+=a;
          r+=linear[src[j]]*a;g+=linear[src[j+1]]*a;b+=linear[src[j+2]]*a;
        }
      const i=(y*w+x)*4,values=[encode(r/weight),encode(g/weight),encode(b/weight)];
      let hash=Math.imul(x+1,374761393)^Math.imul(y+1,668265263);
      hash=Math.imul(hash^(hash>>>13),1274126177);
      const noise=((hash^(hash>>>16))>>>0)/4294967296;
      for(let k=0;k<3;k++){
        if(high)high[i+k]=Math.round(Math.max(0,Math.min(1,values[k]))*65535);
        out[i+k]=Math.floor(values[k]*255+noise);
      }
      if(high)high[i+3]=65535;
      out[i+3]=255;
    }
    self.postMessage({width:w,height:h,sourceWidth:sw,sourceHeight:sh,pixels:out.buffer,high:high?.buffer},high?[out.buffer,high.buffer]:[out.buffer]);
  } catch(err) { self.postMessage({error:String(err?.message||err)}); }
  finally { raw?.dispose(); }
};
