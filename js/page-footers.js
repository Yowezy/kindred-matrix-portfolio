/* Page footers: the Home sectors line's slide-in, gentler, on the
   other pages. Each page's bottom block (.page-foot) rises once,
   the first time it enters its sheet's viewport, then never again
   this visit — no replay on scroll or on returning to the page.
   The hidden waiting state is added here, only when the reveal
   can actually run, so content is never hidden without JS, with
   reduced motion, or if IntersectionObserver is missing. */
(function(){
  "use strict";
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.page-foot').forEach(function(el){
    var sheet = el.closest('.sheet');
    if (!sheet) return;
    el.classList.add('foot-wait');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (!entry.isIntersecting) return;
        io.disconnect();
        el.classList.remove('foot-wait');
        el.classList.add('foot-in');
        /* hand transform/opacity back to the element (hover lift
           included) once the rise has settled */
        var done = function(){
          el.classList.add('foot-done');
          el.classList.remove('foot-in');
          el.removeEventListener('animationend', done);
        };
        el.addEventListener('animationend', done);
        setTimeout(done, 1600);
      });
    }, { root: sheet, threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
  });
})();
