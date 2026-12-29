/* ---------- Contact: copy the phone number / email ---------- */
(function(){
  "use strict";
  function setupCopy(btnId, statusId, value, message){
    var btn = document.getElementById(btnId);
    var status = document.getElementById(statusId);
    if (!btn) return;
    var word = btn.querySelector('.copy-word');
    var timer = null;
    function done(){
      btn.classList.add('copied');
      if (word) word.textContent = 'Copied';
      if (status) status.textContent = message;
      clearTimeout(timer);
      timer = setTimeout(function(){
        btn.classList.remove('copied');
        if (word) word.textContent = 'Copy';
        if (status) status.textContent = '';
      }, 2200);
    }
    function fallback(){
      var ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }
    btn.addEventListener('click', function(){
      if (navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(value).then(done, fallback);
      } else {
        fallback();
      }
    });
  }
  setupCopy('copyNumber', 'copyStatus', '+966506502971', 'Phone number copied.');
  setupCopy('copyEmail', 'copyEmailStatus', 'Yassinxdd@gmail.com', 'Email address copied.');
})();

