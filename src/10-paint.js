
// ===========================================================================
// Paint: every texture is drawn on a canvas at load, so the page needs no image files.
//
// Two conventions:
//  - "Surface" textures are lit by the baked lamps. Where their alpha is cut to half
//    (windows, shop interiors) the texel glows by itself instead.
//  - Everything that is purely a light source (signs, lanterns, screens) lives in one
//    atlas, so the whole street's signage is a single draw call.
// ===========================================================================

function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.raw ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = Q.anisotropy;
  if (o.clamp) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; else t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function noiseField(size, cells, octaves, seed) {       // tileable value noise, 0..1
  const out = new Float32Array(size * size); let amp = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const period = cells << o, r = mulberry32(seed + o * 131), grid = new Float32Array(period * period);
    for (let i = 0; i < grid.length; i++) grid[i] = r();
    const k = period / size;
    for (let y = 0; y < size; y++) {
      const fy = y * k, y0 = Math.floor(fy), ty = fy - y0, v = ty * ty * (3 - 2 * ty), ya = (y0 % period) * period, yb = ((y0 + 1) % period) * period;
      for (let x = 0; x < size; x++) {
        const fx = x * k, x0 = Math.floor(fx), tx = fx - x0, u = tx * tx * (3 - 2 * tx), xa = x0 % period, xb = (x0 + 1) % period;
        const a = grid[ya + xa], b = grid[ya + xb], c = grid[yb + xa], d = grid[yb + xb];
        out[y * size + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
      }
    }
    norm += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}
function paintField(g, size, field, lo, hi, grain, seed, tint = [1, 1, 1]) {
  const img = g.createImageData(size, size), d = img.data, r = mulberry32(seed);
  for (let i = 0; i < size * size; i++) {
    const v = clamp(lo + (hi - lo) * field[i] + (r() - 0.5) * grain, 0, 1) * 255;
    d[i * 4] = v * tint[0]; d[i * 4 + 1] = v * tint[1]; d[i * 4 + 2] = v * tint[2]; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
// Mark rectangles as self-lit by halving their alpha (colour is left alone).
function selfLit(g, rects) {
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.5)';
  for (const r of rects) g.fillRect(r[0], r[1], r[2], r[3]);
  g.restore();
}

// --- type ---------------------------------------------------------------------------
let JP = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo","Noto Sans JP","Noto Sans CJK JP","IPAGothic",sans-serif';
let JPM = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",' + JP;
const LAT = '"DIN Condensed","Avenir Next Condensed","Roboto Condensed","Anton","Arial Narrow","Helvetica Neue",Impact,sans-serif';
// Signs are written in Japanese where the page can draw it; otherwise each falls back to its Latin wording. Can it, with the
// fonts in JP as they stand?
function canDrawJP() {
  const c = document.createElement('canvas'); c.width = c.height = 28; const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '22px ' + JP; g.textBaseline = 'top';
  const sig = (s) => { g.clearRect(0, 0, 28, 28); g.fillText(s, 2, 2); const d = g.getImageData(0, 0, 28, 28).data; let n = 0, h = 7; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { n++; h = (h * 31 + i) | 0; } return n + ':' + h; };
  const a = sig('電'), b = sig('ラ'), tofu = sig('￿'), tofu2 = sig('͸');
  return a !== tofu && a !== tofu2 && b !== tofu && b !== tofu2 && a !== b && !a.startsWith('0:');
}
// --- the sign painters' hands -----------------------------------------------------------
// A trial, 2 January 2027 (docs/BRIEF.md: "three layers of sign, each in its own hand"; Giles, of a street that was in English
// on a device with no Japanese font: "we don't want the feel of the place to change wildly based on what the user happens to
// have installed"). Three typefaces are fetched for every visitor, and the signs lettered in them:
//   JPM   the old shops: a brush hand          JP   the everyday shops: a rounded gothic          JPC   the companies and the
//   authorities: a heavy plain gothic
// They are asked of Google Fonts with the characters wanted, which are every one of that kind in this page's own code, so the
// list cannot fall behind the signs; one file comes back for each. The signs are lettered once and not again, so they wait
// for the three, but not for long: without them in four seconds, or at all, the signs are in the device's own Japanese
// fonts, and in their Latin wording if it has none, as before. Awaited in main(), before the signs are lettered.
// For trying things, in the address: `jp=own` is the device's own fonts, `jp=off` no Japanese at all, and `old=`, `shop=` and
// `co=` each name another face for a layer as Google Fonts names it (?tour=look.up&old=Zen+Antique). To be taken out, or
// kept, when the faces are settled.
let JPC = JP;
const LETTERING = [['old', 'Yuji Syuku'], ['shop', 'M PLUS Rounded 1c:wght@900'], ['co', 'Noto Sans JP:wght@900']];
const JP_ASKED = TEST && TEST.noJP ? 'off' : new URLSearchParams(location.search).get('jp');
let HAS_JP = JP_ASKED !== 'off' && canDrawJP();
async function fetchLettering() {
  if (JP_ASKED === 'off' || JP_ASKED === 'own' || !window.FontFace || !window.fetch) return;
  window.__boot('fetching the sign painters\' lettering ...');
  const text = [...new Set(document.documentElement.innerHTML.match(/[\u2e80-\u9fff\uff00-\uffef]/g) || [])].join(''), q = new URLSearchParams(location.search);
  const fetched = Promise.all(LETTERING.map(async ([layer, family]) => {
    const asked = (q.get(layer) || '').replace(/[^A-Za-z0-9 :@;,.]/g, '') || family;
    const css = await (await fetch('https://fonts.googleapis.com/css2?family=' + encodeURIComponent(asked).replace(/%20/g, '+').replace(/%3A/g, ':').replace(/%40/g, '@').replace(/%3B/g, ';') + '&text=' + encodeURIComponent(text))).text();
    const url = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/.exec(css);
    if (!url) throw new Error('no font for ' + layer);
    // Whatever weight a sign asks for, it gets the face as drawn: a brush hand made bolder by the browser is a smear.
    return new FontFace('Amagasa ' + layer, 'url(' + url[1] + ')', { weight: '100 900' }).load();
  })).catch(() => null);
  const faces = await Promise.race([fetched, new Promise((done) => setTimeout(() => done(null), 4000))]);
  if (!faces) return;
  for (const face of faces) document.fonts.add(face);
  JPC = '"Amagasa co",' + JP; JPM = '"Amagasa old",' + JPM; JP = '"Amagasa shop",' + JP; HAS_JP = canDrawJP();
}

function drawText(g, text, x, y, w, h, o) {              // fit a line of text into a box; stacked if the box is tall
  const pad = o.pad === undefined ? Math.min(w, h) * 0.12 : o.pad, vertical = o.vertical === undefined ? h > w * 1.3 : o.vertical;
  const put = (s, cx, cy) => { if (o.stroke) g.strokeText(s, cx, cy); if (o.fill !== false) g.fillText(s, cx, cy); };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (vertical) {
    const chars = [...text].filter((c) => c !== ' '), n = chars.length, step = (h - pad * 2) / n;
    const size = Math.floor(Math.min(step * 0.96, (w - pad * 2) * 1.0));
    g.font = `${o.weight || 800} ${size}px ${o.font}`;
    chars.forEach((ch, i) => {
      const cx = x + w / 2, cy = y + pad + step * (i + 0.5) + size * 0.03;
      if (ch === 'ー' || ch === '-' || ch === '・') { g.save(); g.translate(cx, cy); g.rotate(PI / 2); put(ch === '・' ? '・' : ch, 0, 0); g.restore(); } else put(ch, cx, cy);
    });
  } else {
    let size = Math.floor(h - pad * 2); g.font = `${o.weight || 800} ${size}px ${o.font}`;
    const m = g.measureText(text).width; if (m > w - pad * 2) { size = Math.floor(size * (w - pad * 2) / m); g.font = `${o.weight || 800} ${size}px ${o.font}`; }
    put(text, x + w / 2, y + h / 2 + size * 0.05);
  }
}

const INK = { pink: '#ff2e88', cyan: '#2ee6ff', blue: '#3f6dff', vio: '#b06bff', amb: '#ffb02e', red: '#ff3a2e', grn: '#3dff8e', wht: '#f6f4ee', yel: '#ffe84a', teal: '#17d6b8', org: '#ff7a2e' };

function drawSign(g, x, y, w, h, s) {
  const jp = HAS_JP && /[^\x00-\x7f]/.test(s.t), text = HAS_JP ? s.t : (s.alt || s.t);
  const font = jp ? (s.co ? JPC : s.min ? JPM : JP) : LAT, weight = jp ? (s.min && !s.co ? 700 : 900) : 700;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (s.style === 'neon') {                               // glass tubes on a dark panel
    g.fillStyle = '#06060c'; g.fillRect(x, y, w, h);
    const m = Math.min(w, h) * 0.07;
    g.shadowColor = s.fg; g.shadowBlur = Math.min(w, h) * 0.16; g.strokeStyle = s.fg; g.lineWidth = Math.max(2.5, Math.min(w, h) * 0.035);
    rrect(g, x + m, y + m, w - m * 2, h - m * 2, m * 1.4); g.stroke(); g.stroke();
    g.fillStyle = s.fg; drawText(g, text, x, y, w, h, { font, weight, pad: Math.min(w, h) * 0.2 });
    drawText(g, text, x, y, w, h, { font, weight, pad: Math.min(w, h) * 0.2 });
    g.shadowBlur = 0; g.globalAlpha = 0.6; g.fillStyle = '#ffffff'; drawText(g, text, x, y, w, h, { font, weight, pad: Math.min(w, h) * 0.2 });
    g.globalAlpha = 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; rrect(g, x + m, y + m, w - m * 2, h - m * 2, m * 1.4); g.stroke();
  } else {                                                // back-lit box
    const gr = g.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
    gr.addColorStop(0, s.bg); gr.addColorStop(1, s.bg); g.fillStyle = gr; g.fillRect(x, y, w, h);
    const sh = g.createLinearGradient(x, y, x, y + h); sh.addColorStop(0, 'rgba(255,255,255,0.16)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = sh; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 5; g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
    g.fillStyle = s.fg; drawText(g, text, x, y, w, h, { font, weight });
  }
  g.restore();
}

// --- the light atlas -------------------------------------------------------------------
const SIGN = { blade: [], mega: [], board: [], warn: [], holo: {}, square: [], bill: [], screen: [], lantern: {}, vend: [], arcade: [], solid: {}, lamp: {}, train: null };
const T = {};

function buildSignAtlas() {
  const W = 2048, H = 2640, c = document.createElement('canvas');       // 2560 until a third gate's sign needed one more row
  c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  let px = 0, py = 0, rowH = 0; const PAD = 8;
  const alloc = (w, h) => {
    if (px + w + PAD > W) { px = 0; py += rowH + PAD; rowH = 0; }
    if (py + h + PAD > H) throw new Error('sign atlas is full');
    const r = { x: px + PAD / 2, y: py + PAD / 2, w, h }; px += w + PAD; rowH = Math.max(rowH, h); return r;
  };
  const entry = (r, col, power = 1) => ({ u0: r.x / W, v0: 1 - (r.y + r.h) / H, u1: (r.x + r.w) / W, v1: 1 - r.y / H, asp: r.w / r.h, col: new THREE.Color(col), power });
  // How hard a sign is driven: tubes on a dark panel can take a lot; a pale back-lit box washes out its own lettering if pushed.
  const drive = (e) => 1.9 - 0.85 * (0.2126 * e.col.r + 0.7152 * e.col.g + 0.0722 * e.col.b);
  const sign = (list, w, h, s) => { const r = alloc(w, h); drawSign(g, r.x, r.y, w, h, s); const e = entry(r, s.style === 'neon' ? s.fg : (s.glow || s.bg), s.style === 'neon' ? 0.8 : 1); e.gain = s.style === 'neon' ? 2.1 : drive(e); list.push(e); };
  const K = INK, N = (t, alt, fg, min) => ({ t, alt, style: 'neon', fg, min }), B = (t, alt, fg, bg, min, glow) => ({ t, alt, style: 'box', fg, bg, min, glow });

  // vertical blade signs
  [B('ラーメン', 'RAMEN', K.wht, '#d6201a'), B('居酒屋', 'IZAKAYA', '#2a0d05', K.amb, 1), N('カラオケ', 'KARAOKE', K.pink), B('ホテル', 'HOTEL', K.wht, '#2b55e0'),
    B('薬局', 'PHARMACY', K.wht, '#12a05a'), N('酒場', 'SAKE BAR', K.red, 1), N('珈琲', 'COFFEE', K.amb, 1), N('ゲーム', 'GAMES', K.cyan),
    B('電脳修理', 'CYBER REPAIR', '#041018', K.cyan), B('質屋', 'PAWN', '#201400', K.yel, 1), N('占い', 'FORTUNES', K.vio, 1), N('麻雀', 'MAHJONG', K.grn),
    B('マッサージ', 'MASSAGE', K.wht, '#e0267a'), B('焼き鳥', 'YAKITORI', K.wht, '#b3130f', 1), N('バー', 'BAR', K.blue), B('中古部品', 'USED PARTS', '#d6201a', K.wht),
    B('両替', 'EXCHANGE', '#111111', K.yel), N('空室あり', 'VACANCY', K.teal), B('カプセル', 'CAPSULE', K.wht, '#0fa893'), B('寿司', 'SUSHI', '#111111', K.wht, 1),
    B('歯科', 'DENTAL', '#2b55e0', K.wht), B('餃子', 'GYOZA', K.yel, '#d6201a', 1), N('銭湯', 'BATH', K.cyan, 1), B('たばこ', 'TOBACCO', K.wht, '#c2181e'),
    N('サウナ', 'SAUNA', K.org), N('整体', 'CLINIC', K.grn), B('義肢調整', 'PROSTHETICS', K.wht, '#7a3df0'), N('義眼', 'OPTICS', K.pink),
    N('データ', 'DATA', K.grn), N('ARCADE', 'ARCADE', K.cyan), N('OZONE', 'OZONE', K.vio), B('24H', '24H', '#1a0a00', K.org),
    N('闇市', 'BLACK MARKET', K.red, 1), B('蓄電池', 'BATTERIES', '#141414', K.yel), N('仮想', 'VIRTUAL', K.vio), B('浄水', 'CLEAN WATER', K.wht, '#1b6fa8'), N('義体', 'AUGMENTS', K.cyan),
  ].forEach((s) => sign(SIGN.blade, 80, 320, s));
  // names big enough to read from across the city
  [N('錦鯉電網', 'KOI GRID', K.org), B('雨雲重工', 'RAINCLOUD HEAVY', K.wht, '#1b3a8a', 1), N('電脳銀行', 'CYBER BANK', K.cyan), B('夜光製薬', 'NIGHTGLOW PHARMA', '#0a2a1c', K.grn, 1)].forEach((s) => sign(SIGN.mega, 80, 320, Object.assign(s, { co: 1 })));
  // horizontal boards over shop fronts
  [B('らーめん 雨宿り', 'RAMEN AMAYADORI', '#1a0b06', '#f3e2bf', 1), N('居酒屋 ほたる', 'IZAKAYA HOTARU', K.amb, 1), N('スナック 月光', 'SNACK GEKKO', K.vio),
    B('電脳堂', 'DENNO-DO PARTS', '#041018', K.cyan), B('みどり薬局', 'MIDORI PHARMACY', K.wht, '#12a05a'), N('ゲームセンター 銀河', 'GAME CENTER GINGA', K.pink),
    B('カプセルイン 繭', 'CAPSULE INN MAYU', K.wht, '#0fa893'), N('喫茶 雨音', 'KISSA AMAOTO', K.amb, 1), B('中古電子部品', 'USED ELECTRONICS', '#d6201a', K.wht),
    B('立ち飲み 八番', 'STANDING BAR No.8', K.wht, '#1b3a8a'), B('夜鳴きそば', 'LATE NIGHT SOBA', '#111111', K.yel, 1), B('コインランドリー', 'COIN LAUNDRY', '#2b55e0', K.wht),
    N('義肢・義眼 調整', 'AUGMENT CLINIC', K.cyan), B('雨傘通り', 'AMAGASA-DORI', K.wht, '#0d4f8b'), B('地下鉄', 'SUBWAY', K.wht, '#0a7d5a'), N('営業中', 'OPEN', K.grn),
    B('餃子 おでん', 'GYOZA ODEN', K.wht, '#b3130f', 1), N('麻雀 ビリヤード', 'MAHJONG BILLIARDS', K.grn), B('工事中 立入禁止', 'ROAD WORKS  KEEP OUT', '#111111', K.yel),
  ].forEach((s) => sign(SIGN.board, 384, 96, s));
  // round and square marks
  [['酒', 'SAKE', K.wht, '#d6201a', 1], ['薬', 'RX', K.wht, '#12a05a'], ['ゆ', 'BATH', '#d6201a', K.wht, 1], ['麺', 'NOODLE', '#111111', K.yel, 1], ['茶', 'TEA', K.wht, '#2e7d4f', 1],
    ['電', 'VOLT', '#041018', K.cyan], ['24', '24', K.wht, K.org], ['氷', 'ICE', '#d6201a', K.wht, 1], ['P', 'P', K.wht, '#2b55e0'], ['夜', 'NIGHT', K.yel, '#2a1458', 1]].forEach(([t, alt, fg, bg, min]) => {
    const r = alloc(160, 160); g.fillStyle = '#06060c'; g.fillRect(r.x, r.y, 160, 160);
    g.fillStyle = bg; g.beginPath(); g.arc(r.x + 80, r.y + 80, 72, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 5; g.stroke();
    if (t === '氷') { g.strokeStyle = '#2b55e0'; g.lineWidth = 6; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(r.x + 30 + i * 8.4, r.y + 118 + k * 12 + Math.sin(i * 1.1) * 5); g.stroke(); } }
    g.fillStyle = fg; const jp = HAS_JP && /[^\x00-\x7f]/.test(t);
    drawText(g, HAS_JP ? t : alt, r.x + 16, r.y + (t === '氷' ? 6 : 16), 128, t === '氷' ? 108 : 128, { font: jp ? (min ? JPM : JP) : LAT, weight: 800, pad: 10, vertical: false });
    const e = entry(r, bg === K.wht ? '#ffe9d0' : bg); e.gain = drive(e); SIGN.square.push(e);
  });
  // billboards
  const bill = (w, h, list, paint, col, dw = w) => {      // dw: the width the artwork was designed at
    const r = alloc(w, h), k = w / dw; g.save(); g.beginPath(); g.rect(r.x, r.y, w, h); g.clip(); g.translate(r.x, r.y); g.scale(k, k); paint(w / k, h / k); g.restore(); const e = entry(r, col, 1.2); e.gain = Math.min(1.6, drive(e) + 0.1); list.push(e);
  };
  const grad = (w, h, a, b, ang = 0) => { const gr = g.createLinearGradient(0, 0, ang ? w : 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
  const big = (t, alt, x, y, w, h, fill, min) => { g.fillStyle = fill; const jp = HAS_JP && /[^\x00-\x7f]/.test(t); drawText(g, HAS_JP ? t : alt, x, y, w, h, { font: jp ? (min ? JPM : JPC) : LAT, weight: 900, pad: 4, vertical: false }); };
  const koi = (cx, cy, s, col) => {                       // the mark of an invented network company
    g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = col;
    g.beginPath(); g.moveTo(-46, 0); g.bezierCurveTo(-20, -26, 26, -20, 44, 0); g.bezierCurveTo(26, 20, -20, 26, -46, 0); g.fill();
    g.beginPath(); g.moveTo(40, 0); g.lineTo(68, -20); g.lineTo(60, 0); g.lineTo(68, 20); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(-28, -4, 4, 0, TAU); g.fill(); g.restore();
  };
  bill(384, 192, SIGN.bill, (w, h) => { grad(w, h, '#ff2e88', '#5b2bd6', 1); big('眠らない街', 'THE SLEEPLESS CITY', 14, 20, w - 28, 104, '#fff'); big('AMAGASA NIGHT MARKET', 'AMAGASA NIGHT MARKET', 30, 128, w - 60, 42, '#ffe84a'); }, '#d83cb4');
  bill(384, 192, SIGN.bill, (w, h) => { g.fillStyle = '#03080f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(46,230,255,0.35)'; g.lineWidth = 1; for (let i = 0; i < w; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let j = 0; j < h; j += 24) { g.beginPath(); g.moveTo(0, j); g.lineTo(w, j); g.stroke(); }
    g.shadowColor = '#2ee6ff'; g.shadowBlur = 18; big('接続せよ', 'CONNECT.', 20, 24, w - 40, 100, '#2ee6ff'); g.shadowBlur = 0; big('CONNECT.', 'STAY ONLINE', 110, 130, w - 220, 36, '#f6f4ee'); }, '#2ee6ff');
  bill(384, 192, SIGN.bill, (w, h) => { g.fillStyle = '#ffe84a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { g.fillStyle = ['#d6201a', '#2b55e0', '#12a05a'][i]; rrect(g, 262 + i * 36, 44, 28, 104, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(266 + i * 36, 70, 20, 26); }
    big('新発売', 'NEW!', 14, 26, 240, 110, '#111', 0); big('つめた〜い', 'ICE COLD', 22, 138, 220, 36, '#d6201a'); }, '#ffe84a');
  bill(384, 192, SIGN.bill, (w, h) => { grad(w, h, '#0e6f8a', '#0a2540'); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = (i * 53) % w, y = (i * 97) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y + 26); g.stroke(); }
    g.fillStyle = '#ff2e88'; g.beginPath(); g.arc(300, 96, 54, PI, 0); g.fill(); g.fillStyle = '#f6f4ee'; g.fillRect(298, 96, 4, 56);
    big('明日も雨', 'RAIN AGAIN TOMORROW', 14, 26, 230, 96, '#f6f4ee', 1); big('TOMORROW: RAIN', 'BRING AN UMBRELLA', 20, 132, 210, 34, '#2ee6ff'); }, '#1a9ab8');
  bill(384, 192, SIGN.bill, (w, h) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6201a'; g.beginPath(); g.arc(96, 96, 62, 0, TAU); g.fill(); big('朝まで営業', 'OPEN TILL DAWN', 176, 30, 196, 84, '#111', 1); big('NOODLES ・ SAKE', 'NOODLES & SAKE', 180, 124, 190, 34, '#d6201a'); }, '#fff0e0');
  bill(384, 192, SIGN.bill, (w, h) => { grad(w, h, '#101a4a', '#02040e'); koi(96, 96, 1.5, '#ff7a2e'); big('錦', 'KOI', 186, 14, 120, 120, '#f6f4ee', 1); big('錦鯉電網', 'KOI GRID', 176, 136, 196, 34, '#ffb02e'); }, '#3f6dff');
  // three frames for the big screen on the plaza
  bill(512, 256, SIGN.screen, (w, h) => { grad(w, h, '#0b1640', '#010208'); koi(170, 170, 2.6, '#ff7a2e'); koi(250, 96, 1.2, '#f6f4ee'); big('錦', 'KOI', 370, 20, 220, 200, '#f6f4ee', 1); big('都市をつなぐ', 'WE CONNECT THE CITY', 350, 226, 260, 56, '#2ee6ff'); }, '#3f6dff', 640);
  bill(512, 256, SIGN.screen, (w, h) => { grad(w, h, '#3a0d4e', '#0b0420'); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { const x = (i * 71) % w, y = (i * 113) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 12, y + 44); g.stroke(); }
    g.shadowColor = '#ff2e88'; g.shadowBlur = 30; big('雨', 'RAIN', 40, 10, 280, 300, '#ff2e88', 1); g.shadowBlur = 0; big('AMAGASA', 'AMAGASA', 330, 80, 280, 110, '#f6f4ee'); big('雨傘通り', 'UMBRELLA STREET', 340, 200, 260, 64, '#ffe84a'); }, '#c0288c', 640);
  bill(512, 256, SIGN.screen, (w, h) => { g.fillStyle = '#020a0c'; g.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(23,214,184,${0.9 - k * 0.13})`; g.lineWidth = 7 - k; g.beginPath(); g.ellipse(170, 160, 130 - k * 4, 74 - k * 9, 0, 0, TAU); g.stroke(); }
    g.fillStyle = '#17d6b8'; g.beginPath(); g.arc(170, 160, 44, 0, TAU); g.fill(); g.fillStyle = '#020a0c'; g.beginPath(); g.arc(170, 160, 20, 0, TAU); g.fill();
    big('義眼', 'OPTICS', 340, 30, 260, 150, '#f6f4ee'); big('よく見える', 'SEE MORE', 350, 200, 240, 64, '#17d6b8'); }, '#17d6b8', 640);
  // paper lanterns
  [['red', '#d42a1c', '#fff', '酒', 'SAKE'], ['noodle', '#d42a1c', '#fff', '麺', 'SOBA'], ['white', '#f3ead6', '#201008', '奉納', '+'], ['fest', '#f2b72a', '#b3130f', '祭', 'FEST'], ['plain', '#e8452c', '#e8452c', '', '']].forEach(([k, bg, fg, t, alt]) => {
    const r = alloc(64, 96); const gr = g.createLinearGradient(r.x, 0, r.x + 64, 0); gr.addColorStop(0, bg); gr.addColorStop(0.5, '#fff6dc'); gr.addColorStop(1, bg);
    g.fillStyle = bg; g.fillRect(r.x, r.y, 64, 96); g.globalAlpha = 0.28; g.fillStyle = gr; g.fillRect(r.x, r.y, 64, 96); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1; for (let j = 6; j < 96; j += 7) { g.beginPath(); g.moveTo(r.x, r.y + j); g.lineTo(r.x + 64, r.y + j); g.stroke(); }
    g.fillStyle = '#16100c'; g.fillRect(r.x, r.y, 64, 7); g.fillRect(r.x, r.y + 89, 64, 7);
    if (t) { g.fillStyle = fg; for (const ox of [0, 32]) drawText(g, HAS_JP ? t : alt, r.x + ox, r.y + 12, 32, 72, { font: HAS_JP ? JPM : LAT, weight: 800, pad: 3, vertical: [...t].length > 1 }); }
    SIGN.lantern[k] = entry(r, k === 'white' ? '#ffd9a0' : (k === 'fest' ? '#ffb02e' : '#ff5a2e'));
  });
  // vending machine fronts
  [['#f4f6fa', '#2b55e0'], ['#d6201a', '#fff'], ['#0b0e14', '#2ee6ff']].forEach(([body, trim], vi) => {
    const r = alloc(128, 256), R = mulberry32(900 + vi); g.fillStyle = body; g.fillRect(r.x, r.y, 128, 256);
    g.fillStyle = trim; g.fillRect(r.x, r.y, 128, 26); g.fillStyle = body === '#f4f6fa' ? '#fff' : '#111'; drawText(g, HAS_JP ? 'つめた〜い' : 'COLD DRINKS', r.x + 6, r.y + 3, 116, 20, { font: HAS_JP ? JP : LAT, weight: 800, pad: 0, vertical: false });
    g.fillStyle = '#eaf6ff'; g.fillRect(r.x + 8, r.y + 32, 112, 120);
    for (let row = 0; row < 3; row++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(r.x + 8, r.y + 68 + row * 40, 112, 4); for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${(R() * 360) | 0},${60 + R() * 35}%,${38 + R() * 26}%)`; rrect(g, r.x + 11 + i * 13.6, r.y + 37 + row * 40, 10.5, 30, 3); g.fill(); } }
    g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(r.x + 8, r.y + 160, 112, 14); for (let i = 0; i < 8; i++) { g.fillStyle = R() < 0.25 ? '#ff3a2e' : '#3dff8e'; g.fillRect(r.x + 12 + i * 13.6, r.y + 164, 8, 6); }
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(r.x + 82, r.y + 184, 34, 22); g.fillStyle = '#ffb02e'; g.fillRect(r.x + 88, r.y + 190, 12, 4);
    g.fillStyle = 'rgba(0,0,0,0.82)'; rrect(g, r.x + 20, r.y + 218, 88, 26, 4); g.fill();
    SIGN.vend.push(entry(r, body === '#0b0e14' ? '#7fe9ff' : '#eaf4ff', 1.1));
  });
  // arcade screens
  for (let k = 0; k < 8; k++) {
    const r = alloc(64, 64), R = mulberry32(700 + k), hue = (k * 47 + 180) % 360; g.fillStyle = `hsl(${hue},70%,7%)`; g.fillRect(r.x, r.y, 64, 64);
    if (k % 4 === 0) { for (let i = 0; i < 40; i++) { g.fillStyle = `hsl(${hue + R() * 60},90%,${50 + R() * 40}%)`; g.fillRect(r.x + R() * 62, r.y + R() * 62, 2, 2); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r.x + 32, r.y + 46); g.lineTo(r.x + 26, r.y + 58); g.lineTo(r.x + 38, r.y + 58); g.fill(); }
    else if (k % 4 === 1) { g.strokeStyle = `hsl(${hue},95%,60%)`; g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(r.x + 32, r.y + 18); g.lineTo(r.x - 20 + i * 17, r.y + 64); g.stroke(); } for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(r.x, r.y + 24 + j * j * 2.4); g.lineTo(r.x + 64, r.y + 24 + j * j * 2.4); g.stroke(); } g.fillStyle = '#ffe84a'; g.beginPath(); g.arc(r.x + 32, r.y + 14, 8, 0, TAU); g.fill(); }
    else if (k % 4 === 2) { for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (R() < 0.45) { g.fillStyle = `hsl(${(hue + ((i * 3 + j) % 4) * 70) % 360},85%,58%)`; g.fillRect(r.x + 5 + i * 6, r.y + 5 + j * 6, 5, 5); } }
    else { g.fillStyle = `hsl(${hue},95%,62%)`; drawText(g, 'INSERT COIN', r.x, r.y + 8, 64, 20, { font: LAT, weight: 700, pad: 2, vertical: false }); g.fillStyle = '#fff'; for (let j = 0; j < 4; j++) g.fillRect(r.x + 10, r.y + 34 + j * 7, 20 + R() * 24, 3); }
    SIGN.arcade.push(entry(r, `hsl(${hue},90%,60%)`));
  }
  // plain colours for tubes, lamps and signals; a strip of lit windows for the train
  for (const [k, col] of Object.entries({ white: '#f2f6ff', warm: '#ffd9a0', pink: K.pink, cyan: K.cyan, red: K.red, green: K.grn, amber: K.amb, violet: K.vio, sodium: '#ff9a3c', off: '#101014' })) {
    const r = alloc(24, 24); g.fillStyle = col; g.fillRect(r.x - 3, r.y - 3, 30, 30); const e = entry({ x: r.x + 8, y: r.y + 8, w: 8, h: 8 }, col); SIGN.solid[k] = e;
  }
  { const r = alloc(256, 48); g.fillStyle = '#d9dde4'; g.fillRect(r.x, r.y, 256, 48); g.fillStyle = '#2b55e0'; g.fillRect(r.x, r.y + 38, 256, 5);
    for (let i = 0; i < 8; i++) { g.fillStyle = '#ffeec4'; g.fillRect(r.x + 5 + i * 32, r.y + 8, 22, 22); g.fillStyle = 'rgba(20,20,30,0.75)'; g.beginPath(); g.arc(r.x + 12 + i * 32 + (i * 7) % 9, r.y + 26, 5, PI, 0); g.fill(); }
    SIGN.train = entry(r, '#ffeec4'); }

  // --- the darker city: official warnings, and things that are projected rather than built --------------
  [B('酸性雨警報', 'ACID RAIN WARNING', '#141414', K.yel), B('監視カメラ作動中', 'YOU ARE ON CAMERA', K.wht, '#a3120e'), N('義体整備 24H', 'AUGMENT SERVICE 24H', K.cyan),
    B('無人機 発着場', 'DRONE DROP ZONE', '#141414', K.org), N('電脳接続 個室', 'JACK-IN BOOTHS', K.vio), B('浄水 1L ¥120', 'CLEAN WATER ¥120/L', K.wht, '#1b3a8a')].forEach((s) => sign(SIGN.warn, 384, 96, Object.assign(s, { co: 1 })));
  for (const [k, col] of Object.entries({ blue: K.blue, orange: K.org, fire: '#ff8a2a' })) { const r = alloc(24, 24); g.fillStyle = col; g.fillRect(r.x - 3, r.y - 3, 30, 30); SIGN.solid[k] = entry({ x: r.x + 8, y: r.y + 8, w: 8, h: 8 }, col); }
  // Hologram art is drawn in light on pure black, so that added to the scene only the light shows.
  const holo = (key, w, h, col, paint) => { const r = alloc(w, h); g.save(); g.beginPath(); g.rect(r.x, r.y, w, h); g.clip(); g.translate(r.x, r.y); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = col; g.lineCap = g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = 5; paint(w, h); g.restore(); const e = entry(r, col); e.gain = 1.5; SIGN.holo[key] = e; };
  const seg = (...pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  holo('walk', 128, 128, K.grn, () => { g.lineWidth = 9; g.beginPath(); g.arc(70, 24, 11, 0, TAU); g.fill(); seg(66, 44, 58, 78); seg(58, 78, 76, 96, 72, 118); seg(58, 78, 46, 98, 30, 112); seg(64, 50, 84, 62, 96, 56); seg(64, 50, 46, 60, 40, 76); });
  holo('wait', 128, 128, K.red, () => { g.lineWidth = 9; g.beginPath(); g.arc(64, 22, 11, 0, TAU); g.fill(); seg(64, 42, 64, 82); seg(58, 82, 56, 118); seg(70, 82, 72, 118); seg(46, 48, 44, 78); seg(82, 48, 84, 78); });
  holo('hazard', 192, 192, K.amb, () => { g.lineWidth = 8; g.beginPath(); g.moveTo(96, 16); g.lineTo(180, 168); g.lineTo(12, 168); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(96, 62); g.bezierCurveTo(122, 100, 124, 134, 96, 140); g.bezierCurveTo(68, 134, 70, 100, 96, 62); g.fill(); });
  holo('rain', 192, 256, K.cyan, (w, h) => { g.lineWidth = 3; drawText(g, HAS_JP ? '雨' : 'RAIN', 8, 14, w - 16, h - 28, { font: HAS_JP ? JPM : LAT, weight: 900, pad: 6, vertical: !HAS_JP, stroke: true, fill: false });
    g.lineWidth = 2; for (const [x, y, sx, sy] of [[6, 6, 1, 1], [w - 6, 6, -1, 1], [6, h - 6, 1, -1], [w - 6, h - 6, -1, -1]]) seg(x + 22 * sx, y, x, y, x, y + 22 * sy); });
  holo('mon', 192, 192, '#ffd27a', () => { g.lineWidth = 3; g.beginPath(); g.arc(96, 96, 88, 0, TAU); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(96, 96, 76, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; seg(96 + Math.cos(a) * 76, 96 + Math.sin(a) * 76, 96 + Math.cos(a) * (i % 2 ? 82 : 86), 96 + Math.sin(a) * (i % 2 ? 82 : 86)); }
    g.beginPath(); g.arc(96, 98, 46, PI, 0); g.closePath(); g.fill(); g.lineWidth = 5; seg(96, 98, 96, 136); g.beginPath(); g.arc(88, 136, 8, 0, PI); g.stroke(); });        // the street's own emblem: an umbrella
  holo('coin', 128, 128, K.pink, () => { g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(64, 64, 40, 0, TAU); g.stroke(); drawText(g, '¥', 30, 28, 68, 72, { font: LAT, weight: 800, pad: 2, vertical: false }); });
  holo('arrow', 128, 128, K.teal, () => { g.lineWidth = 9; for (let k = 0; k < 3; k++) seg(34, 18 + k * 34, 64, 44 + k * 34, 94, 18 + k * 34); });
  holo('menu', 192, 256, '#ffd9a0', (w, h) => { g.lineWidth = 2; rrect(g, 5, 5, w - 10, h - 10, 10); g.stroke(); g.fillRect(14, 44, w - 28, 2);
    drawText(g, HAS_JP ? 'お品書き' : 'TONIGHT', 14, 10, w - 28, 32, { font: HAS_JP ? JPM : LAT, weight: 800, pad: 2, vertical: false });
    (HAS_JP ? [['らーめん', '980'], ['餃子', '520'], ['替玉', '180'], ['麦酒', '650']] : [['RAMEN', '980'], ['GYOZA', '520'], ['EXTRA', '180'], ['BEER', '650']]).forEach(([n, pr], i) => {
      drawText(g, n, 14, 58 + i * 46, 104, 36, { font: HAS_JP ? JP : LAT, weight: 800, pad: 2, vertical: false }); drawText(g, '¥' + pr, 122, 58 + i * 46, 58, 36, { font: LAT, weight: 700, pad: 4, vertical: false }); }); });
  [['colAcid', K.amb, '酸性雨警報', 'ACID RAIN'], ['colDrone', K.cyan, '頭上注意無人機', 'DRONES ABOVE'], ['colSale', K.pink, '義体割引今夜限り', 'AUGMENT SALE']].forEach(([key, col, jp, lat]) =>
    holo(key, 96, 384, col, (w, h) => { g.fillRect(8, 6, w - 16, 3); g.fillRect(8, h - 9, w - 16, 3); drawText(g, HAS_JP ? jp : lat, 6, 16, w - 12, h - 32, { font: HAS_JP ? JPC : LAT, weight: 900, pad: 4, vertical: true }); }));
  holo('palazzo', 256, 64, '#ffd9a0', (w, h) => { g.lineWidth = 3; g.beginPath(); g.moveTo(10, h - 8); g.lineTo(10, 28); g.arc(26, 28, 16, PI, 0); g.lineTo(42, h - 8); g.stroke(); g.fillRect(4, h - 9, 44, 3);       // an arch, and the name of the place through it
    if (HAS_JP) drawText(g, '宮殿', 54, 8, 62, h - 16, { font: JPM, weight: 800, pad: 2, vertical: false });
    drawText(g, 'PALAZZO', HAS_JP ? 120 : 56, 10, w - (HAS_JP ? 128 : 64), h - 20, { font: LAT, weight: 800, pad: 2, vertical: false }); });
  holo('hainmoor', 256, 64, '#cfe4e4', (w, h) => { g.fillRect(8, 20, 8, h - 28); g.fillRect(36, 20, 8, h - 28); g.fillRect(4, 10, 44, 8); g.fillRect(2, h - 9, 48, 3);       // two stones and a lintel, and the name of the place through them
    if (HAS_JP) drawText(g, '荒野', 54, 8, 62, h - 16, { font: JPM, weight: 800, pad: 2, vertical: false });
    drawText(g, 'HAINMOOR', HAS_JP ? 120 : 56, 10, w - (HAS_JP ? 128 : 64), h - 20, { font: LAT, weight: 800, pad: 2, vertical: false }); });
  holo('interstice', 256, 64, '#f2e8cc', (w, h) => { g.lineWidth = 3; g.beginPath(); g.moveTo(6, 46); for (const [x, y] of [[16, 46], [16, 36], [26, 36], [26, 26], [36, 26], [36, 16], [46, 16], [46, h - 9]]) g.lineTo(x, y); g.stroke(); g.fillRect(4, h - 9, 44, 3);       // a flight of stairs, for the tower of stairs and doors, and the name
    if (HAS_JP) drawText(g, '狭間', 54, 8, 62, h - 16, { font: JPM, weight: 800, pad: 2, vertical: false });
    drawText(g, 'INTERSTICE', HAS_JP ? 120 : 56, 10, w - (HAS_JP ? 128 : 64), h - 20, { font: LAT, weight: 800, pad: 2, vertical: false }); });

  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q.anisotropy; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  T.signs = t;

  // One long line of public announcements for the scrolling LED boards. It wraps, so its two ends meet. A trial, 2 January
  // 2027 (Giles: "the acid rain ph warning in Japanese, the English, then the next one in the same order"): where the device can
  // draw Japanese each announcement is said in Japanese and then in English; where it cannot, the line is in English and said
  // twice over, which looks as it always did. The picture is twice the width it was and holds twice the line (TICKER_FRAG).
  T.ticker = canvasTex(4096, 64, (g2) => {
    g2.fillStyle = '#000'; g2.fillRect(0, 0, 4096, 64); g2.fillStyle = '#fff'; g2.textBaseline = 'middle'; g2.textAlign = 'left';
    const SAID = [['酸性雨警報 pH3.2', 'ACID RAIN WARNING pH 3.2'], ['傘を忘れずに', 'CARRY AN UMBRELLA'], ['夜間外出制限 02:00–05:00', 'CURFEW 02:00–05:00'], ['無人機飛行中 頭上注意', 'DRONES OVERHEAD'],
      ['水 ¥1,160 ▲', 'WATER ¥1,160 ▲'], ['電力 ¥38/kWh ▼', 'POWER ¥38/kWh ▼'], ['米 ¥4,820 ▲', 'RICE ¥4,820 ▲'], ['錦鯉電網 接続良好', 'KOI GRID: SIGNAL GOOD']];
    const parts = (HAS_JP ? SAID.flat() : SAID.concat(SAID).map((pair) => pair[1])).map((text, i) => ({ text: text + ' ◆ ', font: `900 46px ${HAS_JP && i % 2 === 0 ? JPC : LAT}` }));
    let whole = 0; for (const part of parts) { g2.font = part.font; part.w = g2.measureText(part.text).width; whole += part.w; }
    g2.save(); g2.scale(4096 / whole, 1);
    let x = 0; for (const part of parts) { g2.font = part.font; g2.fillText(part.text, x, 34); x += part.w; }
    g2.restore();
  }, { raw: true });
  T.ticker.generateMipmaps = false; T.ticker.minFilter = THREE.LinearFilter; T.ticker.anisotropy = 1;
}
