/** Inline, dependency-free, offline. Honors prefers-reduced-motion (final state instantly). */
export const MOTION_JS = `
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reveal(){
    var els = [].slice.call(document.querySelectorAll('.reveal'));
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function(e){e.classList.add('in');}); return; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    els.forEach(function(e){ io.observe(e); });
  }
  function countUp(){
    [].slice.call(document.querySelectorAll('[data-count]')).forEach(function(e){
      var target = parseFloat(e.getAttribute('data-count')) || 0;
      var dec = parseInt(e.getAttribute('data-dec') || '0', 10);
      var suf = e.getAttribute('data-suf') || '';
      function fmt(v){ return (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf; }
      if (reduce) { e.textContent = fmt(target); return; }
      var start = null, dur = 1000;
      function step(ts){ if(!start) start = ts; var p = Math.min((ts-start)/dur, 1);
        e.textContent = fmt(target * (1 - Math.pow(1-p, 3)));
        if (p < 1) requestAnimationFrame(step); else e.textContent = fmt(target); }
      requestAnimationFrame(step);
    });
  }
  function copy(){
    document.addEventListener('click', function(ev){
      var b = ev.target.closest && ev.target.closest('.copy-btn'); if(!b) return;
      var txt = b.getAttribute('data-copy') || '';
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function(){
        var o = b.textContent; b.textContent = 'Copied'; setTimeout(function(){ b.textContent = o; }, 1200);
      });
    });
  }
  function go(){ reveal(); countUp(); copy(); }
  if (document.readyState !== 'loading') go();
  else document.addEventListener('DOMContentLoaded', go);
})();
`;
