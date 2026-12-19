export function estimateHorizon(data,w,h) {
  const gray=new Float32Array(w*h);
  for(let i=0;i<gray.length;i++) gray[i]=.2126*data[i*4]+.7152*data[i*4+1]+.0722*data[i*4+2];
  let best={angle:0,score:0},second=0;
  const scores=[];
  for(let a=-15;a<=15;a+=.5) {
    const slope=Math.tan(a*Math.PI/180);let peak=0;
    for(let y=Math.round(h*.15);y<h*.85;y+=2) {
      let score=0,n=0;
      for(let x=5;x<w-5;x+=3) {
        const yy=Math.round(y+(x-w/2)*slope);
        if(yy<2||yy>=h-2)continue;
        const v=gray[(yy+1)*w+x]-gray[(yy-1)*w+x];
        score+=Math.abs(v);n++;
      }
      if(n>w*.12)peak=Math.max(peak,score/n);
    }
    scores.push([a,peak]);if(peak>best.score)best={angle:a,score:peak};
  }
  for(const [a,s] of scores)if(Math.abs(a-best.angle)>2)second=Math.max(second,s);
  return {...best,confidence:best.score?Math.max(0,(best.score-second)/best.score):0};
}

export function centeredFit(width,height,ratio) {
  if(!(width>0&&height>0&&ratio>0&&Number.isFinite(ratio)))return {x:0,y:0,w:1,h:1};
  const k=ratio*height/width,h=Math.min(1,1/k),w=Math.min(1,h*k);
  return {x:(1-w)/2,y:(1-h)/2,w,h};
}
// Draw the same filled, leveled frame used by Develop, then crop to the ratio.
export function drawStraightenPreview(canvas,source,angle,crop) {
  const scale=Math.min(1,720/Math.max(source.width,source.height));
  const w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale));
  const a=angle*Math.PI/180,cs=Math.abs(Math.cos(a)),sn=Math.abs(Math.sin(a)),asp=w/h;
  const zoom=Math.max(1,cs+sn/asp,cs+sn*asp);
  const full=document.createElement('canvas');full.width=w;full.height=h;
  const ctx=full.getContext('2d');ctx.imageSmoothingQuality='high';ctx.translate(w/2,h/2);ctx.rotate(-a);ctx.scale(zoom,zoom);ctx.drawImage(source,-w/2,-h/2,w,h);
  const sw=Math.max(1,crop.w*w),sh=Math.max(1,crop.h*h),s=Math.min(1,380/Math.max(sw,sh));
  canvas.width=Math.max(1,Math.round(sw*s));canvas.height=Math.max(1,Math.round(sh*s));
  canvas.getContext('2d').drawImage(full,crop.x*w,crop.y*h,sw,sh,0,0,canvas.width,canvas.height);
}
