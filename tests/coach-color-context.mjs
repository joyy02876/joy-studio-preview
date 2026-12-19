import assert from 'node:assert/strict';
import {analyzeCoachFrame,buildCoachFeedback} from '../js/coach-engine.js';
import {centeredFit,estimateHorizon} from '../js/horizon.js';
const W=120,H=90;
function frame(pixel){const data=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++)data.set([...pixel(x,y),255],(y*W+x)*4);return {width:W,height:H,data};}
const field=frame((x,y)=>x%39<2||y%44<2?[205,211,200]:[69+(x%5),108+(y%7),61+(x%4)]);
const f=analyzeCoachFrame(field),fb=buildCoachFeedback(f);
assert(f.greenSceneFrac>.7);assert(!fb.items.some(i=>i.id==='greenCast'));
const cast=analyzeCoachFrame(frame((x,y)=>[120+x%3,128+y%3,120+x%3]));
assert(buildCoachFeedback(cast).items.some(i=>i.id==='greenCast'));
const r=centeredFit(6000,4000,16/9);assert(Math.abs((r.w*6000)/(r.h*4000)-16/9)<1e-9);
assert.deepEqual(centeredFit(6000,4000,Infinity),{x:0,y:0,w:1,h:1});
console.log('PASS scene-aware coach and exact aspect fitting');
