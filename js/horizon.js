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
