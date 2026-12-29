/* ---------- Experience: Saudi Arabia dot map ----------
   The Kingdom in the site's dot language: dense dark dots for
   Saudi Arabia, quieter dots for the rest of the Arabian
   Peninsula, and a blue point on Riyadh. The whole map floats
   gently (CSS); one static frame under reduced motion. */
(function(){
  "use strict";
  var sheet = document.getElementById('sheet-experience');
  var canvas = document.getElementById('saudiMap');
  if (!sheet || !canvas) return;
  var ctx = canvas.getContext('2d');

  // Arabian Peninsula (context) and Saudi Arabia (focus), lon/lat.
  var PENINSULA = [[34.9,29.4],[36.8,31.2],[39.2,32.0],[42.0,31.0],[44.8,29.2],[47.0,29.1],[48.5,28.4],[50.0,26.5],[51.6,24.6],[54.0,24.4],[56.3,26.4],[59.8,22.5],[58.0,20.3],[55.0,17.0],[52.0,15.6],[49.0,14.2],[45.0,12.7],[43.3,11.8],[42.7,15.0],[41.8,16.9],[40.3,20.2],[39.2,21.5],[38.1,24.1],[36.6,26.9],[35.5,28.3],[34.9,29.4]];
  var SAUDI = [[34.96,29.36],[36.5,29.4],[37.0,31.0],[39.2,32.0],[41.0,31.0],[42.2,31.0],[44.8,29.2],[46.6,29.0],[47.0,29.1],[48.5,28.43],[49.65,27.0],[50.1,26.43],[50.8,25.2],[51.6,24.25],[52.6,24.1],[54.0,24.4],[55.2,22.5],[54.9,21.0],[52.0,19.0],[47.0,18.0],[45.2,17.0],[44.0,17.3],[42.8,17.0],[42.55,16.89],[41.07,19.13],[40.27,20.15],[39.17,21.49],[39.03,22.8],[38.07,24.09],[36.8,26.9],[35.5,28.3],[34.96,29.36]];

  function inPoly(lon, lat, poly){
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++){
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > lat) !== (yj > lat)) &&
          (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function draw(){
    var rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(rect.width), h = Math.round(rect.height);
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var lonMin = 31.5, lonMax = 60.5, latMin = 10.5, latMax = 34.0;
    var xScale = Math.cos(24 * Math.PI / 180);
    var pad = 16;
    var scale = Math.min((w - pad * 2) / ((lonMax - lonMin) * xScale),
                         (h - pad * 2) / (latMax - latMin));
    var mapW = (lonMax - lonMin) * xScale * scale;
    var mapH = (latMax - latMin) * scale;
    var ox = (w - mapW) / 2, oy = (h - mapH) / 2;
    function project(lon, lat){
      return [ox + (lon - lonMin) * xScale * scale,
              oy + (latMax - lat) * scale];
    }

    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var dotInk = dark ? 'rgba(233,227,214,' : 'rgba(24,22,20,';
    var step = Math.max(6.5, Math.min(8, w / 56));
    for (var py = oy + step / 2; py < oy + mapH; py += step){
      for (var px = ox + step / 2; px < ox + mapW; px += step){
        var lon = lonMin + (px - ox) / (xScale * scale);
        var lat = latMax - (py - oy) / scale;
        var saudi = inPoly(lon, lat, SAUDI);
        var land = saudi || inPoly(lon, lat, PENINSULA);
        ctx.beginPath();
        if (saudi){
          ctx.fillStyle = dotInk + '0.94)';
          ctx.arc(px, py, step * 0.34, 0, Math.PI * 2);
        } else if (land){
          ctx.fillStyle = dotInk + '0.30)';
          ctx.arc(px, py, step * 0.22, 0, Math.PI * 2);
        } else {
          ctx.fillStyle = dotInk + '0.10)';
          ctx.arc(px, py, 0.8, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }

    // Riyadh: 24.7136, 46.6753
    var r = project(46.6753, 24.7136);
    ctx.beginPath(); ctx.arc(r[0], r[1], 13, 0, Math.PI * 2);
    ctx.fillStyle = dark ? 'rgba(125,150,255,0.22)' : 'rgba(0,39,255,0.16)'; ctx.fill();
    ctx.beginPath(); ctx.arc(r[0], r[1], 6, 0, Math.PI * 2);
    ctx.fillStyle = dark ? '#7D96FF' : '#0027FF'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = dark ? '#1D1914' : '#fff'; ctx.stroke();
  }
  function sync(){ if (sheet.classList.contains('open')) draw(); }
  new MutationObserver(sync).observe(sheet, { attributes: true, attributeFilter: ['class', 'hidden'] });
  window.addEventListener('resize', sync);
  document.addEventListener('themechange', sync);
  sync();
})();

