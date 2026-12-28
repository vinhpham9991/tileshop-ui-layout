/* Màn chơi v10 dựng theo Layout UI/game-play.mp4 (28/12/2026). Chơi được: giữ + kéo để đưa bóng tới tile.
   Đơn vị vẽ = pixel của video (rộng 592). Số đo gốc lấy từ video:
   · điểm tụ y = 300, tile rộng 1 đơn vị = 0,5235 × (y − 300) px; tile chạm bóng có tâm ở y = 835; khoảng cách tile tính bằng giây (tốc độ trôi không đổi)
   · nhịp 128 BPM: đầu bài nhảy 2 phách, đoạn dồn 1/4 phách; 85 tile; sao đầu ở tile 28, đổi màu xanh → cam ở tile 35
   · điểm: PERFECT liên tiếp thứ n = +n (tối đa +20), GREAT = +1 và đứt chuỗi.
   Dùng các biến chung của index.html: S, PVM, curId, ppStep, curBusy, ftOn, songById, audMuted, finishSong, failSong. */
const PSC = {W:592, CX:296, VY:300, K:.5235, Z0:.00187, VZ:.00259, HL:.122, LANE:1.59, R:49, RUP:19, JUMP:333, JT:.9375,
  perfect:.2, edge:.14, drag:1, // perfect = lệch tâm tối đa (đơn vị tile) vẫn là PERFECT; edge = phần bóng chạm mép vẫn tính là trúng
  txt:{tip:'Jump on the TILES', fall1:'THE BALL FELL OFF THE TILE', fall2:"LET'S TRY AGAIN!", hold:'Hold and drag to control', sky:['READY TO GET', 'SERIOUS?'], praise:['NICE!', 'GREAT MOVE!', 'AWESOME!', 'AMAZING!', 'SUPERSTAR!']}};
/* Bài tutorial, v10 + v14 (this.tn) (28/12/2026): n1 tile rộng bằng lane → n2 tile rộng 3/5 lane (w2; x2 = độ lệch, để mép tile vừa chạm mép lane), so le trái-phải → bay lên trời ~air giây (tròn phách) kèm chữ txt.sky, tile trở về cỡ 1 → đáp xuống, chơi như thường.
   Từ đoạn 3/5 trở đi mọi tile đều so le. pw = lệch tâm tối đa vẫn PERFECT ở tile 3/5 (đứng yên giữa lane chỉ được GREAT, phải kéo mới được khen); fly/cam = độ cao bóng / máy quay. */
const PS_TUT = {n1:10, n2:10, w1:3.1, w2:1.86, x2:.65, pw:.5, air:3, landX:.35, landEdge:.35, fly:760, cam:340};
const PS_COL = [ // [xanh, cam]
  {bg:'play/bg-green.jpg', face:[7,168,68], press:[3,122,44], glow:[15,227,122], edge:[53,160,30], lane:[0,74,37], fx:[120,255,218], hot:[190,255,240], leaf:'#2fae1e', body:'#030a04'},
  {bg:'play/bg-orange.jpg', face:[251,128,0], press:[167,49,0], glow:[255,138,26], edge:[128,62,14], lane:[62,8,18], fx:[255,190,120], hot:[255,232,190], leaf:'#c81e66', body:'#0d0210'}];
/* Chart đo từ video: [phách, x, loại] – d = kim cương, s = xoáy (vỡ khối), w = xoáy rộng */
const PS_VIDEO = (() => {
  const a = [[0,0,'s'],[2,0,'d'],[4,0,'s'],[6,0,'d'],[8,0,'s'],[10,.03,'d'],[12,.3,'s'],[14,-.27,'d'],[16,-.24,'s'],[18,.33,'d'],[20,.42,'s'],[22,-.3,'d']];
  for (let i = 0; i < 17; i++) a.push([24 + i / 4, 0, i === 16 ? 's' : 'd']);
  a.push([29,0,'d'],[30,0,'s'],[30.25,0,'s'],[30.75,0,'s'],[31,0,'s'],[31.5,0,'s'],[31.75,0,'w'],[33,.36,'d'],[35,-.5,'d'],[36,.13,'d'],[37,.45,'d'],[39,-.12,'d'],[40,-.08,'d'],[41,.4,'d'],[42.75,-.42,'d'],[44,.17,'d'],[45,.62,'d'],[46,0,'d'],[48,0,'w'],[49,.4,'d'],[50,-.3,'d']);
  for (let i = 0; i < 17; i++) a.push([52 + i / 4, 0, i % 8 === 0 ? 's' : 'd']);
  a.push([57,.42,'d'],[58,-.42,'s']);
  for (let i = 0; i < 17; i++) a.push([59 + i / 4, 0, i === 16 ? 'w' : i % 4 ? 'd' : 's']);
  return a;
})();
function psChart(id, bpm, dur) { // → {beat, list:[{b,x,k}]}; bài khác 2 Phút Hơn: cùng kiểu nhịp, vị trí tile sinh cố định theo id
  const slow = bpm < 100, beat = 60 / (slow ? bpm * 2 : bpm), nb = Math.floor(dur / beat + .01);
  if (id === 's27' || id === 's1') return {beat, nb, list:PS_VIDEO.map(([b, x, k]) => ({b, x, k}))};
  let r = 7; for (const c of id) r = (r * 31 + c.charCodeAt(0)) % 99991; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const L = [{b:0, x:0, k:'s'}]; let b = 0, x = 0, n = 0; const add = (db, k, nx) => { b += db; L.push({b, x:x = nx, k}); n++; };
  while (b < nb - 8) { for (let i = 0; i < 5 && b < nb - 3; i++) { let nx = (rnd() * 1.3 - .65); if (Math.abs(nx - x) < .25) nx = -nx; add(b < 12 ? 2 : 1, n % 2 ? 's' : 'd', b < 6 ? 0 : +nx.toFixed(2)); } if (b < nb - 7) { add(1, 'd', 0); for (let i = 1; i <= 12; i++) add(.25, i === 12 ? 'w' : i % 4 ? 'd' : 's', 0); } }
  while (b < nb - 2) add(1, 'd', +(rnd() - .5).toFixed(2)); return {beat, nb, list:L};
}
function psTutChart(C) {
  const T = PS_TUT, L = [], s1 = C.beat < .42 ? 2 : 1; let b = 0, sg = -1; // bài nhanh (nhịp đôi) thì mỗi tile 2 phách
  for (let i = 0; i < T.n1; i++) L.push({b:b = i * s1, x:0, k:i % 2 ? 'd' : 's', w:T.w1, z:1});
  for (let i = 0; i < T.n2; i++, sg = -sg) L.push({b:b += 2, x:sg * T.x2, k:i % 2 ? 's' : 'd', w:T.w2, z:2});
  b += Math.round(T.air / C.beat); L.push({b, x:sg * T.landX, k:'s', z:3, land:1}); let pb = b; sg = -sg;
  C.list.filter(e => e.b >= b + 1).forEach(e => { const g = e.b - pb, m = g >= 1 ? Math.min(.62, Math.max(.4, Math.abs(e.x))) : g >= .75 ? .32 : g >= .5 ? .2 : .1; L.push({b:e.b, x:+(sg * m).toFixed(2), k:e.k === 'w' ? 's' : e.k, z:3}); pb = e.b; sg = -sg; }); // giữ tiết tấu của bài, chỉ đổi vị trí: khoảng cách càng ngắn lệch càng ít
  return {...C, list:L};
}
const psMix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p), psRgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, psE = p => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3), psC = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const psCv = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); f(c.getContext('2d'), c); return c; };
/* chữ nét tròn (PERFECT / GREAT / xN) vẽ bằng nét, không cần font */
const PS_GL = {P:'M0 1V0H.55Q1 0 1 .29Q1 .58 .55 .58H0', E:'M.9 0H0V1H.9M0 .5H.75', R:'M0 1V0H.55Q1 0 1 .29Q1 .58 .55 .58H0M.5 .58L1 1', F:'M.92 0H0V1M0 .5H.75', C:'M1 .2Q.86 0 .53 0Q0 0 0 .5Q0 1 .53 1Q.86 1 1 .8', T:'M0 0H1M.5 0V1', G:'M1 .2Q.86 0 .53 0Q0 0 0 .5Q0 1 .53 1Q1 1 1 .56H.6', A:'M0 1L.5 0L1 1M.2 .68H.8', X:'M0 0L1 1M1 0L0 1',
  0:'M.5 0Q1 0 1 .5Q1 1 .5 1Q0 1 0 .5Q0 0 .5 0Z', 1:'M.2 .2L.58 0V1', 2:'M.05 .24Q.15 0 .5 0Q.95 0 .95 .3Q.95 .5 .5 .72L0 1H1', 3:'M.05 .1Q.2 0 .5 0Q.9 0 .9 .25Q.9 .48 .45 .48Q1 .48 1 .74Q1 1 .5 1Q.15 1 0 .86', 4:'M.75 1V0L0 .7H1', 5:'M.9 0H.15L.08 .45Q.3 .36 .5 .36Q1 .36 1 .68Q1 1 .5 1Q.15 1 0 .86', 6:'M.85 .04Q0 .1 0 .66Q0 1 .5 1Q1 1 1 .68Q1 .38 .5 .38Q.1 .38 0 .66', 7:'M0 0H1L.35 1', 8:'M.5 0Q.92 0 .92 .24Q.92 .47 .5 .47Q.08 .47 .08 .24Q.08 0 .5 0M.5 .47Q1 .47 1 .74Q1 1 .5 1Q0 1 0 .74Q0 .47 .5 .47', 9:'M.15 .96Q1 .9 1 .34Q1 0 .5 0Q0 0 0 .32Q0 .62 .5 .62Q.9 .62 1 .34'};
Object.assign(PS_GL, {I:'M.5 0V1', N:'M0 1V0L1 1V0', S:'M.95 .14Q.8 0 .5 0Q.05 0 .05 .25Q.05 .47 .5 .5Q.97 .53 .97 .76Q.97 1 .5 1Q.15 1 .02 .84', O:PS_GL[0], U:'M0 0V.6Q0 1 .5 1Q1 1 1 .6V0', W:'M0 0L.25 1L.5 .3L.75 1L1 0', M:'M0 1V0L.5 .62L1 0V1', Z:'M0 0H1L0 1H1', Y:'M0 0L.5 .5L1 0M.5 .5V1', D:'M0 0H.4Q1 0 1 .5Q1 1 .4 1H0Z', V:'M0 0L.5 1L1 0', '!':'M.5 0V.62M.5 .98V1', '?':'M.05 .2Q.1 0 .5 0Q.95 0 .95 .28Q.95 .48 .5 .56V.66M.5 .98V1'});
const PS_ADV = {I:.2, '!':.2, M:.92, W:1, ' ':.3, E:.6, F:.6, T:.7, '?':.62}, PS_PAL = [['#fffbc2', '#ffc21a', '#ff6a00'], ['#ffe0fa', '#ff5ad6', '#a516ff'], ['#e2fdff', '#3ad6ff', '#2a62ff'], ['#f2ffd0', '#7bf04a', '#0fae5c']];
function psFancy(t, h, pal) { // chữ động viên: nét tròn nghiêng, viền tím đậm + viền trắng + lõi chuyển màu + vệt sáng
  const key = 'F' + t + h + pal; if (psWordC[key]) return psWordC[key]; const c3 = PS_PAL[pal], lw = h * .2, gap = h * .32, pad = h * .75, ws = [...t].map(c => (PS_ADV[c] || .7) * h), W = ws.reduce((a, b) => a + b, 0) + gap * (t.length - 1) + pad * 2, H = h + pad * 2, k = 2;
  return psWordC[key] = psCv(W * k, H * k, (g, c) => {
    c.w = W; c.h = H; g.scale(k, k); g.lineCap = g.lineJoin = 'round'; const p = new Path2D(); let x = pad;
    [...t].forEach((ch, i) => { if (PS_GL[ch]) p.addPath(new Path2D(PS_GL[ch]), new DOMMatrix([ws[i], 0, -h * .14, h, x + h * .1, pad + (i % 2 ? 1 : -1) * h * .035])); x += ws[i] + gap; });
    const st = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.stroke(p); }, G = g.createLinearGradient(0, pad - lw * .5, 0, pad + h + lw * .5); G.addColorStop(0, c3[0]); G.addColorStop(.45, c3[1]); G.addColorStop(1, c3[2]);
    g.shadowColor = c3[1]; g.shadowBlur = h * .5; st('#2c0752', lw * 2.7); g.shadowBlur = 0; g.save(); g.translate(0, h * .07); st('#2c0752', lw * 2.7); g.restore(); st('#fff', lw * 2); st(G, lw * 1.42); g.save(); g.translate(-lw * .2, -lw * .3); g.globalAlpha = .75; st('#fff', lw * .2); g.restore();
  });
}
const psWordC = {};
function psWord(t, h, w, pitch, col) { // col = [nét trong, viền sáng, quầng]
  const key = t + h + col[0]; if (psWordC[key]) return psWordC[key];
  const lw = h * .2, pad = h * .7, W = (t.length - 1) * pitch + w + pad * 2, H = h + pad * 2, k = 2;
  return psWordC[key] = psCv(W * k, H * k, (g, c) => {
    c.w = W; c.h = H; g.scale(k, k); g.lineCap = g.lineJoin = 'round'; const p = new Path2D();
    [...t].forEach((ch, i) => { const q = new DOMMatrix([w, 0, 0, h, pad + i * pitch, pad]); p.addPath(new Path2D(PS_GL[ch]), q); });
    g.shadowColor = col[2]; g.shadowBlur = h * .5; g.strokeStyle = col[2]; g.lineWidth = lw * 1.95; g.stroke(p); g.shadowBlur = 0; g.strokeStyle = col[1]; g.lineWidth = lw * 1.62; g.stroke(p); g.strokeStyle = col[0]; g.lineWidth = lw * 1.02; g.stroke(p);
  });
}
const PS_PINK = ['#e23fdc', '#ffc4fb', 'rgba(190,30,200,.75)'], PS_BLUE = ['#1b9be6', '#b8ecff', 'rgba(20,90,190,.7)'];
function psPalm(leaf, body, seed) { // cọ low-poly viền neon, gốc ở (240, 600)
  return psCv(480, 620, g => {
    let r = seed; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, poly = (pts, lw = 3) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = body; g.fill(); g.strokeStyle = leaf; g.lineWidth = lw; g.stroke(); };
    g.lineJoin = 'round'; g.shadowColor = leaf; g.shadowBlur = 9; const ln = seed % 2 ? 1 : -1, cx = 240 + ln * 14, cy = 190, T = [[240, 600, 46], [240 - ln * 12, 470, 34], [240 - ln * 4, 340, 27], [cx, cy + 10, 20]];
    for (let i = 0; i < 3; i++) { const [x0, y0, w0] = T[i], [x1, y1, w1] = T[i + 1]; poly([[x0 - w0, y0], [x1 - w1, y1], [x1 + w1 * .1, y1 + 6], [x0 + w0 * .1, y0 + 4]]); poly([[x0 + w0 * .1, y0 + 4], [x1 + w1 * .1, y1 + 6], [x1 + w1, y1], [x0 + w0, y0 - 4]]); }
    const leafs = [[172, 190], [8, 190], [205, 205], [-28, 205], [232, 185], [-55, 180], [262, 150], [140, 150], [40, 150], [285, 160]]; // [góc độ, dài]: tàu lá vươn ra rồi rũ xuống, mũi nhọn, mép dưới răng cưa
    leafs.forEach(([deg, L0]) => { const A = (deg + (rnd() - .5) * 14) * Math.PI / 180, L = L0 * (.88 + rnd() * .24), ux = Math.cos(A), uy = Math.sin(A) * (Math.sin(A) < 0 ? 1 : .7), sag = 62 * Math.abs(ux) + 14, P = (t, o) => [cx + ux * L * t + o * -uy * .6, cy + uy * L * t * .92 + sag * t * t * 1.5 + o * (.35 + Math.abs(ux) * .65)], w = 28 + rnd() * 8;
      poly([[cx, cy], P(.34, -w), P(.7, -w * .72), P(1, 0), P(.82, w * .55), P(.72, w * .15), P(.58, w * 1.05), P(.46, w * .4), P(.3, w * 1.1)], 2.8); g.globalAlpha = .75; g.lineWidth = 1.8; g.beginPath(); [[0, 0], [.34, 0], [.7, 0], [1, 0]].forEach(([t, o]) => g.lineTo(...P(t, o))); g.moveTo(...P(.34, -w)); g.lineTo(...P(.34, 0)); g.lineTo(...P(.58, w)); g.moveTo(...P(.7, -w * .72)); g.lineTo(...P(.7, 0)); g.stroke(); g.globalAlpha = 1; });
  });
}
const psGlow = (r, stops) => psCv(r * 2, r * 2, g => { const q = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); });

class PlaySceneGame {
  constructor() {
    this.cv = document.createElement('canvas'); this.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; this.g = this.cv.getContext('2d', {alpha:false});
    this.img = PS_COL.map(c => { const i = new Image(); i.src = c.bg; return i; }); this.palm = PS_COL.map(c => [psPalm(c.leaf, c.body, 3), psPalm(c.leaf, c.body, 8)]);
    const b = (c, r, a) => psCv(r * 2 + 8, r * 2 + 8, g => { g.translate(r + 4, r + 4); g.beginPath(); for (let i = 0; i < 9; i++) { const q = i / 9 * 6.283, R = r * (.86 + .14 * Math.sin(i * 2.7 + a)); i ? g.lineTo(Math.cos(q) * R, Math.sin(q) * R) : g.moveTo(Math.cos(q) * R, Math.sin(q) * R); } g.closePath(); g.shadowColor = c; g.shadowBlur = 12; g.fillStyle = c; g.fill(); });
    this.fire = [['#fffbd0', '#fff04a', '#ffd21e', '#ff9d1c', '#d0701c'].map((c, i) => b(c, 26, i))][0]; this.puff = psGlow(30, [[0, 'rgba(190,235,240,.55)'], [.6, 'rgba(150,205,215,.28)'], [1, 'rgba(150,205,215,0)']]);
    this.halo = psGlow(100, [[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.65)'], [.7, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]); this.heat = psGlow(100, [[0, 'rgba(255,240,120,1)'], [.6, 'rgba(255,214,40,.75)'], [1, 'rgba(255,190,20,0)']]);
    this.burst = PS_COL.map(c => psGlow(200, [[0, 'rgba(255,255,255,1)'], [.3, psRgb(c.hot, .95)], [.6, psRgb(c.fx, .4)], [1, psRgb(c.fx, 0)]])); this.gnd = PS_COL.map(c => psGlow(200, [[0, psRgb(c.glow, .75)], [.55, psRgb(c.glow, .4)], [1, psRgb(c.glow, 0)]]));
    this.opt = {banner:true, bar:'v', auto:false}; this.gen = 0; this.reset({id:'s27', title:'', gems:0});
    document.addEventListener('pointerdown', e => this.down(e), true); document.addEventListener('pointermove', e => { const d = this.dr; if (d && d.id === e.pointerId && this.state !== 'ready') this.aim(d.b + (e.clientX - d.x) * d.k); });
    for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { if (this.dr && this.dr.id === e.pointerId) this.dr = null; });
    document.addEventListener('keydown', e => { if (this.live && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && curId() === 'play') { this.aim(this.bx + (e.key === 'ArrowLeft' ? -.25 : .25)); e.preventDefault(); } });
  }
  reset({id, title, gems, endless, tut}) {
    const d = PVM[id] || {dur:30, bpm:128, beat0:.07}, C0 = psChart(id, d.bpm, d.dur), tn = !!tut, C = tn ? psTutChart(C0) : C0; Object.assign(this, {tn, id, title, gems, endless:!!endless, tut:!!tut, src:PVM[id] && !PVM[id].bad ? d.src : null, chart:C, b0:d.beat0, loops:0, tiles:[], fx:[], pt:[], cur:0, score:0, combo:0, bx:0, tx:0, state:'ready', first:true, ph:0, phT:0, flash:0, pop:null, ban:null, banA:0, prog:0, got:[0, 0, 0], fly:null, T:0, pz:0, falling:0, press:0, praise:null, prN:0});
    this.more(); this.N = C.list.length; this.star = [1, 2, 3].map(i => i === 3 ? this.N - 1 : Math.round(this.N * i / 3)); this.t = 0; this.done = 0; this.next = 0; this.bump = 0; this.pv = 0; this.pc = -1; this.dr = null; this.wa = 0; this.stopMusic(); this.load();
  }
  more() { const C = this.chart, o = this.loops * C.nb * C.beat; C.list.forEach((e, i) => { if (this.loops && !i) return; this.tiles.push({t:this.b0 + o + e.b * C.beat, x:e.x, k:e.k, w:e.w || (e.k === 'w' ? 3.1 : 1), z:e.z || 0, land:!!e.land, i:this.tiles.length, hit:0}); }); this.loops++; }
  /* ---- âm thanh ---- */
  load() { if (!this.src || !S.set.music) return; if (!this.au) { this.au = new Audio(); this.au.preload = 'auto'; } if (this.auSrc !== this.src) { this.au.src = this.auSrc = this.src; } else if (this.au.currentTime) try { this.au.currentTime = 0; } catch (_) {} }
  music() { if (!this.src || !S.set.music) return; scrFade(); /* nhạc bài vào → tắt phần ngân của SFX chuyển màn */ if (!this.au || this.auSrc !== this.src) this.load(); const a = this.au; a.muted = audMuted(); a.loop = this.endless; const L = this.chart.nb * this.chart.beat; const at = Math.max(0, this.t % (this.endless ? L : 1e9)); if (Math.abs(a.currentTime - at) > .03) try { a.currentTime = at; } catch (_) {} this.at0 = at; this.wa = .7; const p = a.play(); if (p) p.catch(() => { this.wa = 0; }); }
  stopMusic() { if (this.au) this.au.pause(); }
  /* ---- điều khiển ---- */
  down(e) { const p = document.getElementById('phone'); if (!this.live || curId() !== 'play' || !e.target.closest || !e.target.closest('#phone .layer.play') || e.target.closest('button')) return; this.dr = {id:e.pointerId, x:e.clientX, b:this.bx, k:PSC.W / p.getBoundingClientRect().width / (PSC.K / PSC.Z0) * PSC.drag}; if (this.state === 'ready' && !this.first) this.start(); }
  aim(x) { this.tx = this.bx = psC(x, -1.4, 1.4); }
  start() { this.state = 'play'; this.first = false; this.dr && (this.dr.b = this.bx); if (this.cur === 0 && this.opt.banner) this.ban = {t:0, a:PSC.txt.tip, tip:1}; else this.ban = null; this.music(); }
  ready() { const q = this.tiles[this.cur]; this.state = 'ready'; this.first = false; this.falling = 0; this.fx = []; this.pt = []; this.combo = 0; q.hit = 0; this.t = q.t - .05; this.aim(q.x); this.ban = null; this.pop = this.praise = null; this.dr = null; this.stopMusic(); }
  land(q) {
    const auto = this.opt.auto, great = auto && !this.tn && this.id === 's27' && [36, 37, 38, 39, 42, 44].includes(q.i), d = Math.abs(this.bx - q.x);
    if (!auto && d > q.w / 2 + (q.land ? PS_TUT.landEdge : PSC.edge)) { this.state = 'fall'; this.falling = 0; this.stopMusic(); this.next = q.i; return; }
    const P = !great && (auto || q.land || (q.z === 2 ? d <= PS_TUT.pw : q.w > 1 || d <= PSC.perfect)); this.cur = q.i; q.hit = this.T; q.perf = P; this.combo = P ? this.combo + 1 : 0; this.score += P ? Math.min(this.combo, 20) : 1; this.bump = this.T;
    const li = q.i % this.N || (q.i ? this.N : 0); this.prog = psC(li / (this.N - 1)); S.progress = Math.min(99, Math.round(this.prog * 100)); this.pop = {t:this.T, P, n:this.combo};
    this.star.forEach((s, i) => { if (!this.got[i] && li >= s) { this.got[i] = this.T + .5; this.fly = {t:this.T, i, x:PSC.CX + q.x * 200, y:690}; } });
    if (this.prog >= .41 !== !!this.phT) this.phT = this.prog >= .41 ? 1 : 0;
    this.hitFx(q, P); if (q.z === 2 && P && this.prN < PSC.txt.praise.length) this.praise = {t:this.T, n:this.prN++, s:q.x < 0 ? -1 : 1};
    const nx = this.tiles[q.i + 1]; if (nx && nx.land) { this.flash = 1; for (let i = 0; i < 3; i++) this.fx.push({k:'ring', q, t:this.T + i * .1, L:.7}); for (let i = 0; i < 26; i++) this.fx.push(this.dot(q, 1.1)); }
    if (this.ban && this.ban.tip && q.i >= (this.tn ? 7 : 11)) this.ban.out = this.ban.out || this.T;
    if (this.endless && q.i >= this.tiles.length - 24) this.more(); if (!this.endless && q.i === this.tiles.length - 1) this.done = this.T;
  }
  hitFx(q, P) {
    const r = Math.random, br = q.k !== 'd' && P, F = this.fx, nx = this.tiles[q.i + 1], fast = nx && nx.t - q.t < .3; if (!fast || br) F.push({k:'ring', q, t:this.T, L:fast ? .45 : .7}); if (P) F.push({k:'col', q, t:this.T, L:br ? .3 : fast ? .14 : .2, br}); if (!P) { for (let i = 0; i < 6; i++) F.push(this.dot(q, .5)); return; }
    F.push({k:'beam', q, t:this.T, L:.45, br}, {k:'core', q, t:this.T, L:br ? .42 : .2, br}); if (!br) F.push({k:'rays', q, t:this.T, L:.22, a:r() * 6}); F.push({k:'dia', q, t:this.T + .1, L:.6}, {k:'dia', q, t:this.T + .02, L:.6, hi:1});
    for (let i = 0; i < 14; i++) F.push(this.dot(q, .75));
    if (this.combo >= 5 && !br) { F.push({k:'gnd', q, t:this.T, L:.4}); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + r() * .2; F.push({k:'shard', q, t:this.T, L:.3 + r() * .22, a, r0:120 + r() * 40, v:260 + r() * 330, s:16 + r() * r() * 66}); } }
    if (br) { this.flash = 1; for (let i = 0; i < 13; i++) { const a = r() * 6.283; F.push({k:'cube', q, t:this.T + r() * .04, L:.75 + r() * .3, x:Math.cos(a) * 64, y:Math.sin(a) * 30, vx:Math.cos(a) * (170 + r() * 330), vy:-60 - r() * 330 + Math.sin(a) * 90, s:17 + r() * r() * 50, a:r() * 6, va:(r() - .5) * 7, n:5 + (r() * 2 | 0), q0:r() * 9}); } }
  }
  dot(q, L) { const r = Math.random, a = r() * 6.283, v = 60 + r() * 190; return {k:'dot', q, t:this.T, L:L * (.6 + r() * .5), vx:Math.cos(a) * v, vy:Math.sin(a) * v * .55, s:1.6 + r() * 3.2}; }
  /* ---- cập nhật ---- */
  sync() { this.opt = {banner:S.psBanner, bar:S.psBar, auto:S.psAuto}; const rk = S.psRun + (S.v14 ? 'n' : ''); if (this.run === rk) return; this.run = rk; /* đổi phiên bản giữa ván = ván mới */ const s = songById(S.current) || {}; this.reset({id:S.current, title:s.t || '', gems:S.gems, endless:S.endless, tut:ftOn()}); } // mỗi startPlay = ván mới
  step(dt) {
    this.sync(); this.T += dt; const act = curId() === 'play', busy = typeof curBusy !== 'undefined' && curBusy;
    if (this.state === 'play' && !act) { this.cur = Math.max(this.cur, 0); this.ready(); } // mở Pause / rời màn → dừng, quay lại thì giữ để chơi tiếp
    if (this.state === 'ready' && this.first && act && !busy && !ppStep()) this.start();
    if (this.state === 'dead' && act && (S.revived || this.tut)) this.respawn();
    this.ph += psC(this.phT - this.ph, -dt / .45, dt / .45); if (this.flash > 0) this.flash = Math.max(0, this.flash - dt / (this.flash > .55 ? .5 : .28));
    if (this.state === 'play') {
      const a = this.au; if (this.wa > 0) { this.wa = !this.src || !a || a.error || a.currentTime > this.at0 + .001 ? 0 : this.wa - dt; if (this.wa > 0) { if (this.ban) this.ban.t += dt; return; } } // chờ nhạc thật sự phát (tối đa 0,7 s) rồi mới chạy đồng hồ
      this.t += dt; if (a && this.src && !a.paused && a.currentTime !== this.lastA && !this.endless) { this.lastA = a.currentTime; const er = a.currentTime - this.t; if (er < -.25) { if (this.T - (this.skT ?? -9) > 1) { this.skT = this.T; try { a.currentTime = this.t; } catch (_) {} } } /* nhạc tải chậm, phát trễ → tua nhạc theo đồng hồ, không kéo ván lùi lại */ else if (Math.abs(er) > .25) this.t += er; else this.t += er * Math.min(1, dt * 4); } if (a) a.muted = audMuted();
      let n = this.tiles[this.cur + 1]; if (this.opt.auto && n) { const c = this.tiles[this.cur], g = !this.tn && this.id === 's27' && [36, 37, 38, 39, 42, 44].includes(n.i) ? (n.x > 0 ? -.27 : .27) : 0, p = psC((this.t - c.t) / (n.t - c.t)); if (this.pc !== c.i) { this.pc = c.i; this.px0 = this.bx; } this.bx = this.px0 + (n.x + g - this.px0) * p * p * (3 - 2 * p); }
      if (this.tn) { const a = this.air(); if (this.cur <= PS_TUT.n1 + PS_TUT.n2) this.tiles.forEach(q => { if (q.z === 3) q.w = this.cur >= PS_TUT.n1 + PS_TUT.n2 ? 1 : PS_TUT.w2 + (1 - PS_TUT.w2) * (a < 0 ? 0 : psE((a - .22 - .045 * (q.i - PS_TUT.n1 - PS_TUT.n2)) / .16)); });
        if (a > .72 && n && !this.opt.auto) { const m = (n.x - this.bx) * Math.min(1, dt * 7); this.bx += m; if (this.dr) this.dr.b += m; } } // sắp đáp: bóng tự trượt về tile
      while (n && this.t >= n.t && this.state === 'play') { this.land(n); n = this.tiles[this.cur + 1]; }
      if (this.done && this.T - this.done > .75) { this.state = 'end'; this.stopMusic(); S.psScore = this.score; finishSong(3); return; }
      this.trail(dt);
    } else if (this.state === 'fall') { this.t += dt; this.falling += dt; if (this.falling > .75) this.dead(); }
    this.pz += (this.state === 'play' ? 1 : 0) * dt; this.pt = this.pt.filter(p => (p.a += dt) < p.L); this.pt.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; }); this.fx = this.fx.filter(f => this.T - f.t < f.L); if (this.ban) this.ban.t += dt;
  }
  dead() { this.state = 'dead'; this.deadT = this.T; S.psScore = this.score; if (this.tut) { if (this.opt.banner) this.ban = {t:0, a:PSC.txt.fall1, b:PSC.txt.fall2}; } else setTimeout(() => { if (this.state === 'dead' && curId() === 'play') failSong(); }, 150); }
  respawn() { if (this.tut && this.T - this.deadT < (this.opt.banner ? 2.4 : .6)) return; this.cur = this.next; this.tiles.forEach(q => { if (q.i >= this.cur) q.hit = 0; }); this.ready(); }
  air() { const c = this.tiles[this.cur], n = this.tiles[this.cur + 1]; return this.state === 'play' && n && n.land && this.t >= c.t ? psC((this.t - c.t) / (n.t - c.t)) : -1; } // 0…1 = đang bay lên trời, −1 = không
  lift(p, a, b) { return p < 0 ? 0 : psE(p / a) * (1 - Math.pow(psC((p - b) / (1 - b)), 2)); }
  ballH() { const c = this.tiles[this.cur], n = this.tiles[this.cur + 1], ap = this.air(); if (ap >= 0) return PS_TUT.fly * this.lift(ap, .3, .8) + Math.sin(this.T * 3.4) * 14 * psC(Math.min(ap - .2, .8 - ap) / .1); if (this.state === 'ready' || this.state === 'end') return 0; if (this.state === 'fall' || this.state === 'dead') return -900 * this.falling * this.falling - 330 * this.falling; if (!n || this.t < c.t) return 0; const T = n.t - c.t, p = psC((this.t - c.t) / T); return PSC.JUMP * Math.min(1.1, T / PSC.JT) * 4 * p * (1 - p); }
  ball() { const h = this.ballH(), u = psC(h / PSC.JUMP, -1, 1.1); return {x:PSC.CX + this.bx * PSC.K / PSC.Z0, y:760 - h, r:h < 0 ? PSC.R * Math.max(.3, 1 + u * .75) : PSC.R + PSC.RUP * u, h}; }
  trail(dt) { this.em = (this.em || 0) + dt; const b = this.ball(), r = Math.random, sky = this.air() >= 0 && this.air() < .8, hot = this.combo >= 1 || sky, up = b.h > (this.ph0 || 0) - .5, cd = !hot && this.pop && !this.pop.P && this.T - this.pop.t < .4; this.ph0 = b.h; while (this.em > .006) { this.em -= .006; if (hot) this.pt.push({k:0, x:b.x + (r() - .5) * b.r * .7, y:b.y + (r() - .3) * b.r * .6, vx:(r() - .5) * 50, vy:sky ? 420 + r() * 260 : 50 + r() * 70, a:0, L:sky ? .2 + r() * .26 : up ? .16 + r() * .2 : .05 + r() * .05, s:b.r * (.75 + r() * .45)}); else if (cd && r() < .4) this.pt.push({k:1, x:b.x + (r() - .5) * 16, y:b.y + 10, vx:0, vy:40, a:0, L:.45, s:34}); } }
  /* ---- vẽ ---- */
  P(x, dt) { const z = Math.max(.00042, PSC.Z0 + PSC.VZ * dt), o = 1 / z; return [PSC.CX + x * PSC.K * o, PSC.VY + o, PSC.K * o]; }
  quad(x, w, dt, hl, r = .14) { // hình vuông bo 4 góc nằm trên mặt đường
    const g = this.g, h = w / 2, ru = Math.min(r, h * .6), rv = r * 2 * hl, p = (a, b) => this.P(x + a, dt + b), C = [[-h, hl], [h, hl], [h, -hl], [-h, -hl]], I = [[ru, 0, 0, -rv], [0, -rv, -ru, 0], [-ru, 0, 0, rv], [0, rv, ru, 0]];
    g.beginPath(); C.forEach(([a, b], i) => { const [p1, p2, q1, q2] = [[0, -rv, ru, 0], [-ru, 0, 0, -rv], [0, rv, -ru, 0], [ru, 0, 0, rv]][i], s = p(a + p1, b + p2), c = p(a, b), e = p(a + q1, b + q2); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); g.quadraticCurveTo(c[0], c[1], e[0], e[1]); }); g.closePath();
  }
  neon(sc, glow, a = 1, w = .028, white = '255,255,255') { const g = this.g; g.lineJoin = 'round'; g.strokeStyle = glow; [[6.4, .06], [4.8, .08], [3.4, .12], [2.3, .22], [1.6, .4]].forEach(([m, al]) => { g.globalAlpha = a * al; g.lineWidth = Math.max(1.2, sc * w * m); g.stroke(); }); g.globalAlpha = a; g.strokeStyle = `rgb(${white})`; g.lineWidth = Math.max(1, sc * w); g.stroke(); g.globalAlpha = 1; }
  col(k) { return psMix(PS_COL[0][k], PS_COL[1][k], this.ph); }
  dia(x, dt, s, up = 0) { const g = this.g, v = PSC.HL * .37 * s / .19, a = this.P(x, dt + v), b = this.P(x + s, dt), c = this.P(x, dt - v), d = this.P(x - s, dt); g.beginPath(); g.moveTo(a[0], a[1] - up); g.lineTo(b[0], b[1] - up); g.lineTo(c[0], c[1] - up); g.lineTo(d[0], d[1] - up); g.closePath(); }
  tile(q) {
    const g = this.g, d = q.t - this.t, z = PSC.Z0 + PSC.VZ * d; if (z > .0148 || z < .0003 - PSC.VZ * PSC.HL) return; const c = this.P(q.x, d), sc = c[2], al = psC((.0148 - z) / .0025), age = q.hit ? this.T - q.hit : -1, face = this.col('face'), glow = psRgb(this.col('glow'));
    if (d < -1.1) return; if (q.hit && q.k !== 'd' && q.perf) { // tile xoáy đã vỡ: chỉ còn viền phát sáng
      const a = psC(1 - age / .75); g.save(); this.quad(q.x, q.w * .86, d, PSC.HL * .86); this.neon(sc, psRgb(this.col('glow')), a, .04, psMix(this.col('glow'), [255, 255, 255], .25).map(Math.round).join()); g.restore(); return; }
    g.globalAlpha = al; const l = this.P(q.x - q.w / 2 + .02, d - PSC.HL + .01), r = this.P(q.x + q.w / 2 - .02, d - PSC.HL + .01), sk = sc * .19, G = g.createLinearGradient(0, l[1], 0, l[1] + sk); // thành tile mờ dần xuống
    G.addColorStop(0, psRgb(psMix(face, [0, 0, 0], .1), .95)); G.addColorStop(1, psRgb(face, 0)); g.fillStyle = G; g.beginPath(); g.moveTo(l[0], l[1] - 4); g.lineTo(r[0], r[1] - 4); g.lineTo(r[0] - (r[0] - PSC.CX) * .03, l[1] + sk); g.lineTo(l[0] - (l[0] - PSC.CX) * .03, l[1] + sk); g.fill();
    this.quad(q.x, q.w, d, PSC.HL); g.fillStyle = psRgb(q.hit ? psMix(face, this.col('press'), psC(age / .08)) : face); g.fill(); this.neon(sc, glow, al);
    const near = Math.max(psC(1.2 - Math.abs(d) / .25), this.bump ? psC(1 - (this.T - this.bump) / .35) : 0), ia = al * (q.hit ? Math.max(.38, 1 - age * 2.2) : 1); g.fillStyle = '#fff';
    if (q.k === 'd') { g.globalAlpha = ia; this.dia(q.x, d, .19); g.fill(); } else { g.globalAlpha = al * (this.state === 'ready' ? .32 : .34 + .66 * near); g.strokeStyle = '#fff'; const n = c[2] < 45 ? 26 : 54; let p0 = null; for (let i = 0; i <= n; i++) { const u = i / n, a = u * 15.5 + this.T * 1.2, R = .03 + .29 * u, p = this.P(q.x + Math.cos(a) * R, d + Math.sin(a) * R * PSC.HL * 2); if (p0) { g.lineWidth = Math.max(.8, sc * .042 * (1 - u * .72)); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p[0], p[1]); g.stroke(); } p0 = p; } }
    g.globalAlpha = 1; const li = q.i % this.N, si = this.star.indexOf(li); if (si >= 0 && !q.hit && !this.got[si]) this.star4(c[0], c[1] - sc * .2 - Math.sin(this.T * 4) * 3, sc * .27, 1, al);
    for (let k = 1; k < 5; k++) if (li && li === Math.round(this.N * k / 5) && z > .0008) { const m = this.P(q.x, d + PSC.HL); g.globalAlpha = al * .92; g.fillStyle = '#fff'; g.font = `600 ${(m[2] * .5).toFixed(1)}px ${PS_F}`; g.textAlign = 'center'; g.fillText(k * 20 + '%', m[0], m[1] - m[2] * .04); g.globalAlpha = 1; }
  }
  star4(x, y, r, gold, a = 1) { const g = this.g; g.save(); g.translate(x, y); g.globalAlpha = a; const p = [[0, -1], [.24, -.24], [1, 0], [.24, .24], [0, 1], [-.24, .24], [-1, 0], [-.24, -.24]]; if (gold) { g.shadowColor = '#ffcf1a'; g.shadowBlur = r * .5; } g.fillStyle = gold ? '#ffe01c' : '#c4c4c8'; g.beginPath(); p.forEach(([u, v]) => g.lineTo(u * r, v * r)); g.closePath(); g.fill(); g.shadowBlur = 0; g.fillStyle = gold ? 'rgba(214,150,0,.2)' : 'rgba(80,80,90,.25)'; [[2, 3, 4], [6, 5, 4], [0, 1, 2]].forEach((t, i) => { if (i === 2) g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(0, 0); t.forEach(k => g.lineTo(p[k][0] * r, p[k][1] * r)); g.closePath(); g.fill(); }); g.restore(); }
  back(H) {
    const g = this.g, cam = this.cam || 0, dr = (i, a) => { const m = this.img[i]; if (!m.complete || !m.naturalWidth) { if (a === 1) { g.fillStyle = i ? '#2c0018' : '#012a33'; g.fillRect(0, 0, PSC.W, H); } return; } g.globalAlpha = a; const s = 1280 / m.naturalHeight, w = m.naturalWidth * s; if (cam > .5) g.drawImage(m, 0, 0, m.naturalWidth, 3, PSC.CX + 4 - w / 2, -cam - 2, w, cam + 4); g.drawImage(m, PSC.CX + 4 - w / 2, 0, w, Math.max(1280, H)); g.globalAlpha = 1; };
    if (this.ph < 1) dr(0, 1); if (this.ph > 0) dr(1, this.ph < 1 ? this.ph : 1);
    const lane = this.col('lane'), hw = PSC.LANE * PSC.K, f = 1 - Math.min(1, this.flash * 1.6), X = o => hw * o, poly = (a, b) => { g.beginPath(); g.moveTo(PSC.CX - X(a), PSC.VY + a); g.lineTo(PSC.CX + X(a), PSC.VY + a); g.lineTo(PSC.CX + X(b), PSC.VY + b); g.lineTo(PSC.CX - X(b), PSC.VY + b); g.closePath(); };
    if (f > 0) { const G = g.createLinearGradient(0, 420, 0, 800); G.addColorStop(0, psRgb(lane, 0)); G.addColorStop(.5, psRgb(lane, .6)); G.addColorStop(1, psRgb(lane, .95)); g.fillStyle = G; g.globalAlpha = f; poly(66, H); g.fill(); g.globalAlpha = 1; }
    if (this.flash > 0) { g.globalAlpha = Math.min(1, this.flash * 1.6) * .3; g.fillStyle = '#b9c4cc'; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(PSC.CX + s * X(75), PSC.VY + 75); g.lineTo(PSC.CX + s * X(560), PSC.VY + 560); g.lineTo(PSC.CX + s * 700, 860); g.lineTo(PSC.CX + s * 700, 375); g.closePath(); g.fill(); }); g.globalAlpha = 1; }
    const ec = psMix(this.col('edge'), [205, 212, 216], Math.min(1, this.flash * 1.6)); [-1, 1].forEach(s => { const G = g.createLinearGradient(0, 400, 0, 660); G.addColorStop(0, psRgb(ec, 0)); G.addColorStop(1, psRgb(ec, 1)); g.fillStyle = G; g.beginPath(); g.moveTo(PSC.CX + s * X(100), 400); g.lineTo(PSC.CX + s * X(460), 760); g.lineTo(PSC.CX + s * (X(460) - 9), 760); g.lineTo(PSC.CX + s * (X(100) - 1), 400); g.fill(); });
    const sp = .0046, off = (this.pz * PSC.VZ * .13) % (sp * 2); for (let k = 4; k >= 0; k--) for (const s of [-1, 1]) { const z = .0017 + sp * k + (s > 0 ? sp * .38 : 0) - off; if (z < .0016 || z > .0155) continue; const o = 1 / z, sc = 2.08 * o / 600, x = PSC.CX + s * (2.28 + ((k * 7 + (s > 0 ? 3 : 0)) % 3) * .1) * PSC.K * o, y = PSC.VY + o, a = psC((.0155 - z) / .003), v = (k + (s > 0 ? 1 : 0)) % 2;
      const one = (im, al) => { g.globalAlpha = al * a; g.drawImage(im, x - 240 * sc, y - 600 * sc, 480 * sc, 620 * sc); }; if (this.ph < 1) one(this.palm[0][v], 1); if (this.ph > 0) one(this.palm[1][v], this.ph); g.globalAlpha = 1; }
  }
  under(f) { // hiệu ứng nằm trên mặt đường
    const g = this.g, a = this.T - f.t; if (a < 0) return; const p = a / f.L, d = f.q.t - this.t, c = this.P(f.q.x, d), sc = c[2], i = this.ph > .5 ? 1 : 0;
    if (f.k === 'gnd') { g.globalAlpha = 1 - p; g.drawImage(this.gnd[i], c[0] - sc * 1.25, c[1] - sc * .62, sc * 2.5, sc * 1.24); g.globalAlpha = 1; }
    else if (f.k === 'ring') { const e = psE(p), k = 1.04 + e * .75, glow = psRgb(this.col('glow')); if (d < -1.2) return; this.quad(f.q.x, f.q.w * (1 + e * 1.15), d, PSC.HL * (1 + e * 1.15), .2); this.neon(sc, glow, .3 * (1 - p), .012, this.col('glow').map(Math.round).join()); this.quad(f.q.x, f.q.w * k, d, PSC.HL * k, .18); this.neon(sc, glow, .9 * (1 - p * p), .031, '214,222,220'); }
  }
  over(f) {
    const g = this.g, a = this.T - f.t; if (a < 0) return; const p = a / f.L, d = f.q.t - this.t, c = this.P(f.q.x, d), sc = c[2], i = this.ph > .5 ? 1 : 0, fx = this.col('fx'), hot = this.col('hot');
    if (f.k === 'beam') { const w = f.br ? 78 : 40, h = f.br ? 520 : 330, G = g.createLinearGradient(0, c[1], 0, c[1] - h), A = 1 - p; g.globalCompositeOperation = 'lighter'; G.addColorStop(0, psRgb(hot, .75 * A)); G.addColorStop(.45, psRgb(fx, .4 * A)); G.addColorStop(1, psRgb(fx, 0)); g.fillStyle = G; const q = (l, r, k) => { g.globalAlpha = k; g.beginPath(); g.moveTo(c[0] + l, c[1]); g.lineTo(c[0] + r, c[1]); g.lineTo(c[0] + r * 1.35 + f.q.x * 40, c[1] - h); g.lineTo(c[0] + l * 1.35 + f.q.x * 40, c[1] - h); g.fill(); }; q(-w, w, .5); q(-w * .85, -w * .3, .6); q(w * .15, w * .6, .7); q(-w * .2, w * .1, .4); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'core') { const A = 1 - p * p, R = (f.br ? 175 : 95) * (.75 + .35 * psE(p)) * sc / 265; g.globalCompositeOperation = 'lighter'; g.globalAlpha = A * (f.br ? 1 : .55); g.drawImage(this.burst[i], c[0] - R * 1.25, c[1] - R * .85, R * 2.5, R * 1.7); if (f.br) g.drawImage(this.burst[i], c[0] - R * .6, c[1] - R, R * 1.2, R * 1.5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'col') { const b = this.ball(), A = 1 - p * p, w = (f.br ? 62 : 39) * (1 - p * .35), y0 = Math.max(b.y, c[1] - (f.br ? 330 : 250)); g.globalAlpha = A; g.fillStyle = '#fff'; g.shadowColor = f.br ? psRgb(hot) : '#ffef9a'; g.shadowBlur = 26; g.beginPath(); g.moveTo(c[0] - w, c[1] - 6); g.lineTo(c[0], c[1] + 30); g.lineTo(c[0] + w, c[1] - 6); g.lineTo(b.x + w * .95, y0); g.lineTo(b.x - w * .95, y0); g.fill(); if (f.br) { g.beginPath(); for (let k = 0; k < 16; k++) { const q = k / 16 * 6.283, R = (84 + 34 * Math.sin(k * 4.1 + f.t * 9)) * (.8 + p * .4); g.lineTo(c[0] + Math.cos(q) * R * 1.12, c[1] - 14 + Math.sin(q) * R * .62); } g.fill(); } g.shadowBlur = 0; g.globalAlpha = 1; }
    else if (f.k === 'rays') { g.globalCompositeOperation = 'lighter'; const S2 = PSC.HL * 2, G = g.createRadialGradient(c[0], c[1], 4, c[0], c[1], sc * .5); G.addColorStop(0, psRgb(hot, .7 * (1 - p))); G.addColorStop(.45, psRgb(fx, .34 * (1 - p))); G.addColorStop(1, psRgb(fx, 0)); g.fillStyle = G; g.beginPath(); for (let k = 0; k < 30; k++) { const q = f.a + k / 30 * 6.283 + Math.sin(k * 7.7) * .12, l = .3 + .2 * Math.abs(Math.sin(k * 5.3 + f.a)), w = .02 + .05 * Math.abs(Math.sin(k * 3.7)), A = this.P(f.q.x + Math.cos(q - w) * l, d + Math.sin(q - w) * l * S2), B = this.P(f.q.x + Math.cos(q + w) * l, d + Math.sin(q + w) * l * S2); g.moveTo(c[0], c[1]); g.lineTo(A[0], A[1]); g.lineTo(B[0], B[1]); } g.fill(); g.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'dia') { if (d < -1) return; this.dia(f.q.x, d, .17 + .1 * p, sc * (f.hi ? .3 : .12) * (.3 + p)); g.globalAlpha = (1 - p) * (f.hi ? .5 : .95); g.strokeStyle = psRgb(this.col('glow')); g.lineWidth = sc * .017; g.stroke(); g.globalAlpha *= .5; g.strokeStyle = psRgb(hot); g.lineWidth = sc * .007; g.stroke(); g.globalAlpha = 1; }
    else if (f.k === 'dot') { const e = psE(p); g.globalAlpha = 1 - p * p; g.fillStyle = psRgb(psMix(fx, [255, 255, 255], .25)); g.beginPath(); g.arc(c[0] + f.vx * e * sc / 265, c[1] + f.vy * e * sc / 265, f.s * sc / 265, 0, 7); g.fill(); g.globalAlpha = 1; }
    else if (f.k === 'shard') { const R = f.r0 + f.v * psE(p) * .5, x = c[0] + Math.cos(f.a) * R, y = 815 + Math.sin(f.a) * R * .55, L = f.s * (1 - p * .5), q = Math.atan2(Math.sin(f.a) * .55, Math.cos(f.a)); g.save(); g.translate(x, y); g.rotate(q); g.globalAlpha = 1 - p * p; g.fillStyle = psRgb(this.col('glow')); g.beginPath(); g.moveTo(-L * .5, 0); g.lineTo(L * .1, -L * .16 - 1.5); g.lineTo(L * .6, 0); g.lineTo(L * .1, L * .16 + 1.5); g.fill(); g.restore(); g.globalAlpha = 1; }
    else if (f.k === 'cube') { const s = f.s * (1 + a * 1.5), dm = (1 - Math.exp(-3.2 * a)) / 3.2, x = c[0] + (f.x + f.vx * dm * 1.5) * Math.min(1.8, sc / 280), y = 815 + f.y + f.vy * dm * 1.4 + 560 * a * a, P = []; for (let k = 0; k < f.n; k++) { const q = k / f.n * 6.283, r = s * (.78 + .22 * Math.sin(k * 3.1 + f.q0)); P.push([Math.cos(q) * r, Math.sin(q) * r]); } g.save(); g.translate(x, y); g.rotate(f.a + f.va * a); g.globalAlpha = psC((1 - p) * 1.6) * .82; const m = [P[0][0] * .15, P[0][1] * .15]; [0, 1, 2].forEach(u => { g.fillStyle = psRgb(psMix(psMix(hot, this.col('glow'), [.12, .4, .62][u]), [255, 255, 255], psC(.7 - p * 3))); g.beginPath(); g.moveTo(m[0], m[1]); const n = f.n, s0 = Math.floor(u * n / 3), s1 = Math.floor((u + 1) * n / 3); for (let k = s0; k <= s1; k++) g.lineTo(P[k % n][0], P[k % n][1]); g.closePath(); g.fill(); }); g.restore(); g.globalAlpha = 1; }
  }
  drawBall() {
    const g = this.g, b = this.ball(), hot = this.combo >= 1 && this.state === 'play'; for (const p of this.pt) { const q = p.a / p.L, s = p.s * (p.k ? 1 - q * .4 : 1 - q * .6); if (p.k) { g.globalAlpha = 1 - q; g.drawImage(this.puff, p.x - s / 2, p.y - s / 2, s, s); } else { g.globalAlpha = q < .7 ? 1 : (1 - q) / .3 * .9; const im = this.fire[Math.min(4, q * 5.2 | 0)]; g.drawImage(im, p.x - s / 2, p.y - s / 2, s, s); } } g.globalAlpha = 1;
    if (this.falling > .7) return; g.globalAlpha = this.state === 'fall' ? psC(1 - (this.falling - .45) / .25) : 1; if (this.state !== 'ready') { const R = b.r * 1.45; g.drawImage(hot ? this.heat : this.halo, b.x - R, b.y - R, R * 2, R * 2); } g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  text(s, x, y, size, col = '#fff', sh = 1, al = 'center', wt = 500) { const g = this.g; g.font = `${wt} ${size}px ${PS_F}`; g.textAlign = al; g.textBaseline = 'middle'; if (sh) { g.fillStyle = 'rgba(0,40,20,.75)'; g.fillText(s, x + 2.5, y + 3); } g.fillStyle = col; g.fillText(s, x, y); g.textBaseline = 'alphabetic'; }
  bar() { // thanh tiến trình: dọc (như video) hoặc ngang
    const g = this.g, V = this.opt.bar !== 'h', A = V ? [30, 845] : [116, 48], B = V ? [30, 411] : [476, 48], at = f => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f], ln = (a, b, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }; g.lineCap = 'butt';
    ln(A, B, 20, '#340ec4'); ln(A, B, 15, '#271d4c'); const f = this.pv = (this.pv ?? 0) + (this.prog - (this.pv ?? 0)) * .15, m = at(f); if (f > .003) { ln(A, m, 12, '#fff'); g.save(); g.translate(m[0], m[1]); if (!V) g.rotate(Math.PI / 2); g.shadowColor = '#4fe8ff'; g.shadowBlur = 10; g.fillStyle = '#7ff0ff'; g.beginPath(); g.ellipse(0, 0, 18, 4, 0, 0, 7); g.fill(); g.restore(); }
    g.beginPath(); g.arc(A[0], A[1], 20, 0, 7); g.fillStyle = '#5a12a8'; g.fill(); g.beginPath(); g.arc(A[0], A[1], 16, 0, 7); g.fillStyle = '#4a2cc0'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
    [1 / 3, 2 / 3, 1].forEach((k, i) => { const p = at(k), t = this.got[i], on = t && this.T >= t, s = on ? 1 + 2.2 * Math.max(0, 1 - (this.T - t) / .3) : 1; this.star4(p[0], p[1], 19 * s, on, on && s > 1.05 ? .85 : 1); });
    const y = this.fly; if (y) { const q = (this.T - y.t) / .5; if (q >= 1) this.fly = null; else { const e = q * q * (3 - 2 * q), p = at([1 / 3, 2 / 3, 1][y.i]); this.star4(y.x + (p[0] - y.x) * e, y.y + (p[1] - y.y) * e - Math.sin(q * 3.14) * 90, 36 + 28 * e, 1); } }
  }
  banner() {
    const b = this.ban; if (!b || (!this.opt.banner)) return; const g = this.g, two = !!b.b, y = two ? 456 : 205, h = two ? 118 : 102, A = b.out ? psC(1 - (this.T - b.out) / .25) : psC(b.t / .18); if (A <= 0) { if (b.out) this.ban = null; return; }
    g.save(); g.globalAlpha = A; g.beginPath(); g.rect(0, y, PSC.W, h); g.clip(); const G = g.createLinearGradient(0, 0, PSC.W, 0); [[0, '#e000be'], [.2, '#b8009e'], [.45, '#84008c'], [.62, '#74048a'], [.85, '#6a1cc0'], [1, '#5a2ad8']].forEach(e => G.addColorStop(...e)); g.fillStyle = G; g.fillRect(0, y, PSC.W, h);
    const ch = (x, s, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + s * 46, y + h / 2); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x + s * 46, y + h / 2); g.fill(); }; ch(-30, 1, 44, 'rgba(255,60,220,.42)'); ch(36, 1, 40, 'rgba(255,40,200,.28)'); ch(PSC.W - 44, -1, 60, 'rgba(84,56,240,.38)'); ch(PSC.W - 104, -1, 42, 'rgba(120,50,230,.35)');
    const V = g.createLinearGradient(0, y, 0, y + h); V.addColorStop(0, 'rgba(255,255,255,.12)'); V.addColorStop(.12, 'rgba(255,255,255,0)'); V.addColorStop(.6, 'rgba(255,0,240,0)'); V.addColorStop(1, 'rgba(255,0,240,.55)'); g.fillStyle = V; g.fillRect(0, y, PSC.W, h); g.fillStyle = 'rgba(255,120,240,.85)'; g.fillRect(0, y, PSC.W, 2); g.fillRect(0, y + h - 2.5, PSC.W, 2.5);
    const e = 1 - psE((b.t - .12) / .32), sl = x => PSC.CX + x * e; if (two) { this.text(b.a, sl(-430), y + 34, 36, '#ffee2e', 0); this.text(b.b, sl(430), y + 86, 36, '#fff', 0); } else this.text(b.a, sl(-430), y + 52, 43, '#fff', 0); g.restore();
  }
  combo_() {
    const p = this.pop; if (!p || (this.praise && p.P)) return; const g = this.g, a = this.T - p.t, y = 240, put = (im, s, al, yy = y) => { g.globalAlpha = al; g.drawImage(im, PSC.CX - im.w * s / 2, yy - im.h * s / 2, im.w * s, im.h * s); g.globalAlpha = 1; };
    if (!p.P) { if (a > .62) { this.pop = null; return; } put(psWord('GREAT', 41, 30, 41, PS_BLUE), 1.22 - .22 * psE(a / .12), psC(a / .1) * psC((.62 - a) / .15)); return; }
    if (a > .75) { this.pop = null; return; } const hx = a / .3, R = 22 + 90 * psE(a / .15) + 46 * psC((a - .15) / .3), al = hx < .5 ? 1 : psC(1 - (a - .15) / .28); // lục giác bung ra
    if (al > 0) { g.beginPath(); for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283 - 1.571; g.lineTo(PSC.CX + Math.cos(q) * R, y + Math.sin(q) * R); } g.closePath(); const G = g.createRadialGradient(PSC.CX, y, R * .3, PSC.CX, y, R); G.addColorStop(0, 'rgba(50,26,110,.35)'); G.addColorStop(.45, 'rgba(140,60,205,.5)'); G.addColorStop(1, 'rgba(228,140,255,1)'); g.globalAlpha = al; g.fillStyle = G; g.fill(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(190,60,255,.35)'; g.lineWidth = R * .26; g.stroke(); g.strokeStyle = 'rgba(214,110,255,.6)'; g.lineWidth = R * .16; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(3, R * .115); g.stroke(); g.globalAlpha = 1; }
    if (a > .06) put(psWord('PERFECT', 40, 26, 36.5, PS_PINK), 1.34 - .34 * psE((a - .06) / .12), psC((a - .06) / .1) * psC((.75 - a) / .18)); if (p.n > 0) put(psWord('X' + p.n, 24, 16, 24, PS_PINK), .55 + .45 * psE(a / .1), psC(a / .05) * psC((.75 - a) / .18), 303);
  }
  sky(p) { // sao băng xuống khi bay lên + chữ "Ready to get serious?"
    const g = this.g, v = this.lift(p, .22, .82), dn = p > .8; if (v <= 0) return; g.lineCap = 'round'; for (let i = 0; i < 34; i++) { const x = (i * 173.3) % PSC.W, sp = 260 + (i * 97) % 420, y = ((i * 331.7 + this.T * sp * (dn ? -1.4 : p < .3 ? 2.6 : 1)) % 900 + 900) % 900 - 40, L = (p < .3 || dn ? 60 : 12) * (.5 + (i % 5) * .22); g.globalAlpha = v * (.25 + (i % 4) * .18) * psC((760 - y) / 200); g.strokeStyle = i % 3 ? '#fff' : i % 2 ? '#8ff4ff' : '#ffb4f4'; g.lineWidth = 1.4 + (i % 3) * .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + L); g.stroke(); } g.globalAlpha = 1; g.lineCap = 'butt';
  }
  skyText(p) {
    const g = this.g, n = this.tiles[this.cur + 1], c = this.tiles[this.cur], T = n.t - c.t, a = p * T, end = T * .8; PSC.txt.sky.forEach((w, i) => { const b = a - .45 - i * .22; if (b < 0) return; const im = psFancy(w, i ? 74 : 50, i ? 0 : 2), e = psC(b / .34), z = (i ? 1 + .035 * Math.sin(this.T * 7) : 1) * (1 + 1.5 * Math.pow(1 - e, 3) - .16 * Math.sin(e * 3.1416)), o = psC((a - end) / .22), s = Math.min(1, 548 / im.w) * z * (1 + o * .5); g.globalAlpha = psC(b / .1) * (1 - o); g.drawImage(im, PSC.CX - im.w * s / 2, (i ? 566 : 464) - im.h * s / 2, im.w * s, im.h * s); }); g.globalAlpha = 1;
  }
  praise_() { // chữ động viên khi kéo trúng các tile lệch đầu tiên
    const p = this.praise; if (!p) return; const a = this.T - p.t, L = 1.05; if (a > L) { this.praise = null; return; } const g = this.g, im = psFancy(PSC.txt.praise[p.n], 62, p.n % PS_PAL.length), e = psC(a / .3), s = Math.min(1, 540 / im.w) * (a < .3 ? .35 + .65 * (1 - Math.pow(1 - e, 3)) + .24 * Math.sin(e * 3.1416) : 1 + .02 * Math.sin(a * 16)), o = psC((a - L + .22) / .22), y = 300 - 14 * psE(a / L) - o * 20; // nằm trên đỉnh nảy của bóng (~y 368) → không che bóng và tile kế
    for (let k = 0; k < 10; k++) { const q = k / 10 * 6.283 + p.n, d = psE(a / .7), R = 60 + 215 * d; this.star4(PSC.CX + Math.cos(q) * R, y + Math.sin(q) * R * .5, (k % 2 ? 17 : 10) * (1 - d * .55), 1, psC((.75 - a) / .3)); }
    g.save(); g.translate(PSC.CX, y); g.rotate(p.s * .07 * (1 + .6 * (1 - e))); g.globalAlpha = psC(a / .06) * (1 - o); g.drawImage(im, -im.w * s / 2, -im.h * s / 2, im.w * s, im.h * s); g.restore(); g.globalAlpha = 1;
  }
  draw() {
    const cv = this.cv, w = cv.clientWidth || 393, h = cv.clientHeight || 852, dpr = Math.min(2, window.devicePixelRatio || 1), pw = Math.round(w * dpr), ph = Math.round(h * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } const g = this.g, k = pw / PSC.W, H = ph / k; g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const ap = this.air(); this.cam = PS_TUT.cam * this.lift(ap, .36, .74); if (this.cam) g.translate(0, this.cam);
    this.back(H); if (ap >= 0) { g.save(); g.translate(0, -this.cam); this.sky(ap); g.restore(); } const vis = this.state === 'dead' ? 0 : 1; if (vis) { let e = this.cur + 1; while (e < this.tiles.length && e <= this.cur + 7 && this.tiles[e].t - this.t < 4.9) e++; const s = Math.max(0, this.cur - 14); for (const f of this.fx) if (f.k === 'gnd') this.under(f); if (this.state === 'fall') this.drawBall(); for (let i = e - 1; i >= s; i--) { const q = this.tiles[i]; if (this.state === 'ready' && i < this.cur) break; this.tile(q); } for (const f of this.fx) if (f.k === 'ring') this.under(f); for (const f of this.fx) if (f.k !== 'ring' && f.k !== 'gnd' && f.k !== 'cube') this.over(f); if (this.state !== 'fall') this.drawBall(); for (const f of this.fx) if (f.k === 'cube') this.over(f); }
    if (this.cam) g.setTransform(k, 0, 0, k, 0, 0); if (ap >= 0) this.skyText(ap);
    const R = this.state === 'ready'; if (R && this.first) { this.gem(38, 95); this.text(String(this.gems), 63, 97, 36, '#fff', 1, 'left'); this.text(this.title, PSC.CX, 177, 34); }
    if (!(R && this.first)) { this.banner(); if (this.ban && this.ban.tip) this.pop = null; const z = this.bump ? 1 + .18 * Math.max(0, 1 - (this.T - this.bump) / .12) : 1; this.bar(); this.combo_(); this.praise_(); this.text(String(this.score), PSC.CX, 99, 42 * z); }
    if (R) this.hint();
  }
  gem(x, y) { const g = this.g; [[[-13, -10], [0, -22], [0, 21], [-13, 10]], [[13, -10], [0, -22], [0, 21], [13, 10]], [[-7, -9], [7, -9], [7, 9], [-7, 9]]].forEach((p, i) => { g.fillStyle = ['#1f6fe0', '#4a3fd8', '#45c8ff'][i]; g.beginPath(); p.forEach(q => g.lineTo(x + q[0], y + q[1])); g.closePath(); g.fill(); }); }
  hint() { const g = this.g, y = 991, x = PSC.CX + Math.sin(this.T * 2.6) * 88; g.fillStyle = 'rgba(200,225,205,.36)'; g.beginPath(); [[190, 0], [224, -27], [224, -13], [368, -13], [368, -27], [402, 0], [368, 27], [368, 13], [224, 13], [224, 27]].forEach(p => g.lineTo(p[0], y + p[1])); g.closePath(); g.fill();
    g.save(); g.translate(x - 28, 994); g.scale(1.9, 1.9); this.hp = this.hp || new Path2D('M17 31V9a5.5 5.5 0 0 1 11 0v14l9.5 2.2c4.2 1 6.6 4.6 6 8.800l-2.200 13.500C40.600 53 37 56 32.800 56H22.500c-3 0-5.700-1.500-7.300-4L6.600 38.600c-1.400-2.200-.8-5 1.400-6.400 2-1.300 4.600-.9 6.200.9z'); const G = g.createLinearGradient(0, 4, 0, 56); G.addColorStop(0, '#fff'); G.addColorStop(1, '#8fa79a'); g.fillStyle = G; g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = 8; g.fill(this.hp); g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(this.hp); g.restore(); this.text(PSC.txt.hold, PSC.CX, 1152, 30, '#fff', 1); }
  loop(on) { this.live = on; if (!on) { this.stopMusic(); cancelAnimationFrame(this.raf); this.raf = 0; return; } if (this.raf) return; let last = performance.now(); const f = now => { if (!this.live) return; this.raf = requestAnimationFrame(f); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; if (!this.hold) this.step(dt); if (this.live) this.draw(); }; this.raf = requestAnimationFrame(f); }
}
const PS_F = '"Bahnschrift SemiCondensed","Bahnschrift","Saira Semi Condensed","Roboto Condensed","Arial Narrow",sans-serif';
let playScene = null; // dùng lại 1 scene; S.psRun đổi (startPlay) → ván mới
customElements.define('play-scene', class extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); }
  connectedCallback() {
    const p = playScene = playScene || new PlaySceneGame(); if (this.shadowRoot.firstChild !== p.cv) this.shadowRoot.replaceChildren(p.cv); p.sync();
    p.loop(true);
  }
  disconnectedCallback() { if (playScene && this.shadowRoot.firstChild === playScene.cv) playScene.loop(false); }
});
