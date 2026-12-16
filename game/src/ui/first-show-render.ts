// 승인된 First-Stage / First-Win의 1280×720 캔버스. 좌표와 장면별 시간을 원본 기준으로 유지한다.
import type { FirstChart } from '../core/activity';
type Paint = string | CanvasGradient;
export function firstShowRenderer(
  x: CanvasRenderingContext2D,
  pics: HTMLImageElement[],
  kind: 'debut' | 'win',
  title: string,
  chart?: FirstChart,
) {
  const C = x.canvas;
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
  const mint = '#a9fbec',
    lilac = '#ccbdff',
    gold = '#ffdc92',
    peach = '#ffb1c0',
    white = '#fffaff';
  function rect(a: number, b: number, w: number, h: number, r: number, c: Paint, stroke?: Paint) {
    x.beginPath();
    x.roundRect(a, b, w, h, r);
    x.fillStyle = c;
    x.fill();
    if (stroke) {
      x.lineWidth = 1.6;
      x.strokeStyle = stroke;
      x.stroke();
    }
  }
  function path(d: string, col: Paint | null, stroke?: Paint, width = 1) {
    const p = new Path2D(d);
    if (col) {
      x.fillStyle = col;
      x.fill(p);
    }
    if (stroke) {
      x.strokeStyle = stroke;
      x.lineWidth = width;
      x.stroke(p);
    }
  }
  function back(t: number) {
    box(grad(0, 720, '#211638', '#100d27', '#21163e'));
    glow(1050, 97, 640, '#7137c477');
    glow(61, 639, 600, '#2079a664');
    for (let i = 0; i < 2; i++) {
      x.save();
      x.translate(i ? 1122 : 158, 0);
      x.rotate((i ? 1 : -1) * (0.35 + 0.23 * Math.sin(t * 1.5)));
      path('M-12 0L12 0L170 850L-160 850Z', grad(0, 850, '#d9caff3a', 'transparent'));
      x.restore();
    }
    for (let j = 0; j < 46; j++) {
      let a = rand(j) * 1280,
        b = (rand(j + 90) * 720 + t * 14) % 720;
      star(a, b, (2 + Math.sin(j + t * 2)) * 1.4, '#fff6');
    }
  }
  function banner() {
    x.save();
    x.translate(144, 55);
    x.transform(1, 0, -0.17, 1, 0, 0);
    txt('CHART', 0, -9, 30, white, 'space', 0);
    txt('NOW', 0, 16, 30, mint, 'space', 1);
    star(58, 11, 12, mint);
    x.restore();
    rect(1090, 34, 124, 42, 21, '#f55082');
    txt('● LIVE', 1152, 55, 21, white, 'mono', 2);
    txt('채널 오로라', 986, 55, 23, '#ebe6ff', 'kr', 1);
  }
  function foil(a: number, b: number, w: number) {
    let g = x.createLinearGradient(a - w, b, a + w, b);
    ['#98653d', '#ffda87', '#fffce8', '#eeb460', '#8e572b', '#ffdc81', '#fff8da', '#c88742'].forEach((v, i) =>
      g.addColorStop(i / 7, v),
    );
    return g;
  }
  function trophy(a: number, b: number, z: number, t: number) {
    x.save();
    x.translate(a, b);
    x.scale(z, z);
    let f = foil(0, 0, 128);
    for (let k of [-1, 1]) {
      x.save();
      x.scale(k, 1);
      path('M78 -102H145Q153 -15 60 12', null, '#81512f', 23);
      path('M78 -105H145Q153 -18 60 9', null, f, 16);
      x.restore();
    }
    path('M-20 -9 L20 -9 Q12 62 48 80 H-48 Q-12 62 -20 -9', f);
    path('M-103 -130 H103 Q107 10 0 21 Q-107 10 -103 -130', f, '#ffe9af', 3);
    rect(-115, -140, 230, 20, 8, grad(-140, 20, '#fffde6', '#fabc6d', '#956134'));
    rect(-65, 77, 130, 15, 6, f);
    rect(-85, 91, 170, 42, 6, grad(91, 42, '#645065', '#1e142c', '#392845'), '#ffdc96');
    rect(-92, 131, 184, 12, 4, f);
    star(0, -60, 42, '#723d29');
    star(0, -62, 35, '#fffded');
    star(80, -129, 17 + 8 * Math.sin(t * 5), 'white');
    star(-74, 89, 11, 'white');
    x.restore();
  }
  function cover(j: number, a: number, b: number, size: number, t: number) {
    x.save();
    x.translate(a, b);
    x.scale(size / 300, size / 300);
    rect(-150, -150, 300, 300, 18, '#14112a');
    x.clip();
    if (j === 1) img(1, -150, -150, 300, 300);
    else if (!j) {
      box(grad(-150, 300, '#152f5c', '#061328'), -150, -150, 300, 300);
      x.save();
      x.rotate(-0.22);
      for (let i = 0; i < 42; i++) {
        let y = i * 10 - 200;
        box('#5df5ee44', -180, y, 360, 1);
      }
      for (let i = 0; i < 8; i++) {
        x.translate(-7, 3);
        path(
          'M-84 -82L-4 -82L28 11L103 -82H147L23 82H-18Z',
          i === 7 ? grad(-80, 170, '#f7fff9', '#62fbea', '#438cce') : null,
          mint,
          1,
        );
      }
      x.restore();
      txt(rivals[0]?.name ?? '', 0, 120, 16, mint, 'kr', 1, 255);
    } else {
      box(grad(-150, 300, '#fe9bae', '#762067', '#381941'), -150, -150, 300, 300);
      x.save();
      x.rotate(0.13 * t);
      for (let i = 0; i < 16; i++) {
        x.rotate(Math.PI / 8);
        path('M0 0Q-63 -66 0 -129Q58 -72 0 0', '#ffbbbb20', '#ffd6c6', 1.8);
      }
      x.restore();
      star(0, 0, 80, '#fff4d6');
      txt(rivals[1]?.name ?? '', 0, 125, 15, white, 'kr', 2, 255);
    }
    x.restore();
  }
  function intro(t: number) {
    txt('이번 주 1위 후보', 640, 118, 52, white, 'kr', -1);
    [0, 1, 2].forEach((j) => {
      let a = 246 + 394 * j,
        d = ease((t - 0.16 * j) / 0.5),
        c = [mint, lilac, peach][j]!;
      x.save();
      x.globalAlpha = d;
      x.translate(a, 398 + 92 * (1 - d));
      rect(-177, -198, 354, 410, 26, '#151027aa', c);
      cover(j, 0, -25, 302, t);
      txt([rivals[0]?.name, title, rivals[1]?.name][j]!, 0, 168, 35, white, 'kr', 0, 310);
      x.restore();
    });
    txt('W E E K L Y     C H A R T     /     T O P   3', 640, 668, 18, lilac, 'mono', 1);
  }
  const rivals = chart?.rivals ?? [];
  const vals = chart?.parts ?? [];
  const sum = chart?.total ?? 0,
    best = rivals[0]?.score ?? 0;
  const digits = sum === best ? 2 : Math.min(16, Math.max(2, Math.ceil(-Math.log10(Math.abs(sum - best))) + 1));
  const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: digits });
  const num = (n: number) => format.format(n);
  const maximum = Math.max(1, ...vals);

  function scores(t: number) {
    let u = t - 2.5;
    txt('1위 후보 점수 집계', 640, 63, 38, white);
    rect(54, 133, 405, 526, 25, '#161329ed', '#bba6f988');
    for (let j = 0; j < 2; j++) {
      let a = 201 + j * 149;
      cover(j ? 2 : 0, 130, a + 9, 98, t);
      txt(rivals[j]!.name, 300, a - 16, 26, white, 'kr', 0, 216);
      txt(
        num(rivals[j]!.score * ease((u - 0.08 - j * 0.2) / 0.76)),
        300,
        a + 31,
        45,
        j ? peach : mint,
        'mono',
        0,
        220,
      );
      box('#ffffff27', 85, a + 83, 340, 1);
    }
    rect(481, 133, 745, 526, 25, '#1d1836f5', '#e4dfffaf');
    cover(1, 554, 201, 92, t);
    txt(title, 853, 201, 40, white, 'kr', 0, 458);
    let total = 0;
    for (let j = 0; j < 4; j++) {
      let y = 301 + j * 61,
        d = clamp((u - [0.32, 0.99, 1.66, 3.85][j]!) / (j === 3 ? 1.15 : 0.54)),
        v = vals[j]! * (j === 3 ? d : ease(d)),
        c = j === 3 ? gold : lilac;
      total += v;
      if (j === 3) rect(507, y - 28, 693, 56, 11, '#ffd89115');
      txt(['음원', '앨범', '방송', '투표'][j]!, 574, y, 28, c);
      rect(648, y - 6, 344, 12, 6, '#ffffff18');
      if (v) rect(648, y - 6, (344 * v) / maximum, 12, 6, c);
      txt(d ? num(v) : j === 3 && u > 2.15 ? '집계 중' : '—', 1100, y, d ? 33 : 24, c, d ? 'mono' : 'kr', 0, 180);
    }
    box('#ffffff37', 520, 532, 660, 1);
    txt('총점', 578, 592, 34, white);
    if (u >= 5) total = sum;
    txt(num(total), 1038, 594, 68, total > best ? gold : white, 'mono', 0, 307);
    let lead = total > best || u >= 5;
    txt(lead ? '우리 팀 선두' : u < 2.2 ? '경쟁 팀 최고점' : '선두와 차이', 255, 492, 26, lead ? gold : white);
    txt(
      num(lead ? total - best : u < 2.2 ? best * ease((u - 0.36) / 0.75) : Math.max(0, best - total)),
      255,
      563,
      70,
      lead ? gold : white,
      'mono',
      0,
      307,
    );
    txt(lead ? '점 차' : '점', 255, 618, 23, lead ? gold : lilac);
    if (u > 2.15 && u < 3.85) {
      let w = clamp((u - 2.15) / 1.7);
      rect(648 + 270 * w, 478, 72, 12, 6, gold);
    }
    if (u > 5) glow(1041, 589, 165, '#ffdb9035');
  }
  function centeredLabel(s: string, y: number, size: number, color: Paint, font = 'kr', spacing = 0) {
    x.save();
    x.font = '700 ' + size + 'px ' + ({ space, mono, kr }[font] ?? kr) + ',' + kr + ',sans-serif';
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
    x.letterSpacing = spacing + 'px';
    x.fillStyle = color;
    const m = x.measureText(s),
      w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    x.translate(0, y);
    x.scale(Math.min(1, 448 / Math.max(1, w)), 1);
    x.fillText(
      s,
      (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
      (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    );
    x.restore();
  }
  function win(t: number) {
    const panel = 750,
      cx = (panel + C.width) / 2;
    let u = t - 7.8,
      d = ease(u / 0.7);
    x.save();
    x.translate(0, 0);
    img(0, 0, 0, 750, 750);
    let fade = x.createLinearGradient(633, 0, 751, 0);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(1, '#19132e');
    box(fade, 633, 0, 118, 720);
    box(grad(0, 720, '#110e2166', 'transparent', 'transparent', '#110b25e8'), 0, 0, 755, 720);
    x.restore();
    box(grad(0, 720, '#19132e', '#2f1c42', '#19132e'), 750, 0, 530, 720);
    glow(cx, 243, 361, '#f19b6548');
    for (let j = 0; j < 118; j++) {
      let a = rand(j) * 1280 + 22 * Math.sin(j + u * 2),
        b = ((rand(j + 9) * 910 + u * (65 + rand(j + 33) * 104)) % 910) - 120;
      if ((a < 690 && b > 125 && b < 493) || (Math.abs(a - cx) < 238 && b > 312)) continue;
      x.save();
      x.translate(a, b);
      x.rotate(u * 2 + j);
      box(
        [gold, peach, mint, lilac, white][j % 5]!,
        0,
        0,
        4 + rand(j) * 11,
        2 + Math.abs(Math.cos(j + u * 3)) * 5,
      );
      x.restore();
    }
    x.save();
    x.globalAlpha = d;
    trophy(cx, 205 + 5 * Math.sin(u * 2), 0.8 * d, t);
    x.restore();
    let p = ease((u - 0.35) / 0.6);
    x.save();
    x.globalAlpha = p;
    x.translate(cx, (1 - p) * 34);
    centeredLabel('FIRST WIN', 350, 20, gold, 'mono', 5);
    centeredLabel(title, 416, 54, white);
    centeredLabel('첫 1위', 510, 84, grad(464, 95, '#fffcea', '#ffd590', '#fff2ba'), 'kr', -3);
    box('#ffd78d88', -168, 580, 336, 1);
    if (chart) centeredLabel('최종 ' + num(sum) + '점  ·  ' + num(sum - best) + '점 차', 625, 25, '#fff3dd');
    x.restore();
    txt('표승재     진태건     남도하     안준희', 335, 651, 24, white, 'kr', 2);
    box('rgba(255,245,226,' + (1 - ease(u / 0.55)) + ')');
  }

  return function draw(t: number) {
    if (kind === 'debut') {
      box('#08060f');
      if (t < 5) archive(t);
      else if (t < 7.32) cast(t);
      else stage(t);
      return;
    }
    if (!chart || rivals.length < 2) {
      win(13);
      banner();
      return;
    }
    back(t);
    if (t < 2.5) intro(t);
    else if (t < 7.8) scores(t);
    else win(t);
    banner();
    if (Math.abs(t - 2.5) < 0.32) {
      let a = ((t - 2.18) / 0.64) * 1860 - 280;
      x.save();
      x.translate(a, 0);
      x.transform(1, 0, -0.36, 1, 0, 0);
      box(lilac, 0, 0, 86, 720);
      box(mint, 101, 0, 36, 720);
      x.restore();
    }
  };
}
