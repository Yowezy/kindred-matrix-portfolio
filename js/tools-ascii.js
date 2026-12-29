/* Tools card visual: "Mountain Sunrise" from ASCII Magic
   (ascii-magic.com/ascii/category/landscapes, MIT licensed —
   credit appreciated, given here and in the aria-label),
   adapted to this site: the same layered ranges, climbing sun,
   valley mist and birds, drawn as a halftone of ink dots on
   the page beige instead of the piece's colour palette, in
   the site's own dot-matrix language. In dark the dots turn
   light on the dark page surface; the sun alone takes the
   site blue. Runs only while the card is on screen; one
   static frame under reduced motion. */
(function(){
  "use strict";
  var canvas = document.getElementById('toolAscii');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var width = 0, height = 0, cols = 0, rows = 0, cell = 7.2;
  var raf = 0, onScreen = false, start = 0;

  /* seeded value noise, enough for ridgelines and mist */
  function hash(n, s){
    var x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function noise1(x, s){
    var i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return hash(i, s) * (1 - u) + hash(i + 1, s) * u;
  }
  function fbm(x, s){
    var v = 0, a = 0.5, f = 1;
    for (var o = 0; o < 4; o++){ v += a * noise1(x * f, s + o * 17); f *= 2.03; a *= 0.5; }
    return v;
  }

  var BASE = [0.47, 0.58, 0.69, 0.80, 0.92];
  var AMP = [0.34, 0.31, 0.29, 0.23, 0.17];
  var FREQ = [0.045, 0.055, 0.065, 0.08, 0.095];
  var ridge = [];

  function resize(){
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* a square dot grid, matching the hands and the globe:
       one step both ways, a touch finer on narrow panels so
       the ranges keep their detail */
    cell = width < 380 ? 6.4 : 7.2;
    cols = Math.max(30, Math.floor(width / cell));
    rows = Math.max(18, Math.floor(height / cell));
    ridge = BASE.map(function(b, i){
      var r = [];
      for (var x = 0; x < cols; x++){
        var n = fbm(x * FREQ[i] + i * 31, i * 7.3 + 1);
        var sharp = 1 - Math.abs(2 * noise1(x * FREQ[i] * 0.7 + 9 * i, 50 + i) - 1);
        r.push(b - AMP[i] * (0.35 * n + 0.65 * sharp * sharp) * 1.15);
      }
      return r;
    });
    return true;
  }

  function draw(t){
    if (!width && !resize()) return;
    ctx.clearRect(0, 0, width, height);
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var ink = dark ? '242,238,230' : '30,28,26';
    var sunRgb = dark ? '125,150,255' : '0,39,255';
    var ph = (t / 40) * Math.PI * 2;
    var sx = cols * 0.58, sy = rows * (0.30 - 0.16 * Math.sin(ph));
    var offX = (width - cols * cell) / 2 + cell / 2;
    var offY = (height - rows * cell) / 2 + cell / 2;
    for (var y = 0; y < rows; y++){
      for (var x = 0; x < cols; x++){
        var layer = -1;
        for (var i = 4; i >= 0; i--) if (y >= ridge[i][x] * rows){ layer = i; break; }
        var dx = x - sx, dy = y - sy;
        var d = Math.sqrt(dx * dx + dy * dy);
        var v, isSun = false;
        if (layer < 0){
          if (d < rows * 0.13){ v = 1 - 0.35 * (d / (rows * 0.13)); isSun = true; }
          else {
            var cloud = fbm(x * 0.03 + t * 0.03, 5);
            v = 0.08 + (y / rows) * 0.22 + Math.exp(-d / (rows * 0.45)) * 0.35 + (cloud - 0.5) * 0.18;
          }
        } else {
          var R = ridge[layer];
          var depth = y - R[x] * rows;
          var slope = (R[Math.min(cols - 1, x + 1)] - R[Math.max(0, x - 1)]) * (sx > x ? 1 : -1);
          v = 0.30 + layer * 0.14 + slope * 2.2 + (fbm(x * 0.18 + y * 0.1, layer * 3 + 2) - 0.5) * 0.22 - depth * 0.004;
          if (depth < 1 && slope > 0) v -= 0.25;   /* sun-facing crest catches light */
          if (layer < 4){
            var m = Math.min(1, Math.max(0, (depth - 2) / 6)) * fbm(x * 0.06 - t * 0.12 * (layer + 1), 9 + layer);
            if (m > 0.34) v *= 0.45;               /* valley mist thins the ink */
          }
        }
        v = Math.max(0, Math.min(1, v));
        /* sky stays mostly empty paper: only the brighter
           cloud and sun-glow cells earn a faint dot, so the
           ranges carry the density */
        if (!isSun && layer < 0 && v < 0.24) continue;
        if (v < 0.05) continue;
        /* halftone: tone lives in the dot's size — the front
           range's dots nearly touch and merge, the far ranges
           and sky stay a fine stipple */
        var r = Math.max(0.55, cell * 0.5 * Math.sqrt(v));
        ctx.fillStyle = isSun
          ? 'rgba(' + sunRgb + ',0.95)'
          : 'rgba(' + ink + ',' + (layer < 0 ? 0.34 : 0.5 + 0.5 * v).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(offX + x * cell, offY + y * cell, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    /* a few birds crossing, as in the original piece — two
       small arcs each, wings rising and falling as they flap */
    ctx.strokeStyle = 'rgba(' + ink + ',0.8)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (var b = 0; b < 4; b++){
      var bx = offX + (((b * 23 + t * (2 + b * 0.7)) % (cols + 12)) - 6) * cell;
      var by = offY + (rows * (0.10 + b * 0.055) + Math.sin(t * 0.7 + b * 1.7) * 0.8) * cell;
      var flap = Math.sin(t * 8 + b * 1.7) * 2.6;
      ctx.beginPath();
      ctx.moveTo(bx - 5.5, by + flap);
      ctx.quadraticCurveTo(bx - 2.4, by - 2.6 - flap * 0.4, bx, by);
      ctx.quadraticCurveTo(bx + 2.4, by - 2.6 - flap * 0.4, bx + 5.5, by + flap);
      ctx.stroke();
    }
  }

  function frame(now){
    if (!onScreen){ raf = 0; return; }
    if (!start) start = now;
    draw((now - start) / 1000 + 6);
    raf = requestAnimationFrame(frame);
  }
  function play(){
    if (motionMq.matches){ if (resize()) draw(6); return; }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function stop(){
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        onScreen = entry.isIntersecting;
        if (onScreen){ resize(); play(); } else stop();
      });
    }, { threshold: 0.05 }).observe(canvas);
  } else {
    onScreen = true;
    resize(); play();
  }
  var resizeTimer = 0;
  window.addEventListener('resize', function(){
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function(){ if (onScreen){ resize(); if (motionMq.matches) draw(6); } }, 120);
  });
  if (motionMq.addEventListener) motionMq.addEventListener('change', function(){
    stop(); if (onScreen) play();
  });
  /* the animated loop re-reads the theme each frame; a static
     reduced-motion frame recolours on toggle */
  document.addEventListener('themechange', function(){
    if (onScreen && motionMq.matches) draw(6);
  });
})();
