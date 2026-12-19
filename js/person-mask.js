// On-device person segmentation with confidence and image-guided edge smoothing.
let segmenterPromise;
const imageResults=new WeakMap(),selectionResults=new WeakMap();
const SIZE=192;
const CLASSES={people:[1,2,3,4,5],face:[3],skin:[2,3],hair:[1],clothes:[4],background:[0]};
async function getSegmenter() {
  if(!segmenterPromise) segmenterPromise=(async()=>{
    const {FilesetResolver,ImageSegmenter}=await import('../vendor/vision/vision_bundle.mjs');
    const files=await FilesetResolver.forVisionTasks(new URL('../vendor/vision/wasm',import.meta.url).href);
    return ImageSegmenter.createFromOptions(files,{baseOptions:{
      modelAssetPath:new URL('../vendor/vision/selfie_multiclass_256x256.tflite',import.meta.url).href,delegate:'CPU'},
      runningMode:'IMAGE',outputCategoryMask:true,outputConfidenceMasks:true});
  })().catch(e=>{segmenterPromise=null;throw e;});
  return segmenterPromise;
}
export function segmentPerson(source) {
  if(!imageResults.has(source))imageResults.set(source,runSegmentation(source).catch(e=>{imageResults.delete(source);throw e;}));
  return imageResults.get(source);
}
async function runSegmentation(source) {
  const segmenter=await getSegmenter(),scale=Math.min(1,768/Math.max(source.width,source.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
  canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
  const guide=document.createElement('canvas');guide.width=guide.height=SIZE;
  const gc=guide.getContext('2d',{willReadFrequently:true});gc.drawImage(source,0,0,SIZE,SIZE);
  const rgb=gc.getImageData(0,0,SIZE,SIZE).data;
  const result=segmenter.segment(canvas);
  try {
    const mask=result.categoryMask;if(!mask)throw new Error('No category mask');
    return {labels:mask.getAsUint8Array().slice(),width:mask.width,height:mask.height,rgb,
      confidence:result.confidenceMasks?.map(m=>m.getAsFloat32Array().slice())||[]};
  } finally {result.close();}
}
export function personSelection(seg,kind='people',point=null) {
  let cached=selectionResults.get(seg);
  if(!cached){cached=new Map();selectionResults.set(seg,cached);}
  if(!point && cached.has(kind))return cached.get(kind).slice();
  const {labels,width,height}=seg,allowed=CLASSES[kind]||CLASSES.people,set=new Set(allowed);
  let component=null;
  if(point && kind==='people') {
    const x=Math.min(width-1,Math.max(0,Math.round(point.x*(width-1))));
    const y=Math.min(height-1,Math.max(0,Math.round(point.y*(height-1))));
    const start=y*width+x;
    if(set.has(labels[start])) {
      component=new Uint8Array(labels.length);const queue=new Int32Array(labels.length);
      let head=0,tail=1;queue[0]=start;component[start]=1;
      while(head<tail) {
        const i=queue[head++],xx=i%width,yy=Math.floor(i/width);
        for(const j of [xx?i-1:-1,xx+1<width?i+1:-1,yy?i-width:-1,yy+1<height?i+width:-1])
          if(j>=0&&!component[j]&&set.has(labels[j])){component[j]=1;queue[tail++]=j;}
      }
    }
  }
  const probs=new Float32Array(labels.length);
  for(let i=0;i<probs.length;i++) {
    if(component&&!component[i])continue;
    let p=0;
    if(seg.confidence?.length)for(const c of allowed)p+=seg.confidence[c]?.[i]||0;
    else p=set.has(labels[i])?1:0;
    const t=Math.min(1,Math.max(0,(p-.20)/.60));probs[i]=t*t*(3-2*t);
  }
  const base=new Float32Array(SIZE*SIZE);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++) {
    const fx=(x+.5)*width/SIZE-.5,fy=(y+.5)*height/SIZE-.5;
    const x0=Math.max(0,Math.min(width-1,Math.floor(fx))),y0=Math.max(0,Math.min(height-1,Math.floor(fy)));
    const x1=Math.min(width-1,x0+1),y1=Math.min(height-1,y0+1),dx=Math.max(0,Math.min(1,fx-x0)),dy=Math.max(0,Math.min(1,fy-y0));
    base[y*SIZE+x]=(probs[y0*width+x0]*(1-dx)+probs[y0*width+x1]*dx)*(1-dy)
      +(probs[y1*width+x0]*(1-dx)+probs[y1*width+x1]*dx)*dy;
  }
  const out=new Uint8Array(SIZE*SIZE),rgb=seg.rgb;
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++) {
    const i=y*SIZE+x,k=i*4;
    if(!rgb || (base[i]===0||base[i]===1)){out[i]=Math.round(base[i]*255);continue;}
    let sum=0,weight=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++) {
      const xx=x+dx,yy=y+dy;if(xx<0||xx>=SIZE||yy<0||yy>=SIZE)continue;
      const j=yy*SIZE+xx,l=j*4,d=(rgb[k]-rgb[l])**2+(rgb[k+1]-rgb[l+1])**2+(rgb[k+2]-rgb[l+2])**2;
      const w=Math.exp(-(dx*dx+dy*dy)/4-d/1200);sum+=base[j]*w;weight+=w;
    }
    out[i]=Math.round(255*sum/weight);
  }
  if(!point)cached.set(kind,out);
  return out.slice();
}
