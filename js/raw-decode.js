import {attachPrecision} from './precision-source.js';
export async function decodeRaw(file,maxEdge=2560,preserve16=false) {
  if(typeof Worker==='undefined') throw new Error('Workers unavailable');
  const buffer=await file.arrayBuffer();
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./raw-worker.js?v=70',import.meta.url),{type:'module'});
    const finish=()=>{clearTimeout(timer);worker.terminate();};
    const timer=setTimeout(()=>{finish();reject(new Error('RAW decoding timed out'));},120000);
    worker.onerror=e=>{finish();reject(new Error(e.message||'RAW worker failed'));};
    worker.onmessage=({data})=>{
      finish();
      if(data.error) {reject(new Error(data.error));return;}
      try {
        const canvas=document.createElement('canvas');canvas.width=data.width;canvas.height=data.height;
        canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height),0,0);
        if(data.high) attachPrecision(canvas,new Uint16Array(data.high));
        resolve({source:canvas,width:data.width,height:data.height,sourceWidth:data.sourceWidth,sourceHeight:data.sourceHeight,
          release:()=>{canvas.joyPixels16=null;canvas.width=canvas.height=0;}});
      } catch(e) {reject(e);}
    };
    worker.postMessage({buffer,maxEdge,preserve16},[buffer]);
  });
}
