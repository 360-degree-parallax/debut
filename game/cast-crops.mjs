import sharp from 'sharp';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const code = { T01: 'sj', T02: 'tg', T03: 'dh', T20: 'jh', ceo: 'ceo' };
const cx = { T17: 320, T04: 564, T24: 566, T11: 475, T03: 548, T20: 486 };
const modified = path => stat(path).then(s => s.mtimeMs, () => 0);

// Paint behind the outside edge only. Keep internal halftone gaps and the bottom crop clear.
function outline(data, width, height) {
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(seen.length);
  let end = 0;
  function visit(i) {
    if (!seen[i] && data[4*i+3] < 128) { seen[i] = 1; queue[end++] = i; }
  }
  for (let x=0;x<width;x++) visit(x);
  for (let y=0;y<height;y++) { visit(y*width); visit((y+1)*width-1); }
  for (let j=0;j<end;j++) {
    const i=queue[j], x=i%width;
    if (x) visit(i-1);
    if (x+1<width) visit(i+1);
    if (i>=width) visit(i-width);
    if (i+width<seen.length) visit(i+width);
  }
  const offsets = [];
  for (let y=-4;y<=4;y++) for(let x=-4;x<=4;x++) {
    if (x*x+y*y<=16) offsets.push([x,y*width+x]);
  }
  for (let i=0;i<seen.length;i++) {
    if (seen[i] || data[4*i+3]<128) continue;
    if (!seen[i-1] && !seen[i+1] && !seen[i-width] && !seen[i+width]) continue;
    const col=i%width;
    for (const [x,delta] of offsets) {
      const target=i+delta;
      if (col+x<0 || col+x>=width || !seen[target]) continue;
      data.set([250,248,233,255],target*4);
    }
  }
}

async function render(id, revision) {
  const folder = join(root,'../04-scenario/character-art');
  const input = code[id] && id!=='ceo' ? join(folder,'next/half',id+'-practice-A0.png') : join(folder,'practice-final/half',id+'.png');
  const outputs = ['vn-half/'+id+'.webp','vn-1221/'+id+'.png',id==='ceo'?'npc/ceo.webp':'portrait/'+id+'.webp'];
  if(code[id]) outputs.push('vn-v21/'+code[id]+'-A0.webp');
  if(code[id] && id!=='ceo') outputs.push('vn-wear/'+id+'-practice-A0.webp');
  const files=outputs.map(p=>join(root,'public/roster/pixel',p));
  if (files.length===5) files.push(join(root,'public/art/link-live',id+'.webp'));
  const sourceTime=(await stat(input)).mtimeMs;
  if (Math.min(...await Promise.all(files.map(modified))) > Math.max(sourceTime,revision)) return;
  const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height,channels}=info;
  if(width!==1024 || height!==1536) throw Error('Expected 1024x1536: '+input);
  outline(data,width,height);
  const image=()=>sharp(data,{raw:{width,height,channels}});
  const bust=()=>image().extract({left:0,top:0,width,height:id==='T17'?906:709}).resize(1170,810,{fit:'contain',background:'#00000000'});
  const webp={lossless:true,effort:1};
  const buffers=[await image().webp(webp).toBuffer(),await bust().png().toBuffer(),
    await image().extract({left:(cx[id]??512)-270,top:0,width:540,height:540}).resize(440).webp(webp).toBuffer()];
  if(code[id]) buffers.push(await bust().webp(webp).toBuffer());
  if(files.length===6) buffers.push(buffers[3],buffers[2]);
  for(const [n,file] of files.entries()) {
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,buffers[n]);
  }
}

export async function prepareCast() {
  const revision=await modified(join(root,'cast-crops.mjs'));
  const ids=['ceo',...Array.from({length:24},(_,i)=>'T'+String(i+1).padStart(2,'0'))];
  for(const id of ids) await render(id,revision);
}
