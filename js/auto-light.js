// Conservative tonal suggestions from an unadjusted sRGB preview.
export function suggestLight(rgba) {
  if (!rgba || rgba.length < 4) throw new Error('No preview pixels');
  const bins = new Uint32Array(256);
  let count = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    const y = Math.max(0, Math.min(255, Math.round(.2126 * rgba[i] + .7152 * rgba[i+1] + .0722 * rgba[i+2])));
    bins[y]++; count++;
  }
  if (!count) throw new Error('No opaque pixels');
  const q = (p) => {
    let n = 0;
    for (let i = 0; i < bins.length; i++) { n += bins[i]; if (n >= count * p) return i / 255; }
    return 1;
  };
  const clip = (a,b,x) => Math.max(a, Math.min(b,x));
  const round = (x) => Math.round(x);
  const low = q(.02), dark = q(.2), mid = q(.5), bright = q(.8), high = q(.98);
  const shadowsClip = bins.slice(0, 6).reduce((a,b)=>a+b,0) / count;
  const highlightsClip = bins.slice(250).reduce((a,b)=>a+b,0) / count;
  // Leave strong low/high key distributions largely intact.
  const exposure = Math.round(clip(-.35, .45, (0.46 - mid) * 1.15) * 20) / 20;
  return {
    exposure,
    highlights: round(-clip(0, 30, (high - .84) * 90 + highlightsClip * 70)),
    shadows: round(clip(0, 26, (.18 - dark) * 85 + shadowsClip * 55)),
    whites: round(clip(-10, 10, (.94 - high) * 35)),
    blacks: round(clip(-10, 10, (.055 - low) * 55)),
    contrast: round(clip(0, 14, (.56 - (bright - dark)) * 35)),
  };
}
