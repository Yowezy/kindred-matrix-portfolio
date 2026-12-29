/* Back to top, mobile only (the button is display:none above
   760px, so this wiring is inert on desktop): on the two long
   pages, Work and Experience, the arrow fades/slides in once
   the sheet has scrolled well past its opening screen, and
   tapping it glides that sheet back to the top — instantly
   under reduced motion. Focus lands on the page heading, so
   keyboard and screen-reader users arrive at the top too. */
(function(){
  "use strict";
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  ['sheet-work', 'sheet-experience'].forEach(function(id){
    var sheet = document.getElementById(id);
    if (!sheet) return;
    var btn = sheet.querySelector('.to-top');
    if (!btn) return;
    var ticking = false;
    function sync(){
      ticking = false;
      btn.classList.toggle('show', sheet.scrollTop > 480);
    }
    sheet.addEventListener('scroll', function(){
      if (!ticking){ ticking = true; requestAnimationFrame(sync); }
    }, { passive: true });
    btn.addEventListener('click', function(){
      sheet.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
      var heading = sheet.querySelector('h2');
      if (heading) heading.focus({ preventScroll: true });
    });
    sync();
  });
})();
