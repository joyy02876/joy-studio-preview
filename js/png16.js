// Encode an sRGB 16-bit RGB PNG using the browser's lossless deflate encoder.
const crcTable=Uint32Array.from({length:256},(_,n)=>{
  let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;
});
function chunk(type,data) {
  const out=new Uint8Array(data.length+12),dv=new DataView(out.buffer);
  dv.setUint32(0,data.length);
  for(let i=0;i<4;i++)out[4+i]=type.charCodeAt(i);
  out.set(data,8);
  let crc=0xffffffff;for(let i=4;i<8+data.length;i++)crc=crcTable[(crc^out[i])&255]^(crc>>>8);
  dv.setUint32(8+data.length,(crc^0xffffffff)>>>0);return out;
}
export async function encodePng16(rgb,width,height) {
  if(typeof CompressionStream==='undefined')throw new Error('Lossless compression is unavailable in this browser.');
  const ihdr=new Uint8Array(13),v=new DataView(ihdr.buffer);
  v.setUint32(0,width);v.setUint32(4,height);ihdr[8]=16;ihdr[9]=2;
  const scan=new Uint8Array(height*(1+width*6)),view=new DataView(scan.buffer);
  for(let y=0;y<height;y++){
    let j=y*(1+width*6)+1;
    for(let x=0;x<width;x++)for(let c=0;c<3;c++){
      const val=Math.max(0,Math.min(1,rgb[(y*width+x)*4+c]));
      view.setUint16(j,Math.round(val*65535));j+=2;
    }
  }
  const stream=new Blob([scan]).stream().pipeThrough(new CompressionStream('deflate'));
  const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),
    chunk('sRGB',new Uint8Array([0])),chunk('IDAT',compressed),chunk('IEND',new Uint8Array())],{type:'image/png'});
}
