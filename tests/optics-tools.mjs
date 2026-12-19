import assert from 'node:assert/strict';
import {estimateCA,sharpeningMask} from '../js/optics-tools.js';
const w=240,h=180,data=new Uint8ClampedArray(w*h*4);
const pattern=(x,y)=>128+78*Math.sin(x*.17+y*.13)*Math.cos(y*.11-x*.09);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=x-(w-1)/2,dy=y-(h-1)/2,i=(y*w+x)*4;
  data[i]=pattern(dx*1.01,dy*1.01);data[i+1]=pattern(dx,dy);
  data[i+2]=pattern(dx*.992,dy*.992);data[i+3]=255;
}
const estimate=estimateCA(data,w,h);
assert(estimate && estimate.ca>35 && estimate.caBlue< -25,JSON.stringify(estimate));
const edge=new Uint8ClampedArray(data);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;edge[i]=edge[i+1]=edge[i+2]=x<w/2?0:255;}
const mask=sharpeningMask(edge,w,h);assert.equal(mask.length,data.length);
assert(mask.some((v,i)=>i%4===0&&v>0));
assert.equal(estimateCA(new Uint8ClampedArray(4),1,1),null);
console.log('PASS radial chromatic alignment and sharpening mask',estimate);
