(function(){
  "use strict";

  var LOOP = 20;
  var LEVELS = [0, .26, .52, .78, 1];
  // Sheet rects as fractions of width/height: [x, y, w, h]
  var SRC = {
    LA: [0,   .06, .47, .40],  // left pointing  (pose A)
    RA: [.53, .06, .47, .40],  // right pointing (pose A)
    LB: [0,   .55, .47, .40],  // left open      (pose B)
    RB: [.53, .55, .47, .40]   // right open     (pose B)
  };

  var hero = document.getElementById('hero');
  var canvas = document.getElementById('dots');
  var ctx = canvas.getContext('2d');

  var fA = document.createElement('canvas');
  var fB = document.createElement('canvas');
  var ctxA = fA.getContext('2d', { willReadFrequently: true });
  var ctxB = fB.getContext('2d', { willReadFrequently: true });

  var ASPECT = (.40 * 1520) / (.47 * 2688);   // tile height / tile width
  var tiles = null;              // {LA, RA, LB, RB} pre-downscaled canvases
  var W = 0, H = 0, cols = 0, rows = 0;
  var step = 0, rowStep = 0, R = 0;
  // portrait hand band: the free space between the copy block and the
  // sector line. The reserve below keeps the band's lower edge where
  // it sat when the company-logo strip was still under that line, so
  // removing that strip does not move or resize the hands.
  var copyEl = document.querySelector('.copy');
  var sectorsEl = document.querySelector('.sectors');
  var bandTop = 0, bandBottom = 0, bandAt = 0;
  function measureBand(){
    if (!copyEl || !sectorsEl) return;
    var hr = hero.getBoundingClientRect();
    bandTop = copyEl.getBoundingClientRect().bottom - hr.top + 24;
    bandBottom = sectorsEl.getBoundingClientRect().bottom - hr.top - (W <= 760 ? 82 : 90);
    bandAt = performance.now();
  }
  var seeds = null;              // per-cell dissolve seed
  var paused = false;
  var px = 0, py = 0, spx = 0, spy = 0;   // pointer parallax (smoothed)
  window.__setHeroPaused = function(v){ paused = !!v; };
  hero.addEventListener('pointermove', function(e){
    px = (e.clientX / Math.max(1, W)) * 2 - 1;
    py = (e.clientY / Math.max(1, H)) * 2 - 1;
  });
  hero.addEventListener('pointerleave', function(){ px = 0; py = 0; });

  function hash(a, b){
    var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }
  function smooth(a, b, x){
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function mixAt(t, on, off, dur){
    return smooth(on, on + dur, t) * (1 - smooth(off, off + dur, t));
  }

  /* ---------- load sheet, slice into tiles ---------- */
  var img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = function(){
    tiles = {};
    for (var key in SRC){
      var r = SRC[key];
      var sw = r[2] * img.naturalWidth, sh = r[3] * img.naturalHeight;
      var tw = 420, th = Math.round(tw * sh / sw);
      var c = document.createElement('canvas');
      c.width = tw; c.height = th;
      var g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.fillStyle = '#fff';
      g.fillRect(0, 0, tw, th);
      g.drawImage(img, r[0] * img.naturalWidth, r[1] * img.naturalHeight, sw, sh, 0, 0, tw, th);
      tiles[key] = c;
    }
    resize();
    start();
  };
  img.src = 'assets/hands-sheet.webp';

  /* ---------- grid ---------- */
  function resize(){
    W = hero.clientWidth; H = hero.clientHeight;
    var DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var portrait = H > W;
    if (portrait){
      // denser, less stretched grid: a hand gets ~29 scanlines, not ~12.
      // Row spacing and dot radius keep the ink density close to the
      // desktop ratio (scaled down), so the hands read medium, not bold:
      // desktop covers pi*.46^2/2.05 of each cell, portrait pi*.44^2/1.62.
      step = clamp(W / 115, 3.2, 5.4);
      rowStep = step * 1.62;
    } else {
      step = Math.max(5, W / 205);
      rowStep = step * 2.05;
    }
    cols = Math.ceil(W / step);
    rows = Math.ceil(H / rowStep);
    R = step * (portrait ? .44 : .46);
    measureBand();

    fA.width = cols; fA.height = rows;
    fB.width = cols; fB.height = rows;

    seeds = new Float32Array(cols * rows);
    for (var j = 0; j < rows; j++){
      var rowBias = .45 * hash(j * 3.1, 7.7);
      for (var i = 0; i < cols; i++){
        seeds[j * cols + i] = .55 * hash(i, j) + rowBias;
      }
    }
    if (tiles && reducedMotion) render(0);
  }
  window.addEventListener('resize', resize);

  /* ---------- one hand into a field ---------- */
  // xBase is set only in portrait, where each hand is anchored by its
  // fingertip instead of by the screen edge; motion is gentler there so
  // the fingertips approach the centre without ever touching.
  function drawHand(g, tile, left, a, hw, hh, cy, xBase){
    var ph = left ? 0 : Math.PI;
    var portrait = xBase !== null && xBase !== undefined;
    var reach = (.035 * Math.sin(a + ph) + .012 * Math.sin(2 * a + 1.3 + ph)) * W * (portrait ? .45 : 1);
    var scale = 1 + (portrait ? .035 : .07) * Math.sin(a + .9 + ph);
    var rot = (left ? 1 : -1) * (portrait ? .03 : .045) * Math.sin(a + 2.1 + ph);
    var x = (portrait
      ? (xBase + (left ? reach : -reach))
      : (left ? (reach - W * .045) : (W - hw + W * .045 - reach))) + spx * W * .014;
    var pivotX = left ? 0 : W;

    g.setTransform(cols / W, 0, 0, rows / H, 0, 0);
    g.translate(pivotX, cy);
    g.rotate(rot);
    g.scale(scale, scale);
    g.translate(-pivotX, -cy);
    g.drawImage(tile, x, cy - hh / 2, hw, hh);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ---------- frame ---------- */
  function render(tRaw){
    if (!tiles || !cols) return;
    var t = ((tRaw % LOOP) + LOOP) % LOOP;
    var a = 2 * Math.PI * t / LOOP;
    var portrait = H > W;

    spx += (px - spx) * .045;
    spy += (py - spy) * .045;

    if (performance.now() - bandAt > 600) measureBand();
    var hw, hh, cyL, cyR, xL = null, xR = null;
    if (portrait){
      // Big hands with both index fingertips on one horizontal axis:
      // forearms enter from the edges, fingertips stop just short of
      // the centre line, and the pair sits in the measured gap
      // between the CTA and the sector pills.
      var bandH = Math.max(150, bandBottom - bandTop);
      var bandCentre = (bandTop + bandBottom) / 2 + spy * H * .01;
      hh = Math.min(W * .86 * ASPECT, bandH / 1.44);
      hw = hh / ASPECT;
      cyL = bandCentre - hh * .22;
      // The right tile's fingertip sits higher within its tile
      // (51.7% of tile height vs 57.3% on the left), and the roll
      // lifts it further at rest, so its centre rests lower to
      // align the fingertips — then raised 5px so the right index
      // fingertip sits ~5 CSS px above the left one.
      cyR = cyL + hh * .117 - 5;
      // anchor by fingertip: LA tip sits at 91.2% of its tile, RA at 3.5%
      xL = W * .465 - hw * .912;
      xR = W * .535 - hw * .035;
    } else {
      hw = W * .53;
      hh = hw * ASPECT;
      // fingertips sit just below the CTA row, clear of the
      // headline/intro copy above so the dots don't glitch into it
      cyL = cyR = H * .54 + 30 + spy * H * .016;
    }

    // fields: pose A and pose B
    ctxA.setTransform(1, 0, 0, 1, 0, 0);
    ctxB.setTransform(1, 0, 0, 1, 0, 0);
    ctxA.fillStyle = '#fff'; ctxA.fillRect(0, 0, cols, rows);
    ctxB.fillStyle = '#fff'; ctxB.fillRect(0, 0, cols, rows);
    ctxA.imageSmoothingEnabled = true;
    ctxB.imageSmoothingEnabled = true;
    drawHand(ctxA, tiles.LA, true,  a, hw, hh, cyL, xL);
    drawHand(ctxA, tiles.RA, false, a, hw, hh, cyR, xR);
    drawHand(ctxB, tiles.LB, true,  a, hw, hh, cyL, xL);
    drawHand(ctxB, tiles.RB, false, a, hw, hh, cyR, xR);

    var dataA = ctxA.getImageData(0, 0, cols, rows).data;
    var dataB = ctxB.getImageData(0, 0, cols, rows).data;

    var mL = mixAt(t, 6.2, 14.6, 1.6);
    var mR = mixAt(t, 2.4, 10.4, 1.6);
    var tick = Math.floor(t * 7);

    var quietW = .2;
    var quietY = .385;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = document.documentElement.getAttribute('data-theme') === 'dark' ? '#E9E3D6' : '#0d0d0d';
    ctx.beginPath();

    for (var j = 0; j < rows; j++){
      // row glitch: a few rows jump sideways for a beat
      var shift = 0;
      if (hash(j, tick) > .965){
        shift = Math.round((hash(tick, j) - .5) * 8);
      }
      var yCentre = (j + .5) * rowStep;
      var ey = (yCentre / H - quietY) / .085;

      for (var i = 0; i < cols; i++){
        var idx = j * cols + i;
        var seed = seeds[idx];
        var m = (i < cols / 2) ? mL : mR;

        var si = clamp(i - shift, 0, cols - 1);
        var p = (j * cols + si) * 4;
        var lum = (seed < m ? dataB[p] : dataA[p]) / 255;

        // portrait reads the source only a touch stronger than desktop
        // so the hand's shape survives at phone size without the dots
        // swelling to full weight everywhere
        var v = portrait
          ? clamp((1 - lum - .15) / .42, 0, 1)
          : clamp((1 - lum - .16) / .42, 0, 1);
        if (v <= 0) continue;

        // dissolve front flicker
        if (m > .001 && m < .999){
          var d = Math.abs(seed - m);
          if (d < .12){
            v *= d / .12;
            if (hash(i + tick, j) <= .4) v *= .3;
          }
        }

        // shimmer
        v *= .86 + .14 * Math.sin(t * 3.2 + seed * 40);

        // centre fade: fingertips dissolve before they touch.
        // In portrait the geometry already keeps them apart, so the
        // fade shrinks to a whisper and the fingers stay visible.
        var cx = Math.abs((i + .5) / cols - .5);
        v *= portrait ? smooth(.01, .04, cx) : smooth(.035, .11, cx);

        // copy quiet zone (landscape only: the portrait band is
        // measured to sit below the copy, so nothing crosses it)
        if (!portrait){
          var ex = cx / quietW;
          v *= smooth(.85, 1.25, Math.hypot(ex, ey));
        }

        // quantise to five LED sizes
        var level = 0;
        for (var k = LEVELS.length - 1; k >= 1; k--){
          if (v >= LEVELS[k] - .13){ level = LEVELS[k]; break; }
        }
        if (!level) continue;

        var radius = (level === LEVELS[1]) ? R * .38 : R * level;
        var x = (i + .5) * step;
        ctx.moveTo(x + radius, yCentre);
        ctx.arc(x, yCentre, radius, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }
  window.__render = render;

  /* ---------- loop ---------- */
  var motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reducedMotion = motionMq.matches;
  var started = false, looping = false, t0 = 0;
  function frame(now){
    if (reducedMotion){ looping = false; render(0); return; }
    if (!paused) render((now - t0) / 1000);
    requestAnimationFrame(frame);
  }
  function startLoop(){
    if (looping) return;
    looping = true;
    t0 = performance.now();
    requestAnimationFrame(frame);
  }
  function start(){
    if (started) return;
    started = true;
    if (reducedMotion){ render(0); return; } // one static frame, no loop
    startLoop();
  }
  if (motionMq.addEventListener){
    motionMq.addEventListener('change', function(e){
      reducedMotion = e.matches;
      if (!started) return;
      if (reducedMotion) render(0); else startLoop();
    });
  }

  resize();
  // a static (reduced-motion) frame recolours on toggle; the
  // animated loop picks the new ink up on its next frame anyway
  document.addEventListener('themechange', function(){ if (reducedMotion) render(0); });
})();

