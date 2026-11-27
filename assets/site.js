/* vanilla JS — no CDN. Search, tag filters, reveal. JS-off leaves the full list visible. */
(function(){
  document.documentElement.classList.add('js');

  /* Reveal: default is visible without JS. With JS, animate in, then force-show after 1.5s. */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nodes = document.querySelectorAll('.reveal');
  function revealAll(){
    for (var i=0;i<nodes.length;i++) nodes[i].classList.add('in');
  }
  if (reduce || !('IntersectionObserver' in window) || nodes.length===0){
    revealAll();
  } else {
    var io = new IntersectionObserver(function(ents){
      ents.forEach(function(e){
        if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, {threshold:0.08, rootMargin:'0px 0px -10px 0px'});
    for (var j=0;j<nodes.length;j++) io.observe(nodes[j]);
    setTimeout(revealAll, 1500);
  }

  /* Archive search + tags */
  var input = document.getElementById('q');
  var buttons = document.querySelectorAll('[data-tag-filter]');
  var items = document.querySelectorAll('[data-issue]');
  var months = document.querySelectorAll('[data-month]');
  var empty = document.getElementById('no-hits');
  if (!items.length) return;

  var index = null;
  var byId = {};

  function activeTags(){
    var t = [];
    for (var i=0;i<buttons.length;i++){
      if (buttons[i].getAttribute('aria-pressed')==='true') t.push(buttons[i].getAttribute('data-tag-filter'));
    }
    return t;
  }

  function apply(){
    if (!index) return;
    var q = (input ? input.value : '').trim();
    var qUp = q.toUpperCase();
    var cve = null;
    var cm = qUp.match(/CVE-\d{4}-\d{4,}/);
    if (cm) cve = cm[0];
    var tags = activeTags();
    var shown = 0;
    for (var i=0;i<items.length;i++){
      var el = items[i];
      var id = el.getAttribute('data-issue');
      var rec = byId[id] || {};
      var ok = true;
      if (cve){
        var list = rec.cves || [];
        ok = list.indexOf(cve) !== -1;
      } else if (q){
        var hay = ((rec.title||'')+' '+(rec.summary||'')+' '+(rec.keywords||'')+' '+(rec.tags||[]).join(' ')).toLowerCase();
        ok = hay.indexOf(q.toLowerCase()) !== -1;
      }
      if (ok && tags.length){
        var rt = rec.tags || [];
        for (var k=0;k<tags.length;k++){
          if (rt.indexOf(tags[k]) === -1){ ok = false; break; }
        }
      }
      if (ok){ el.classList.remove('hidden'); shown++; }
      else el.classList.add('hidden');
    }
    for (var m=0;m<months.length;m++){
      var block = months[m];
      var kids = block.querySelectorAll('[data-issue]:not(.hidden)');
      if (kids.length) block.classList.remove('hidden');
      else block.classList.add('hidden');
    }
    if (empty){
      if (shown===0) empty.classList.add('show');
      else empty.classList.remove('show');
    }
  }

  var wired = false;
  function ready(data){
    index = data || [];
    byId = {};
    for (var i=0;i<index.length;i++) byId[index[i].id] = index[i];
    if (wired){ apply(); return; }   /* inline index + fetch both call ready(): wire listeners once */
    wired = true;
    if (input) input.addEventListener('input', apply);
    for (var b=0;b<buttons.length;b++){
      buttons[b].addEventListener('click', function(){
        var on = this.getAttribute('aria-pressed')==='true';
        this.setAttribute('aria-pressed', on ? 'false' : 'true');
        apply();
      });
    }
    apply();
  }

  function boot(){
    var url = document.getElementById('archive-app')
      ? document.getElementById('archive-app').getAttribute('data-index')
      : 'search-index.json';
    if (typeof window.SEARCH_INDEX !== 'undefined'){
      ready(window.SEARCH_INDEX);
      return;                          /* inline index is the same data; skip the fetch */
    }
    if (url && typeof fetch === 'function'){
      fetch(url).then(function(r){ return r.ok ? r.json() : Promise.reject(); })
        .then(function(data){ ready(data); })
        .catch(function(){ if (!index && window.SEARCH_INDEX) ready(window.SEARCH_INDEX); });
    }
  }
  boot();
})();
