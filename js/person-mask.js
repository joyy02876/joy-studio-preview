// Local MediaPipe multiclass segmentation. Images never leave the browser.
let segmenterPromise;
const SIZE = 192;
const CLASSES = { people:[1,2,3,4,5], face:[3], skin:[2,3], hair:[1], clothes:[4], background:[0] };
async function getSegmenter() {
  if (!segmenterPromise) segmenterPromise = (async () => {
    const {FilesetResolver, ImageSegmenter} = await import('../vendor/vision/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(new URL('../vendor/vision/wasm',import.meta.url).href);
    return ImageSegmenter.createFromOptions(files,{
      baseOptions:{modelAssetPath:new URL('../vendor/vision/selfie_multiclass_256x256.tflite',import.meta.url).href,delegate:'CPU'},
      runningMode:'IMAGE',outputCategoryMask:true
    });
  })().catch(e=>{segmenterPromise=null;throw e;});
  return segmenterPromise;
}
export async function segmentPerson(source) {
  const segmenter = await getSegmenter();
  const scale=Math.min(1,768/Math.max(source.width,source.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(source.width*scale));
  canvas.height=Math.max(1,Math.round(source.height*scale));
  canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
  const result=segmenter.segment(canvas);
  try {
    if (!result.categoryMask) throw new Error('No category mask');
    return {labels:result.categoryMask.getAsUint8Array().slice(),width:result.categoryMask.width,height:result.categoryMask.height};
  } finally { result.close(); }
}
export function personSelection(seg,kind='people',point=null) {
  const {labels,width,height}=seg, allowed=new Set(CLASSES[kind] || CLASSES.people);
  const selected=new Uint8Array(width*height);
  for(let i=0;i<selected.length;i++) selected[i]=allowed.has(labels[i])?255:0;
  // Clicking a person restricts the selection to its connected component.
  if(point && kind==='people') {
    const x=Math.min(width-1,Math.max(0,Math.round(point.x*(width-1))));
    const y=Math.min(height-1,Math.max(0,Math.round(point.y*(height-1))));
    const start=y*width+x;
    if(selected[start]) {
      const seen=new Uint8Array(selected.length), queue=new Int32Array(selected.length);
      let head=0,tail=1;queue[0]=start;seen[start]=1;
      while(head<tail) {
        const i=queue[head++],xx=i%width,yy=Math.floor(i/width);
        for(const j of [xx?i-1:-1,xx+1<width?i+1:-1,yy?i-width:-1,yy+1<height?i+width:-1])
          if(j>=0 && selected[j] && !seen[j]) {seen[j]=1;queue[tail++]=j;}
      }
      for(let i=0;i<selected.length;i++) selected[i]=seen[i]?255:0;
    }
  }
  const src=document.createElement('canvas');src.width=width;src.height=height;
  const ctx=src.getContext('2d'),im=ctx.createImageData(width,height);
  for(let i=0;i<selected.length;i++) {im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=255;im.data[i*4+3]=selected[i];}
  ctx.putImageData(im,0,0);
  const dst=document.createElement('canvas');dst.width=dst.height=SIZE;
  const dc=dst.getContext('2d',{willReadFrequently:true});
  dc.imageSmoothingQuality='high';dc.filter='blur(0.65px)';dc.drawImage(src,0,0,SIZE,SIZE);
  const rgba=dc.getImageData(0,0,SIZE,SIZE).data,alpha=new Uint8Array(SIZE*SIZE);
  for(let i=0;i<alpha.length;i++) alpha[i]=rgba[i*4+3];
  return alpha;
}
