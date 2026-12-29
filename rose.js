// Объёмная роза из букв: лепестки в 3D -> проекция -> z-буфер -> Canvas
(() => {
const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
const WORD = 'длятебя';
// [число лепестков, длина, угол закрытого кончика, угол раскрытого, ширина]
const LAYERS = [[3,.55,-.7,-.45,.95],[4,.72,-.5,-.05,.85],[5,.92,-.3,.45,.8],[5,1.08,-.2,1.05,.75],[6,1.2,-.1,1.65,.65]];
const SHADES = ['#3a0616','#5a0a24','#7d0f33','#a21545','#c41f5a','#e23472','#f25a8e','#ff86ac','#ffb8cf','#ffdbe6','#fff2f6','#ffffff'];
const PITCH = .82, cp = Math.cos(PITCH), sp = Math.sin(PITCH);
let W, H, cell, cols, rows, zbuf, sbuf, atlas, dpr, stars;

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  cell = Math.max(5, Math.min(W, 500) / 68);
  cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
  zbuf = new Float32Array(cols * rows); sbuf = new Int8Array(cols * rows);
  // буквы рисуем заранее один раз: так быстрее на слабых телефонах
  const s = Math.ceil(cell * dpr * 1.3);
  atlas = SHADES.map(color => [...WORD].map(ch => {
    const g = document.createElement('canvas'); g.width = g.height = s;
    const x = g.getContext('2d');
    x.fillStyle = color; x.font = `bold ${s}px monospace`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, s / 2, s / 2);
    return g;
  }));
  stars = Array.from({length: 70}, () => ({x: Math.random(), y: Math.random(), v: .004 + Math.random() * .012, p: Math.random() * 7}));
}

function plot(x, y, z, shade, scale, cx, cy) {
  const yy = y * cp - z * sp, depth = y * sp + z * cp;
  const i = Math.round((cx + x * scale) / cell), j = Math.round((cy - yy * scale) / cell);
  if (i < 0 || j < 0 || i >= cols || j >= rows) return;
  const k = j * cols + i;
  if (depth > zbuf[k]) { zbuf[k] = depth; sbuf[k] = Math.max(0, Math.min(11, shade | 0)) + 1; }
}

const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

window.drawRose = function (t, lift) {
  const form = ease((t - .8) / 3.2), bloom = ease((t - 2.8) / 4.5);
  const yaw = t * .25, scale = Math.min(W * .34, H * .19) * (1 - .12 * lift);
  const cx = W / 2, cy = H * (.46 - .14 * lift);
  zbuf.fill(-1e9); sbuf.fill(0);

  // стебель
  for (let u = 0; u < 1; u += .012)
    for (let a = 0; a < 6.28; a += .5) {
      const r = .05 + .22 * Math.max(0, 1 - u * 5);
      plot(Math.cos(a) * r + .12 * u * u, -u * 1.5, Math.sin(a) * r, 2 + Math.cos(a - 2) * 1.5, scale, cx, cy);
    }

  LAYERS.forEach(([n, len, closed, open, width], L) => {
    const tip = closed + (open - closed) * bloom, base = 1.35 - L * .03;
    for (let p = 0; p < n; p++) {
      const phi = p / n * 6.283 + L * 1.1 + yaw;
      let r = .04 + L * .025, y = L * -.025;
      const N = 30;
      for (let s = 0; s <= N; s++) {
        const u = s / N;
        const lip = u > .75 ? ((u - .75) * 4) ** 2 * bloom * L * .2 : 0;
        const th = base + (tip - base) * Math.min(1, u * 1.35) + lip;
        r += Math.sin(th) * len / N; y += Math.cos(th) * len / N;
        const span = Math.PI / n * 1.45 * width * 1.25 * Math.pow(Math.sin(Math.PI * (u * .72 + .14)), .5);
        for (let q = -18; q <= 18; q++) {
          const v = q / 18, a = phi + v * span;
          const rr = r + v * v * .05 * bloom;
          const yy = y - v ** 4 * u * len * .2 + Math.sin(v * 5 + p) * u * u * .025;
          let shade = 1.2 + u * 4.2 + Math.cos(a + .9) * 2 + L * .15;
          if (u > .88 || Math.abs(v) > .9) shade += 2.2 + u * 1.5;
          plot(Math.cos(a) * rr, yy, Math.sin(a) * rr, shade, scale, cx, cy);
        }
      }
    }
  });

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // свечение
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.9);
  glow.addColorStop(0, `rgba(190,25,85,${.28 * form * (1 + .15 * Math.sin(t * 1.6))})`);
  glow.addColorStop(1, 'rgba(190,25,85,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  // парящие частицы
  ctx.fillStyle = '#ff9dbc';
  for (const s of stars) {
    ctx.globalAlpha = Math.min(1, t) * (.25 + .25 * Math.sin(t * 2 + s.p));
    ctx.fillRect(s.x * W + Math.sin(t * .5 + s.p) * 12, ((s.y - t * s.v) % 1 + 1) % 1 * H, 2, 2);
  }

  // буквы слетаются из частиц в розу
  const size = cell * 1.3, shimmer = (t * .35) % 3 - 1;
  for (let k = 0; k < sbuf.length; k++) {
    if (!sbuf[k]) continue;
    const i = k % cols, j = k / cols | 0;
    const f = ease(form * 1.6 - hash(k) * .6), ang = hash(k + 1) * 6.283 + t, far = (1 - f) * (60 + hash(k + 2) * W * .6);
    let shade = sbuf[k] - 1;
    if (Math.abs((i + j * .4) / cols - shimmer) < .04 && shade > 3) shade = Math.min(11, shade + 2);
    ctx.globalAlpha = Math.min(1, t / 1.5) * (.35 + .65 * f);
    ctx.drawImage(atlas[shade][(i + j * 3) % WORD.length], i * cell + Math.cos(ang) * far, j * cell + Math.sin(ang) * far, size * (.5 + .5 * f), size * (.5 + .5 * f));
  }
  ctx.globalAlpha = 1;
};
addEventListener('resize', resize);
resize();
})();
