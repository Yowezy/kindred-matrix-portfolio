/* ---------- persistent nav + pages (destinations, not modals) ---------- */
(function(){
  "use strict";
  var nav = document.querySelector('nav');
  var menuBtn = document.getElementById('menuBtn');
  var panel = document.getElementById('navLinks');
  var brand = nav.querySelector('.brand');
  var homeLink = panel.querySelector('[data-home]');
  var pageTitleText = document.getElementById('pageTitleText');
  var PAGE_TITLES = { work:'Work', experience:'Experience', about:'About', contact:'Contact' };
  var sheetLinks = Array.prototype.slice.call(panel.querySelectorAll('a.link[data-sheet]'));
  var copyEl = document.getElementById('main-content');
  var mq = window.matchMedia('(max-width:760px)');
  var open = null, openId = null, lastFocus = null;

  function sheet(id){ return document.getElementById('sheet-' + id); }
  function menuOpen(){ return nav.classList.contains('menu-open'); }

  function setMenu(openMenu, focusFirst){
    if (openMenu && !mq.matches) openMenu = false;
    nav.classList.toggle('menu-open', openMenu);
    menuBtn.setAttribute('aria-expanded', String(openMenu));
    menuBtn.setAttribute('aria-label', openMenu ? 'Close menu' : 'Open menu');
    panel.inert = mq.matches && !openMenu;
    if (openMenu && focusFirst && homeLink) homeLink.focus({ preventScroll: true });
  }

  function updateCurrent(){
    sheetLinks.forEach(function(a){
      var current = a.getAttribute('data-sheet') === openId;
      a.classList.toggle('active', current);
      if (current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var atHome = !openId;
    homeLink.classList.toggle('active', atHome);
    if (atHome) homeLink.setAttribute('aria-current', 'page');
    else homeLink.removeAttribute('aria-current');
  }

  var navSeq = 0;
  function closeMenuForNav(){
    nav.classList.add('menu-instant');
    setMenu(false, false);
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){ nav.classList.remove('menu-instant'); });
    });
  }

  function hide(el){
    el.classList.remove('open');
    el.hidden = true;
  }

  function openSheet(id, trigger){
    var el = sheet(id);
    if (!el) return;
    closeMenuForNav();
    if (open && open !== el) hide(open);   // switch pages directly, never via Home
    if (!(trigger && trigger.closest && trigger.closest('.sheet'))){
      // from the mobile menu, focus returns to the hamburger, not the hidden link
      var fromMenu = trigger && trigger.closest && trigger.closest('.nav-links') && mq.matches;
      lastFocus = fromMenu ? menuBtn : (trigger || document.activeElement);
    }
    open = el;
    openId = id;
    if (pageTitleText) pageTitleText.textContent = PAGE_TITLES[id] || '';
    el.hidden = false;
    el.scrollTop = 0;
    document.body.classList.add('sheet-open');
    document.body.style.overflow = 'hidden';
    if (copyEl) copyEl.inert = true;
    if (window.__setHeroPaused) window.__setHeroPaused(true);
    var seq = ++navSeq;
    requestAnimationFrame(function(){ if (seq === navSeq && open === el) el.classList.add('open'); });
    updateCurrent();
    var heading = el.querySelector('h2');
    if (heading) heading.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  }

  function closeSheet(focusTarget){
    if (!open) return;
    navSeq++;
    hide(open);
    open = null;
    openId = null;
    if (pageTitleText) pageTitleText.textContent = '';
    document.body.classList.remove('sheet-open');
    document.body.style.overflow = '';
    if (copyEl) copyEl.inert = false;
    if (window.__setHeroPaused) window.__setHeroPaused(false);
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    updateCurrent();
    var target = focusTarget || lastFocus;
    if (target && target.focus) target.focus({ preventScroll: true });
  }

  function goHome(trigger){
    closeMenuForNav();
    if (!open) return;
    // Home from the mobile menu lands focus on the hamburger;
    // the signature keeps focus on itself.
    closeSheet(trigger === homeLink && mq.matches ? menuBtn : trigger);
  }

  document.querySelectorAll('[data-sheet]').forEach(function(a){
    a.addEventListener('click', function(e){
      e.preventDefault();
      openSheet(a.getAttribute('data-sheet'), a);
    });
  });
  homeLink.addEventListener('click', function(e){ e.preventDefault(); goHome(homeLink); });
  brand.addEventListener('click', function(e){ e.preventDefault(); goHome(brand); });

  menuBtn.addEventListener('click', function(e){
    var opening = !menuOpen();
    // Only move focus into the menu for keyboard activation
    // (detail 0). Focusing a link on touch sets up the iOS trap
    // below: the next tap blurs it before the click lands.
    setMenu(opening, opening && e.detail === 0);
  });
  document.addEventListener('click', function(e){
    if (menuOpen() && !nav.contains(e.target)) setMenu(false, false);
  });
  if (mq.addEventListener) mq.addEventListener('change', function(){ setMenu(false, false); });

  nav.addEventListener('focusout', function(e){
    // Close only when focus truly moves to an element outside the
    // nav (e.g. tabbing away). On iOS a tap on a menu link blurs
    // the focused link with relatedTarget === null before the
    // click fires; closing here would make the panel inert and
    // swallow that click, so the page never opens.
    if (menuOpen() && e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false, false);
  });

  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape'){
      if (menuOpen()){
        e.preventDefault();
        setMenu(false, false);
        menuBtn.focus({ preventScroll: true });
      } else if (open){
        e.preventDefault();
        closeSheet();
      }
    }
  });

  setMenu(false, false);
  updateCurrent();
  var start = (location.hash || '').replace('#', '');
  if (['work', 'experience', 'about', 'contact'].indexOf(start) !== -1){
    openSheet(start, document.querySelector('[data-sheet="' + start + '"]'));
  }
})();

