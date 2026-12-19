// Small perceptual hashes for review. Similarity is approximate.
export function photoHash(rgba) {
  if(rgba.length!==9*8*4) throw new Error('Expected a 9 × 8 preview');
  const l=i=>.2126*rgba[i*4]+.7152*rgba[i*4+1]+.0722*rgba[i*4+2];
  let bits=0n;
  for(let y=0;y<8;y++) for(let x=0;x<8;x++) {
    const i=y*9+x; bits=(bits<<1n)|(l(i)>l(i+1)?1n:0n);
  }
  return bits.toString(16).padStart(16,'0');
}
