/* ---------- Work header: dot-matrix globe over the presenting hand ----------
   The hand is the earlier open palm-up presenting hand — the
   bottom-right tile of the sheet, forearm entering from the
   right, palm cupped under the globe. One shared dot system for hand and
   globe — same pitch, same scanline row spacing, same maximum
   dot radius — but a finer, lighter value than the home hands:
   maximum dot radius .34 of pitch (home: .45) in softened ink,
   so neither element reads heavy.
   The globe carries real land masses (Natural Earth 110m,
   public domain, baked in below as a 240x120 land mask) in
   the original round dots: land dots are larger and darker,
   ocean dots are tiny and faint, and the dots near the limb
   stay subtle — a dotted edge at low opacity, never a clear
   outline. The back hemisphere is not drawn.
   The globe keeps its original moderate size, centred above
   the fingertips with a clear gap, so the whole hand stays
   visible below it and the limb is never cropped.
   Motion is a richer float, still gentle: globe and hand bob
   slowly in counter-phase — as the globe rises the hand
   settles, and vice versa — eased so each turn dwells softly
   at its extremes, with a slower secondary drift carrying
   them sideways in opposite directions. The hand also rolls
   a degree or so around its forearm (in step with the globe,
   so the fingertips only lift while the globe is rising) and
   both breathe together — a whisper of scale on the hand,
   the same breath on the globe's radius and axis. Like the
   Home hands, the dots shimmer and an occasional scanline
   row glitches sideways for a beat; the pose itself never
   morphs. Float amplitudes are unchanged. Runs only while
   Work is open;
   one static, separated frame under reduced motion. */
(function(){
  "use strict";
  var sheet = document.getElementById('sheet-work');
  var canvas = document.getElementById('workGlobe');
  if (!sheet || !canvas) return;
  var ctx = canvas.getContext('2d');
  var motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  var LEVELS = [0.26, 0.52, 0.78, 1];   // the home hands' LED sizes
  var TILT = -0.32;          // axis tilt, radians
  var SPEED = 0.14;          // globe spin, rad/s (~45s/turn)
  var GLOBE_SCALE = 1;       // original moderate globe size
  var GLOBE_SCALE_PHONE = 1; // same on mobile: never huge or cropped
  function padX(phone){ return 0; }
  function padY(phone){ return 0; }
  var CYCLE = 8.2;           // gentle float cycle, seconds
  // shared lighter ink, hand + globe — warm off-white on dark
  function ink(){ return document.documentElement.getAttribute('data-theme') === 'dark' ? 'rgba(233,227,214,0.92)' : 'rgba(36,36,36,0.90)'; }
  function inkSolid(){ return document.documentElement.getAttribute('data-theme') === 'dark' ? 'rgb(233,227,214)' : 'rgb(36,36,36)'; }
  var width = 0, height = 0, angle = 0.26, floatT = 0, raf = 0, last = 0;  // opens on the Atlantic: Americas left, Africa right

  function clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }
  // soften a sine bob: slower, dwelling turns at the extremes,
  // a touch brisker through the middle — no mechanical reversal
  function easeFloat(s){ return s * (1.5 - 0.5 * s * s); }
  // same deterministic hash the Home hands use for row glitch
  function hash(a, b){
    var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function levelFor(v){
    for (var k = LEVELS.length - 1; k >= 0; k--){
      if (v >= LEVELS[k] - 0.13) return LEVELS[k];
    }
    return 0;
  }
  // the shared dot value: pitch, row spacing and max radius.
  // Sized to the canvas so the grid counts (and the hand's shape)
  // hold from phone to desktop; on phones the pitch lands on the
  // home portrait hands' pitch at the same viewport.
  function dotSystem(phone, unit){
    var pitch = phone ? clamp(unit * 0.0207, 3.1, 4.6)
                      : clamp(unit * 0.0161, 4.0, 4.6);
    return {
      pitch: pitch,
      row: pitch * (phone ? 1.3 : 1.38),
      radius: pitch * 0.34
    };
  }

  /* ----- land mask: Natural Earth 110m land, rasterised to a
     240x120 equirectangular bitmask (1.5-degree cells, row-major
     from lat +90, LSB first), base64. Antarctica is treated as
     ocean: at this size it only reads as a noisy arc. ----- */
  var LAND_W = 240, LAND_H = 120;
  var landBits = (function(){
    var raw = atob(
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID+fwD//wcAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAP////////8AAAAAAAAAAMAAAAAAAAAAAAAAAAAAgP///////z8AwP8H4AcAAPAHAAAAAAAAAAAAAABw' +
    '/v///////w8AgP8AAAAAAMB/AAAAAAAAAAAAAID34Pcf/////w8AAP4BAAAwAAD8BwAAAAAAAAAAAMD/+/8H/v///wcAAAAA' +
    'AOA/APz/HwD4HwAAAAAAAPB34/8PAP7//w8AAAAAAHgA4P///xzwDQAAAAAAAPD///8/APj//wcAAAAAADzA/////3/wDwAA' +
    'A+AXAPD/5/f/B/z//wMAAAAHAHzw/////////wOAAPj/7///////D/j//wMAAPD/AQD////////////+A//////////zH/D/' +
    'PwAAAP7/9///////////////P//////////zf/D/A2sAAP7////////////////////////////5P+D/gH8AAH//////////' +
    '////////8Pz////////3H+AfAH8A4P//////////////////QP7//////w//H8APAAAA+M//////////////////AP//////' +
    '/wPwE4APAAAA+N////////////////0HAP8//f///wP4PwAAAAAw+I///////////////3wCAOAH8P///w/wfwAAAABw8Mf/' +
    '//////////8fAB8AAPADgP///3/w/wAAAAB44Mf///////////8PgB8AABwAgP///////wMAAAD84P//////////////gB8A' +
    'AAAAgP/////7/wcAAAD++///////////////gAcAAAAAAP3//////w8AAAD+////////////////AAMAAAAAAPz//////w4A' +
    'AADw////////////////AAAAAAAAAPD/////fx8AAADw////////////////AQAAAAAAAOD/////vx8AAADg//////H/////' +
    '///fAAAAAAAAAOD//////wEAAACA////f/D////////fAAAAAAAAAOD/////PwAAAACc///Pfvj////////HAQAAAAAAAPD/' +
    '////AwAAAAD+//vHfPD////////jAwAAAAAAAOD/////AwAAAAD+Z////+D//////3/gAAAAAAAAAOD///9/AAAAAAD+Yf7/' +
    '//D//////39gAAAAAAAAAOD///9/AAAAAAD+Ie////D//////zkwAAAAAAAAAMD///8/AAAAAAD8/8b8//H//////3M4AAAA' +
    'AAAAAID///8/AAAAAAD4/4Dj//////////A/AAAAAAAAAID///8PAAAAAAD8/wCA/////////9EHAAAAAAAAAAD+//8HAAAA' +
    'AAD+/+fT/////////8MBAAAAAAAAAAD8//8DAAAAAAD+/////////////8MAAAAAAAAAAAD8/58HAAAAAAD/////////////' +
    '/wMAAAAAAAAAAAD4/wAXAAAAAID///////3//////wMAAAAAAAAAAADw/wAeAAAAAMD///9//////////wAAAAAAAAAAAADg' +
    'fwAeAAAAAOD//////7///////wMAAAAAAAAAAADAf4AfAAAAAOD//////v/w////fwEAAAAAAOAAAAAA/vA/AAAAAPD/////' +
    '/f/A////HwEAAAAAAIABAAAA/nj4AwAAAPD//////X/A/+f/BwAAAAAAAAABAAAA/D/4HwAAAOD/////+38A/8F/AwMAAAAA' +
    'AAAAAAAA+D8wGQAAAPD/////+z8A/4D/AAMAAAAAAAAAAAAAwP8BAAAAAPD/////9wcAfsD/gQMAAAAAAAAAAAAAAPwBAAAA' +
    'APD//////wMAPgD+AQcAAAAAAAAAAAAAAPABAwAAAPD//////wYAPgD+AQ8AAAAAAAAAAAAAAMDh7wAAAOD//////wcAPAD2' +
    'gQ4AAAAAAAAAAAAAAMDv/wAAAMD//////wMAPADmwB4AAAAAAAAAAAAAAAD//wEAAID//////wMAeABGQB4AAAAAAAAAAAAA' +
    'AAD0/wsAAID//////wEAYAAcYB4AAAAAAAAAAAAAAADw/z8AAAD++f///wEAIIAd8AgAAAAAAAAAAAAAAADw/z8AAAAE+P//' +
    '/wAAAAAf+AAAAAAAAAAAAAAAAAD4/38AAAAAwP///wAAAAA+figAAAAAAAAAAAAAAAD8/38AAAAAwP//PwAAAAA+/z8AAAAA' +
    'AAAAAAAAAAD8//8BAAAA4P//HwAAAAA8/6cDAAAAAAAAAAAAAAD8//8/AAAAwP//DwAAAAB4vuN/MAAAAAAAAAAAAAD+//9/' +
    'AAAAgP//BwAAAABwvPv/cQAAAAAAAAAAAAD+////AQAAgP//BwAAAADggAf+vwAAAAAAAAAAAAD+////AQAAAP//BwAAAADA' +
    'DwDynwMAAAAAAAAAAAD4////AQAAAP//BwAAAAAA/xv4Bw4AAAAAAAAAAAD4////AQAAAP//BwAAAAAA4A3AHBwAAAAAAAAA' +
    'AADw////AAAAAP7/BwAAAAAAAIDHEBgAAAAAAAAAAADw//9/AAAAAP//DwMAAAAAAMDPAAAAAAAAAAAAAADg//9/AAAAAP//' +
    'jwMAAAAAAPjHAYAAAQAAAAAAAADg//9/AAAAgP//5wMAAAAAAPzPAYCAAQAAAAAAAAAA//8/AAAAgP//5wMAAAAAAP7/A4DA' +
    'AAAAAAAAAAAA/v8/AAAAgP//4QEAAAAAAP//BwDAAAAAAAAAAAAA/v8/AAAAAP//4AEAAAAA4P//D2AAAAAAAAAAAAAA/v8f' +
    'AAAAAP7/8AAAAAAA+P//H+AAAAAAAAAAAAAA/v8fAAAAAP7/8AAAAAAA+P//HwAAAAAAAAAAAAAA/v8DAAAAAP7/4AAAAAAA' +
    '+P//PwAAAAAAAAAAAAAA//8AAAAAAP4/QAAAAAAA+P//fwAAAAAAAAAAAAAA//8AAAAAAPw/AAAAAAAA8P//fwAAAAAAAAAA' +
    'AAAA//8AAAAAAPw/AAAAAAAA8P//fwAAAAAAAAAAAAAA/38AAAAAAPgfAAAAAAAA8P//fwAAAAAAAAAAAAAA/z8AAAAAAPgP' +
    'AAAAAAAA4H//PwAAAAAAAAAAAAAA/x8AAAAAAPAHAAAAAAAA8Af+PwAIAAAAAAAAAACA/w8AAAAAACAAAAAAAAAA4AD8HwAY' +
    'AAAAAAAAAADA/wcAAAAAAAAAAAAAAAAAAADgHwA4AAAAAAAAAADA/wMAAAAAAAAAAAAAAAAAAADgDwDwAAAAAAAAAADAfwAA' +
    'AAAAAAAAAAAAAAAAAAAAAgB4AAAAAAAAAADAfwAAAAAAAAAAAAAAAAAAAAAABwA8AAAAAAAAAADAPwAAAAAAAAAAAAAAAAAA' +
    'AAAABwAOAAAAAAAAAADAHwAAAAAAAAAAAAAAAAAAAAAAAgAPAAAAAAAAAADAHwAAAAAAAAAAAAAAAAAAAAAAAIADAAAAAAAA' +
    'AADgHwAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAADgHwAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAADgBwAAAAAAAAAA' +
    'AABgAAAAAAAAAAAAAAAAAAAAAADghwMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
    'AAAA8AAAAAAAAAAAADgAAAAwCAAEAAAAAAAAAAAAAAAAfAAAAAAAAAAAAP8EwP//////AwAAAAAAAAAAAAAAPgAAAAAAAADA' +
    '+P9/8P///////wAAAAAAAAAAAAAAfwAAAAAAcH////9//////////w8AAAAAAAAA+ADgfwAAAAD///////////////////8H' +
    'AAAAAFgB/P/U/wAAAOD///////////////////8HAAAA+P///P///wAAAPD///////////////////8BAADA////////PwAA' +
    '4P///////////////////z8AAMD/////////AQAB/v///////////////////z8AAPz///////9/AMAP////////////////' +
    '//////8AABDg////////+fkP/v///////////////////w8AAID///////////H//////////////////////z8AQAD+////' +
    '//////////////////////////////8B////////////////////////////////////////////////////////////////' +
    '////////////////////////////////////////////////////////////////////////////////////////////////');
    var bits = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bits[i] = raw.charCodeAt(i);
    return bits;
  })();
  function isLand(latDeg, lonDeg){
    if (latDeg < -63) return false;
    var col = Math.floor((lonDeg + 180) / 360 * LAND_W) % LAND_W;
    if (col < 0) col += LAND_W;
    var row = Math.floor((90 - latDeg) / 180 * LAND_H);
    if (row < 0) row = 0; else if (row >= LAND_H) row = LAND_H - 1;
    var idx = row * LAND_W + col;
    return (landBits[idx >> 3] >> (idx & 7)) & 1;
  }

  /* ----- globe points, rebuilt when the dot system changes ----- */
  var points = [], pointsKey = '';
  function buildPoints(sys, globeRadius){
    var key = sys.pitch.toFixed(2) + '/' + globeRadius.toFixed(1);
    if (key === pointsKey) return;
    pointsKey = key;
    points = [];
    // The original dotted globe: one round-dot grid sampled on
    // parallels and meridians at the shared scanline spacing,
    // land and ocean alike. Land is flagged so it can draw
    // larger and darker; ocean stays tiny and faint, with the
    // limb dots kept subtle (see draw).
    var cell = sys.row;
    var latStep = cell / globeRadius;
    var lonStep = cell / globeRadius;
    var row = 0;
    for (var lat = -Math.PI / 2 + latStep / 2; lat < Math.PI / 2; lat += latStep, row++){
      // thin the meridians toward the poles so they keep the same
      // arc spacing instead of crowding into solid rings
      var n = Math.max(6, Math.round(2 * Math.PI * Math.cos(lat) / lonStep));
      var off = (row % 2) * 0.5;
      for (var i = 0; i < n; i++){
        var lam = (i + off) / n * 2 * Math.PI;
        var lonDeg = lam * 180 / Math.PI;
        if (lonDeg > 180) lonDeg -= 360;
        points.push({
          x: Math.cos(lat) * Math.sin(lam),
          y: Math.sin(lat),
          z: Math.cos(lat) * Math.cos(lam),
          land: isLand(lat * 180 / Math.PI, lonDeg)
        });
      }
    }
  }

  /* ----- the hand: the earlier presenting hand (bottom-right
     tile, open palm up) sampled into the same grid ----- */
  var HAND_SRC = [0.53, 0.55, 0.47, 0.40];  // bottom-right tile, open palm
  var HAND_INK_TOP = 0.083;  // thumb-tip ink starts 8.3% down the tile
  var handImg = null, handDots = null, handKey = '', handAspect = 0.482, handRows = 0;
  var handLoader = new Image();
  handLoader.crossOrigin = 'anonymous';
  handLoader.onload = function(){
    handImg = handLoader;
    handAspect = (HAND_SRC[3] * handImg.naturalHeight) /
                 (HAND_SRC[2] * handImg.naturalWidth);
    handKey = '';
    sampleHand();
    if (!raf) draw();        // static / reduced-motion frame picks it up
  };
  handLoader.src = 'assets/hands-sheet.webp';

  function sampleHand(){
    if (!handImg || !width) return;
    var phone = window.innerWidth <= 760;
    var unit = width / (1 + padX(phone));
    var sys = dotSystem(phone, unit);
    var handW = unit * (phone ? 1.0 : 1.02);
    var cols = Math.round(handW / sys.pitch);
    var rows = Math.max(8, Math.round(handW * handAspect / sys.row));
    var key = cols + 'x' + rows;
    if (key === handKey && handDots) return;
    handKey = key;
    // supersample, then blend each cell's mean and peak ink, so the
    // thumb and fingertips survive the scanline rows the way they
    // do on Home instead of averaging away
    var SS = 3;
    var off = document.createElement('canvas');
    off.width = cols * SS; off.height = rows * SS;
    var g = off.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff';
    g.fillRect(0, 0, cols * SS, rows * SS);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(handImg,
      HAND_SRC[0] * handImg.naturalWidth, HAND_SRC[1] * handImg.naturalHeight,
      HAND_SRC[2] * handImg.naturalWidth, HAND_SRC[3] * handImg.naturalHeight,
      0, 0, cols * SS, rows * SS);
    var data = g.getImageData(0, 0, cols * SS, rows * SS).data;
    handDots = [];
    handRows = rows;
    for (var j = 0; j < rows; j++){
      for (var i = 0; i < cols; i++){
        var sum = 0, peak = 0;
        for (var sj = 0; sj < SS; sj++){
          for (var si = 0; si < SS; si++){
            var lum = data[((j * SS + sj) * cols * SS + i * SS + si) * 4] / 255;
            var ink = clamp((1 - lum - 0.16) / 0.42, 0, 1);
            sum += ink;
            if (ink > peak) peak = ink;
          }
        }
        var level = levelFor(0.5 * (sum / (SS * SS)) + 0.5 * peak);
        if (!level) continue;
        handDots.push({
          x: (i + 0.5) / cols, y: (j + 0.5) / rows,
          r: level === LEVELS[0] ? 0.55 : level,  // floor raised so the forearm reads
          row: j, seed: hash(i, j)
        });
      }
    }
  }

  function resize(){
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sampleHand();
    if (!raf) draw();        // keep a frame up when paused / static
  }

  function draw(){
    if (!width) return;
    // Composition, in canvas-width units (unit; the canvas is
    // 1 unit wide, 1.28 tall on desktop, 1.10 on mobile).
    // The globe sits at its original moderate size, centred
    // above the fingertips with a clear gap; the hand keeps
    // its original size and place, fully visible below it.
    var phone = window.innerWidth <= 760;
    var unit = width / (1 + padX(phone));
    var ox = padX(phone) * unit, oy = padY(phone) * unit;
    var sys = dotSystem(phone, unit);
    var radiusBase = unit * (phone ? 0.335 : 0.405);
    var radius = radiusBase * (phone ? GLOBE_SCALE_PHONE : GLOBE_SCALE);
    var handW = unit * (phone ? 1.0 : 1.02);
    var handH = handW * handAspect;
    buildPoints(sys, radius);

    // the first animation, refined and enriched: gentle
    // counter-phase float — the globe rises as the hand settles
    // and the hand lifts as the globe eases back down (offset a
    // shade off exact opposition so it breathes rather than
    // mirrors), a slower secondary drift carrying them sideways
    // in opposite directions, a slight roll of the hand around
    // its forearm, and one shared breath: the hand scales a
    // whisper while the globe's radius and axis answer in step.
    // The roll is synced to the globe's rise, so the fingertips
    // only lift while the globe is moving away. Float
    // amplitudes are unchanged. Under reduced motion every
    // offset is
    // zero: one clean, static, separated frame.
    var animated = !motionMq.matches;
    var phase = 2 * Math.PI * floatT / CYCLE;
    var drift = 2 * Math.PI * floatT / (CYCLE * 1.7);
    var breathe = animated
      ? Math.sin(2 * Math.PI * floatT / (CYCLE * 0.85) + 1.1) : 0;
    var globeFloat = animated
      ? easeFloat(Math.sin(phase)) * unit * 0.015
        + Math.sin(drift + 0.6) * unit * 0.002 : 0;
    var handFloat = animated
      ? easeFloat(Math.sin(phase + 2.75)) * unit * 0.010
        + Math.sin(drift) * unit * 0.0015 : 0;
    var globeDrift = animated
      ? Math.sin(drift) * unit * 0.006
        + Math.sin(phase * 0.5 + 0.8) * unit * 0.0015 : 0;
    var handDrift = animated
      ? Math.sin(drift + Math.PI) * unit * 0.007
        + Math.sin(phase * 0.5 + 2.4) * unit * 0.0015 : 0;
    var handRoll = animated
      ? -0.021 * easeFloat(Math.sin(phase + 0.35))
        - 0.006 * Math.sin(drift + 1.2) : 0;
    var handScale = 1 + 0.016 * breathe;
    var radiusEff = radius * (1 + 0.006 * breathe);
    var tiltEff = TILT + (animated ? 0.03 * Math.sin(drift + 0.6) : 0);
    var cx = ox + unit * (phone ? 0.39 : 0.445) + globeDrift;
    var cyBase = oy + unit * (phone ? 0.355 : 0.425);
    var cy = cyBase + globeFloat;
    var cosA = Math.cos(angle), sinA = Math.sin(angle);
    var cosT = Math.cos(tiltEff), sinT = Math.sin(tiltEff);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = ink();

    // The original dotted globe: round dots everywhere on the
    // front hemisphere. Land dots take the shared LED sizes,
    // fullest at the centre and shrinking toward the limb;
    // ocean dots are tiny and faint, rising only to about 30%
    // opacity at the limb itself — so the edge reads as subtle
    // dots, never a clear outline. Ocean is bucketed by alpha
    // so each bucket is one fill.
    var i, p, x, z, y, depth, b;
    var oceanBuckets = [[], [], [], [], [], [], [], []];
    ctx.beginPath();
    for (i = 0; i < points.length; i++){
      p = points[i];
      x = p.x * cosA + p.z * sinA;
      z = -p.x * sinA + p.z * cosA;
      y = p.y * cosT - z * sinT;
      depth = p.y * sinT + z * cosT;
      if (depth <= 0.015) continue;
      var px = cx + x * radiusEff, py = cy - y * radiusEff;
      if (p.land){
        var level = levelFor(0.34 + 0.66 * depth);
        var lr = sys.radius * (level === LEVELS[0] ? 0.38 : level);
        ctx.moveTo(px + lr, py);
        ctx.arc(px, py, lr, 0, Math.PI * 2);
      } else {
        var rim = 1 - depth;
        b = Math.min(7, Math.floor(rim * rim * 8));
        oceanBuckets[b].push(px, py,
          sys.radius * (0.24 + 0.14 * rim));
      }
    }
    ctx.fillStyle = ink();
    ctx.fill();
    ctx.fillStyle = inkSolid();
    for (b = 0; b < oceanBuckets.length; b++){
      if (!oceanBuckets[b].length) continue;
      ctx.globalAlpha = 0.08 + 0.22 * (b + 0.5) / oceanBuckets.length;
      ctx.beginPath();
      for (i = 0; i < oceanBuckets[b].length; i += 3){
        var orad = oceanBuckets[b][i + 2];
        ctx.moveTo(oceanBuckets[b][i] + orad, oceanBuckets[b][i + 1]);
        ctx.arc(oceanBuckets[b][i], oceanBuckets[b][i + 1],
          orad, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink();

    // hand below the globe, in its original place: forearm exits the
    // right edge, open palm cupped under the globe, fingertips
    // clear below its underside. The shape is
    // fixed; the whole hand floats, drifts, rolls a degree
    // around the forearm and breathes, while its dots shimmer
    // and an occasional scanline row glitches sideways, both
    // borrowed from the Home hands so it never sits static.
    if (handDots){
      var hx = ox + unit - handW + unit * 0.002 + handDrift;
      // anchored to the original composition, so moving or
      // enlarging the globe never moves the hand
      var hy = oy + unit * (phone ? 0.735 : 0.885)
             - HAND_INK_TOP * handH + handFloat;
      // roll/breathe pivot: inside the forearm at the right edge,
      // so the wrist stays planted and the fingertips travel
      var pivotX = hx + handW, pivotY = hy + handH * 0.48;
      var cosR = Math.cos(handRoll), sinR = Math.sin(handRoll);
      // row glitch, Home-style: a tick every 1/7s, a rare row
      // jumps a pitch sideways; every ~5.6s a brief burst lowers
      // the threshold and slices one scanline pair further over
      var tick = Math.floor(floatT * 7);
      var burstCycle = Math.floor(floatT / 5.6);
      var burstT = floatT - burstCycle * 5.6;
      var burst = (animated && burstT < 0.42)
        ? Math.sin(Math.PI * burstT / 0.42) : 0;
      var glitchAt = 0.984 - 0.045 * burst;
      var sliceRow = handRows
        ? Math.floor(hash(burstCycle, 3.7) * handRows) : -1;
      var sliceDir = hash(burstCycle, 8.3) > 0.5 ? 1 : -1;
      ctx.beginPath();
      for (var n = 0; n < handDots.length; n++){
        var hd = handDots[n];
        var lx = (hx + hd.x * handW - pivotX) * handScale;
        var ly = (hy + hd.y * handH - pivotY) * handScale;
        var px = pivotX + lx * cosR - ly * sinR;
        var py = pivotY + lx * sinR + ly * cosR;
        if (animated){
          if (hash(hd.row * 1.7, tick + burstCycle * 13) > glitchAt){
            px += (hash(tick, hd.row * 2.3) > 0.5 ? 1 : -1)
                * sys.pitch * (burst > 0 && hash(hd.row, tick) > 0.7 ? 1.8 : 0.9);
          }
          if (burst > 0 && (hd.row === sliceRow || hd.row === sliceRow + 1)){
            px += sliceDir * burst * sys.pitch * 1.4;
          }
        }
        // shimmer, as on Home: each dot's value breathes on its
        // own seed, so the surface stays alive between floats
        var shimmer = animated
          ? 0.90 + 0.10 * Math.sin(floatT * 3.2 + hd.seed * 40) : 1;
        var hr = sys.radius * 1.35 * hd.r * shimmer;  // Home-weight dots: hand fully visible
        ctx.moveTo(px + hr, py);
        ctx.arc(px, py, hr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now){
    raf = requestAnimationFrame(frame);
    if (document.hidden){ last = now; return; }
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    angle += SPEED * dt;
    floatT += dt;
    draw();
  }
  function start(){
    if (raf || motionMq.matches) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop(){
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function sync(){
    if (!sheet.classList.contains('open')){ stop(); return; }
    resize();                // size is only measurable once visible
    if (motionMq.matches){ stop(); draw(); }   // one static frame
    else start();
  }

  new MutationObserver(sync).observe(sheet, { attributes: true, attributeFilter: ['class', 'hidden'] });
  window.addEventListener('resize', function(){ if (sheet.classList.contains('open')) resize(); });
  if (motionMq.addEventListener) motionMq.addEventListener('change', sync);
  document.addEventListener('themechange', function(){ if (sheet.classList.contains('open') && !raf) draw(); });
  sync();
})();

