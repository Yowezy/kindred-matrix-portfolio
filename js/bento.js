/* ---------- bento cards: rotators, segmented steps, timeline drift ---------- */
(function(){
  "use strict";
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)');

  var HOW = {
    together: [
      ['01','Listen before drawing','I start with the people who will live with the product and the rules it has to obey — before a single screen exists.'],
      ['02','Map the whole system','Journeys, edge cases and approvals on one wall, so the interface never promises what the operation can’t deliver.'],
      ['03','Prototype before polishing','Clickable flows early, so feedback lands on behaviour — not decoration.'],
      ['04','Stay after launch','Real usage always teaches something the prototype couldn’t. I iterate with the team until the numbers settle.']
    ],
    craft: [
      ['01','Name the constraint','Regulation, trust, legacy data — the hardest limit usually points at the right design.'],
      ['02','Prototype the journey','The full path, including the boring screens: verification, errors, empty states, receipts.'],
      ['03','Test with real cases','Actual names, amounts and documents in the prototype, so feedback is about the work, not the placeholder text.'],
      ['04','Ship, then measure','Launch is the midpoint. Adoption, completion and drop-off decide what gets designed next.']
    ]
  };

  function sheetOpen(el){
    var s = el.closest('.sheet');
    return !!(s && s.classList.contains('open'));
  }
  function hoverPause(card, state){
    card.addEventListener('pointerenter', function(){ state.hover = true; });
    card.addEventListener('pointerleave', function(){ state.hover = false; });
    card.addEventListener('focusin', function(e){
      state.focus = !!(e.target.matches && e.target.matches(':focus-visible'));
    });
    card.addEventListener('focusout', function(e){
      if (!card.contains(e.relatedTarget)) state.focus = false;
    });
  }
  function swapText(body, apply){
    if (reduced){ apply(); return; }
    body.classList.add('out');
    var token = (body._swapToken = (body._swapToken || 0) + 1);
    setTimeout(function(){
      if (body._swapToken !== token) return;
      apply();
      body.classList.remove('out');
    }, 260);
  }

  var tickers = [];

  /* ----- segmented "how" cards ----- */
  document.querySelectorAll('[data-how]').forEach(function(card){
    var steps = HOW[card.getAttribute('data-how')];
    if (!steps) return;
    var track = card.querySelector('.seg-track');
    var pill = card.querySelector('.seg-pill');
    var body = card.querySelector('.how-body');
    var title = card.querySelector('.how-title');
    var text = card.querySelector('.how-text');
    var state = { idx:0, elapsed:0, holdUntil:0, hover:false, focus:false, wasOpen:false, segW:-1 };
    var DUR = 2600;

    steps.forEach(function(s, i){
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'Step ' + s[0];
      b.addEventListener('click', function(){
        go(i); state.elapsed = 0; state.holdUntil = performance.now() + 6000;
      });
      track.appendChild(b);
    });
    var btns = track.querySelectorAll('button');

    function layoutPill(force){
      var w = track.clientWidth;
      if (!w || (!force && w === state.segW)) return;
      state.segW = w;
      var bw = (w - 8) / steps.length;
      pill.style.width = bw + 'px';
      pill.style.transform = 'translateX(' + (bw * state.idx) + 'px)';
    }
    function render(){
      title.innerHTML = '<span class="n">' + steps[state.idx][0] + '</span> ' + steps[state.idx][1];
      text.textContent = steps[state.idx][2];
      btns.forEach(function(b, i){
        b.classList.toggle('on', i === state.idx);
        b.setAttribute('aria-pressed', i === state.idx ? 'true' : 'false');
      });
    }
    function go(i){
      if (i === state.idx) return;
      state.idx = i;
      btns.forEach(function(b, k){
        b.classList.toggle('on', k === i);
        b.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      });
      layoutPill(true);
      swapText(body, render);
    }
    render();
    hoverPause(card, state);
    window.addEventListener('resize', function(){ layoutPill(true); });

    tickers.push(function(dt, now){
      layoutPill(false);
      var open = sheetOpen(card);
      if (open && !state.wasOpen){ state.elapsed = 0; state.holdUntil = 0; layoutPill(true); }
      state.wasOpen = open;
      if (open && !reduced && !state.hover && !state.focus && now >= state.holdUntil){
        state.elapsed += dt;
        if (state.elapsed >= DUR){
          state.elapsed = 0;
          go((state.idx + 1) % steps.length);
        }
      }
    });
  });


  var last = performance.now();
  (function frame(now){
    var dt = Math.min(100, now - last);
    last = now;
    for (var i = 0; i < tickers.length; i++) tickers[i](dt, now);
    requestAnimationFrame(frame);
  })(last);
})();

