// Coordinates refer to the 320px LINK originals. The base photo is never transformed.
export const photos = {
  cat: ['숙소 앞 고양이', 2400], bus: ['빗속의 밤 버스', 3600], tea: ['창가의 복숭아 아이스티', 2800],
  T01: ['승재의 편집실 셀카', 2600], T02: ['태건의 연습 직후 셀카', 2600],
  T03: ['도하의 윙크 셀카', 2300], T20: ['준희의 연습실 셀카', 2700],
} as const;
export type Photo = keyof typeof photos;

export function attachment(tpl: string | undefined, from: string): Photo | undefined {
  switch (tpl) {
    case 'lf_cat': return 'cat';
    case 'lf_window': return 'bus';
    case 'mem_rest': return 'tea';
    case 'sl_great_photo':
      if (from === 'T01' || from === 'T02' || from === 'T03' || from === 'T20') return from;
  }
}

type Eye = [number, number, number, number]; // outer span, left and right lash height
const eyes: Record<Photo, Eye[]> = {
  cat: [[159,178,204,206],[194,212,205,202]], bus: [], tea: [],
  T01: [[117,165,161,165],[199,244,163,155]],
  T02: [[90,145,151,161],[197,248,159,150]],
  T03: [[194,239,150,138]],
  T20: [[107,155,139,146],[191,232,145,137]],
};
const ramp = (n:number) => Math.max(0,Math.min(1,n));
const pulse = (t:number, start:number, rise:number, hold:number, fall:number) =>
  Math.min(ramp((t-start)/rise),ramp((start+rise+hold+fall-t)/fall));

export function drawLink(c: CanvasRenderingContext2D, img: HTMLImageElement, id: Photo, t: number) {
  c.imageSmoothingEnabled=false;
  c.drawImage(img,0,0,320,320);
  if (t<=0 || t>=photos[id][1]) return;
  const dot=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const glow=(x:number,y:number,r:number,color:string,opacity:number)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=opacity;c.fillStyle=g;
    c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  };
  const drop=(x:number,y:number)=>{
    dot(x-2,y-1,5,5,'#57294188');dot(x-1,y-5,3,8,'#ffddd6b0');
    dot(x,y-4,1,5,'#fff');dot(x-1,y+1,3,1,'#fff9');
  };
  // Cover the open eye progressively with shadow, lid and stepped lashes.
  const cat=id==='cat';
  const wink=id==='T03';
  const blink=cat?pulse(t,1110,200,360,240):wink?pulse(t,570,120,560,160):
    pulse(t,id==='T01'?1050:id==='T02'?460:810,90,105,110);
  if(blink>0) for(const [a,b,l,r] of eyes[id]) {
    for(let x=a;x<=b;x++){
      const u=(x-a)/(b-a), arch=4*u*(1-u), base=l+(r-l)*u;
      const top=Math.round(base-8*arch-1);
      const bottom=Math.round(base+(cat?9:6)*arch);
      const lash=Math.round(top+(bottom-top-(wink?9:cat?7:2)*arch)*blink);
      dot(x,top,1,Math.round((bottom-top)*blink)+1,cat?'#d89567':id==='T20'?'#e7a8aa':'#eeb3b1');
      if(cat){
        // Feather the fur over the eye socket and soften the lower edge.
        dot(x,top-1,1,4,'#c27b55');
        if(blink>.85)dot(x,bottom-3,1,5,'#f4bd8b');
      }else dot(x,top,1,2,'#b57380');
      dot(x,lash-1,1,wink && u>.43?4:arch>.4?3:2,cat?'#59323a':'#411f36');
    }
  }
  if(cat){
    const ear=pulse(t,350,95,80,165)+.55*pulse(t,720,75,40,130);
    if(ear){
      for(let y=154;y<185;y++){
        const dx=Math.round(ear*10*(185-y)/31);
        const start=Math.max(195,214-Math.round((y-154)*1.1));
        c.drawImage(img,start-2,y,1,1,start,y,dx+1,1);
        c.drawImage(img,start,y,226-start,1,start+dx,y,226-start,1);
      }
    }
    glow(111,164,84,'#ffbf63',.29*Math.sin(Math.PI*t/2400));
  } else if(id==='bus'){
    const k=t/3600, fade=Math.sin(Math.PI*k);
    c.save();c.globalAlpha=fade;
    for(let i=0;i<68;i++){
      const x=22+(i*83)%276, y=(i*59+t*(.055+.018*(i%6)))%246;
      dot(x,y,1,4+i%9,'#d6ddff66');dot(x,y+5+i%9,1,2,'#f1eeffab');
    }
    c.restore();
    const x=289-189*k;
    glow(x,148,42,'#ffbc72',.72*fade);
    glow(x,202,35,'#ec8b58',.45*fade);
    for(let i=0;i<21;i++)dot(x+6*Math.sin(i+t/140),185+i*2,6+i%7,1,'rgba(255,203,139,'+fade*.52+')');
  } else if(id==='tea'){
    const k=pulse(t,260,740,720,1020);
    // Settle the exposed corner of the left ice cube behind the rim.
    for(let y=101;y<132;y++){
      const w=Math.min(17,Math.max(0,y-101)), x=155-w;
      const dx=Math.round(6*k*(132-y)/31);
      c.drawImage(img,x-dx,y,2*w+1,1,x,y,2*w+1,1);
    }
    glow(161,120,22,'#fff6ba',k*.65);
    for(const [x,y,start] of [[134,171,270],[209,186,790],[150,197,1330]] as const){
      c.save();c.globalAlpha=pulse(t,start,230,760,430);
      drop(x,y+48*ramp((t-start)/1340)**2);c.restore();
    }
  } else if(id==='T01'){
    const k=pulse(t,100,640,540,1100);
    glow(289,174,155,'#9887ff',.42*k);glow(44,208,140,'#f79499',k*.31);
    if(!blink && t<1100){
      const shift=Math.round(5*pulse(t,75,170,650,130));
      for(const [x,y] of [[145,162],[216,159]] as const)
        c.drawImage(img,x-13,y-3,27,8,x-13-shift,y-3,27,8);
    }
  } else if(id==='T02'){
    const k=pulse(t,310,1570,200,420);
    if(k){
      for(let y=201;y<=219;y++)c.drawImage(img,221,y,2,1,225,y,9,1);
      drop(229-15*k*k,213+31*k);
    }
  } else {
    const smile=pulse(t,wink?490:920,340,660,540);
    const x=wink?181:171, y=wink?213:207, w=wink?31:28;
    for(let i=-w;i<=w;i++){
      const lift=Math.round(smile*(wink?4:5)*(i/w)**2);
      c.drawImage(img,x+i,y-13,1,29,x+i,y-13-lift,1,29);
    }
    if(id==='T20')for(const x of [134,212])glow(x,165,24,'#ff514b',.32*smile);
  }
}
