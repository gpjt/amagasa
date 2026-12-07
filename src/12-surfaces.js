
// ===========================================================================
// Surfaces, facades and shopfronts
// ===========================================================================

const TILE = {};                                           // metres covered by one repeat of each tiling texture
const SHOP = { special: {} };                              // shopfront modules in their atlas

function buildSurfaces() {
  const f512 = noiseField(512, 4, 5, 11), f256 = noiseField(256, 4, 4, 23), R = mulberry32(77);

  T.concrete = canvasTex(512, 512, (g) => {
    paintField(g, 512, f512, 0.26, 0.5, 0.07, 1, [1, 1, 1.05]);
    g.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 2); for (let x = 0; x < 512; x += 256) g.fillRect(x, 0, 2, 512);
    g.fillStyle = 'rgba(0,0,0,0.32)'; for (let y = 32; y < 512; y += 128) for (let x = 42; x < 512; x += 85) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 84; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.16})`; g.fillRect(R() * 512, R() * 512, 2 + R() * 7, 40 + R() * 190); }
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(98,44,14,${0.07 + R() * 0.17})`; g.fillRect(R() * 512, R() * 512, 3 + R() * 9, 50 + R() * 170); }       // rust runs
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,255,255,${0.03 + R() * 0.05})`; g.fillRect(R() * 512, R() * 512, 2 + R() * 4, 30 + R() * 120); }
  }); TILE.concrete = 4;

  T.tile = canvasTex(256, 256, (g) => {
    paintField(g, 256, f256, 0.55, 0.72, 0.04, 2);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.07})`; g.fillRect(i * 32 + (j % 2) * 16, j * 16, 32, 16); }
    g.fillStyle = 'rgba(0,0,0,0.42)'; for (let j = 0; j < 16; j++) { g.fillRect(0, j * 16, 256, 1.5); for (let i = 0; i < 9; i++) g.fillRect(i * 32 + (j % 2) * 16 - 0.5, j * 16, 1.5, 16); }
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.08})`; g.fillRect(R() * 256, R() * 256, 3 + R() * 8, 30 + R() * 90); }
  }); TILE.tile = 1.6;

  T.metal = canvasTex(128, 128, (g) => {
    paintField(g, 128, noiseField(128, 4, 3, 5), 0.5, 0.74, 0.07, 3);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(255,255,255,${R() * 0.1})`; g.lineWidth = 0.6; g.beginPath(); const x = R() * 128, y = R() * 128; g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 8); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 128, 2);
  }); TILE.metal = 1.2;

  T.corr = canvasTex(256, 256, (g) => {
    paintField(g, 256, f256, 0.5, 0.7, 0.05, 4);
    for (let x = 0; x < 256; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0.38)'); g.fillStyle = gr; g.fillRect(x, 0, 16, 256); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(120,52,20,${0.1 + R() * 0.25})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 16, 10 + R() * 40, 0, 0, TAU); g.fill(); }
  }); TILE.corr = 2;

  T.wood = canvasTex(256, 256, (g) => {
    g.fillStyle = '#6a4630'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) { g.fillStyle = `rgba(${R() < 0.5 ? '255,220,170' : '30,12,0'},${0.05 + R() * 0.13})`; g.fillRect(x, 0, 32, 256); g.fillStyle = 'rgba(20,8,0,0.55)'; g.fillRect(x, 0, 1.5, 256); }
    for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(30,12,0,${0.08 + R() * 0.14})`; g.lineWidth = 0.7; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y + 20 + R() * 60); g.stroke(); }
  }); TILE.wood = 1.6;

  T.carpet = canvasTex(256, 256, (g) => {                   // the kind of carpet arcades have
    g.fillStyle = '#1a1730'; g.fillRect(0, 0, 256, 256);
    const cols = ['#ff2e88', '#2ee6ff', '#ffe84a', '#3dff8e', '#b06bff'];
    for (let i = 0; i < 90; i++) { g.strokeStyle = g.fillStyle = cols[(R() * 5) | 0]; g.lineWidth = 2.2; const x = R() * 256, y = R() * 256, k = R();
      g.globalAlpha = 0.8; g.beginPath();
      if (k < 0.3) { g.moveTo(x, y); g.lineTo(x + 9, y + 4); g.lineTo(x + 3, y + 11); g.closePath(); g.fill(); }
      else if (k < 0.6) { g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 9, x + 15, y); g.quadraticCurveTo(x + 22, y + 9, x + 29, y); g.stroke(); }
      else { g.arc(x, y, 3.2, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
  }); TILE.carpet = 2.2;

  T.foliage = canvasTex(128, 128, (g) => { paintField(g, 128, noiseField(128, 8, 3, 9), 0.3, 1.0, 0.25, 6, [0.5, 0.9, 0.45]); }); TILE.foliage = 1.5;

  // Road paint and cloth use alpha as a real cut-out.
  T.paint = canvasTex(256, 256, (g) => {
    const img = g.createImageData(256, 256), d = img.data, f = noiseField(256, 8, 4, 31), r = mulberry32(8);
    for (let i = 0; i < 256 * 256; i++) { const v = 205 + r() * 40; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v * 0.97; d[i * 4 + 3] = f[i] + r() * 0.25 > 0.42 ? 255 : 0; }
    g.putImageData(img, 0, 0);
  }); TILE.paint = 1.8;
  T.noren = canvasTex(512, 128, (g) => {
    g.clearRect(0, 0, 512, 128);
    for (let k = 0; k < 2; k++) {                             // two cloths side by side: red for noodles, indigo for sake
      const x0 = k * 256, bg = k ? '#1d2c66' : '#b3201a', word = k ? (HAS_JP ? 'さけほたる' : 'SAKE ') : (HAS_JP ? 'らーめん' : 'RAMEN');
      const chars = [...word];
      for (let i = 0; i < 5; i++) { g.fillStyle = bg; g.fillRect(x0 + i * 51 + 2, 0, 47, 118 + (i % 2) * 6); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0 + i * 51 + 2, 0, 47, 8);
        if (chars[i] && chars[i] !== ' ') { g.fillStyle = '#f6f0e2'; drawText(g, chars[i], x0 + i * 51 + 2, 26, 47, 60, { font: HAS_JP ? JPM : LAT, weight: 800, pad: 2, vertical: false }); } }
    }
  }, { clamp: true });

  // Wet street data, not colour: grain, puddle mask and two channels of slow noise.
  {
    const S = 512, a = noiseField(S, 64, 3, 41), b = noiseField(S, 4, 4, 43), c = noiseField(S, 8, 3, 47), d = noiseField(S, 8, 3, 53), data = new Uint8Array(S * S * 4), r = mulberry32(3);
    for (let i = 0; i < S * S; i++) { data[i * 4] = clamp(a[i] * 0.7 + r() * 0.35, 0, 1) * 255; data[i * 4 + 1] = b[i] * 255; data[i * 4 + 2] = c[i] * 255; data[i * 4 + 3] = d[i] * 255; }
    T.street = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); T.street.wrapS = T.street.wrapT = THREE.RepeatWrapping;
    T.street.magFilter = THREE.LinearFilter; T.street.minFilter = THREE.LinearMipmapLinearFilter; T.street.generateMipmaps = true; T.street.needsUpdate = true;
  }
  T.glow = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#8c8c8c'); gr.addColorStop(0.55, '#2c2c2c'); gr.addColorStop(1, '#000000');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, { clamp: true, raw: true });
  T.cloud = canvasTex(256, 256, (g) => { paintField(g, 256, noiseField(256, 4, 5, 97), 0, 1, 0, 1); }, { raw: true });
  T.cloud.anisotropy = 1;

  // Distant towers: dark slabs with a scatter of lit windows, coarse enough to stay distinct points when far away.
  T.tower = canvasTex(512, 512, (g) => {
    g.fillStyle = '#020308'; g.fillRect(0, 0, 512, 512);
    const cols = ['#ffd9a0', '#dff1ff', '#fff3d6', '#a8d8ff', '#ffc27a'];
    for (let j = 0; j < 32; j++) { const on = R() < 0.8, dens = 0.05 + R() * R() * 0.5; for (let i = 0; i < 32; i++) if (on && R() < dens) { g.fillStyle = cols[(R() * 5) | 0]; g.globalAlpha = 0.45 + R() * 0.55; g.fillRect(i * 16 + 3, j * 16 + 4, 10, 8); } }
    g.globalAlpha = 1; for (let k = 0; k < 4; k++) { g.fillStyle = ['#ff2e88', '#2ee6ff', '#3f6dff'][k % 3]; g.globalAlpha = 0.5; g.fillRect(((R() * 30) | 0) * 16 + 6, 0, 4, 512); }
    g.globalAlpha = 1;
  }); TILE.tower = 46;

  // A hologram koi, drawn in light on black and seen from underneath, as if the sky were its pond. Head to the right.
  T.koi = canvasTex(1024, 320, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 320);
    const both = (draw) => { draw(); g.save(); g.translate(0, 320); g.scale(1, -1); draw(); g.restore(); };       // the fish is symmetrical about its spine
    const body = () => { g.beginPath(); g.moveTo(988, 160); g.bezierCurveTo(966, 98, 830, 92, 700, 104); g.bezierCurveTo(540, 120, 380, 140, 250, 151); g.lineTo(250, 169);
      g.bezierCurveTo(380, 180, 540, 200, 700, 216); g.bezierCurveTo(830, 228, 966, 222, 988, 160); g.closePath(); };
    g.fillStyle = 'rgba(255,176,122,0.9)';                    // fins and tail first, so the body overlaps their roots
    g.beginPath(); g.moveTo(266, 160); g.bezierCurveTo(200, 138, 112, 66, 22, 34); g.bezierCurveTo(70, 108, 86, 140, 100, 160); g.bezierCurveTo(86, 180, 70, 212, 22, 286); g.bezierCurveTo(112, 254, 200, 182, 266, 160); g.fill();
    both(() => { g.beginPath(); g.moveTo(826, 106); g.bezierCurveTo(806, 40, 722, 14, 656, 30); g.bezierCurveTo(700, 60, 742, 92, 762, 110); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(544, 124); g.bezierCurveTo(524, 86, 470, 74, 436, 88); g.bezierCurveTo(470, 104, 492, 122, 502, 130); g.closePath(); g.fill(); });
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 2;      // fin rays
    for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(250, 160); g.lineTo(40 + Math.abs(k) * 9, 160 + k * 27); g.stroke(); }
    both(() => { for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(800 - k * 8, 104); g.lineTo(690 + k * 14, 34 + k * 14); g.stroke(); } });
    g.fillStyle = '#f6efe2'; body(); g.fill();
    g.save(); body(); g.clip();
    g.fillStyle = '#ff6a1e'; for (const [x, y, rx, ry, a] of [[900, 150, 70, 46, 0.2], [730, 190, 86, 44, -0.2], [600, 126, 74, 34, 0.3], [450, 170, 60, 26, 0], [330, 156, 40, 14, 0.1]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); }
    g.fillStyle = '#1a1a1a'; for (const [x, y, r0] of [[800, 128, 20], [650, 196, 15], [520, 140, 11], [880, 196, 9]]) { g.beginPath(); g.arc(x, y, r0, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,0.26)'; g.lineWidth = 2; for (let x = 290; x < 900; x += 24) for (let y = 96; y < 230; y += 20) { g.beginPath(); g.arc(x + ((y / 20) % 2) * 12, y, 12, PI * 0.6, PI * 1.4); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(760, 160); g.lineTo(380, 160); g.stroke();       // the ridge of its back
    g.restore();
    both(() => { g.fillStyle = '#111'; g.beginPath(); g.arc(938, 131, 8, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(941, 129, 2.6, 0, TAU); g.fill();
      g.strokeStyle = '#ffb07a'; g.lineWidth = 3; g.beginPath(); g.moveTo(980, 150); g.quadraticCurveTo(1004, 132, 1012, 112); g.stroke(); });       // barbels
  }, { clamp: true });
}

// --- window-lit facades: one texture covers 8 bays by 8 floors --------------------------
const TENANTS = [['カラオケ', 'KARAOKE'], ['居酒屋', 'IZAKAYA'], ['麻雀', 'MAHJONG'], ['歯科', 'DENTAL'], ['学習塾', 'CRAM SCHOOL'], ['ビリヤード', 'BILLIARDS'], ['マッサージ', 'MASSAGE'], ['バー', 'BAR'],
  ['英会話', 'ENGLISH'], ['占い', 'FORTUNES'], ['喫茶', 'CAFE'], ['美容室', 'HAIR SALON'], ['不動産', 'REAL ESTATE'], ['焼肉', 'YAKINIKU'], ['ネットカフェ', 'NET CAFE'], ['ダーツ', 'DARTS'], ['鍼灸', 'ACUPUNCTURE'], ['写真', 'PHOTO'], ['まんが喫茶', 'MANGA CAFE'], ['ローン', 'LOANS']];

function paintFacade(kind, seed) {
  // U is the size the artwork is laid out at; S is the size it is painted at (phones get the smaller one).
  const U = kind === 'zakkyo' ? 1024 : 512, S = kind === 'zakkyo' || !TOUCH ? 1024 : 512, C = U / 8, r = mulberry32(seed), lit = [];
  const base = { zakkyo: '#5a5960', resi: '#6c655c', office: '#4b4f58', glass: '#0f151e', capsule: '#625b66' }[kind];
  return canvasTex(S, S, (g) => {
    g.scale(S / U, S / U);
    g.fillStyle = base; g.fillRect(0, 0, U, U);
    for (let i = 0; i < U * 1.2; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)'; g.fillRect(r() * U, r() * U, 2 + r() * 30, 2 + r() * 30); }
    const dark = (x, y, w, h) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#1b2434'); gr.addColorStop(1, '#090d15'); g.fillStyle = gr; g.fillRect(x, y, w, h); };
    const warm = ['#ffe2b0', '#fff0d0', '#ffd49a'], cool = ['#e6f4ff', '#dff7ee', '#f2f7ff'];
    // A run of lit glass with a room behind it: brighter at the ceiling, cluttered along the sill, a blind or two half down.
    const room = (x, y, w, h, tone, q) => {
      g.fillStyle = tone; g.fillRect(x, y, w, h);
      const sh = g.createLinearGradient(0, y, 0, y + h); sh.addColorStop(0, 'rgba(255,255,255,0.4)'); sh.addColorStop(0.2, 'rgba(255,255,255,0)'); sh.addColorStop(0.55, 'rgba(20,30,50,0.14)'); sh.addColorStop(1, 'rgba(20,30,50,0.52)');
      g.fillStyle = sh; g.fillRect(x, y, w, h);
      for (let a = x + 3; a < x + w - 8; a += 9 + r() * 15) { const bw = 4 + r() * 7, bh = 3 + r() * h * 0.3; g.fillStyle = 'rgba(16,22,36,0.72)'; g.fillRect(a, y + h - bh, bw, bh); if (r() < 0.3) { g.fillStyle = r() < 0.5 ? '#bfe9ff' : '#ffffff'; g.fillRect(a + 1, y + h - bh + 1, Math.max(2, bw - 2), 2); } }
      for (let a = x; a < x + w - 1; a += q) if (r() < 0.2) { const bl = h * (0.25 + r() * 0.6); g.fillStyle = 'rgba(210,210,202,0.86)'; g.fillRect(a, y, q, bl); g.fillStyle = 'rgba(0,0,0,0.13)'; for (let c = y + 2; c < y + bl; c += 3) g.fillRect(a, c, q, 1); }
      lit.push([x, y, w, h]);
    };
    for (let j = 0; j < 8; j++) {
      const y0 = j * C;
      if (kind === 'zakkyo') {
        let i = 0;
        while (i < 8) {
          const len = Math.min(8 - i, r() < 0.5 ? 2 : 3), x = i * C + 10, w = len * C - 20, y = y0 + C * 0.2, h = C * 0.58, k = r();
          if (k < 0.42) dark(x, y, w, h);
          else if (k < 0.58) room(x, y, w, h, (r() < 0.5 ? warm : cool)[(r() * 3) | 0], C / 2 - 20 / (len * 2));
          else {
            const bg = ['#ff2e88', '#2ee6ff', '#ffe84a', '#f6f4ee', '#3dff8e', '#ff7a2e', '#b06bff', '#d6201a', '#2b55e0'][(r() * 9) | 0], light = ['#2ee6ff', '#ffe84a', '#f6f4ee', '#3dff8e'].includes(bg);
            g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, y, w, h);
            const t = TENANTS[(r() * TENANTS.length) | 0], jp = HAS_JP;
            g.fillStyle = light ? '#14141c' : '#ffffff'; drawText(g, jp ? t[0] : t[1], x + 6, y + 4, w - 12, h - 8, { font: jp ? JP : LAT, weight: 900, pad: 4, vertical: false });
            lit.push([x, y, w, h]);
          }
          g.fillStyle = '#23262d'; for (let m = x; m <= x + w; m += C / 2 - 20 / (len * 2)) g.fillRect(m - 2, y, 4, h);
          g.fillRect(x - 3, y - 3, w + 6, 3); g.fillRect(x - 3, y + h, w + 6, 4);
          const st = g.createLinearGradient(0, y + h, 0, y + h + 26); st.addColorStop(0, 'rgba(0,0,0,0.26)'); st.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = st; g.fillRect(x, y + h + 4, w, 26);
          if (r() < 0.45) { const ax = x + r() * (w - 36); g.fillStyle = '#b9b9b4'; g.fillRect(ax, y0 + C * 0.82, 34, 20); g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(ax + 11, y0 + C * 0.82 + 10, 7, 0, TAU); g.fill(); }
          i += len;
        }
      } else if (kind === 'office' || kind === 'glass') {          // bands of glass, lit a stretch at a time
        const glass = kind === 'glass', q = 16, y = y0 + (glass ? 5 : 15), h = glass ? 56 : 34, floorOn = r();
        let i = 0;
        while (i < 32) {
          const len = Math.min(32 - i, 2 + ((r() * (glass ? 8 : 12)) | 0)), x = i * q, w = len * q;
          const on = floorOn < 0.14 ? false : r() < (glass ? 0.2 : 0.34) + (floorOn > 0.92 ? 0.4 : 0);
          if (on) room(x, y, w, h, r() < 0.84 ? cool[(r() * 3) | 0] : (r() < 0.55 ? '#ffe2b0' : (r() < 0.5 ? '#ff9ad0' : '#8fe9ff')), q); else dark(x, y, w, h);
          i += len;
        }
        g.fillStyle = glass ? '#0b1017' : '#30343b';
        for (let a = 0; a <= 32; a++) { const t = a % 4 ? 1.5 : 3; g.fillRect(a * q - t / 2, y, t, h); }
        if (glass) g.fillRect(0, y0, U, 5); else { g.fillRect(0, y - 2, U, 2); g.fillRect(0, y + h, U, 3); }
      } else for (let i = 0; i < 8; i++) {
        const x0 = i * C;
        if (kind === 'resi') {
          const bal = (i + j * 3) % 3 !== 0, x = x0 + 10, y = y0 + (bal ? 8 : 14), w = 44, h = bal ? 40 : 30;
          g.fillStyle = '#2a2d33'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
          if (r() < 0.27) { const c = r() < 0.6 ? warm[(r() * 3) | 0] : (r() < 0.6 ? cool[(r() * 3) | 0] : '#8fc0ff'); g.fillStyle = c; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(120,80,40,0.35)'; if (r() < 0.6) g.fillRect(x, y, w * (0.2 + r() * 0.35), h); if (r() < 0.4) g.fillRect(x + w * 0.7, y, w * 0.3, h); lit.push([x, y, w, h]); }
          else dark(x, y, w, h);
          g.fillStyle = '#2a2d33'; g.fillRect(x + w / 2 - 1, y, 2, h);
          if (bal) { g.fillStyle = '#4a4d55'; g.fillRect(x0 + 2, y0 + 50, 60, 3); g.fillRect(x0 + 2, y0 + 36, 60, 2); for (let b = x0 + 4; b < x0 + 62; b += 5) g.fillRect(b, y0 + 36, 1, 16); if (r() < 0.5) { g.fillStyle = '#c4c4be'; g.fillRect(x0 + 44, y0 + 41, 13, 9); } }
        } else {                                              // capsule hotel: two pods to a bay
          for (let a = 0; a < 2; a++) { const x = x0 + 5 + a * 30, y = y0 + 20; g.fillStyle = '#2a2d33'; rrect(g, x - 2, y - 2, 28, 24, 7); g.fill();
            if (r() < 0.33) { g.fillStyle = ['#ffd49a', '#ff9ad0', '#baf5ea', '#ffe2b0'][(r() * 4) | 0]; rrect(g, x, y, 24, 20, 6); g.fill(); g.fillStyle = 'rgba(30,20,40,0.35)'; g.fillRect(x + 2, y + 13, 20, 5); lit.push([x + 2, y + 2, 20, 16]); } else { g.fillStyle = '#0c1018'; rrect(g, x, y, 24, 20, 6); g.fill(); } }
        }
      }
      if (kind !== 'glass') { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y0, U, 3); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(0, y0 + 3, U, 2); }
    }
    if (kind !== 'glass') for (let k = 0; k < 3; k++) { const x = ((r() * 8) | 0) * C + 3; g.fillStyle = '#3d3f45'; g.fillRect(x, 0, 4, U); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, 0, 1, U); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.07})`; g.fillRect(r() * U, r() * U, 3 + r() * 8, C * (0.5 + r() * 2)); }
    for (let i = 0; i < 110; i++) {                          // years of rain: dark runs down from every ledge, some of them rust
      const x = r() * U, y = r() * U, h = C * (0.4 + r() * 1.7), gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, `rgba(${r() < 0.3 ? '74,34,12' : '0,0,0'},${0.14 + r() * 0.22})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 10, h);
    }
    selfLit(g, lit);
  });
}

function buildFacades() {
  T.zakkyoA = paintFacade('zakkyo', 101); T.zakkyoB = paintFacade('zakkyo', 202); T.resi = paintFacade('resi', 303);
  T.office = paintFacade('office', 404); T.glassWall = paintFacade('glass', 505); T.capsule = paintFacade('capsule', 606);
}

// --- shopfronts: 3 m wide modules, eight trades by three kinds ---------------------------
const TRADES = {
  ramen: { wall: '#33201a', light: '#ffb766', trim: '#6e1a10', lattice: 1 },
  izakaya: { wall: '#261a12', light: '#ffc27a', trim: '#1b110b', lattice: 1 },
  conbini: { wall: '#23272f', light: '#cfeaff', trim: '#e8b818', hazard: 1, lockers: 1 },        // an automat: a wall of lit lockers and nobody behind it
  pharmacy: { wall: '#12222a', light: '#9ff5e0', trim: '#0c8f7e', limbs: 1, grille: 1 },         // an augment clinic, with its stock hanging in the window
  parts: { wall: '#1c2028', light: '#bfe9ff', trim: '#0b3a52', screens: 1, grille: 1 },
  game: { wall: '#181030', light: '#ff9ad8', trim: '#ff2e88', screens: 1, grille: 1 },
  capsule: { wall: '#182626', light: '#baf5ea', trim: '#0fa893', plain: 1 },
  bar: { wall: '#131019', light: '#c59bff', trim: '#2a1a44', port: 1 },
};
function buildShops() {
  const W = 2048, H = 1024, MW = 256, MH = 320, lit = [], R = mulberry32(555);
  T.shops = canvasTex(W, H, (g) => {
    g.fillStyle = '#101014'; g.fillRect(0, 0, W, H);
    const rect = (i, j) => ({ u0: (i * MW + 1) / W, v0: 1 - ((j + 1) * MH - 1) / H, u1: ((i + 1) * MW - 1) / W, v1: 1 - (j * MH + 1) / H });
    const shell = (x, y, t) => { g.fillStyle = t.wall; g.fillRect(x, y, MW, MH); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + MH - 22, MW, 22); g.fillStyle = t.trim; g.fillRect(x, y, MW, 30);
      if (t.hazard) { g.save(); g.beginPath(); g.rect(x, y, MW, 30); g.clip(); g.fillStyle = '#15151a'; for (let a = -30; a < MW + 30; a += 28) { g.beginPath(); g.moveTo(x + a, y + 30); g.lineTo(x + a + 14, y + 30); g.lineTo(x + a + 44, y); g.lineTo(x + a + 30, y); g.closePath(); g.fill(); } g.restore(); }
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x, y + 30, MW, 2); };
    // what the years add: a security grille over the glass, dirt climbing from the pavement, runs, a tag
    const grille = (x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = 'rgba(12,14,18,0.6)'; g.lineWidth = 2;
      for (let a = -h; a < w + h; a += 17) { g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + a + h, y + h); g.stroke(); g.beginPath(); g.moveTo(x + a + h, y); g.lineTo(x + a, y + h); g.stroke(); } g.restore(); };
    const grime = (x, y) => { const gr = g.createLinearGradient(0, y + MH - 96, 0, y + MH); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.52)'); g.fillStyle = gr; g.fillRect(x, y + MH - 96, MW, 96);
      for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(0,0,0,${0.06 + R() * 0.15})`; g.fillRect(x + R() * (MW - 6), y + 30 + R() * 60, 2 + R() * 5, 60 + R() * 200); }
      if (R() < 0.55) { g.save(); g.translate(x + 28 + R() * 140, y + 240 + R() * 44); g.rotate((R() - 0.5) * 0.5); g.strokeStyle = ['#ff2e88', '#2ee6ff', '#ffe84a', '#f6f4ee'][(R() * 4) | 0]; g.globalAlpha = 0.7; g.lineWidth = 3.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(10, -22, 22, 16, 34, -6); g.bezierCurveTo(40, -16, 52, 10, 60, -8); g.stroke(); g.restore(); } };
    const glow = (x, y, w, h, t) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.12, t.light); gr.addColorStop(1, t.light); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, y + h * 0.78, w, h * 0.22); lit.push([x, y, w, h]); };
    const shelves = (x, y, w, h, t) => {
      if (t.lattice) { g.fillStyle = 'rgba(40,18,6,0.9)'; for (let a = x + 6; a < x + w; a += 13) g.fillRect(a, y, 5, h); g.fillRect(x, y + h * 0.5, w, 6); return; }
      if (t.plain) { g.fillStyle = 'rgba(0,40,40,0.5)'; g.fillRect(x + w * 0.1, y + h * 0.55, w * 0.8, h * 0.3); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x + w * 0.1, y + h * 0.55, w * 0.8, 4); return; }
      if (t.port) return;
      if (t.lockers) { const cols = 6, rows = 5, cw = w / cols, ch = h / rows; g.fillStyle = '#0d1016'; g.fillRect(x, y, w, h);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const lx = x + i * cw + 3, ly = y + j * ch + 3, on = R() < 0.6;
          g.fillStyle = on ? (R() < 0.75 ? t.light : '#ffe9b8') : '#141a22'; g.fillRect(lx, ly, cw - 6, ch - 6);
          if (on) { g.fillStyle = `hsl(${(R() * 360) | 0},70%,${40 + R() * 25}%)`; g.fillRect(lx + 5, ly + ch * 0.35, cw - 16, ch * 0.42); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(lx, ly + ch - 14, cw - 6, 8); }
          else { g.fillStyle = '#ff3a2e'; g.fillRect(lx + cw - 14, ly + 4, 4, 4); }
          g.fillStyle = '#2a2f38'; g.fillRect(lx + cw - 12, ly + ch / 2 - 6, 3, 10); }
        return; }
      if (t.limbs) { g.fillStyle = 'rgba(0,30,30,0.4)'; g.fillRect(x, y, w, 10); g.lineCap = 'round';
        for (let k = 0; k < 5; k++) { const cx = x + 24 + k * (w - 48) / 4, top = y + 10, len = 72 + R() * 26, e = k % 2 ? 4 : -4; g.strokeStyle = 'rgba(8,30,32,0.92)';
          g.lineWidth = 2; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, top + 16); g.stroke();
          g.lineWidth = 15; g.beginPath(); g.moveTo(cx, top + 24); g.lineTo(cx + e, top + 24 + len * 0.5); g.stroke();
          g.lineWidth = 12; g.beginPath(); g.moveTo(cx + e, top + 30 + len * 0.5); g.lineTo(cx, top + 26 + len); g.stroke();
          g.lineWidth = 3; for (let f = -2; f <= 2; f++) { g.beginPath(); g.moveTo(cx + f * 3, top + 30 + len); g.lineTo(cx + f * 4.5, top + 44 + len); g.stroke(); }
          g.fillStyle = '#17d6b8'; g.beginPath(); g.arc(cx + e, top + 27 + len * 0.5, 3, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(0,40,40,0.55)'; g.fillRect(x + w * 0.08, y + h * 0.74, w * 0.84, h * 0.2); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + w * 0.08, y + h * 0.74, w * 0.84, 3);
        return; }
      for (let row = 0; row < 4; row++) { const sy = y + 14 + row * (h - 20) / 4; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, sy + (h - 20) / 4 - 8, w, 4);
        for (let a = x + 5; a < x + w - 12; a += 9 + R() * 12) { const bw = 7 + R() * 12, bh = 14 + R() * ((h - 20) / 4 - 26);
          g.fillStyle = t.screens && R() < 0.35 ? `hsl(${(R() * 360) | 0},90%,62%)` : `hsl(${(R() * 360) | 0},${35 + R() * 45}%,${28 + R() * 40}%)`; g.fillRect(a, sy + (h - 20) / 4 - 8 - bh, bw, bh); } }
    };
    Object.entries(TRADES).forEach(([name, t], i) => {
      { const x = i * MW, y = 0; shell(x, y, t);                  // display window
        if (t.port) { g.fillStyle = '#0b0910'; g.fillRect(x + 20, y + 50, MW - 40, 220); g.fillStyle = t.light; g.beginPath(); g.arc(x + 128, y + 150, 46, 0, TAU); g.fill(); lit.push([x + 86, y + 108, 84, 84]);
          g.fillStyle = 'rgba(30,10,60,0.75)'; for (let a = 0; a < 5; a++) g.fillRect(x + 96 + a * 14, y + 146 - (a % 2) * 10, 7, 34 + (a % 2) * 10); g.strokeStyle = '#3a2a55'; g.lineWidth = 8; g.beginPath(); g.arc(x + 128, y + 150, 50, 0, TAU); g.stroke(); }
        else { glow(x + 12, y + 44, MW - 24, 232, t); shelves(x + 12, y + 44, MW - 24, 232, t); g.fillStyle = '#1c1e24'; g.fillRect(x + 8, y + 40, MW - 16, 5); g.fillRect(x + 8, y + 274, MW - 16, 6); g.fillRect(x + 8, y + 40, 5, 238); g.fillRect(x + MW - 13, y + 40, 5, 238); g.fillRect(x + MW / 2 - 2, y + 40, 4, 238); }
        if (t.grille) grille(x + 12, y + 44, MW - 24, 232); grime(x, y);
        SHOP[name] = { glass: rect(i, 0) }; }
      { const x = i * MW, y = MH; shell(x, y, t);                 // doorway
        glow(x + 34, y + 46, MW - 68, 252, t);
        if (t.lattice) shelves(x + 34, y + 46, MW - 68, 252, t); else { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 34, y + 190, MW - 68, 108); }
        g.fillStyle = '#1c1e24'; g.fillRect(x + 30, y + 42, MW - 60, 5); g.fillRect(x + 30, y + 42, 5, 258); g.fillRect(x + MW - 35, y + 42, 5, 258); g.fillRect(x + MW / 2 - 3, y + 42, 6, 258);
        g.fillStyle = '#d7dbe2'; g.fillRect(x + MW / 2 - 16, y + 150, 5, 44); g.fillRect(x + MW / 2 + 11, y + 150, 5, 44);
        g.fillStyle = '#16a05a'; rrect(g, x + 50, y + 70, 54, 22, 4); g.fill(); g.fillStyle = '#fff'; drawText(g, HAS_JP ? '営業中' : 'OPEN', x + 52, y + 71, 50, 20, { font: HAS_JP ? JP : LAT, weight: 800, pad: 1, vertical: false });
        grime(x, y);
        SHOP[name].door = rect(i, 1); }
    });
    // specials: closed shutters, cloth-hung doorways, a stair down, service walls
    const sp = (i, name, paint) => { const x = i * MW, y = MH * 2; g.save(); g.beginPath(); g.rect(x, y, MW, MH); g.clip(); g.translate(x, y); paint(x, y); grime(0, 0); g.restore(); SHOP.special[name] = rect(i, 2); };
    const shutter = (col, tag) => () => { g.fillStyle = '#2a2c31'; g.fillRect(0, 0, MW, MH); g.fillStyle = col; g.fillRect(10, 26, MW - 20, MH - 40);
      for (let y = 26; y < MH - 14; y += 11) { const gr = g.createLinearGradient(0, y, 0, y + 11); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.42)'); g.fillStyle = gr; g.fillRect(10, y, MW - 20, 11); }
      g.fillStyle = '#1a1b1f'; g.fillRect(0, 0, MW, 26); g.fillStyle = '#3c3e44'; g.fillRect(MW / 2 - 14, MH - 34, 28, 12);
      if (tag) { g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = tag; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(40, 220); g.bezierCurveTo(70, 120, 110, 260, 140, 150); g.bezierCurveTo(160, 90, 190, 240, 220, 130); g.stroke(); g.globalAlpha = 1; }
      g.fillStyle = '#e9e4d6'; g.fillRect(150, 60, 46, 60); g.fillStyle = '#333'; for (let k = 0; k < 5; k++) g.fillRect(156, 70 + k * 9, 34, 2); };
    sp(0, 'shutterA', shutter('#7b8088', '#ff2e88')); sp(1, 'shutterB', shutter('#5d6a78', null)); sp(2, 'shutterC', shutter('#8a6a54', '#2ee6ff'));
    const cloth = (bg, word, alt, wall, light) => (x, y) => { g.fillStyle = wall; g.fillRect(0, 0, MW, MH); const gr = g.createLinearGradient(0, 40, 0, MH); gr.addColorStop(0, light); gr.addColorStop(1, '#3a1c0c'); g.fillStyle = gr; g.fillRect(36, 40, MW - 72, MH - 54); lit.push([x + 36, y + 40, MW - 72, MH - 54]);
      g.fillStyle = 'rgba(30,10,0,0.6)'; g.fillRect(60, 210, 136, 12); for (let k = 0; k < 4; k++) g.fillRect(74 + k * 34, 222, 10, 60);
      const chars = [...(HAS_JP ? word : alt)]; for (let k = 0; k < 4; k++) { g.fillStyle = bg; g.fillRect(36 + k * 46.5, 40, 44, 92 + (k % 2) * 8); if (chars[k]) { g.fillStyle = '#f6f0e2'; drawText(g, chars[k], 36 + k * 46.5, 56, 44, 56, { font: HAS_JP ? JPM : LAT, weight: 800, pad: 2, vertical: false }); } }
      g.fillStyle = '#20140c'; g.fillRect(28, 34, MW - 56, 8); g.fillRect(28, 34, 8, MH - 46); g.fillRect(MW - 36, 34, 8, MH - 46); };
    sp(3, 'norenRed', cloth('#b3201a', 'らーめん', 'RAMN', '#3a2418', '#ffb766')); sp(4, 'norenBlue', cloth('#1d2c66', 'さかば酒', 'SAKE', '#2b1d14', '#ffc27a'));
    sp(5, 'stairDown', (x, y) => { g.fillStyle = '#2a2c31'; g.fillRect(0, 0, MW, MH); g.fillStyle = '#07070a'; g.fillRect(40, 60, MW - 80, MH - 60); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(190,120,255,${0.55 - k * 0.055})`; g.fillRect(40 + k * 6, MH - 20 - k * 26, MW - 80 - k * 12, 5); }
      g.shadowColor = '#b06bff'; g.shadowBlur = 16; g.fillStyle = '#b06bff'; drawText(g, HAS_JP ? 'B1 バー' : 'B1 BAR', 44, 8, MW - 88, 46, { font: HAS_JP ? JP : LAT, weight: 900, pad: 4, vertical: false }); g.shadowBlur = 0; lit.push([x + 44, y + 8, MW - 88, 46], [x + 40, y + 60, MW - 80, MH - 60]); });
    const wallBase = () => { g.fillStyle = '#5d5f66'; g.fillRect(0, 0, MW, MH); for (let k = 0; k < 220; k++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)'; g.fillRect(R() * MW, R() * MH, 2 + R() * 24, 2 + R() * 30); } g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, MH - 20, MW, 20); };
    sp(6, 'wallPosters', () => { wallBase(); const cols = ['#ff2e88', '#ffe84a', '#2ee6ff', '#f6f4ee', '#ff7a2e', '#3dff8e'];
      for (let k = 0; k < 7; k++) { const px = 12 + (k % 4) * 60 + R() * 8, py = 50 + ((k / 4) | 0) * 112 + R() * 14; g.save(); g.translate(px + 26, py + 40); g.rotate((R() - 0.5) * 0.12); g.fillStyle = cols[(R() * 6) | 0]; g.fillRect(-26, -40, 52, 80); g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(-20, -32, 40, 26); for (let q = 0; q < 4; q++) g.fillRect(-20, 2 + q * 8, 18 + R() * 22, 3); g.restore(); }
      g.fillStyle = '#8f9399'; g.fillRect(196, 150, 44, 70); g.fillStyle = '#44474d'; g.fillRect(214, 0, 6, 150); });
    sp(7, 'wallVent', () => { wallBase(); g.fillStyle = '#3a3c42'; g.fillRect(40, 60, 110, 90); for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(44, 66 + k * 10, 102, 5); }
      g.fillStyle = '#9a9ea6'; g.fillRect(176, 90, 50, 64); g.fillRect(176, 170, 50, 40); g.fillStyle = '#2c2e33'; g.beginPath(); g.arc(201, 122, 16, 0, TAU); g.fill(); g.fillStyle = '#44474d'; g.fillRect(30, 0, 7, MH); g.fillRect(232, 0, 5, MH); g.fillRect(30, 200, 200, 6); });
    selfLit(g, lit);
  }, { clamp: true });
}
