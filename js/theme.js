/* ---------- theme toggle: light is the default; the visitor's
   own choice is remembered, the system preference is not followed ---------- */
(function(){
  "use strict";
  var btn = document.getElementById('themeBtn');
  if (!btn) return;
  var root = document.documentElement;
  var timer = null;
  function sync(){
    var dark = root.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  btn.addEventListener('click', function(){
    var dark = root.getAttribute('data-theme') !== 'dark';
    root.classList.add('theme-anim');
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    try { localStorage.setItem('yk-theme', dark ? 'dark' : 'light'); } catch (e) {}
    sync();
    document.dispatchEvent(new Event('themechange'));
    clearTimeout(timer);
    timer = setTimeout(function(){ root.classList.remove('theme-anim'); }, 450);
  });
  sync();
})();
