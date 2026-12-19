import assert from 'node:assert/strict';
import {estimateHorizon} from '../js/horizon.js';
import {designTheme} from '../js/theme-studio.js';
const w=160,h=100,a=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;const v=y>50+(x-w/2)*.12?230:25;a.set([v,v,v,255],i);}
const level=estimateHorizon(a,w,h);assert(Math.abs(level.angle-Math.atan(.12)*180/Math.PI)<2);
assert.equal(designTheme('soft purple gold owl').pet,'owl');
assert.equal(designTheme('soft purple gold owl').finish,'soft');
assert.equal(designTheme('soft purple gold owl').hue,270);
assert.equal(designTheme('blue').name,'Your Own Creation');
assert.equal(designTheme('midnight purple').dark,true);
console.log('PASS horizon detection and theme design');
