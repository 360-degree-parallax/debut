// 승인된 First-Stage의 1280×720 캔버스. 좌표와 장면별 시간을 원본 기준으로 유지한다.
type Paint = string | CanvasGradient;
export function firstShowRenderer(
  x: CanvasRenderingContext2D,
  pics: HTMLImageElement[],
  title: string,
) {
  const kr = '"Noto Sans KR Variable"',
    mono = '"DM Mono"',
    space = '"Space Grotesk Variable"';
  const names = ['표승재', '진태건', '남도하', '안준희'],
    en = ['SEUNGJAE', 'TAEGEON', 'DOHA', 'JUNHEE'],
    colors = ['#ffa2c1', '#8addfb', '#ffe193', '#d9b2ff'];
  const clamp = (v: number) => Math.min(1, Math.max(0, v)),
    ease = (v: number) => 1 - (1 - clamp(v)) ** 3,
    rand = (j: number) => Math.abs(Math.sin(j * 152.27 + 1.2) * 648546.25) % 1;
  function box(c: Paint, a = 0, b = 0, w = 1280, h = 720) {
    x.fillStyle = c;
    x.fillRect(a, b, w, h);
  }
  function grad(y: number, h: number, ...cs: string[]) {
    let g = x.createLinearGradient(0, y, 0, y + h);
    cs.forEach((c, j) => g.addColorStop(j / (cs.length - 1), c));
    return g;
  }
  function glow(a: number, b: number, r: number, c: string) {
    let g = x.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'transparent');
    box(g, a - r, b - r, r * 2, r * 2);
  }
  function txt(
    s: string,
    a: number,
    b: number,
    size: number,
    col: Paint = '#fff',
    font = 'kr',
    track = 0,
    max = 1250,
    wt = 700,
  ) {
    x.save();
    x.font = wt + ' ' + size + 'px ' + ({ space, mono, kr }[font] ?? kr) + ',' + kr + ',sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.letterSpacing = track + 'px';
    x.fillStyle = col;
    x.fillText(s, a + track / 2, b, max);
    x.restore();
  }
  function img(n: number, a: number, b: number, w: number, h: number, u = 0.5, v = 0.5) {
    let p = pics[n];
    if (!p?.naturalWidth) return;
    const k = Math.max(w / p.width, h / p.height),
      W = w / k,
      H = h / k;
    x.drawImage(p, (p.width - W) * u, (p.height - H) * v, W, H, a, b, w, h);
  }
  function star(a: number, b: number, r: number, c: Paint) {
    x.save();
    x.translate(a, b);
    x.fillStyle = c;
    x.beginPath();
    for (let j = 0; j < 8; j++) {
      let s = j % 2 ? r * 0.19 : r;
      x.lineTo(s * Math.cos((j * Math.PI) / 4), s * Math.sin((j * Math.PI) / 4));
    }
    x.fill();
    x.restore();
  }
  function label(s: string) {
    box('#ffffff88', 370, 636, 82, 1);
    box('#ffffff88', 828, 636, 82, 1);
    txt(s, 640, 636, 28, '#fff9f0', 'kr', 3, 352);
  }
  function archive(t: number) {
    img(0, 0, 0, 1280, 720);
    box('#21182c83');
    box(grad(0, 720, '#110e2080', 'transparent', '#0d0b19e8'));
    if (t < 1.7) {
      x.save();
      x.translate(640, 360);
      x.scale(1 + t * 0.034, 1 + t * 0.034);
      img(0, -640, -360, 1280, 720);
      x.restore();
      box(grad(0, 720, '#18132885', 'transparent', '#120b1bcf'));
      txt('●  REC', 114, 80, 23, '#ffe8d4', 'mono', 1);
      txt('WEEK   01', 1122, 80, 22, '#fff', 'mono', 2);
      label('첫 주, 연습실');
      for (let i of [0, 1])
        for (let j of [0, 1]) {
          box('#fff9', i ? 1200 : 39, j ? 682 : 37, 41, 2);
          box('#fff9', i ? 1239 : 39, j ? 642 : 37, 2, 42);
        }
      box('rgba(10,8,18,' + (1 - ease(t / 0.55)) + ')');
      return;
    }
    let d = t - 1.7,
      q = 1 + ease((d - 0.72) / 0.4) + ease((d - 1.68) / 0.4);
    txt('TRAINING   ARCHIVE', 640, 58, 18, '#f5ded7', 'mono', 4);
    for (let i = 0; i < 5; i++) {
      let k = i - q,
        a = 640 + k * 493,
        focus = 1 - clamp(Math.abs(k));
      x.save();
      x.translate(a, 337 + Math.abs(k) * 20);
      x.rotate(k * 0.078 - 0.028);
      let z = (0.86 + 0.14 * focus) * (0.88 + 0.12 * ease(d / 0.28));
      x.scale(z, z);
      x.shadowBlur = 22;
      x.shadowColor = '#0009';
      box('#f9f0e8', -238, -238, 476, 490);
      x.shadowBlur = 0;
      img([1, 2, 3, 4, 5][i]!, -226, -226, 452, 427);
      txt(['FIRST DAY', 'TAKE  01', 'REHEARSAL', 'OFF CAMERA', 'FOUR'][i]!, 0, 227, 17, '#413449', 'mono', 3);
      box('rgba(23,14,30,' + 0.42 * (1 - focus) + ')', -238, -238, 476, 490);
      x.restore();
    }
    txt('0' + (Math.round(q) + 1) + '   /   05', 640, 653, 20, '#fff2db', 'mono', 3);
    box('rgba(255,233,222,' + 0.52 * (1 - ease(d / 0.22)) + ')');
    box('rgba(8,6,15,' + clamp((t - 4.47) / 0.5) + ')');
  }
  function cast(t: number) {
    let u = t - 5.52;
    for (let i = 0; i < 4; i++) {
      let a = i * 320,
        d = ease((u - i * 0.225) / 0.39);
      if (!d) continue;
      x.save();
      x.beginPath();
      x.rect(a, 0, 319, 720);
      x.clip();
      x.translate(0, (i % 2 ? -1 : 1) * (1 - d) * 720);
      img(7 + i, a, 0, 320, 720, [0.395, 0.645, 0.68, 0.54][i]!);
      box(grad(0, 720, '#130e2755', 'transparent', '#0e0a1bf9'), a, 0, 320, 720);
      box(colors[i]!, a + 135, 531, 50, 3);
      txt(names[i]!, a + 160, 585, 36, '#fff', 'kr', 5);
      txt(en[i]!, a + 160, 638, 16, colors[i]!, 'mono', 3);
      x.restore();
    }
  }
  function stage(t: number) {
    let u = t - 7.32,
      zoom = ease(u / 1.25);
    box(grad(0, 720, '#392442', '#1f172f', '#090913'));
    x.save();
    x.translate(640, 318);
    x.scale(1.08 - 0.08 * zoom, 1.08 - 0.08 * zoom);
    x.translate(-640, -318);
    for (let i = 0; i < 2; i++) {
      x.save();
      if (i) {
        x.translate(1280, 0);
        x.scale(-1, 1);
      }
      for (let j = 0; j < 4; j++) {
        let a = 41 + 73 * j;
        box(grad(0, 610, '#c5827250', '#cb8aff12', '#ffdb9933'), a, 0, 49, 610);
        for (let h = 0; h < 600; h += 8) box('#110a1b60', a, h, 49, 3);
      }
      x.save();
      x.translate(132, 30);
      x.rotate(-0.11 + 0.22 * Math.sin(u * 1.5));
      x.beginPath();
      x.moveTo(-11, 0);
      x.lineTo(11, 0);
      x.lineTo(223, 662);
      x.lineTo(-145, 662);
      x.closePath();
      x.fillStyle = grad(0, 650, '#ffdfada8', '#ffa49720', 'transparent');
      x.fill();
      x.restore();
      glow(132, 29, 203, '#ffe49add');
      for (let j = 0; j < 6; j++) glow(112 + (j % 3) * 20, 15 + Math.floor(j / 3) * 22, 16, '#fffde9');
      x.restore();
    }
    x.save();
    let m = x.createLinearGradient(235, 0, 1045, 0);
    ['#261b31', 'transparent', 'transparent', '#261b31'].forEach((v, i) =>
      m.addColorStop([0, 0.028, 0.972, 1][i]!, v),
    );
    img(6, 235, 0, 810, 810);
    box(m, 235, 0, 810, 720);
    x.restore();
    x.restore();
    box(grad(310, 410, 'transparent', '#100b23ac', '#0c0918f9', '#0c0918'));
    for (let j = 0; j < 164; j++) {
      let y = ((rand(j) * 900 + u * (49 + rand(j + 111) * 90)) % 900) - 100,
        a = rand(200 + j) * 1280 + 24 * Math.sin(u * 2 + j);
      if (y > 95 && y < 310 && a > 250 && a < 1030) continue;
      x.save();
      x.translate(a, y);
      x.rotate(j + u * 2);
      box(
        ['#fff0ba', '#febcb4', '#e7ccff', '#fff'][j % 4]!,
        0,
        0,
        3 + rand(j) * 10,
        2 + Math.abs(Math.cos(u * 3 + j)) * 4,
      );
      x.restore();
    }
    for (let j = 0; j < 165; j++) {
      let a = rand(j + 21) * 1280,
        y = 739 - rand(j) * 112 + 15 * Math.cos(j + 3 * u);
      if (a > 255 && a < 1025) y += 65;
      x.save();
      x.translate(a, y);
      x.rotate(Math.sin(j + u * 2) * 0.42);
      glow(0, 0, 22, colors[j % 4]! + '60');
      box(colors[j % 4]!, -2, 0, 4, 15 + rand(j) * 16);
      x.restore();
    }
    let d = ease((u - 0.41) / 0.74);
    x.save();
    x.globalAlpha = d;
    x.translate(0, 42 * (1 - d));
    txt('D E B U T     S T A G E', 640, 403, 21, '#ffdfaf', 'mono', 3);
    let sz = title.length > 7 ? 94 : 124;
    x.shadowColor = '#150d28';
    x.shadowBlur = 14;
    txt(title, 640, 509, sz, grad(450, 125, '#fff5db', '#fff', '#bcadc7', '#fff3db'), 'kr', 4, 1050);
    x.shadowBlur = 0;
    box('#ffe3b899', 375, 617, 138, 1);
    box('#ffe3b899', 767, 617, 138, 1);
    star(513, 617, 7, '#ffe0b8');
    star(767, 617, 7, '#ffe0b8');
    txt('데뷔 확정', 640, 618, 32, '#ffdfac', 'kr', 6);
    x.restore();
    for (let j = 0; j < 12; j++) {
      let a = rand(j) * 1280,
        b = rand(72 + j) * 580;
      star(a, b, Math.max(0, Math.sin(u * 3 + j)) * 12, '#fff8d5');
    }
    box('rgba(255,246,225,' + (1 - ease(u / 0.62)) + ')');
  }
  return function draw(t: number) {
    box('#08060f');
    if (t < 5) archive(t);
    else if (t < 7.32) cast(t);
    else stage(t);
  };
}
